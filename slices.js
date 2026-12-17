// Geometry in fruit-local coordinates. Each piece keeps its own outline and
// texture, so a later stroke can cut through both peel and earlier cut faces.
const slices = (() => {
  const TAU=Math.PI*2;
  const atlas = [
    [24,5,392,404,222,221,181], [427,0,391,409,620,228,177],
    [834,2,395,406,1030,229,178], [20,424,390,395,219,623,181],
    [427,412,387,406,620,637,175], [842,423,376,392,1026,625,175],
    [33,822,374,424,216,1059,170], [416,827,409,401,619,1040,195],
    [841,797,379,456,1027,1071,175],
    [15,0,480,486,259,269,199], [520,4,475,482,755,273,207],
    [1037,5,490,480,1281,270,208], [15,500,478,519,245,782,199],
    [516,486,480,538,751,759,203], [1036,494,481,530,1260,790,210]
  ];
  const skins=[],faces=[],shapes=[];
  function surface(width=288){
    const c=document.createElement('canvas');
    c.width=c.height=width;
    return c.getContext('2d');
  }
  function oval(g,x,y,w,h,color,angle=0) {
    g.beginPath();g.ellipse(x,y,w,h,angle,0,TAU);g.fillStyle=color;g.fill();
  }
  function flesh(k){
    const g=surface(224);
    g.translate(112,112);g.scale(110,110);
    const [rim,pith,core,edge]=[
      ['#155403','#e7ffab','#ff6661','#e40436'],['#ff8500','#fffcc6','#ffdb27','#ff7800'],
      ['#ce1036','#fff49a','#ffffe0','#ffd57e'],['#7c3d09','#def35e','#eaff81','#7fc200'],
      ['#601262','#fd6465','#ffdc5e','#f76950'],['#f5ba08','#ffffcc','#fff782','#ffcf00'],
      ['#d50c2c','#ff6262','#ffe8a7','#fa0832'],null,null,
      ['#bb125f','#ff42ae','#ffffff','#ffdfe7'],['#dc3622','#ff8b38','#ff9641','#ffe473'],
      ['#1e206f','#a98aff','#c0f1f0','#9370ef'],['#127ddd','#a6faff','#fff','#31cfff'],
      ['#9f3c0c','#ff9e22','#ffff7d','#ffae14'],['#318414','#dcff87','#fdfd96','#9cde20'],
      ['#512519','#ce8c54','#fff','#fff5dc'],['#9b0622','#ffbec1','#fff3ba','#ffb9ab'],
      ['#351a86','#86ffff','#faffeb','#21ebce'],
      ['#b32316','#ffef76','#fff4ac','#ff5108'],['#047776','#bcffbb','#efffff','#14d1b3'],
      ['#5612ac','#f9aaff','#fff8ff','#b12fff']
    ][k];
    oval(g,0,0,1,1,rim);
    oval(g,0,0,.96,.96,pith);
    const grad=g.createRadialGradient(-.17,-.18,.06,0,0,.93);
    grad.addColorStop(0,core);grad.addColorStop(1,edge);
    const r=k===0?.85:.91;
    oval(g,0,0,r,r,grad);
    for(let i=0;i<260;i++){
      const a=Math.random()*TAU,d=Math.sqrt(Math.random())*(r-.04);
      oval(g,Math.cos(a)*d,Math.sin(a)*d,.01+Math.random()*.032,.009,i%3?'#ffffff30':'#ae29091c',a);
    }
    if([1,5,3,6,13,14].includes(k)){
      const citrus=k===1||k===5||k===14;
      const count=citrus?10:48;
      for(let i=0;i<count;i++){
        g.rotate(TAU/count);
        g.fillStyle=citrus?'#ffffd6':'#fffcae65';
        g.beginPath();g.moveTo(-.025,.04);g.lineTo(.025,.04);g.lineTo(.008,r);g.lineTo(-.008,r);g.fill();
        if(citrus) oval(g,.19,.76,.032,.105,'#ffffff95',-.34);
      }
      oval(g,0,0,k===3?.27:.115,k===6?.51:k===3?.33:.115,pith);
    }
    if(k===4||k===10) oval(g,0,0,.22,.35,'#9b410b');
    if(k===9)for(let i=0;i<78;i++){
      const a=i*2.4,d=Math.sqrt(i/78)*.85;
      oval(g,Math.cos(a)*d,Math.sin(a)*d,.021,.036,'#411538',a);
    }
    if([0,2,3,11,12].includes(k)){
      const n=k===0?13:k===3?32:5;
      for(let i=0;i<n;i++){
        g.rotate(TAU/n);
        const d=(k===0?.54:k===3?.41:.19)+Math.random()*.1;
        const w=k===3?.024:.048;
        oval(g,0,d,w,w*1.95,'#44181a',.26);
        oval(g,-w*.22,d-w*.53,w*.26,w*.58,'#ffecbb',.26);
      }
    }
    if(k===15){
      oval(g,0,0,.53,.53,'#bf906c');
      oval(g,0,.026,.495,.47,'#65372d');
      oval(g,0,.13,.43,.32,'#b4dae2');
      oval(g,-.08,.05,.27,.04,'white');
    }
    if(k===16)for(let sector=0;sector<6;sector++){
      g.rotate(TAU/6);
      for(let j=1;j<=4;j++)for(let i=0;i<j;i++){
        const x=(i-(j-1)/2)*.184,y=.18*j;
        oval(g,x,y,.095,.102,'#b30842');
        oval(g,x,y-.02,.081,.073,'#ff3153');
        oval(g,x-.025,y-.042,.036,.022,'#fff6b8');
      }
    }
    if(k===17)for(let i=0;i<22;i++){
      g.rotate(TAU/22);oval(g,0,.43,.035,.109,'#4653b5',.25);
    }
    g.strokeStyle='#ffffffbf';g.lineWidth=.035;
    g.beginPath();g.arc(0,0,.93,3.55,4.95);g.stroke();
    return g.canvas;
  }
  // Paint the rare fruits once for both the 2D and the WebGL renderer.
  function rareSkin(kind){
    const g=surface();
    g.translate(144,144);g.scale(100,100);
    const colors=[
      ['#ffe5ab','#b4642a','#461d12'],['#ffbc80','#ef1238','#7d002b'],['#8fffff','#694eff','#301273'],
      ['#fff883','#ff6404','#a40824'],['#b8ff85','#0de4b1','#006478'],['#ffbaff','#a537ff','#3e117d']
    ][kind-15];
    const light=g.createRadialGradient(-.36,-.46,.01,0,0,1.02);
    colors.forEach((c,i)=>light.addColorStop(i*.5,c));
    oval(g,0,0,1,1,light);
    g.save();g.clip();
    if(kind===15){
      for(let i=0;i<510;i++){
        const x=Math.random()*2-1,y=Math.random()*2-1;
        oval(g,x,y,.007,.04+Math.random()*.21,i%2?'#ffe29365':'#32141170',.4+x*y*.75);
      }
      for(const [x,y] of [[-.27,-.55],[.05,-.62],[-.045,-.32]]){
        oval(g,x,y,.128,.104,'#ecae63');oval(g,x,y-.03,.119,.1,'#371627');
      }
    }else if(kind===16){
      for(let i=0;i<280;i++)oval(g,Math.random()*2-1,Math.random()*2-1,.014,.017,'#ffdc7f65');
    }else if(kind===17){
      for(let i=-3;i<=3;i++){
        g.strokeStyle='#71faff';g.lineWidth=.054;g.beginPath();g.moveTo(0,-1);
        g.bezierCurveTo(i*.46,-.55,i*.46,.55,0,1);g.stroke();
      }
      for(let i=0;i<50;i++)oval(g,Math.random()*2-1,Math.random()*2-1,.021,.021,'#a8feff');
    }else{
      // A contrasting symbol stays legible at berry scale.
      for(let j=0;j<20;j++){
        g.rotate(TAU/20);
        oval(g,0,.81,.024,.069,'#fff9b769');
      }
      const emblem=new Path2D();
      if(kind===18){
        for(let i=0;i<16;i++){
          const a=i*TAU/16+.12,r=i%2?.34:.76;
          emblem.lineTo(r*Math.cos(a),r*Math.sin(a));
        }
        emblem.closePath();
      }else if(kind===19){
        for(const y of [-.22,.19]){
          emblem.moveTo(-.62,y+.17);emblem.lineTo(.64,y-.27);
          emblem.quadraticCurveTo(.45,y+.07,-.54,y+.42);emblem.closePath();
        }
      }else{
        emblem.moveTo(0,0);
        for(const d of [1,-1]){
          emblem.bezierCurveTo(d*.8,-1.05,d*.8,1.05,0,0);
        }
      }
      g.lineJoin='round';g.strokeStyle='#341043';g.lineWidth=kind===20?.32:.13;g.stroke(emblem);
      if(kind===20){
        g.lineWidth=.165;g.strokeStyle='white';g.stroke(emblem);
      }else{
        g.fillStyle=kind===18?'#fff885':'white';g.fill(emblem);
        if(kind===18)oval(g,0,0,.2,.2,'white');
      }
    }
    g.restore();
    if(kind>=18){
      oval(g,-.1,-.99,.052,.23,'#713628',-.54);
      oval(g,.19,-1.05,.34,.15,'#21750e',-.43);
      oval(g,.16,-1.09,.29,.098,'#9af62c',-.43);
    }
    if(kind===16){
      g.fillStyle='#ab112a';g.strokeStyle='#f97028';g.lineWidth=.04;
      g.beginPath();g.moveTo(-.18,-.89);
      for(let i=0;i<=6;i++)g.lineTo(-.36+.12*i,i%2?-1.08:-1.32);
      g.lineTo(.18,-.89);g.fill();g.stroke();
    }
    oval(g,-.49,-.41,.19,.072,'#ffffffaa',-.71);
    oval(g,-.3,-.59,.055,.04,'#fff');
    return g.canvas;
  }
  function init(sheet,extra){
    atlas.forEach(([x,y,w,h,cx,cy,r],k)=>{
      const g=surface();
      g.drawImage(k>=9?extra:sheet,x,y,w,h,144+(x-cx)*100/r,144+(y-cy)*100/r,w*100/r,h*100/r);
      skins.push(g.canvas);
      if(k!==7&&k!==8) faces[k]=flesh(k);
      shapes.push(Array.from({length:48},(_,i)=>{
        const a=i/48*TAU, y=Math.sin(a);
        return {x:Math.cos(a)*(k===6?1-.24*y:1),y:y*(k===6?1.09:1)};
      }));
    });
    for(let k=15;k<=20;k++){
      skins[k]=rareSkin(k);faces[k]=flesh(k);shapes[k]=shapes[0];
    }
  }
  function measure(poly){
    let twice=0,x=0,y=0;
    for(let i=0;i<poly.length;i++) {
      const a=poly[i], b=poly[(i+1)%poly.length], z=a.x*b.y-b.x*a.y;
      twice+=z;x+=(a.x+b.x)*z;y+=(a.y+b.y)*z;
    }
    return {area:twice/2,cx:x/(3*twice),cy:y/(3*twice)};
  }
  function local(f,p){
    const x=(p.x-f.x)/f.r,y=(p.y-f.y)/f.r;
    const c=Math.cos(f.angle),s=Math.sin(f.angle);
    return {x:x*c+y*s+f.cx,y:y*c-x*s+f.cy};
  }
  // Clip just this pointer sample against the convex silhouette. A pass starts
  // outside the peel and may take many samples to reach the opposite edge.
  function trace(f,from,to,pass){
    const a=pass?.tip||local(f,from),b=local(f,to);
    const dx=b.x-a.x,dy=b.y-a.y;
    let enter=-Infinity,exit=Infinity;
    for(let i=0;i<f.poly.length;i++){
      const p=f.poly[i],q=f.poly[(i+1)%f.poly.length];
      const ex=q.x-p.x,ey=q.y-p.y;
      const side=ex*(a.y-p.y)-ey*(a.x-p.x),delta=ex*dy-ey*dx;
      if(Math.abs(delta)<1e-10){
        if(side<0)return;
      }else if(delta>0)enter=Math.max(enter,-side/delta);
      else exit=Math.min(exit,-side/delta);
      if(enter>=exit||enter>1||exit<0)return;
    }
    const at=t=>({x:a.x+dx*t,y:a.y+dy*t});
    const t=Math.max(0,enter);
    if(!pass)pass={start:at(t),entered:enter>=-1e-6,
      x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
    pass.tip=at(Math.min(1,exit));
    pass.exited=exit<=1;
    return pass;
  }
  function split(f,a,b){
    const len=Math.hypot(b.x-a.x,b.y-a.y);
    if(len<.001) return;
    const u=(b.x-a.x)/len,v=(b.y-a.y)/len;
    const dist=p=>u*(p.y-a.y)-v*(p.x-a.x);
    const along=p=>u*(p.x-a.x)+v*(p.y-a.y);
    const halves=[[],[]],hits=[];
    for(let i=0;i<f.poly.length;i++){
      const p=f.poly[i],q=f.poly[(i+1)%f.poly.length];
      const d=dist(p),e=dist(q);
      halves[d>=0?0:1].push(p);
      if((d>=0)!==(e>=0)){
        const t=d/(d-e),point={x:p.x+t*(q.x-p.x),y:p.y+t*(q.y-p.y)};
        hits.push(point);halves[0].push(point);halves[1].push(point);
      }
    }
    if(hits.length!==2) return;
    const [start,end]=hits.map(along).sort((x,y)=>x-y);
    // A tangent only scores the peel. Tumble can change a shard's contour
    // slightly between samples, so allow a small tolerance on its entry.
    if(start<-.08||end>len+.001||(!f.depth&&end-start<1.2))return;
    const parts=halves.map(poly=>({poly,...measure(poly)}));
    // Even very large boss groups must remain defeatable on a small screen.
    const minArea=f.bossType?.058:Math.max(.058,64/(f.r*f.r));
    if(parts.some(p=>p.area<minArea))return;
    const mid=(end+start)/2;
    return {parts,x:a.x+u*mid,y:a.y+v*mid,w:(end-start)/2,angle:Math.atan2(v,u)};
  }
  // Cut on a real chord even when the edge of the blade, rather than its
  // centre, touches the peel. Require travel past both sides of the fruit.
  function sweep(f,from,to,reach){
    const a=local(f,from),b=local(f,to);
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len<1.2)return;
    const u=dx/len,v=dy/len;
    const start=-(a.x*u+a.y*v),offset=a.y*u-a.x*v;
    if(Math.abs(offset)>.8+reach/f.r)return;
    const edge=Math.sqrt(Math.max(.36,1-offset*offset));
    if(start<edge||len-start<edge)return;
    const d=Math.max(-.68,Math.min(.68,offset));
    return chord(f,-d*v,d*u,u,v);
  }
  function chord(f,x,y,u,v){
    return split(f,{x:x-u*3,y:y-v*3},{x:x+u*3,y:y+v*3});
  }
  function tear(f,pass){
    const a=pass.start,b=pass.tip;
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    return chord(f,0,0,Math.cos(angle),Math.sin(angle));
  }
  function drawNick(g,f){
    for(const mark of f.scars||[])if(mark!==f.nick)drawMark(g,f,mark);
    drawMark(g,f,f.nick);
  }
  function drawMark(g,f,{start,tip}){
    const dx=tip.x-start.x,dy=tip.y-start.y,len=Math.hypot(dx,dy);
    const w=Math.min(.13,len*.22);
    g.save();
    g.translate(f.x,f.y);g.rotate(f.angle);g.scale(f.r,f.r);
    g.translate(start.x-f.cx,start.y-f.cy);g.rotate(Math.atan2(dy,dx));
    // A dark lip, exposed flesh and a thin highlight along the lower edge.
    g.beginPath();g.moveTo(0,0);
    g.quadraticCurveTo(len*.42,-w,len,0);
    g.quadraticCurveTo(len*.36,w,0,0);
    g.lineWidth=.035;g.strokeStyle='#49091b';g.stroke();g.clip();
    g.drawImage(faces[f.kind],0,-len*.44,len,len);
    g.fillStyle='#650a24aa';g.fillRect(0,-w,len,w);
    g.strokeStyle='#fff5b9';g.lineWidth=.024;
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.36,w*.8,len,0);g.stroke();
    g.restore();
  }
  function paint(f,cut,part,side){
    const g=surface();
    g.translate(144,144);g.scale(100,100);
    g.save();
    g.translate(cut.x,cut.y);g.rotate(cut.angle);
    g.beginPath();g.rect(-4,0,8,side*4);g.clip();
    g.rotate(-cut.angle);g.translate(-cut.x,-cut.y);
    g.drawImage(f.skin,-1.44,-1.44,2.88,2.88);
    g.restore();
    // Inset the flesh into the new edge and clip it to this particular shard.
    g.beginPath();
    for(const p of part.poly) g.lineTo(p.x,p.y);
    g.closePath();g.clip();
    g.translate(cut.x,cut.y);g.rotate(cut.angle);g.scale(1,side);
    const w=cut.w, depth=Math.min(w*.71,part.area/(w*1.45));
    g.drawImage(faces[f.kind],-w,-depth*.15,2*w,depth*1.15);
    g.fillStyle='#fff9b4';g.fillRect(-w,0,2*w,.025);
    return g.canvas;
  }
  return {init,skins,faces,shapes,trace,split,chord,sweep,tear,drawNick,paint};
})();
