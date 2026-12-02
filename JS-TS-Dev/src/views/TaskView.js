const blessed = require("blessed");

class TaskView {
  constructor(screen) {
    this.table = blessed.listtable({
      parent: screen,
      label: " Running Tasks (Tab: sensors, Up/Down: select) ",
      border: "line",
      width: "100%",
      height: "60%",
      bottom: 0,
      style: {
        border: {
          fg: "white",
        },
      },
    });

    this.processes = [];
    this.selectedPid = null;
    this.table.on("select item", (item, index) => {
      const process = this.processes[index - 1];
      this.selectedPid = process ? process.pid : null;
    });
  }

  setFocused(focused) {
    this.table.style.border.fg = focused ? "cyan" : "white";
  }

  moveSelection(direction) {
    if (this.processes.length === 0) {
      return false;
    }

    this.table.move(direction);
    return true;
  }

  getSelectedProcess() {
    return this.processes[this.table.selected - 1] || null;
  }

  update(processes, message) {
    const rows = [["PID", "NAME", "CPU %"]];

    processes.forEach((p) => {
      const cpu = Number.isFinite(p.cpu) ? p.cpu.toFixed(1) : "N/A";
      rows.push([String(p.pid), p.name, cpu]);
    });

    if (processes.length === 0) {
      rows.push(["", message || "No processes found", ""]);
    }

    const selectedPid = this.selectedPid;
    this.processes = processes;
    this.table.setData(rows);

    const selectedIndex = processes.findIndex((process) => process.pid === selectedPid);
    this.table.select(selectedIndex >= 0 ? selectedIndex + 1 : 1);
    this.selectedPid = this.getSelectedProcess()?.pid ?? null;
  }
}

module.exports = TaskView;
