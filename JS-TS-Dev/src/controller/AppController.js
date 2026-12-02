const DashboardView = require("../views/DashboardView");
const SensorService = require("../services/SensorService");
const ProcessService = require("../services/ProcessService");

class AppController {
  constructor(screen) {
    this.screen = screen;

    this.handlers = [];
    this.dashboard = new DashboardView(screen);

    this.sensorService = new SensorService();
    this.processService = new ProcessService();

    this.bind("tab", () => {
      this.dashboard.toggleFocus();
      this.screen.render();
    });

    this.bind("up", () => {
      if (this.dashboard.moveTaskSelection(-1)) {
        this.screen.render();
      }
    });

    this.bind("down", () => {
      if (this.dashboard.moveTaskSelection(1)) {
        this.screen.render();
      }
    });

    this.bind(["r", "S-r"], () => {
      this.refresh();
    });
  }

  bind(key, fn) { this.handlers.push([key,fn]); this.screen.key(key,fn); }
  async start() {
    await this.refresh();
    if (!this.stopped) this.timer = setInterval(() => this.refresh(), 2000);
  }
  stop() {
    this.stopped = true; clearInterval(this.timer);
    for (const [key,fn] of this.handlers) this.screen.unkey(key,fn);
    this.dashboard.destroy();
  }
  async refresh() {
    if (this.stopped || this.refreshing) return;
    this.refreshing = true;
    try {
      const [sensors, tasks] = await Promise.allSettled([
        this.sensorService.getSensorData(),
        this.processService.getProcesses(),
      ]);
      if (this.stopped) return;

      if (sensors.status === "fulfilled") {
        this.dashboard.updateSensors(sensors.value);
      } else {
        this.dashboard.sensorView.box.setContent("Sensor readings unavailable.");
      }

      if (tasks.status === "fulfilled") {
        this.dashboard.updateTasks(tasks.value);
      } else {
        this.dashboard.updateTasks([], "Processes unavailable");
      }
    } catch(e) { if (!this.stopped) this.dashboard.sensorView.box.setContent('Monitoring unavailable. Retrying...'); }
    finally { this.refreshing=false; if(!this.stopped)this.screen.render(); }
  }
}
module.exports = AppController;
