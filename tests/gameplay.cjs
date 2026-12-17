// Run from the project root after node bundle.mjs, with Playwright and Chrome.
const {chromium}=require('playwright');

async function check(browser,file){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error));
  await page.goto('file://'+process.cwd()+'/'+file);
  await page.waitForFunction(()=>ready);
  await page.click('#audio');
  await page.click('#modes button:last-child');
  await page.click('#start');
  // Exercise the real pointer handlers and pause/resume on a stationary target.
  await page.evaluate(()=>{
    nextWave=Infinity;
    const f=trajectory(0,55,195,195,420,1,0,false,0);
    Object.assign(f,{y:420,speed:.00001,angle:0,spin:0});
    bodies=[f];
  });
  async function swipe(x){
    await page.mouse.move(80,420);
    await page.mouse.down();await page.mouse.move(x,420,{steps:4});await page.mouse.up();
  }
  await swipe(200);
  await page.evaluate(()=>{
    if(!bodies[0].marks?.length||fruits||score||run.xp||chain)throw Error('Partial stroke');
  });
  await swipe(305);
  await page.click('#hold');
  const before=await page.evaluate(()=>run.time);
  await page.click('#pauseKnives');
  await page.evaluate(time=>{
    if(run.time!==time||fruits!==1||score!==10||run.xp!==2||chainWindow!==1.9)throw Error('Cut / pause');
    if(!document.querySelector('.picks button:nth-child(2)').disabled)throw Error('Free knife');
    credit(1489);
    if(wallet.coins!==29||wallet.rest!==49)throw Error('Coin conversion');
    credit(1);act();knifeMenu();
  },before);
  await page.click('.picks button:nth-child(2)');
  await page.click('.picks button:nth-child(2)');
  await page.reload();
  await page.waitForFunction(()=>ready);
  await page.evaluate(()=>{
    credit(100*50);boardMenu();
    document.querySelectorAll('.picks button')[3].click();
    document.querySelectorAll('.picks button')[3].click();
    if(board!==3||wallet.coins!==0)throw Error('Board purchase');
  });
  await page.reload();await page.waitForFunction(()=>ready);
  const result=await page.evaluate(()=>{
    if(board!==3||!wallet.boards.includes(3))throw Error('Saved board');
    const assert=(test,desc)=>{if(!test)throw Error(desc)};
    assert(knife===1&&wallet.coins===0&&wallet.rest===0&&duration(5)===7,'Saved purchase');
    credit(215*50);
    knifeMenu();
    const pick=i=>document.querySelectorAll('.picks button')[i].click();
    pick(2);assert(basePoints(false)===12&&basePoints(true)===3,'Cleaver');
    pick(3);assert(basePoints(true)===7&&wallet.coins===0,'Serrated');
    pick(0);act();
    // Deterministic timed pointer samples. The test runs within a single frame.
    function line(x,y,endX,endY,steps=12,ms=75,contact={}){
      strokes.set(1,[{x,y,ms:0,t:clock}]);
      for(let i=1;i<=steps;i++)move({pointerId:1,clientX:x+(endX-x)*i/steps,
        clientY:y+(endY-y)*i/steps,timeStamp:ms*i/steps,...contact});
      strokes.delete(1);
    }
    function target(kind,r=40,x=190){
      const f=trajectory(kind,r,x,x,400,1,0,false,0);
      f.y=400;f.spin=f.angle=0;bodies.push(f);return f;
    }
    for(mode=0;mode<4;mode++){
      start();launch();
      assert(bodies.length===1&&bodies[0].speed<.76,'Easy opening '+mode);
      assert(fruitRadius(11)>=unit*.63,'Minimum berry size');
      let last=pacing(0,mode);
      for(let j=1;j<=180;j++){
        if(run){run.index=Math.floor(j/15);run.time=j%15}
        const next=pacing(j,mode);
        assert(next.speed>=last.speed&&next.interval<=last.interval&&next.speed-last.speed<.012,'Smooth pacing '+mode);
        last=next;
      }
    }
    mode=2;start();
    const small=target(3,14);
    line(170,400,210,400);
    assert(!score&&small.marks?.length,'Short stroke through berry');
    line(40,400,340,400,80,1500);
    assert(!score,'Slow drag');
    line(190,400,320,400);
    assert(!score,'Started inside');
    bodies=[];const large=target(0,64);
    line(40,458,340,458);
    assert(!score&&large.marks?.length,'Graze');
    line(40,400,340,400,60);
    assert(fruits===1&&bodies.length===2,'Many input samples');
    for(const f of bodies)f.age=.2;
    line(190,270,190,530,1);
    assert(recuts===2,'Recut both halves');
    bodies=[];target(2,35,100);target(1,35,230);
    line(10,400,350,400,1);
    assert(fruits===3,'Multi-cut');
    start();
    const marked=target(0,55);
    line(60,400,190,400,64);
    assert(marked.scars.length===1&&!score,'One swipe counts once');
    line(190,400,285,400);
    assert(fruits===1&&score===10&&chain===1,'Continue from inside');
    bodies=[];target(0,55);
    line(60,400,158,400);line(320,400,222,400);
    assert(fruits===1&&bodies[0].scars.length===2&&bodies[0].marks.length===2,'Two shallow cuts');
    line(190,265,190,370);
    assert(fruits===2&&score===20,'Third shallow cut');
    bodies=[];target(11,22);
    const finger={pointerType:'touch',width:36,height:38};
    line(70,430,330,430);
    assert(fruits===2,'Beyond mouse edge');
    line(70,430,330,430,24,90,finger);
    assert(fruits===3,'Finger footprint');
    bodies=[];target(11,22);
    line(70,426,330,426,24,90,{pointerType:'touch',width:1,height:1});
    assert(fruits===4,'Touch fallback');
    for(const kind of [18,19,20]){
      start();nextWave=Infinity;
      target(kind);line(30,400,340,400);
      assert(fruits===1&&score===10,'Bonus pickup '+kind);
      bodies=[];
      if(kind===18){
        target(0,58);line(30,400,340,400);
        assert(explosive===8&&bodies.length===4&&drops.some(d=>d.type==='pulp'),'Explosion');
        assert(fruits===2&&score===20&&recuts===0,'Single credit');
      }
      if(kind===19){
        target(11,22);line(30,427,340,427);
        assert(wide===8&&fruits===2,'Wider collision');
      }
      if(kind===20){
        line(25,400,355,400);
        const fruit=target(1,38),bomb=target(8);
        fruit.vy=bomb.vy=0;
        update(.04);update(.04);
        assert(infinite>0&&echoes.length&&fruits===2&&bodies.includes(bomb),'Delayed trail');
        for(let t=0;t<20;t++)update(.04);
        assert(!echoes.length&&recuts===0,'Trail expiry');
      }
      gameArt();drawTrails();
      for(let t=0;t<210;t++)update(.04);
      assert(explosive<=0&&wide<=0&&infinite<=0,'Buff expiry');
    }
    mode=3;start();run.xp=run.stage.goal;run.time=15;
    assert(run.offer()[0].id==='blade'&&run.advance('blade')&&bladeScale()===1.25,'Blade upgrade');
    mode=1;start();target(8);line(170,400,210,400);
    line(70,440,330,440,24,90,finger);
    assert(remain===60,'Bomb jitter and near miss');
    line(40,400,340,400);
    assert(remain===55,'Arcade bomb');
    mode=0;start();target(8);line(40,400,340,400);
    assert(lives===2,'Classic bomb');
    mode=3;start();run.xp=run.stage.goal;
    nextWave=Infinity;
    for(let i=0;i<149;i++)update(.1);
    assert(state==='play'&&run.remaining===1,'Early level');
    const seen=[];
    function clearBosses(){
      for(let j=0;boss&&j<100;j++){
        const f=boss,{x,y,vertical,hp}=f,d=Math.max(36,f.r*1.35);
        if(vertical)line(x,y-d,x,y+d);else line(x-d,y,x+d,y);
        assert(f.hp===hp-1,'Hit '+f.bossType.id+' wave '+waveNumber());
        assert(f.marks.filter(mark=>mark.hit).length===f.max-f.hp,'Persistent boss hits');
        if(!boss)break;
        if(f.hp&&f.bossType.id==='ninja')assert(f.smoke>0,'Ninja smoke');
        for(let k=0;k<(f.smoke?20:8);k++)update(.04);
      }
      assert(!team.length&&!boss&&!bodies.some(f=>f.orbit),'Group cleanup');
    }
    for(let i=1;i<=60;i++){
      assert(run.index===i-1&&state==='play','Wave '+i);
      if(i>1){
        run.time=run.stage.seconds;update(.02);
        assert(!boss&&state==='play','Time alone');
        run.xp=run.stage.goal;
      }
      update(.11);
      if(i%3===0){
        assert(boss&&!run.done,'Missing boss');
        assert(boss.intro>0&&bodies.length===Math.ceil(i/12),'Boss entrance');
        assert(boss.bossType===bosses.forWave(i),'Leader '+i);
        if(i>12)run.shields=20;
        const timer=boss.attack;
        for(let k=0;k<21;k++)update(.04);
        assert(shake>0&&timer===boss.attack,'Impact / frozen attack');
        gameArt();
        for(let k=0;k<15;k++)update(.04);
        assert(!boss.intro&&bodies.some(f=>f.free),'Boss toss');
        const {id}=boss.bossType;
        seen.push(id);
        const hp=boss.hp;
        if(i<=12){
          const expected={king:[2,6,10],frost:[11,4,5],pirate:[1,3,5],ninja:[9,4,6]}[id];
          const thrown=new Set(),livesBefore=lives;
          for(let k=0;k<95&&thrown.size<3;k++){
            update(.04);
            for(const f of bodies)if(f.free)thrown.add(f);
          }
          assert(thrown.size===3&&expected.every(kind=>[...thrown].some(f=>f.kind===kind)),'Fruit set '+id);
          assert(lives===livesBefore,'Free misses '+id);
          const f=bodies.find(f=>f.free&&f.x<width/2);
          f.x=48;f.y=260;
          const previous=score;
          line(48,170,48,350);
          assert(score>previous&&!bodies.includes(f)&&boss.hp===hp&&$('hint').style.opacity==='1','Side cut '+id);
          gameArt();
        }
        line(boss.x-85,boss.y,boss.x,boss.y);
        assert(boss.hp===hp,'Partial boss cut');
        if(id==='frost'){
          const before=boss.marks.slice();
          line(boss.x,boss.y-100,boss.x,boss.y+100);
          assert(before.length&&boss.marks.length===before.length&&before.every(m=>boss.marks.includes(m)),'Shield preserves existing cuts');
          assert(boss.hp===hp,'Ice shield');
        }
        if(i===3){
          boss.attack=.01;update(.02);assert(lives===2,'Boss timer');
          run.shields=1;boss.attack=.01;update(.02);
          assert(!run.shields&&lives===2,'Boss vs shield');
        }
        if(id==='pirate'){
          const {x,y}=boss.bomb;
          const a=Math.atan2(y-boss.y,x-boss.x);
          const dx=Math.sin(a)*65,dy=-Math.cos(a)*65;
          line(x-dx,y-dy,x+dx,y+dy);
          assert(!boss.bomb,'Orbiting bomb');
          lives=3;
        }
        if(i===15){
          run.shields=0;lives=3;
          boss.attack=.01;update(.02);
          assert(lives===2&&team.every(f=>f.attack===boss.attack),'One attack per group');
          run.shields=20;
        }
        clearBosses();
        assert(!boss&&run.done,'Boss survived '+id);
      }
      assert(state==='ending','Missing transition');
      for(let k=0;k<16;k++)if(state==='ending')update(.04);
      const cards=document.querySelectorAll('.choices button');
      assert(state==='choice'&&cards.length===3,'Choice '+i);
      cards[(i-1)%3].click();
      assert(run.time===0&&run.xp===0,'Wave reset');
    }
    assert(run.taken.length===28&&run.index===60,'Exhausted upgrades');
    const test=journey.create();
    for(let i=0;i<1000;i++){
      test.time=40;test.xp=78;test.defeated=true;
      const cards=test.offer();
      assert(cards.length===3&&test.advance(cards[i%3].id),'Long run '+i);
    }
    const level=run.index+1,history=[];
    let previous='';
    for(let i=3;i<=300;i+=3){
      const ids=bosses.lineup(i,history).map(f=>f.id);
      assert(ids.length===Math.ceil(i/12)&&ids[0]===bosses.forWave(i).id,'Boss order '+i);
      assert(ids.length>3||new Set(ids).size===ids.length,'Duplicate teammate '+i);
      const key=ids.sort().join();
      assert(key!==previous,'Repeated team '+i);
      previous=key;
    }
    const best=read('wave');
    mode=2;start();zen.number=3;startBoss();
    for(let i=0;i<36;i++)update(.04);
    line(boss.x-100,boss.y-17,boss.x+100,boss.y-17);
    const firstMark=boss.marks[0];
    for(let i=0;i<12;i++)update(.04);
    line(boss.x,boss.y-100,boss.x,boss.y+100);
    for(let i=0;i<12;i++)update(.04);
    for(let i=0;i<20;i++)line(boss.x-100,boss.y+i,boss.x,boss.y+i);
    assert(boss.hp===2&&boss.marks.includes(firstMark)&&boss.marks.length===10,'Scratch budget protects hits');
    gameArt();
    mode=2;start();
    for(let i=1;i<=51;i++){
      assert(zen.number===i&&!run&&state==='play'&&!$('journey').hidden,'Zen wave '+i);
      zen.time=zenSeconds-.01;
      const fruit=target(0);
      update(.02);
      assert(bodies.includes(fruit),'Uninterrupted Zen transition');
      if(i%3===0){
        assert(boss.intro&&team.length===Math.ceil(i/12)&&boss.bossType===bosses.forWave(i),'Zen group '+i);
        line(60,400,320,400);
        assert(!bodies.includes(fruit),'Zen input during entrance');
        for(let k=0;k<36;k++)update(.04);
        assert(!bodies.some(f=>f.kind===8)&&team.every(f=>f.bossType.id!=='pirate'||f.bomb.kind===7),'No Zen bombs');
        if(i===3)for(let k=0;k<230;k++)update(.04);
        gameArt();clearBosses();
      }
      assert(state==='play'&&lives===3&&zen.number===i+1,'Seamless Zen '+i);
    }
    assert(read('wave')===best&&Number(read('zenWave'))===52,'Separate records');
    return {webgl:volume.ready,bosses:seen,level,zen:zen.number,simulation:test.index};
  });
  await page.evaluate(()=>{
    mode=3;start();run.index=2;startBoss();pause();
    $('pauseBoards').click();document.querySelector('.picks button').click();
    if(board!==0||state!=='toolsPause')throw Error('Pause shop');
  });
  await page.waitForTimeout(300);
  await page.evaluate(()=>{
    if(boss.intro!==1.4||boss.attack!==8)throw Error('Paused boss');
    act();act();
    boss.intro=0;fight();lives=1;boss.attack=.01;update(.02);
    if(state!=='ending'||lives!==0)throw Error('Boss loss');
    for(let i=0;i<16;i++)if(state==='ending')update(.04);
    if(state!=='results')throw Error('Game over');
    home();mode=2;start();
    if(boss||run||$('journey').classList.contains('danger'))throw Error('Boss reset');
  });
  if(errors.length)throw errors[0];
  console.log(file,result);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  try{
    await check(browser,'SliceRush.html');
    await check(browser,'index.html');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
