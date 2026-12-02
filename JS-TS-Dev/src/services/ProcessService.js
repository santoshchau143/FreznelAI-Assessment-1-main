const { execFile } = require("node:child_process");
const os = require("node:os");
const { promisify } = require("node:util");
const si = require("systeminformation");

const execFileAsync = promisify(execFile);

class ProcessService {
  async getProcesses() {
    const { list } = await si.processes();
    const processes = process.platform === "win32" && list.length === 0
      ? await this.getWindowsProcesses()
      : list;

    return processes
      .filter(
        (process) =>
          process.pid !== 0 && process.name.toLowerCase() !== "system idle process",
      )
      .sort((a, b) => (b.cpu ?? -1) - (a.cpu ?? -1))
      .slice(0, 15);
  }

  async getWindowsProcesses() {
    const { stdout } = await execFileAsync("powershell.exe", [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = [Text.Encoding]::UTF8; " +
        "Get-Process | Select-Object Id, ProcessName, CPU | ConvertTo-Json -Compress",
    ], { timeout: 5000, windowsHide: true });

    const rows = [JSON.parse(stdout)].flat();
    const time = performance.now();
    const previous = this.windowsSample;
    const elapsed = previous ? (time - previous.time) / 1000 : 0;
    const cores = os.availableParallelism();
    const processes = new Map();
    const list = rows.map(({ Id: pid, ProcessName: name, CPU: seconds }) => {
      const last = previous?.processes.get(pid);
      const cpu = elapsed > 0 && last?.name === name &&
        Number.isFinite(seconds) && Number.isFinite(last.seconds) && seconds >= last.seconds
        ? ((seconds - last.seconds) / elapsed / cores) * 100
        : null;

      processes.set(pid, { name, seconds });
      return { pid, name, cpu };
    });

    this.windowsSample = { time, processes };
    return list;
  }
}

module.exports = ProcessService;
