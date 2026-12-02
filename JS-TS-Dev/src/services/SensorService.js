const si = require("systeminformation");

class SensorService {
  async getSensorData() {
    const cpu = await si.currentLoad();
    const temp = await si.cpuTemperature();
    const mem = await si.mem();
    const cpuTemp = Number(temp.main);

    return {
      cpuUsage: cpu.currentLoad.toFixed(2),
      cpuTemp: Number.isFinite(cpuTemp) && cpuTemp > 0 ? cpuTemp : "N/A",
      memory: ((mem.used / mem.total) * 100).toFixed(2),
    };
  }
}

module.exports = SensorService;
