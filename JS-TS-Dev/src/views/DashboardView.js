const SensorView = require("./SensorView");
const TaskView = require("./TaskView");

class DashboardView {
  constructor(screen) {
    this.screen = screen;

    // Create views
    this.sensorView = new SensorView(screen);
    this.taskView = new TaskView(screen);
    this.activeView = "sensors";
    this.setActiveView(this.activeView);

    // Handle terminal resize
    this.resize = () => {
      const narrow = screen.width < 80;
      const small = screen.width < 35 || screen.height < 12;
      this.sensorView.box.width = narrow ? '100%' : '35%';
      this.sensorView.box.height = narrow ? 6 : '100%-1';
      this.taskView.table.left = narrow ? 0 : '35%';
      this.taskView.table.top = narrow ? 6 : 0;
      this.taskView.table.bottom = 1;
      this.taskView.table.width = narrow ? '100%' : '65%';
      this.taskView.table.height = narrow ? '100%-7' : '100%-1';
      this.sensorView.box[small?'hide':'show'](); this.taskView.table[small?'hide':'show']();
      this.footer.setContent(small?'Resize to 35 x 12 or larger':'Tab: focus | Arrows: select | R: refresh | L: logout | Ctrl+C: exit');
      screen.render();
    };
    this.footer = require('blessed').box({parent:screen,bottom:0,height:1,width:'100%'});
    screen.on('resize',this.resize); this.resize();
  }
  destroy(){this.screen.removeListener('resize',this.resize);this.sensorView.box.destroy();this.taskView.table.destroy();this.footer.destroy();}

  updateSensors(sensorData) {
    this.sensorView.update(sensorData);
  }

  updateTasks(taskData, message) {
    this.taskView.update(taskData, message);
  }

  toggleFocus() {
    this.setActiveView(this.activeView === "sensors" ? "tasks" : "sensors");
  }

  setActiveView(view) {
    this.activeView = view;
    this.sensorView.setFocused(view === "sensors");
    this.taskView.setFocused(view === "tasks");
  }

  moveTaskSelection(direction) {
    if (this.activeView !== "tasks") {
      return false;
    }

    return this.taskView.moveSelection(direction);
  }

  refresh(sensorData, taskData) {
    this.updateSensors(sensorData);
    this.updateTasks(taskData);

    this.screen.render();
  }
}

module.exports = DashboardView;
