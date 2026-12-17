// The same fruit geometry and flesh are used for the last, lethal swipe.
const bosses=(()=>{
  const roster=[
    {id:'king',fruit:[2,6,10],kind:0,name:'Арбузный король',color:'#ffcd37',hint:'Лови короля между рывками'},
    {id:'frost',fruit:[11,4,5],kind:12,name:'Ледяная груша',color:'#82faff'},
    {id:'pirate',fruit:[1,3,5],kind:15,name:'Кокос-пират',color:'#ff8635',hint:'Режь кокос, обходи бомбу'},
    {id:'ninja',fruit:[9,4,6],kind:16,name:'Гранат-ниндзя',color:'#ff5499',hint:'После удара ищи его в дыму'}
  ];
  const forWave=wave=>roster[(wave/3-1)%roster.length];
  function create(wave){
    const type=forWave(wave),max=Math.min(10,3+wave/3);
    const f=trajectory(type.kind,unit*1.68,width/2,width/2,height*.5,1,0,false,0);
    Object.assign(f,{bossType:type,intro:1.4,age:0,angle:0,spin:0,hp:max,max,attack:8,hurt:0,smoke:0,vertical:false,bag:[],side:0,nextToss:0});
    move(f,0);
    return f;
  }
  // Alternate side lanes and deal a complete set before repeating a fruit.
  function toss(f){
    if(!f.bag.length)f.bag=f.bossType.fruit.slice();
    const kind=f.bag.splice(Math.floor(Math.random()*f.bag.length),1)[0];
    const r=fruitRadius(kind);
    const edge=Math.max(r+unit*.25,width*rand(.09,.15));
    const inward=rand(.03,.07)*width;
    const x=f.side?width-edge:edge;
    const end=x+(f.side?-inward:inward);
    const speed=rand(.80,.95)*100/run.stats.flight;
    bodies.push(trajectory(kind,r,x,end,rand(.26,.41)*height,speed,0,true,0));
    f.side=1-f.side;
    f.nextToss=f.age+rand(1.05,1.26);
    sound.toss();
  }
  function hint(f){
    return f.bossType.hint||(f.vertical?'Режь вертикально':'Режь горизонтально');
  }
  function move(f,dt){
    f.age+=dt;
    f.hurt=Math.max(0,f.hurt-dt);
    f.smoke=Math.max(0,f.smoke-dt);
    const t=f.age,id=f.bossType.id;
    let x=.5,y=.52+Math.sin(t*2.7)*.055;
    if(id==='king'){
      x+=.24*Math.tanh(5*Math.sin(t*2));
      f.angle=.11*Math.cos(t*2);
    }else if(id==='ninja'){
      const step=f.max-f.hp;
      x+=[0,-.24,.23,-.15,.22][step%5];
      y+=[0,.09,-.07,-.09,.08][step%5];
    }else if(id==='pirate'){
      const a=t*2.1,d=f.r*1.65;
      if(f.bomb){
        f.bomb.x=x*width+Math.cos(a)*d;
        f.bomb.y=y*height+Math.sin(a)*d;
      }
    }else x+=.15*Math.sin(t*1.6);
    f.x=x*width;f.y=y*height;
  }
  function hit(f,angle){
    if(f.hurt||f.smoke)return false;
    if(f.bossType.id==='frost'){
      const alignment=f.vertical?Math.sin(angle):Math.cos(angle);
      if(Math.abs(alignment)<.82){
        label(f.x,f.y-f.r,'ЩИТ!',f.bossType.color);
        sound.click();return false;
      }
      f.vertical=!f.vertical;
    }
    f.hp--;
    f.hurt=.29;
    if(f.hp&&f.bossType.id==='ninja')f.smoke=.78;
    return true;
  }

  // Draw costume details in a 200-unit frame, centred on the rotating peel.
  function costume(g,f){
    const id=f.bossType.id,dark='#250f36',gold='#ffd53a';
    function gloss(light,mid,shadow){
      const grad=g.createLinearGradient(-84,-10,86,20);
      for(const [t,color] of [[0,mid],[.25,light],[.4,mid],[.84,shadow],[1,mid]])grad.addColorStop(t,color);
      return grad;
    }
    const metal=gloss('#fffcbc','#ffbb1a','#b54a04');
    const shape=(d,fill,w=4,line=dark)=>{
      const p=new Path2D(d);
      g.fillStyle=fill===gold?metal:fill;g.fill(p);
      if(w){g.lineWidth=w;g.strokeStyle=line;g.stroke(p)}
    };
    const oval=(x,y,w,h,fill,line=0)=>{
      g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=fill;g.fill();
      if(line){g.lineWidth=line;g.strokeStyle=dark;g.stroke()}
    };
    g.lineJoin='round';g.lineCap='round';
    if(id==='king'){
      shape('M-65 -74 L-86 -136 L-40 -107 L0 -158 L40 -107 L86 -136 L65 -74 Q0 -94 -65 -74Z','#ff9318',6);
      shape('M-61 -83 L-76 -122 L-39 -98 L0 -150 L39 -98 L76 -122 L61 -83 Q0 -100 -61 -83Z',gold,0);
      shape('M-68 -83 Q0 -104 68 -83 L66 -65 Q0 -84 -66 -65Z',gold);
      for(const [x,y] of [[-86,-136],[0,-158],[86,-136]])oval(x,y,9,9,'#ffec72',4);
      shape('M0 -125 L15 -106 L0 -89 L-15 -106Z','#ff2056');
      shape('M-8 -107 L0 -119 L-2 -106Z','white',0);
    }else if(id==='pirate'){
      shape('M65 -38 Q133 -80 150 -40 L124 -34 L135 -17 Q98 -35 71 -16Z','#d62843');
      shape('M-98 -23 Q-79 -110 5 -103 Q78 -100 99 -17 Q15 -53 -98 -23Z',gloss('#ff6d68','#ec2043','#730a36'),6);
      shape('M-86 -46 Q-41 -118 45 -85 Q-24 -96 -86 -46Z','#ff8963',0);
      shape('M-96 -29 L-91 -48 L91 27 L83 45Z',dark,2);
      oval(25,-70,18,14,'white',3);oval(25,-58,10,7,'white');
      for(const x of [18,32])oval(x,-70,4,5,dark);
    }else if(id==='ninja'){
      shape('M-78 -29 Q-135 7 -164 -42 Q-138 -29 -112 -64 L-122 -39 Q-93 -44 -78 -53Z','#ff2748');
      shape('M-97 -34 Q0 -63 97 -34 L96 37 Q0 163 -96 37Z',gloss('#574477','#30204c','#130f2e'),5);
      shape('M-94 -24 Q0 -49 94 -24 L83 13 Q0 0 -83 13Z','#ff425c',0);
      shape('M-72 38 Q-10 15 73 36 L-22 47 L45 54 L-19 63Z','#544481',0);
      shape('M-19 -58 L19 -58 L26 -28 L-26 -28Z','#9edffb');
      shape('M-11 -37 L0 -52 L11 -37Z',dark,0);
    }else{
      for(let i=-2;i<=2;i++){
        g.save();g.rotate(i*.58);
        shape('M-16 -75 L-21 -107 L0 -143 L21 -107 L16 -75Z',gloss('#f6ffff','#51dfff','#4171df'),4,'#173677');
        shape('M-16 -107 L0 -137 L0 -89Z','#edffff',0);
        g.restore();
      }
    }
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      if(id==='pirate'&&side===1){
        shape('M10 -19 L71 -10 Q69 41 36 32 Q6 27 10 -19Z','#241737');
        shape('M21 -11 L55 -6 L25 -3Z','#665889',0);
      }else{
        const squint=f.hurt>.14;
        shape(squint?'M13 0 L57 -9 L22 9Z':'M10 -3 Q39 -14 66 -21 Q62 19 34 19 Q17 17 10 -3Z','#fffbea',5);
        if(!squint){
          oval(32,3,10,12,dark);oval(35,0,3.8,4,'white');
        }
        shape('M8 -2 Q25 -24 74 -24 L58 -17 L15 4Z',dark,2);
      }
      if(id==='king'){
        shape('M0 39 C31 5 45 63 81 25 Q63 81 0 52Z',gloss('#97473c','#572238','#230f29'),5);
        shape('M9 39 Q21 28 39 44Z','#955240',0);
      }
      g.restore();
    }
    if(id==='pirate'){
      shape('M-46 40 Q-6 55 48 32 Q18 93 -46 40Z','#fffbdb',5);
      shape('M9 47 L22 44 L24 56 L11 60Z',gold,2);
    }
    if(id==='frost'){
      oval(0,39,12,8,dark);
      for(const x of [-55,55])oval(x,27,13,6,'#ff9fc6');
    }
  }
  // Bake costumes into the same texture as the peel, leaving room beyond
  // the sphere for the crown. The shader lights and turns the whole face.
  function init(){
    for(const bossType of roster)bossType.art=[0,1].map(hurt=>{
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=c.height=512;
      g.translate(256,256);g.scale(1.28,1.28);
      g.drawImage(slices.skins[bossType.kind],-144,-144,288,288);
      g.shadowColor='#2107269c';g.shadowBlur=5;g.shadowOffsetY=5;
      costume(g,{bossType,hurt});
      return c;
    });
  }
  function pose(f){
    if(!f.intro||reduced)return f;
    const t=1-f.intro/1.4,u=Math.min(1,t/.58),d=(1-u)**2;
    const p={...f,age:t};
    switch(f.bossType.id){
      case 'king':p.y-=height*.9*d+f.r*Math.abs(Math.sin(u*6.28))*(1-u);break;
      case 'frost':p.angle+=d*tau;p.r*=1-.92*d;break;
      case 'pirate':p.x-=width*.86*d;p.angle-=d*4.5;break;
      case 'ninja':p.r*=1+1.6*d;p.angle+=d*1.6;break;
    }
    return p;
  }
  function aura(g,f){
    const {x,y,r,bossType}=f;
    g.save();g.translate(x,y);
    if(f.smoke){
      for(let i=0;i<10;i++){
        const a=i*2.4,d=r*(1.55-f.smoke);
        halo(Math.cos(a)*d,Math.sin(a)*d,r*.95,i%2?'#b7aaffbd':'#1a1241ef');
      }
      g.restore();return;
    }
    halo(0,0,r*1.95,f.hurt?'#fffbd9':bossType.color+'ae');
    if(bossType.id==='pirate'&&f.bomb){
      g.strokeStyle='#ffcb6a8c';g.lineWidth=2;g.beginPath();g.arc(0,0,r*1.65,0,tau);g.stroke();
    }
    if(f.attack<2){
      g.strokeStyle='#ff3945';g.lineWidth=r*.045;
      g.beginPath();g.arc(0,0,r*(1.16+.42*f.attack),0,tau);g.stroke();
    }
    if(f.intro&&!reduced){
      for(let i=0;i<14;i++){
        const a=i*tau/14+f.intro,d=(1.2+f.intro*.68)*r;
        const x=Math.cos(a)*d,y=Math.sin(a)*d;
        if(bossType.id==='ninja')halo(x,y,r*.84,'#9777c9b8');
        else shine(g,x,y,r*.15,bossType.color,a);
      }
    }
    g.restore();
  }
  function fallback(g,f){
    g.save();g.translate(f.x,f.y);g.rotate(f.angle);g.scale(f.r,f.r);
    g.drawImage(f.bossType.art[Number(f.hurt>.14)],-2,-2,4,4);
    const grad=g.createRadialGradient(-.36,-.45,.02,0,0,.98);
    grad.addColorStop(0,'#fffada75');grad.addColorStop(.38,'#fffede06');
    grad.addColorStop(.87,'#1c05265c');grad.addColorStop(1,'#ffb86420');
    g.fillStyle=grad;g.beginPath();g.arc(0,0,.97,0,tau);g.fill();g.restore();
  }
  function front(g,f){
    const {x,y,r,bossType}=f;
    g.save();g.translate(x,y);g.scale(r/100,r/100);
    if(bossType.id==='frost'){
      g.rotate(f.vertical?Math.PI/2:0);
      g.beginPath();g.arc(0,0,109,0,tau);
      g.strokeStyle='#92faff';g.lineWidth=5;g.stroke();
      for(const side of [-1,1]){
        g.save();g.scale(side,side);
        const arrow=new Path2D('M86 -9 H118 V-24 L148 0 L118 24 V9 H86Z');
        g.fillStyle='#edffff';g.fill(arrow);g.strokeStyle='#1053b8';g.stroke(arrow);g.restore();
      }
    }
    g.restore();
  }
  return {init,roster,create,forWave,toss,hint,move,hit,pose,aura,fallback,front};
})();
