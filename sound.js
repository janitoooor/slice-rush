// Short synthesized transients and a looping, lightly syncopated backing track.
const sound = (() => {
  let ctx, bus, buffer, enabled = true, next = 0, beat = 0, lastWhoosh = 0, energy = 0, lastPop=-1;
  function unlock() {
    if (!enabled) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx = new Context();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.ratio.value = 6;
      bus = ctx.createGain();
      bus.gain.value = .72;
      bus.connect(limiter).connect(ctx.destination);
      buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i=0; i<data.length; ++i) data[i] = Math.random()*2-1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(()=>{});
  }
  function toggle(on) {
    enabled = on;
    if (bus) bus.gain.setTargetAtTime(on ? .72 : 0, ctx.currentTime, .01);
  }
  function voice(type, freq, end, len, volume, delay=0, attack=.003, q=.85, output=bus) {
    if (!ctx || !enabled) return;
    const at = ctx.currentTime + delay, noise = type==='noise';
    const src = noise ? ctx.createBufferSource() : ctx.createOscillator();
    let node = src;
    if (noise) {
      src.buffer = buffer;
      node = ctx.createBiquadFilter();
      node.type='bandpass';
      node.Q.value=q;
      src.connect(node);
    } else src.type=type;
    node.frequency.setValueAtTime(freq,at);
    node.frequency.exponentialRampToValueAtTime(end,at+len);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(.0001,at);
    envelope.gain.linearRampToValueAtTime(volume,at+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001,at+len);
    node.connect(envelope).connect(output);
    src.start(at,noise ? Math.random()*.16 : 0);
    src.stop(at+len+.01);
  }
  function mallet(f,amp=.13,delay=0) {
    voice('sine',f*1.01,f,.48,amp,delay);
    voice('triangle',f*2.01,f*2,.15,amp*.38,delay);
    voice('sine',f*4.02,f*4,.08,amp*.15,delay);
  }
  const scale = [1,1.125,1.25,1.5,1.667,2,2.25,2.5,3,3.33,4];
  // Cache a few short, irregular crackle textures instead of scheduling
  // individual audio nodes for every grain of pulp or tooth of a blade.
  const textures=[];
  function crackle(knife){
    if(textures[knife])return textures[knife];
    const rate=ctx.sampleRate;
    const clip=ctx.createBuffer(1,Math.ceil(rate*.32),rate);
    const data=clip.getChannelData(0);
    const teeth=knife===3;
    for(let i=0;i<64;i++){
      const t=teeth?(i%6)*.035+Math.random()*.018:Math.random()**1.55*.215;
      const at=Math.floor(rate*t);
      const len=Math.floor(rate*(.007+.024*Math.random()));
      const freq=(.5+Math.random())*[1250,2200,640,1650][knife];
      const level=(1-t*3.4)*(.04+.09*Math.random());
      let phase=0,noise=0;
      for(let j=0;j<len;j++){
        const u=j/len;
        noise=noise*.64+.36*(Math.random()*2-1);
        phase+=2*Math.PI*freq*(1+u*.82)/rate;
        data[at+j]+=level*Math.min(1,u*7)*(1-u)**2*(Math.sin(phase)+noise*1.7);
      }
    }
    textures[knife]=clip;
    return clip;
  }
  // One stereo position per cut. All the tiny transients share it.
  function texture(kind,knife,pan,amp,pitch,power){
    const out=ctx.createStereoPanner?.()||bus;
    if(out!==bus){out.pan.value=pan*.68;out.connect(bus)}
    const wet=[0,1,5,9,13,14,17].includes(kind);
    const crisp=[2,10,12,15,16].includes(kind);
    const level=amp*(.76+.24*power);
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=crackle(knife);
    src.playbackRate.value=.68+.25*pitch+.1*Math.random();
    gain.gain.value=level*[.52,.72,.95,1.22][knife]*(crisp?1.18:1);
    src.connect(gain).connect(out);src.start(ctx.currentTime+.02);
    const pop=(f,delay,vol)=>voice('sine',f,f*1.83,.083,level*vol,delay,.005,1,out);
    const grain=(f,d,len,v)=>voice('noise',f,f*.38,len,level*v,d,.004,1.1,out);
    if(wet){
      pop(340*pitch,.061,.112);pop(530*pitch,.105,.086);pop(830*pitch,.157,.058);
    }else if(crisp){
      grain(3700,.009,.046,.2);grain(2460,.033,.071,.15);grain(1660,.082,.08,.105);
    }else{
      grain(780,.018,.18,.26);pop(197,.073,.12);
    }
    if(knife===1){
      pop(880,.064,.16);pop(1320,.157,.115);
    }else if(knife===2){
      voice('sine',165,46,.29,level*.49,0,.005,1,out);
      grain(620,.022,.17,.42);
    }else if(knife===3){
      for(let i=0;i<5;i++)grain(3400-i*340,.012+i*.038,.072,.46-i*.04);
    }
  }
  // The opening phrase leads into a repeating battle theme. Each step is
  // scheduled by the frame loop so pausing also stops the arrangement.
  const themes={
    king:{step:.172,root:98,lead:'sawtooth',intro:[0,7,12,16,19,null,19,24],
      riff:[12,null,16,19,14,12,7,null,12,16,19,24,23,19,16,14],bass:[0,5,7,2]},
    frost:{step:.138,root:147,lead:'bell',intro:[31,26,22,19,15,12,7,3],
      riff:[12,19,27,19,24,19,26,19,10,17,26,17,22,17,24,17],bass:[0,3,-2,-5]},
    pirate:{step:.156,root:110,lead:'triangle',intro:[7,7,7,12,null,15,17,19],
      riff:[12,15,19,19,17,15,10,14,17,17,15,14],bass:[0,0,-2,-2],meter:3},
    ninja:{step:.115,root:123.47,lead:'square',intro:[24,null,19,17,null,12,13,12],
      riff:[12,null,13,12,null,19,null,17,12,13,null,7,8,null,7,null],bass:[0,-4,0,1]}
  };
  function battle(theme,step,delay){
    const {lead,root,step:len,riff,intro,bass,meter=4}=theme;
    const i=step-intro.length,n=i<0?intro[step]:riff[i%riff.length];
    const tone=key=>root*2**(key/12);
    if(n!==null){
      const f=tone(n);
      if(lead==='bell')mallet(f,.115,delay);
      else{
        const amp=lead==='triangle'?.16:.062;
        voice(lead,f*1.012,f,len*1.55,amp,delay,.012);
        voice('sine',f/2,f/2,len*1.6,.09,delay);
      }
    }
    if(i%meter===0){
      const low=tone(i<0?0:bass[Math.floor(i/meter)%bass.length])/2;
      voice('sine',155,42,.22,.33,delay);
      voice('triangle',low,low,len*2.9,.18,delay,.01);
    }else if(i>0)voice('noise',i%2?7000:2100,630,.09,i%2?.035:.09,delay);
    return len;
  }
  return {unlock,toggle,
    click(){voice('sine',455,870,.12,.19);mallet(1046,.08,.04)},
    start(){[392,523,659,784].forEach((n,i)=>mallet(n,.17,i*.065));beat=0;next=0;energy=0},
    power(kind){
      if(kind===12){
        voice('noise',8100,900,.65,.16,0,.06);
        [1568,1319,1175,784].forEach((f,i)=>mallet(f,.15,i*.075));
      }else if(kind===13){
        voice('noise',220,3800,.52,.33,0,.14);
        [262,330,392,523,659,784,1046].forEach((f,i)=>mallet(f,.18,i*.045));
      }else [1046,1568,1046,2093].forEach((f,i)=>mallet(f,.13,i*.085));
    },
    over(){[523,392,330,262].forEach((n,i)=>mallet(n,.21,i*.13))},
    star(){[523,659,784,1046,1318,1568].forEach((n,i)=>mallet(n,.18,i*.058))},
    miss(){voice('triangle',270,80,.36,.19);voice('sine',170,60,.35,.25,.07)},
    boom(){voice('noise',1400,65,.82,.95,0,.005,.35);voice('sine',185,32,.65,.7);voice('triangle',68,35,.6,.34,.05)},
    toss(){voice('sine',180+Math.random()*40,570,.24,.085,0,.035);voice('noise',420,1200,.25,.09,0,.055)},
    swoop(speed,knife=0) {
      if (!enabled || !ctx || speed<420 || ctx.currentTime-lastWhoosh<.135) return;
      lastWhoosh=ctx.currentTime;
      const intensity=Math.min(speed/1800,1);
      voice('noise',(1700+1600*intensity)*[1,1.25,.58,.82][knife],310,.16,.045+.09*intensity,0,.024,1.35);
      voice('triangle',610,120,.13,.028*intensity,0,.018);
    },
    cut(kind,combo,small,knife=0,pan=0,power=1) {
      if(!enabled||!ctx||ctx.currentTime-lastPop<.041)return;
      lastPop=ctx.currentTime;
      const pitch=[.7,1.08,1.3,1.2,.95,1.4,1.6,1,1,.84,1.06,1.5,1.76,.72,1.32,.81,1.17,.73,.96,1.45,1.23][kind]*(.95+Math.random()*.1)*[1,1.14,.72,.92][knife];
      const amp=small?.43:1;
      texture(kind,knife,pan,amp,pitch,power);
      voice('noise',3400,730,.1,.23*amp,0,.004,.68);
      voice('noise',1100*pitch,200,.21,.23*amp,.018,.01,.58);
      voice('sine',245*pitch,520*pitch,.108,[.26,.17,.14,.12][knife]*amp,0,.009);
      voice('sine',210*pitch,58,.14,.23*amp);
      for(let i=0;i<(small?1:3);i++){
        const f=(200+Math.random()*520)*pitch;
        voice('sine',f,f*(1.55+Math.random()),.04+Math.random()*.1,.11*amp,Math.random()*.115);
      }
      mallet(330*scale[Math.min(combo-1,7)],.095*amp,.025);
      if(combo%8===0) [659,784,988].forEach((n,i)=>mallet(n,.09,.08+i*.06));
    },
    enterBoss(){beat=0;next=0;energy=0},
    splat(){
      voice('noise',1400,130,.26,.38,0,.004,.52);
      voice('sine',235,54,.18,.28);
      for(let i=0;i<5;i++)voice('triangle',420+i*97,114+i*43,.12,.064,.023*i);
    },
    impact(){
      voice('sine',166,35,.54,.48);
      voice('noise',900,74,.38,.32);
    },
    music(chain,rush,double,bossId) {
      if(!enabled || !ctx) return;
      if(next<ctx.currentTime) next=ctx.currentTime+.01;
      if(next>ctx.currentTime+.095) return;
      const delay=next-ctx.currentTime, i=beat%16;
      if(bossId){
        next+=battle(themes[bossId],beat++,delay);
        return;
      }
      // Move toward the new tempo on the beat. Let the instruments fall
      // away gradually after a combo breaks instead of restarting the loop.
      const target=Math.min(1,chain/20+(rush?.16:0)+(double?.09:0));
      energy+=(target-energy)*(target>energy?.43:.073);
      const bar=Math.floor(beat/16)%4;
      const root=[130.81,98,110,87.31][bar];
      const chord=[1,bar===2?1.1892:1.2599,1.4983,2];
      if(i%4===0) voice('sine',148,45,.28,.16+energy*.14,delay);
      if(i%4===2) voice('noise',7400,4700,.1,.049,delay);
      if(i===4||i===12) voice('noise',1650,560,.17,.08+energy*.1,delay);
      if([0,3,6,10,12].includes(i)) {
        const bass=root*(i===10?1.4983:1);
        voice('triangle',bass*.5,bass*.5,.34,.105+energy*.09,delay,.01);
        voice('sine',bass,bass,.2,.08,delay);
      }
      if([2,5,11,14].includes(i)) mallet(root*chord[[0,2,1,3][Math.floor(i/4)]]*2,.066,delay);
      if(energy>.15&&i%2===1)voice('noise',8600,4800,.065,.044*energy,delay+.012);
      if(energy>.29&&[2,6,10,14].includes(i)){
        for(const n of chord)voice('triangle',root*n*2,root*n*2,.19,.037*energy,delay,.01);
      }
      if(energy>.48&&i%2===0){
        const note=root*chord[[0,2,1,2,3,1,2,1][i/2]]*4;
        voice('sine',note,note,.26,.07*energy,delay);
        voice('triangle',note*.501,note*.5,.18,.042,delay);
      }
      if(energy>.74&&[3,7,9,13,15].includes(i)) mallet(root*chord[i%3]*4,.057,delay);
      next+=15/(94+32*energy);beat++;
    }
  };
})();
