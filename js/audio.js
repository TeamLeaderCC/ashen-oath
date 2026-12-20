/*
 * ASHEN OATH 0.7.0 — Oathbound Audio Engine
 * Original procedural score and synthesised SFX; no external audio rights required.
 */
export class AudioEngine {
  constructor(settings={}) {
    this.ctx=null;this.master=null;this.musicGain=null;this.sfxGain=null;this.settings=settings;
    this.musicTimer=null;this.musicNodes=[];this.musicStage=1;this.reaperMood=false;
    this.musicPhaseKey='';this.musicStep=0;this.ambientNodes=[];this.musicEnabled=true;
  }
  unlock(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume?.().catch?.(()=>{});return;}
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
    this.ctx=new Ctx();
    this.master=this.ctx.createGain();this.musicGain=this.ctx.createGain();this.sfxGain=this.ctx.createGain();
    const compressor=this.ctx.createDynamicsCompressor();compressor.threshold.value=-20;compressor.knee.value=18;compressor.ratio.value=3;compressor.attack.value=.008;compressor.release.value=.22;
    this.musicGain.connect(this.master);this.sfxGain.connect(this.master);this.master.connect(compressor);compressor.connect(this.ctx.destination);this.applySettings();
  }
  applySettings(){
    if(!this.master)return;
    const v=(x,f)=>Number.isFinite(Number(x))?Math.max(0,Math.min(1.5,Number(x))):f;
    this.master.gain.setTargetAtTime(v(this.settings.master,1),this.ctx.currentTime,.035);
    this.musicGain.gain.setTargetAtTime(v(this.settings.music,.34),this.ctx.currentTime,.045);
    this.sfxGain.gain.setTargetAtTime(v(this.settings.sfx,.72),this.ctx.currentTime,.025);
  }
  tone(freq=440,duration=.08,type='sine',volume=.16,slide=0,pan=0){
    this.unlock();if(!this.ctx||!this.sfxGain||this.settings.sfx<=0)return;
    const now=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain(),p=this.ctx.createStereoPanner?.();
    o.type=type;o.frequency.setValueAtTime(Math.max(25,freq),now);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(25,freq+slide),now+Math.max(.025,duration));
    g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(volume,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+Math.max(.04,duration));
    if(p){p.pan.value=Math.max(-1,Math.min(1,pan));o.connect(g);g.connect(p);p.connect(this.sfxGain);}else{o.connect(g);g.connect(this.sfxGain);}
    o.start(now);o.stop(now+duration+.025);
  }
  noise(duration=.12,volume=.12,filter=1300,pan=0){
    this.unlock();if(!this.ctx||!this.sfxGain||this.settings.sfx<=0)return;
    duration=Math.min(1.2,Math.max(.025,duration));const n=Math.max(128,Math.floor(this.ctx.sampleRate*duration));
    const buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n*.72);
    const src=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain(),p=this.ctx.createStereoPanner?.();
    src.buffer=buf;f.type='lowpass';f.frequency.setValueAtTime(filter,this.ctx.currentTime);f.Q.value=.65;
    g.gain.setValueAtTime(volume,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,this.ctx.currentTime+duration);
    src.connect(f);f.connect(g);if(p){p.pan.value=pan;g.connect(p);p.connect(this.sfxGain);}else g.connect(this.sfxGain);
    src.start();src.stop(this.ctx.currentTime+duration+.02);
  }
  sweep(start=380,end=90,duration=.22,volume=.12,wave='sawtooth'){
    this.unlock();if(!this.ctx||!this.sfxGain||this.settings.sfx<=0)return;
    const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain(),f=this.ctx.createBiquadFilter();
    o.type=wave;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,end),t+duration);
    f.type='lowpass';f.frequency.setValueAtTime(2400,t);f.frequency.exponentialRampToValueAtTime(320,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(f);f.connect(g);g.connect(this.sfxGain);o.start(t);o.stop(t+duration+.03);
  }
  play(name){
    if(this.settings.sfx<=0)return;
    switch(name){
      case'fire':this.tone(155,.055,'sawtooth',.105,-82,-.14);this.noise(.035,.07,2400,.1);break;
      case'quickdraw':for(let i=0;i<3;i++)setTimeout(()=>this.play('fire'),i*72);this.tone(520,.16,'triangle',.08,260);break;
      case'ifrit':this.noise(.15,.10,1550);this.sweep(420,90,.20,.095);this.tone(170,.15,'triangle',.055,120);break;
      case'hit':this.noise(.055,.085,1650);this.tone(92,.075,'triangle',.055,-28);break;
      case'dagger':this.sweep(900,260,.09,.07,'triangle');this.noise(.04,.045,2600);break;
      case'dodge':this.noise(.17,.065,850,-.28);this.sweep(180,720,.20,.09,'sine');break;
      case'dash':this.noise(.22,.12,950);this.sweep(520,105,.24,.12);this.tone(92,.2,'triangle',.075,-26);break;
      case'perfect':this.tone(880,.17,'triangle',.16,520);this.tone(440,.25,'sine',.12,240);this.tone(1320,.10,'sine',.065,-250,.35);break;
      case'level':[392,523,659,784].forEach((n,i)=>setTimeout(()=>this.tone(n,.23,'sine',.105,70),i*75));break;
      case'curse':this.sweep(220,48,.58,.14,'sawtooth');this.noise(.24,.08,620);break;
      case'lightning':this.noise(.18,.16,2900);this.sweep(900,80,.16,.12,'square');this.tone(110,.18,'square',.08,-75);break;
      case'ice':this.tone(1050,.25,'sine',.08,-540);this.tone(1480,.15,'triangle',.045,-430,.3);break;
      case'boreas':this.noise(.28,.08,1800);this.tone(720,.38,'sine',.09,-480);break;
      case'gaia':this.tone(78,.28,'triangle',.14,-24);this.noise(.12,.09,550);break;
      case'shield':this.tone(220,.18,'triangle',.14,-90);this.noise(.09,.07,900);this.tone(440,.1,'sine',.05,120);break;
      case'explode':this.noise(.34,.20,570);this.sweep(130,38,.28,.16);break;
      case'smoke':this.noise(.32,.13,520);this.sweep(340,80,.42,.07,'sine');break;
      case'turret':this.tone(390,.08,'square',.08,-210);this.tone(780,.12,'triangle',.055,210,.2);break;
      case'heal':this.tone(523,.28,'sine',.085,170);this.tone(784,.33,'sine',.07,240,.25);break;
      case'soul':this.tone(196,.35,'triangle',.12,-40);this.tone(784,.28,'sine',.07,-220);this.noise(.17,.07,1400);break;
      case'execution':this.noise(.12,.15,1100);this.sweep(680,42,.34,.18);this.tone(52,.4,'sawtooth',.09,-20);break;
      case'overclock':this.tone(180,.18,'square',.07,420);this.tone(540,.18,'triangle',.07,-120,.3);this.noise(.12,.04,3000);break;
      case'boss':this.tone(52,.9,'sawtooth',.14,-26);this.noise(.5,.12,380);this.tone(78,.7,'triangle',.095,-18,.3);break;
      case'coin':this.tone(980,.08,'sine',.10,-220);this.tone(1480,.12,'sine',.06,-310,.18);break;
      case'error':this.tone(130,.16,'square',.095,-35);break;
      case'victory':[392,494,587,784].forEach((n,i)=>setTimeout(()=>this.tone(n,.42,'sine',.12,80),i*140));break;
      case'reaper':this.tone(38,1.1,'sawtooth',.16,-16);this.noise(.45,.14,260);this.tone(77,.7,'triangle',.11,-35,.3);break;
      default:this.tone(330,.08,'sine',.05,40);
    }
  }
  _musicNote(freq,duration=.9,volume=.035,type='sine',when=null,pan=0){
    if(!this.ctx||!this.musicGain||this.settings.music<=0)return;
    const t=when??this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain(),f=this.ctx.createBiquadFilter(),p=this.ctx.createStereoPanner?.();
    o.type=type;o.frequency.setValueAtTime(freq,t);f.type='lowpass';f.frequency.setValueAtTime(type==='triangle'?950:1500,t);f.Q.value=.6;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.12);g.gain.setTargetAtTime(.0001,t+duration*.55,.24);
    o.connect(f);f.connect(g);if(p){p.pan.value=pan;g.connect(p);p.connect(this.musicGain);}else g.connect(this.musicGain);
    o.onended=()=>{this.musicNodes=this.musicNodes.filter(node=>node!==o);};o.start(t);o.stop(t+duration+.55);this.musicNodes.push(o);
  }
  _ambientBed(){
    if(!this.ctx||this.ambientNodes.length)return;
    const t=this.ctx.currentTime;
    for(const [freq,vol,detune] of [[43.65,.018,-3],[65.41,.012,3],[87.31,.007,0]]){
      const o=this.ctx.createOscillator(),g=this.ctx.createGain(),lp=this.ctx.createBiquadFilter();o.type='sine';o.frequency.value=freq;o.detune.value=detune;lp.type='lowpass';lp.frequency.value=360;g.gain.value=.0001;g.gain.setTargetAtTime(vol,t+0.5,.7);o.connect(lp);lp.connect(g);g.connect(this.musicGain);o.start();this.ambientNodes.push(o,g,lp);
    }
    const lfo=this.ctx.createOscillator(),lg=this.ctx.createGain();lfo.frequency.value=.075;lg.gain.value=14;lfo.connect(lg);lg.connect(this.ambientNodes[2].frequency);lfo.start();this.ambientNodes.push(lfo,lg);
  }
  _musicTick(){
    if(!this.ctx||this.ctx.state!=='running')return;
    const progressions={1:[55,65.41,82.41,98],2:[49,58.27,73.42,87.31],3:[46.25,55,69.3,82.41],4:[43.65,51.91,65.41,77.78],5:[41.2,49,61.74,73.42],6:[38.89,46.25,58.27,69.3],reaper:[36.71,43.65,55,65.41]};
    const chord=progressions[this.reaperMood?'reaper':this.musicStage]||progressions[1],step=this.musicStep++%8,t=this.ctx.currentTime+.02;
    if(step%4===0)this._musicNote(chord[0],1.8,.028,'triangle',t,-.1);
    const melody=[chord[0]*4,chord[1]*4,chord[2]*4,chord[1]*4,chord[3]*4,chord[2]*4,chord[1]*4,chord[2]*4][step];
    this._musicNote(Math.max(110,melody),.68,this.reaperMood?.030:.018,'sine',t+(step%2)*.08,step%2?.22:-.22);
    if(step===0||step===4){this._musicNote(chord[1]*2,.85,.012,'triangle',t+.18,.3);}
    if(this.reaperMood&&step%2===0){this._musicNote(chord[0]*.5,.85,.025,'sawtooth',t,-.25);}
    if(step===7){const bell=chord[2]*4;this._musicNote(bell,.95,.015,'sine',t+.1,.45);}
  }
  setPhase(stage=1,reaper=false){
    const key=reaper?'reaper':String(stage);if(key===this.musicPhaseKey)return;
    this.musicPhaseKey=key;this.musicStage=stage;this.reaperMood=reaper;
    if(this.musicTimer){this.stopMusic();this.startMusic();}
  }
  startMusic(){
    this.unlock();if(!this.ctx||this.musicTimer||this.settings.music<=0)return;
    this.ctx.resume?.().catch?.(()=>{});this._ambientBed();this.musicStep=0;this._musicTick();
    this.musicTimer=setInterval(()=>this._musicTick(),this.reaperMood?1250:1680);
  }
  stopMusic(){
    if(this.musicTimer){clearInterval(this.musicTimer);this.musicTimer=null;}
    const now=this.ctx?.currentTime||0;
    for(const node of [...this.musicNodes,...this.ambientNodes]){try{if(node.stop)node.stop(now+.04);}catch{}}
    this.musicNodes=[];this.ambientNodes=[];
  }
}
