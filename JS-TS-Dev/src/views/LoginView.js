const blessed = require('blessed');
class LoginView {
  constructor(screen, auth, onSuccess) {
    this.screen = screen; this.auth = auth; this.onSuccess = onSuccess;
    this.mode = 'login'; this.index = 0; this.values = ['', '']; this.busy = false; this.message = '';
    this.box = blessed.box({parent:screen, top:0,left:0,width:'100%',height:'100%',border:'line',scrollable:true,alwaysScroll:true});
    this.handler = (ch,key={}) => this.handle(ch,key);
    screen.on('keypress',this.handler); this.draw();
  }
  draw() {
    const labels = ['Email: '+this.values[0], 'Password: '+'*'.repeat(this.values[1].length), this.mode === 'login' ? 'Sign in' : 'Create account', this.mode === 'login' ? 'Switch to sign-up' : 'Switch to login'];
    this.box.setLabel(this.mode === 'login' ? ' Firebase login ' : ' Firebase sign-up ');
    this.box.setContent(['Tab / arrows: navigate | Enter: select', ...labels.map((v,i)=>(i===this.index?'> ':'  ')+v), '',this.busy?'Contacting Firebase...':this.message,'Ctrl+C: exit'].join('\n')); this.screen.render();
  }
  async handle(ch,key) {
    if(this.busy || key.ctrl || key.meta) return;
    if(key.name==='tab'||key.name==='down'||key.name==='up') this.index=(this.index+(key.shift||key.name==='up'?3:1))%4;
    // Blessed emits both "enter" and "return" for the same carriage return.
    else if(key.name==='enter'||key.name==='linefeed') {
      if(this.index<2) this.index++;
      else if(this.index===3) {this.mode=this.mode==='login'?'signup':'login';this.values[1]='';this.index=0;this.message='';}
      else {
        const [email, password] = this.values;
        if (!email.trim() || !password) {
          this.index = email.trim() ? 1 : 0;
          this.message = this.index === 0 ? 'Enter your email address.' : 'Enter your password.';
          this.draw();
          return;
        }
        this.busy=true;this.draw();
        try {const result=await this.auth[this.mode==='login'?'login':'signUp'](email.trim(),password);this.values[1]='';if(result.success){this.destroy();this.onSuccess(result.user);return;}this.message=result.message;} catch(e){this.message='Authentication failed. Try again.';}
        finally {this.busy=false;}
      }
    } else if(this.index<2 && key.name==='backspace') this.values[this.index]=this.values[this.index].slice(0,-1);
    else if(this.index<2 && ch && /^[^\x00-\x1f\x7f]+$/.test(ch)) this.values[this.index]+=ch;
    this.draw();
  }
  destroy(){this.values=['',''];this.screen.removeListener('keypress',this.handler);this.box.destroy();}
}
module.exports=LoginView;
