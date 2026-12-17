// Paint the selected board on resize or purchase. Previews use the same art.
const boards=(()=>{
  const items=[
    {name:'Орех',price:0,color:'#ffc785'},
    {name:'Бамбук',price:20,color:'#96ffb7',tint:'#208568'},
    {name:'Прибой',price:55,color:'#80eaff',tint:'#2257a1'},
    {name:'Сакура',price:100,color:'#ffafd9',tint:'#a32d69'}
  ];
  function draw(canvas,index){
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const {color,tint}=items[index];
    c.save();
    // Vertical grain for bamboo, horizontal planks for the other boards.
    const vertical=index===1;
    const scale=Math.max((vertical?h:w)/wood.width,(vertical?w:h)/wood.height);
    c.save();c.translate(w/2,h/2);
    if(vertical)c.rotate(Math.PI/2);
    c.scale(scale,scale);c.drawImage(wood,-wood.width/2,-wood.height/2);c.restore();
    if(tint){
      c.globalCompositeOperation='color';c.fillStyle=tint;c.fillRect(0,0,w,h);
      c.globalCompositeOperation='source-over';
    }
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#1b061f29');shade.addColorStop(1,'#08001550');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    const u=Math.min(w,h)/100;
    c.scale(u,u);
    if(index===2){
      c.strokeStyle=color+'57';c.lineWidth=.55;
      for(let j=0;j<4;j++)for(let i=-1;i<w/u/20+1;i++){
        const x=i*20+(j%2)*10,y=h/u-10+j*5;
        for(let r=2;r<=10;r+=2){
          c.beginPath();c.arc(x,y,r,Math.PI,2*Math.PI);c.stroke();
        }
      }
    }
    for(let side=0;side<2;side++){
      c.save();
      if(side){c.translate(w/u,h/u);c.rotate(Math.PI)}
      if(index===1){
        c.rotate(-.16);
        for(let j=0;j<3;j++){
          c.fillStyle='#061d24a8';c.fillRect(1,28*j,3,27);
          c.fillStyle='#a5ff9752';c.fillRect(1,28*j,.6,27);
          c.fillRect(.65,28*j,3.8,1.3);
          c.save();c.translate(4,j*28);c.rotate(-.48);
          for(let k=0;k<4;k++){
            c.rotate(.4);c.fillStyle=k%2?'#b4fa8d4a':'#051e28aa';
            c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(11,-4,18,0);c.quadraticCurveTo(7,3,0,0);c.fill();
          }
          c.restore();
        }
      }
      if(index===3){
        c.strokeStyle='#270e2ac2';c.lineWidth=1.6;
        c.beginPath();c.moveTo(-2,36);c.quadraticCurveTo(7,12,32,-1);c.stroke();
        for(const [x,y,r] of [[3,24,3],[9,17,5],[16,8,4],[22,4,3],[28,2,4],[19,16,2],[5,11,2]]){
          c.save();c.translate(x,y);c.scale(r,r);
          for(let k=0;k<5;k++){
            c.rotate(tau/5);c.fillStyle=k%2?'#ff8ec0be':'#ffb4dbce';
            c.beginPath();c.ellipse(0,-.55,.33,.56,0,0,tau);c.fill();
          }
          c.fillStyle='#ffde8a';c.beginPath();c.arc(0,0,.2,0,tau);c.fill();c.restore();
        }
      }
      c.restore();
    }
    c.restore();
  }
  return {items,draw};
})();
