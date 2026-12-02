const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { PassThrough } = require("node:stream");
const test = require("node:test");
const blessed = require("blessed");
const si = require("systeminformation");
const AppController = require("../src/controller/AppController");
const SensorService = require("../src/services/SensorService");
const ProcessService = require("../src/services/ProcessService");
const SensorView = require("../src/views/SensorView");
const LoginView = require("../src/views/LoginView");

test("reports missing Firebase settings with the local env file and example", () => {
  const result = spawnSync(process.execPath, [
    "-e", "new (require('./src/services/FirebaseService'))();",
  ], {
    cwd: require("node:path").join(__dirname, ".."),
    encoding: "utf8",
    env: {
      ...process.env,
      FIREBASE_API_KEY: "your_api_key",
      FIREBASE_AUTH_DOMAIN: "",
      FIREBASE_PROJECT_ID: "",
    },
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Missing Firebase configuration in .*\.env/);
  assert.match(result.stderr, /FIREBASE_API_KEY\r?\nFIREBASE_AUTH_DOMAIN\r?\nFIREBASE_PROJECT_ID/);
  assert.match(result.stderr, /\.env\.example/);
});

test("displays unavailable CPU temperature as N/A", async () => {
  const originalMethods = {
    currentLoad: si.currentLoad,
    cpuTemperature: si.cpuTemperature,
    mem: si.mem,
  };
  si.currentLoad = async () => ({ currentLoad: 12.345 });
  si.cpuTemperature = async () => ({ main: 0 });
  si.mem = async () => ({ used: 25, total: 100 });

  const screen = blessed.screen({
    input: new PassThrough(),
    output: new PassThrough(),
    terminal: "xterm-256color",
  });

  try {
    const data = await new SensorService().getSensorData();
    const view = new SensorView(screen);
    view.update(data);

    assert.deepEqual(data, {
      cpuUsage: "12.35",
      cpuTemp: "N/A",
      memory: "25.00",
    });
    assert.match(view.box.getContent(), /CPU Temp  : N\/A\n/);
  } finally {
    si.currentLoad = originalMethods.currentLoad;
    si.cpuTemperature = originalMethods.cpuTemperature;
    si.mem = originalMethods.mem;
    screen.destroy();
  }
});

test("filters the Windows idle process and returns the top 15 tasks", async () => {
  const originalProcesses = si.processes;
  si.processes = async () => ({
    list: [
      { pid: 0, name: "System Idle Process", cpu: 99 },
      ...Array.from({ length: 16 }, (_, index) => ({
        pid: index + 1,
        name: `process-${index + 1}`,
        cpu: index + 1,
      })),
    ],
  });

  try {
    const processes = await new ProcessService().getProcesses();

    assert.equal(processes.length, 15);
    assert.deepEqual(
      processes.map((process) => process.pid),
      Array.from({ length: 15 }, (_, index) => 16 - index),
    );
  } finally {
    si.processes = originalProcesses;
  }
});

test("falls back to Windows process data and sorts measured CPU ahead of N/A", {
  skip: process.platform !== "win32",
}, async () => {
  const originalProcesses = si.processes;
  si.processes = async () => ({ list: [] });
  const service = new ProcessService();
  service.getWindowsProcesses = async () => [
    { pid: 1, name: "unmeasured", cpu: null },
    { pid: 2, name: "background", cpu: 0 },
    { pid: 3, name: "busy", cpu: 12.5 },
  ];

  try {
    const processes = await service.getProcesses();
    assert.deepEqual(processes.map(({ pid }) => pid), [3, 2, 1]);
  } finally {
    si.processes = originalProcesses;
  }
});

test("keyboard controls switch focus, refresh data, and preserve task selection", async () => {
  const screen = blessed.screen({
    input: new PassThrough(),
    output: new PassThrough(),
    terminal: "xterm-256color",
    smartCSR: true,
  });
  const app = new AppController(screen);
  app.sensorService.getSensorData = async () => ({
    cpuUsage: "10.00",
    cpuTemp: "N/A",
    memory: "50.00",
  });
  app.processService.getProcesses = async () => [
    { pid: 11, name: "one", cpu: 1 },
    { pid: 22, name: "two", cpu: 2 },
  ];

  try {
    await app.refresh();
    screen.emit("key tab");
    screen.emit("key down");
    assert.equal(app.dashboard.taskView.getSelectedProcess().pid, 22);

    await app.refresh();
    assert.equal(app.dashboard.taskView.getSelectedProcess().pid, 22);

    screen.emit("key tab");
    screen.emit("key down");
    assert.equal(app.dashboard.taskView.getSelectedProcess().pid, 22);

    screen.emit("key r");
    await new Promise(setImmediate);
    assert.match(app.dashboard.sensorView.box.getContent(), /CPU Temp  : N\/A\n/);
  } finally {
    app.stop();
    screen.destroy();
  }
});

test("sensor readings stay visible when process collection fails", async () => {
  const screen = blessed.screen({
    input: new PassThrough(),
    output: new PassThrough(),
    terminal: "xterm-256color",
  });
  const app = new AppController(screen);
  app.sensorService.getSensorData = async () => ({
    cpuUsage: "15.00",
    cpuTemp: "N/A",
    memory: "50.00",
  });
  app.processService.getProcesses = async () => {
    throw new Error("Access denied");
  };

  try {
    await app.refresh();
    assert.match(app.dashboard.sensorView.box.getContent(), /15\.00%/);
    assert.equal(app.dashboard.taskView.table.rows[1][1], "Processes unavailable");
  } finally {
    app.stop();
    screen.destroy();
  }
});

test("one carriage return moves the login form forward by one field", () => {
  const input = new PassThrough();
  const screen = blessed.screen({
    input,
    output: new PassThrough(),
    terminal: "xterm-256color",
  });
  const view = new LoginView(screen, {}, () => {});

  try {
    input.emit("keypress", "\r", { name: "return", sequence: "\r" });
    assert.equal(view.index, 1);
  } finally {
    view.destroy();
    screen.destroy();
  }
});

test("login selects the empty field and submits credentials entered in the terminal", async () => {
  const input = new PassThrough();
  const screen = blessed.screen({
    input,
    output: new PassThrough(),
    terminal: "xterm-256color",
  });
  const attempts = [];
  const auth = {
    async login(email, password) {
      attempts.push({ email, password });
      return { success: false, message: "Denied" };
    },
  };
  const view = new LoginView(screen, auth, () => {});

  try {
    input.write("\t\t\r");
    assert.equal(view.index, 0);
    assert.equal(view.message, "Enter your email address.");

    input.write("local@example.com\r\r\r");
    assert.equal(view.index, 1);
    assert.equal(view.message, "Enter your password.");
    assert.equal(attempts.length, 0);

    input.write("sample-Pass123!\r\r");
    await new Promise(setImmediate);
    assert.deepEqual(attempts, [{ email: "local@example.com", password: "sample-Pass123!" }]);
  } finally {
    view.destroy();
    screen.destroy();
  }
});

test('authentication form denies failed login and permits successful signup', async () => {
  const screen = blessed.screen({input:new PassThrough(),output:new PassThrough(),terminal:'xterm-256color'});
  let user;
  const view = new LoginView(screen,{login:async()=>({success:false,message:'Denied'}),signUp:async()=>({success:true,user:{uid:'test'}})},u=>user=u);
  try {
    view.values=['test@example.com','password']; view.index=2;
    await view.handle(null,{name:'enter'}); assert.equal(user,undefined); assert.equal(view.message,'Denied');
    view.index=3; await view.handle(null,{name:'enter'}); assert.equal(view.mode,'signup');
    view.values=['test@example.com','password']; view.index=2;
    await view.handle(null,{name:'enter'}); assert.equal(user.uid,'test');
  } finally {screen.destroy();}
});
