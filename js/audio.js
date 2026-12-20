export class AudioEngine {
  constructor(settings) { this.ctx=null; this.master=null; this.musicGain=null; this.sfxGain=null; this.settings=settings; this.musicNodes=[]; this.musicTimer=null; this.musicStage=1; this.reaperMood=false; this.musicPhaseKey=''; }
  unlock() {
    if(this.ctx)return;
    const Ctx=window.AudioContext||window.webkitAudioContext; if(!Ctx)return;
    this.ctx=new Ctx(); this.master=this.ctx.createGain(); this.musicGain=this.ctx.createGain(); this.sfxGain=this.ctx.createGain();
    this.musicGain.connect(this.master); this.sfxGain.connect(this.master); this.master.connect(this.ctx.destination); this.applySettings();
  }
  applySettings(){ if(!this.master)return; this.master.gain.value=this.settings.master; this.musicGain.gain.value=this.settings.music; this.sfxGain.gain.value=this.settings.sfx; }
  tone(freq=440,duration=.08,type='sine',volume=.18,slide=0){ this.unlock(); if(!this.ctx)return; const now=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain(); o.type=type;o.frequency.setValueAtTime(freq,now);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),now+duration);g.gain.setValueAtTime(volume,now);g.gain.exponentialRampToValueAtTime(.001,now+duration);o.connect(g);g.connect(this.sfxGain);o.start(now);o.stop(now+duration+.02); }
  noise(duration=.12,volume=.12,filter=1200){ this.unlock();if(!this.ctx)return;const n=Math.floor(this.ctx.sampleRate*duration),buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const src=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();src.buffer=buf;f.type='lowpass';f.frequency.value=filter;g.gain.setValueAtTime(volume,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+duration);src.connect(f);f.connect(g);g.connect(this.sfxGain);src.start(); }
  play(name){ if(this.settings.sfx<=0)return; switch(name){case'fire':this.tone(170,.06,'sawtooth',.13,-90);break;case'hit':this.noise(.045,.07,1800);break;case'dagger':this.tone(650,.055,'triangle',.08,-350);break;case'dodge':this.tone(260,.18,'sine',.13,500);break;case'perfect':this.tone(880,.18,'triangle',.2,620);this.tone(440,.25,'sine',.14,220);break;case'level':this.tone(440,.16,'sine',.16,220);setTimeout(()=>this.tone(660,.22,'sine',.14,250),90);break;case'curse':this.tone(95,.55,'sawtooth',.18,-55);break;case'lightning':this.noise(.16,.16,2600);this.tone(110,.16,'square',.12,-70);break;case'shield':this.tone(220,.18,'triangle',.16,-90);this.noise(.09,.07,900);break;case'ice':this.tone(980,.2,'sine',.1,-400);break;case'explode':this.noise(.3,.2,500);this.tone(75,.3,'sawtooth',.18,-35);break;case'boss':this.tone(65,.8,'sawtooth',.18,-30);break;case'coin':this.tone(900,.08,'sine',.12,-180);break;case'error':this.tone(130,.16,'square',.12,-35);break;case'victory':this.tone(392,.22,'sine',.15,100);setTimeout(()=>this.tone(523,.25,'sine',.14,120),160);setTimeout(()=>this.tone(659,.4,'sine',.13,160),330);break;} }
  setPhase(stage=1,reaper=false){const key=reaper?'reaper':String(stage);if(key===this.musicPhaseKey)return;this.musicPhaseKey=key;this.musicStage=stage;this.reaperMood=reaper;if(this.musicTimer){this.stopMusic();this.startMusic();}}
  startMusic(){
    this.unlock();if(!this.ctx||this.musicTimer)return;
    const play=()=>{
      if(!this.ctx)return;
      const t=this.ctx.currentTime;
      const progressions={1:[55,82.4,110],2:[55,73.4,98,123.5],3:[49,65.4,98,130.8],4:[46.2,69.3,92.5,138.6],5:[43.7,65.4,87.3,130.8],6:[41.2,61.7,82.4,123.5],reaper:[38.9,58.3,77.8,116.5,155.6]};
      const notes=progressions[this.reaperMood?'reaper':this.musicStage]||progressions[1];
      notes.forEach((f,i)=>{const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=this.reaperMood?'triangle':'sine';o.frequency.value=f;const peak=(this.reaperMood?.028:.018)/(i+1);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(peak,t+.45);g.gain.setTargetAtTime(.001,t+(this.reaperMood?2.0:3.2),.45);o.connect(g);g.connect(this.musicGain);o.start(t);o.stop(t+(this.reaperMood?2.8:3.8));});
      if(this.reaperMood){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sawtooth';o.frequency.value=32;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.012,t+.8);g.gain.setTargetAtTime(.001,t+2.0,.5);o.connect(g);g.connect(this.musicGain);o.start(t);o.stop(t+2.8);}
    };
    play();this.musicTimer=setInterval(play,this.reaperMood?2800:3800);
  }
  stopMusic(){ if(this.musicTimer){clearInterval(this.musicTimer);this.musicTimer=null;} }
}
