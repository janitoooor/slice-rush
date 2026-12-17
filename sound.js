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
  function voice(type, freq, end, len, volume, delay=0, attack=.003, q=.85) {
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
    node.connect(envelope).connect(bus);
    src.start(at,noise ? Math.random()*.16 : 0);
    src.stop(at+len+.01);
  }
  function mallet(f,amp=.13,delay=0) {
    voice('sine',f*1.01,f,.48,amp,delay);
    voice('triangle',f*2.01,f*2,.15,amp*.38,delay);
    voice('sine',f*4.02,f*4,.08,amp*.15,delay);
  }
  const scale = [1,1.125,1.25,1.5,1.667,2,2.25,2.5,3,3.33,4];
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
    swoop(speed) {
      if (!ctx || speed<420 || ctx.currentTime-lastWhoosh<.135) return;
      lastWhoosh=ctx.currentTime;
      const intensity=Math.min(speed/1800,1);
      voice('noise',1700+1600*intensity,310,.16,.045+.09*intensity,0,.024,1.35);
      voice('triangle',610,120,.13,.028*intensity,0,.018);
    },
    cut(kind,combo,small) {
      if(!enabled||!ctx||ctx.currentTime-lastPop<.041)return;
      lastPop=ctx.currentTime;
      const pitch=[.7,1.08,1.3,1.2,.95,1.4,1.6,1,1,.84,1.06,1.5,1.76,.72,1.32][kind]*(.95+Math.random()*.1);
      const amp=small?.43:1;
      voice('noise',3400,730,.1,.23*amp,0,.004,.68);
      voice('noise',1100*pitch,200,.21,.23*amp,.018,.01,.58);
      voice('sine',245*pitch,520*pitch,.108,.26*amp,0,.009);
      voice('sine',210*pitch,58,.14,.23*amp);
      for(let i=0;i<(small?1:3);i++){
        const f=(200+Math.random()*520)*pitch;
        voice('sine',f,f*(1.55+Math.random()),.04+Math.random()*.1,.11*amp,Math.random()*.115);
      }
      mallet(330*scale[Math.min(combo-1,7)],.12*amp,.025);
      if(combo%8===0) [659,784,988].forEach((n,i)=>mallet(n,.09,.08+i*.06));
    },
    music(chain,rush,double) {
      if(!enabled || !ctx) return;
      if(next<ctx.currentTime) next=ctx.currentTime+.01;
      if(next>ctx.currentTime+.095) return;
      const delay=next-ctx.currentTime, i=beat%16;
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
