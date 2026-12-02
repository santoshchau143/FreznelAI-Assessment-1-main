class Process {
  constructor(pid, name, cpu, memory) {
    this.pid = pid;
    this.name = name;
    this.cpu = cpu;
    this.memory = memory;
  }
}

module.exports = Process;
