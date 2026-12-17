// One persistent layer, independent of the number of cuts in a round.
const juice = (() => {
  const canvas=document.getElementById('juice'),ctx=canvas.getContext('2d');
  function resize(w,h){
    const copy=document.createElement('canvas');
    copy.width=canvas.width;copy.height=canvas.height;
    copy.getContext('2d').drawImage(canvas,0,0);
    const scale=Math.min(1.5,devicePixelRatio,Math.sqrt(3e6/(w*h)));
    canvas.width=w*scale;canvas.height=h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.drawImage(copy,0,0,w,h);
  }
  function clear(){ctx.clearRect(0,0,innerWidth+1,innerHeight+1)}
  function fade(){
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle='rgba(0,0,0,.135)';
    ctx.fillRect(0,0,innerWidth+1,innerHeight+1);
    ctx.restore();
  }
  // Amount, fine spray, viscosity. Indices match the sprite atlas.
  const profiles=[
    [1.18,.82,.22],[1.04,1,.28],[.81,.46,.54],[.96,.28,.84],
    [.95,.4,.76],[.91,1,.2],[1.04,.35,.82],null,null,
    [1.01,.36,.78],[.93,.41,.61],[1.15,.28,.91],
    [.93,.75,.35],[1.06,.77,.42],[.94,1,.24],
    [1.03,.82,.22],[1.1,.69,.58],[1.17,.77,.29],
    [1.15,.84,.21],[1,.65,.34],[1.08,.72,.28]
  ];
  function stain(x,y,f,cut,angle,speed,colors,explosive=false){
    const [base,bright]=colors;
    const [yieldFactor,mist,thickness]=profiles[f.kind];
    const [a,b]=cut.parts.map(part=>part.area);
    const balance=2*Math.sqrt(a*b)/(a+b);
    const size=Math.sqrt((a+b)/Math.PI);
    const energy=clamp(speed/(unit*33),.05,1);
    const wet=(explosive?1.38:1)*yieldFactor*(.37+.63*balance)*Math.pow(.82,f.depth);
    const r=Math.max(2,f.r*Math.sqrt(cut.w*size)*wet);
    const scale=clamp(r/unit,.12,1.8);
    const reach=1+energy*(1.12-.54*thickness);
    const breadth=(.63+.32*thickness)*(.98-.3*energy);
    const bias=(a-b)/(a+b);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r,r);
    ctx.translate(.28*energy,.16*bias);
    const tint=ctx.createRadialGradient(.1,.2,.08,0,0,1.35);
    tint.addColorStop(0,base+'d0');tint.addColorStop(.6,base+'ac');tint.addColorStop(1,base+'70');
    ctx.fillStyle=tint;
    // The main pool follows the blade. Thick pulp stays close to the impact.
    ctx.save();ctx.scale(reach*rand(.88,1.12),breadth*rand(.92,1.15));
    const lobes=Math.floor(rand(6,11)+5*mist), points=[];
    for(let i=0;i<lobes;i++){
      const a=(i+rand(-.28,.28))*Math.PI*2/lobes;
      const d=rand(.41,.78), extension=Math.random()<.25+.36*mist?rand(.32,1.3):rand(.03,.24);
      const w=rand(.04,.13)+.09*thickness;
      for(const [delta,radius] of [[-w,d],[0,d+extension],[w,d*rand(.75,1.11)]]){
        points.push({x:Math.cos(a+delta)*radius,y:Math.sin(a+delta)*radius});
      }
    }
    ctx.beginPath();
    for(let i=0;i<=points.length;i++){
      const p=points[i%points.length],q=points[(i+1)%points.length];
      if(!i)ctx.moveTo((p.x+q.x)/2,(p.y+q.y)/2);
      else ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2);
    }
    ctx.closePath();ctx.fill();ctx.restore();
    // Fast strokes eject narrow trails on the exit side of the cut.
    if(energy>.35){
      const count=Math.ceil(energy*(1+mist*3));
      ctx.fillStyle=base;ctx.globalAlpha=.52;
      for(let j=0;j<count;j++){
        const len=rand(1,1.85)*reach,dy=rand(-.57,.57),w=rand(.015,.05);
        ctx.beginPath();ctx.moveTo(.12,dy*.36-w);
        ctx.quadraticCurveTo(len*.55,dy*.4,len,dy);
        ctx.quadraticCurveTo(len*.55,dy*.38+w,.12,dy*.36+w*2);ctx.fill();
        ctx.beginPath();ctx.ellipse(len,dy,w*1.65,w,0,0,Math.PI*2);ctx.fill();
      }
    }
    const count=Math.round(6+(12+24*mist)*scale*(.78+energy*.4));
    for(let i=0;i<count;i++){
      const a=rand(0,Math.PI*2),d=rand(.68,1.6+mist*.74),sz=rand(.016,.14-.067*mist);
      const px=reach*d*Math.cos(a)*(Math.cos(a)>0?1.1:.7),py=breadth*d*Math.sin(a);
      const tilt=Math.atan2(py,px);
      ctx.fillStyle=base;ctx.globalAlpha=rand(.45,.86);ctx.beginPath();
      ctx.ellipse(px,py,sz*(1+energy*1.6),sz,tilt,0,Math.PI*2);ctx.fill();
      if(sz>.055){
        ctx.fillStyle=bright;ctx.globalAlpha=.48;ctx.beginPath();
        ctx.ellipse(px,py-sz*.5,sz*.55,sz*.22,tilt,0,Math.PI*2);ctx.fill();
      }
    }
    if([0,3,9].includes(f.kind)){
      const radius=f.kind===0?.054:.029;
      ctx.globalAlpha=.74;ctx.fillStyle='#280c17';
      for(let i=0;i<scale*rand(2,7);i++){
        ctx.beginPath();ctx.ellipse(rand(-.55,1.2),rand(-.51,.51),radius,radius*.53,rand(-2,2),0,Math.PI*2);ctx.fill();
      }
    }
    ctx.rotate(-angle);ctx.fillStyle=base;ctx.globalAlpha=.57;
    const drips=Math.floor(rand(.5,2.4)*scale*(1.37-thickness));
    for(let i=0;i<drips;i++){
      const dx=rand(-.3,.3),dy=rand(.53,1.48)*(1.2-thickness*.5),w=rand(.012,.032)+.025*thickness;
      ctx.beginPath();ctx.moveTo(dx-w*2,.1);
      ctx.bezierCurveTo(dx+w*.3,.47,dx-w,dy,dx-w,dy);
      ctx.arc(dx,dy,w,Math.PI,0,true);
      ctx.quadraticCurveTo(dx+w*.25,.55,dx+w*2,.1);ctx.fill();
    }
    ctx.restore();
    return Math.round(7+scale*(17+mist*13+energy*6));
  }
  return {resize,clear,fade,stain};
})();
