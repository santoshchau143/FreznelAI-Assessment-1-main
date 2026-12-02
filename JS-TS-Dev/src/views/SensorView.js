const blessed = require("blessed");

class SensorView {
  constructor(screen) {
    this.box = blessed.box({
      parent: screen,
      label: " Sensors (Tab: tasks) ",
      border: "line",
      width: "50%",
      height: "40%",
      top: 0,
      left: 0,
      style: {
        border: {
          fg: "cyan",
        },
      },
    });
  }

  setFocused(focused) {
    this.box.style.border.fg = focused ? "cyan" : "white";
  }

  update(data) {
    const cpuTemp =
      data.cpuTemp === "N/A" ? "N/A" : `${data.cpuTemp}°C`;

    this.box.setContent(
      `CPU Usage : ${data.cpuUsage}%
      CPU Temp  : ${cpuTemp}
      Memory    : ${data.memory}%`,
    );
  }
}

module.exports = SensorView;
