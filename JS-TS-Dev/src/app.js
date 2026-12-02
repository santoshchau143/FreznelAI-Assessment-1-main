const blessed = require('blessed');
const AppController = require('./controller/AppController');
const FirebaseService = require('./services/FirebaseService');
const LoginView = require('./views/LoginView');
if (!process.stdin.isTTY || !process.stdout.isTTY) { console.error('Run in an interactive terminal.'); process.exit(1); }
let auth;
try { auth = new FirebaseService(); } catch(e) { console.error(e.message); process.exit(1); }
const screen = blessed.screen({smartCSR:true,title:'System Task & Sensor Monitor'});
let app, login, signingOut=false;
function showLogin(){ login=new LoginView(screen,auth,()=>{login=null;app=new AppController(screen);app.start();}); }
screen.key(['C-c'],()=>{if(app)app.stop();if(login)login.destroy();screen.destroy();process.exit(0);});
screen.key(['l','S-l'],async()=>{if(!app||signingOut)return;signingOut=true;try{const result=await auth.logout();if(result.success){app.stop();app=null;showLogin();}else app.dashboard.sensorView.box.setContent('Logout failed. Press L to retry.');}finally{signingOut=false;screen.render();}});
screen.on('resize',()=>{if(login)login.draw();screen.render();});
showLogin();
