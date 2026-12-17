'use strict';
const $=id=>document.getElementById(id);
const scene=$('scene'),blade=$('blade'),g=scene.getContext('2d'),ink=blade.getContext('2d');
const sheet=new Image(), splash=new Image(), extra=new Image(), wood=new Image();
extra.src='assets/extra.png';wood.src='assets/wood.png';
sheet.src='assets/fruit.png';splash.src='assets/splash.png';
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const tau=2*Math.PI;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const palette=[
  ['#ff1749','#ffb29c'],['#ff8005','#ffec5d'],['#ffc645','#fffed9'],
  ['#a4ed09','#f4ff99'],['#ca2194','#ffa79d'],['#ffdf08','#ffff8e'],
  ['#ff003c','#ffaaa2'],['#ffb000','#fffe88'],['#ff5122','#ffde51'],
  ['#ee0a84','#ffa0ef'],['#ff6e38','#ffe793'],['#5851fa','#b6adff'],
  ['#14baff','#d6ffff'],['#ff7500','#ffde41'],['#8ade00','#efff82'],
  ['#fff0c3','#fff'],['#dc0053','#ffa5a1'],['#26efdb','#d7ffff'],
  ['#ff6416','#fff677'],['#06e7ba','#ceff8d'],['#ae39ff','#ffb7ff']
];
const modes=[
  {name:'Классика',brief:'3 жизни',icon:'heart',rules:'Три жизни. Пропущенный фрукт или разрезанная бомба отнимают жизнь.'},
  {name:'Аркада',brief:'60 секунд',icon:'clock',rules:'Набери максимум за 60 секунд. Бомба отнимает 5 секунд. Пропуски не штрафуются.'},
  {name:'Дзен',brief:'Волны без потерь',icon:'zen',rules:'Волны сменяются без пауз. Каждую третью завершают боссы. Нет бомб и потери жизней. Заверши игру на паузе.'},
  {name:'Выживание',brief:'Жизни и прокачка',icon:'run',rules:'Волны бесконечны. Продержись до конца отсчёта и набери опыт. Фрукт даёт 2 XP, кусочек — 1 XP. Пропуск или удар по бомбе стоит жизни. Боссы каждые три волны.'}
];
const icon=id=>'<svg><use href="#'+id+'"/></svg>';
function read(key){try{return localStorage.getItem('sliceRush.'+key)}catch{return null}}
function save(key,v){try{localStorage.setItem('sliceRush.'+key,v)}catch{}}
let mode=2, audible=read('audio')!=='off';
let state='menu',ready=false,width,height,unit,gravity,dpr;
let bodies=[],drops=[],texts=[],flashes=[],strokes=new Map(),trails=[];
let score,lives,elapsed,remain,nextWave,wave,nextBonus,boost,chain,chainLeft,bestChain,fruits,recuts;
const regular=[0,1,2,3,4,5,6,9,10,11];
let explosive=0,wide=0,infinite=0,echoes=[];
let ice=0,rush=0,extraTime=0,chainWindow=1,bonusOrder=[],lastTimers='';
let shake=0,freeze=0,redFlash=0,clock=0,finishIn=0,missGrace=0;
let nextImpact=0,nextFade=0;
const limits={pieces:20,drops:112,labels:8,flashes:9};
const record=()=>Number(read('best'+mode))||0;
const knives=[
  {name:'Катана',price:0,combo:150,note:'+0,15 с на комбо',color:'#9ae6ff',edge:'#418bca',width:1,shape:'M48 22Q109 23 162 9Q155 25 49 32Z'},
  {name:'Керамика',price:30,duration:2,note:'+2 с к бонусам на время',color:'#81ffce',edge:'#04a98d',width:.75,shape:'M48 20Q125 17 158 24Q128 41 49 38Z'},
  {name:'Тесак',price:75,fruit:2,note:'+2 очка за фрукт',color:'#ffe06d',edge:'#ff7335',width:1.26,shape:'M48 19L142 10Q149 10 149 18L146 44Q94 50 48 43Z'},
  {name:'Зубчатый',price:140,piece:4,note:'+4 очка за кусочек',color:'#ff9fcc',edge:'#d63bbb',width:.92,shape:'M48 20H151Q164 22 157 33H148'+ 'q-5 -6 -10 0'.repeat(10)+'Z'}
];
const coinRate=50;
let wallet;
try{wallet=JSON.parse(read('wallet'))}catch{}
if(!Number.isSafeInteger(wallet?.coins)||wallet.coins<0||!Array.isArray(wallet.owned)||
   !Number.isInteger(wallet.rest)||wallet.rest<0||wallet.rest>=coinRate){
  wallet={coins:0,rest:0,owned:[0],knife:0};
}
const owns=i=>i===0||wallet.owned.includes(i);
let knife=knives[wallet.knife]&&owns(wallet.knife)?wallet.knife:0;
if(!Array.isArray(wallet.boards))wallet.boards=[0];
let board=boards.items[wallet.board]&&wallet.boards.includes(wallet.board)?wallet.board:0;
let earned=0;
function credit(points){
  const total=wallet.rest+points,coins=Math.floor(total/coinRate);
  wallet.rest=total%coinRate;
  wallet.coins+=coins;earned+=coins;
  save('wallet',JSON.stringify(wallet));
}
const money=n=>'<span class="money">'+icon('coin')+n+'</span>';
let musicOn=read('music')!=='off';
function knifeArt(i){
  const k=knives[i];
  return `<svg viewBox="0 0 170 58" aria-hidden="true">
    <g transform="rotate(-7 84 29)" stroke="#190f3e" stroke-linejoin="round" stroke-width="3">
    <path d="${k.shape}" fill="${k.color}"/>
    <path d="M53 24L133 21L60 28H53Z" fill="#fff" stroke="none"/>
    ${i===2?'<circle cx="139" cy="19" r="3" fill="#25164c"/>':''}
    <rect x="4" y="19" width="48" height="15" rx="6" fill="${k.edge}"/>
    <path d="M10 21H41" stroke="#fff9" stroke-width="2"/>
    <path d="M16 20L11 33 M26 20L21 33 M36 20L31 33" stroke="#1b103e"/>
    <rect x="42" y="${i===0?10:17}" width="9" height="${i===0?33:20}" rx="4" fill="#ffdd59"/>
    </g></svg>`;
}
function knifeUI(){
  $('knives').innerHTML=knifeArt(knife)+'Ножи'+money(wallet.coins);
}
function boardUI(){
  if(!ready)return;
  boards.draw($('board'),board);
  boards.draw($('boards').firstChild,board);
}
function knifeMenu(){shop(false)}
function boardMenu(){shop(true)}
function shop(isBoard){
  const paused=state==='pause';
  const items=isBoard?boards.items:knives;
  const owned=isBoard?wallet.boards:wallet.owned;
  const title=isBoard?'Доски':'Ножи';
  const art=i=>isBoard?'<canvas width="300" height="150"></canvas>':knifeArt(i);
  dialog(paused?'toolsPause':'tools',title,
    '<div class="wallet"></div><div class="picks">'+
    items.map((k,i)=>`<button style="--tint:${k.color}">${art(i)}${k.name}${k.note?'<small>'+k.note+'</small>':''}<span></span></button>`).join('')+
    '</div><div class="mix"><button id="fx"></button><button id="music"></button></div>','Готово');
  const buttons=[...document.querySelectorAll('.picks button')];
  if(isBoard)buttons.forEach((b,i)=>boards.draw(b.firstChild,i));
  function sync(){
    document.querySelector('.wallet').innerHTML='Баланс '+money(wallet.coins)+' · '+coinRate+' очков = '+money(1);
    buttons.forEach((b,i)=>{
      const cost=items[i].price,bought=i===0||owned.includes(i);
      const selected=i===(isBoard?board:knife);
      b.setAttribute('aria-pressed',selected);
      b.disabled=!bought&&wallet.coins<cost;
      b.lastChild.innerHTML=bought?(selected?(isBoard?'Выбрана':'Выбран'):'Выбрать'):(b.disabled?'Цена ':'Купить ')+money(cost);
    });
    $('fx').textContent='Звук '+(audible?'вкл.':'выкл.');
    $('music').textContent='Музыка '+(musicOn?'вкл.':'выкл.');
  }
  buttons.forEach((b,i)=>b.onclick=()=>{
    if(i!==0&&!owned.includes(i)){
      if(wallet.coins<items[i].price)return;
      wallet.coins-=items[i].price;
      owned.push(i);
    }
    sound.unlock();
    if(isBoard){wallet.board=board=i;boardUI();sound.click()}
    else {wallet.knife=knife=i;sound.cut(1,1,false,i)}
    save('wallet',JSON.stringify(wallet));knifeUI();sync();
  });
  $('fx').onclick=()=>{$('audio').click();sync()};
  $('music').onclick=()=>{
    musicOn=!musicOn;save('music',musicOn?'on':'off');sync();
    sound.unlock();sound.click();
  };
  sync();
}
let run=null,zen=null,boss=null,team=[],teamHistory=[],teamMax=0,tossIndex=0;
const zenSeconds=18;
const waveNumber=()=>run?run.index+1:zen?.number;
const waveKey=()=>mode===2?'zenWave':'wave';
function nextZenWave(){
  if(zen.cleared)nextWave=elapsed+.35;
  zen.number++;zen.time=0;zen.cleared=false;
  save(waveKey(),Math.max(Number(read(waveKey()))||1,zen.number));
  label(width/2,height*.32,'ВОЛНА '+zen.number,'#c7ff60',1.22,1.15);
  stageHud();
}
function comboMultiplier(){
  const tier=Math.min(4,Math.floor(chain/3));
  return (100+tier*(run?.stats.power??100))/100;
}
function stageHint(){
  $('hint').textContent=run.stage.title;
  $('hint').style.opacity=1;
}
function stageHud(){
  if(run){
    const health='×'+lives+(run.shields?'◆'+run.shields:'');
    if($('status').textContent!==health){
      $('status').innerHTML=icon('heart')+'×'+lives+
        (run.shields?'<span class="shield">◆'+run.shields+'</span>':'');
    }
  }
  let caption,progress;
  if(boss){
    const hp=team.reduce((total,f)=>total+f.hp,0);
    const name=boss.teamSize===1?boss.bossType.name:team.length===1?'Последний босс':'Боссы ×'+team.length;
    const warning=run?' · Удар через '+Math.ceil(boss.attack)+' с':'';
    caption=boss.intro?'Волна '+waveNumber()+' · '+name:name+' · '+hp+'/'+teamMax+warning;
    progress=hp/teamMax;
  }else if(zen){
    caption='Волна '+zen.number+(zen.number%3===0?' · До боссов ':' · ')+Math.ceil(zenSeconds-zen.time)+' с';
    progress=zen.time/zenSeconds;
  }else{
    const timer=run.remaining?run.remaining+' с':'Время ✓';
    caption='Волна '+waveNumber()+' · '+timer+' · '+run.xp+'/'+run.stage.goal+' XP';
    progress=run.xp/run.stage.goal;
  }
  $('journey').style.setProperty('--xp',100*progress+'%');
  if($('journey').firstElementChild.textContent===caption)return;
  $('journey').firstElementChild.textContent=caption;
  $('journey').classList.toggle('danger',!!boss);
}
function upgrade(){
  const cards=run.offer(),next=run.next;
  const upcoming=(run.index+2)%3===0?bosses.forWave(run.index+2):null;
  const size=bosses.countFor(run.index+2);
  const preview=upcoming?(size>1?'Боссы ×'+size+' · ':'Босс · ')+upcoming.name:next.title;
  dialog('choice','Волна '+(run.index+1)+' пройдена',
    '<p>Выбери улучшение</p><div class="choices"></div>'+
    '<div class="unlock"><canvas width="96" height="96"></canvas><span>Дальше · '+preview+'</span></div>','');
  document.querySelector('.unlock canvas').getContext('2d').drawImage(slices.skins[upcoming?.kind??next.first],0,0,96,96);
  $('action').hidden=true;
  const list=document.querySelector('.choices');
  for(const {id,title,note,kind,group,change} of cards){
    const button=document.createElement('button');
    button.dataset.stat=id;
    button.dataset.group=group;
    button.innerHTML='<canvas width="112" height="112"></canvas><span>'+title+
      '<b>'+change+'</b><small>'+note+'</small></span>';
    button.firstChild.getContext('2d').drawImage(slices.skins[kind],0,0,112,112);
    button.onclick=()=>{
      if(state!=='choice'||!run.advance(id))return;
      bodies=[];drops=[];flashes=[];texts=[];chain=chainLeft=0;
      missGrace=0;wave=0;nextWave=elapsed+.36;nextBonus=elapsed;
      bonusOrder=[];untilRest=4;
      if(id==='ice')ice=8;
      if(id==='double')boost=8;
      save('wave',Math.max(Number(read('wave'))||1,run.index+1));
      setState('play');stageHint();updateHud();sound.unlock();sound.start();
    };
    list.append(button);
  }
  list.firstChild.focus({preventScroll:true});
  sound.star();
}
function fit(){
  const oldW=width,oldH=height,oldU=unit;
  width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio,1.6,Math.sqrt(2.2e6/(width*height)));
  unit=Math.min(width*.092,height*.083,110);
  gravity=height*1.72;juice.resize(width,height);
  for(const canvas of [scene,blade,$('board')]){
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    if(canvas.id!=='board')canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
  }
  boardUI();
  for(const f of bodies){
    f.x*=width/oldW;f.y*=height/oldH;f.vx*=width/oldW;f.vy*=height/oldH;f.r*=unit/oldU;
  }
  strokes.clear();trails=[];echoes=[];
}
fit();window.addEventListener('resize',fit);
modes.forEach(({name,icon:id,brief},i)=>{
  const button=document.createElement('button');
  button.className='glass';
  button.innerHTML=icon(id)+'<span>'+name+'<small>'+brief+'</small></span>';
  button.onclick=()=>{sound.unlock();sound.click();modeUI(i-mode);button.blur()};
  $('modes').append(button);
});
function modeUI(step=0){
  mode=(mode+step+modes.length)%modes.length;
  Array.from($('modes').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
  const bestWave=Number(read(waveKey()))||1;
  $('record').querySelector('div').firstChild.textContent=mode>=2?'Волна '+bestWave:'Рекорд';
  $('start').ariaLabel='Играть · '+modes[mode].name;
  $('record').querySelector('b').textContent=record();
  $('record').ariaLabel='Рекорд '+record()+(mode>=2?', лучшая волна '+bestWave:'');
}
function audioUI(){
  sound.toggle(audible);
  $('audio').innerHTML=icon(audible?'sound':'mute');
  $('audio').ariaLabel=audible?'Выключить звук':'Включить звук';
}
function fullUI(){
  $('fullscreen').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
  $('fullscreen').ariaLabel=document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран';
}
function setState(s){
  state=s;
  $('overlay').dataset.state=s;
  const menu=s==='menu'||s==='help'||s==='tools',overlay=s!=='menu'&&s!=='play'&&s!=='ending';
  $('stage').classList.toggle('playing',!menu);
  $('menu').hidden=$('record').hidden=$('help').hidden=!menu;
  $('fullscreen').hidden=!menu||!document.fullscreenEnabled;
  $('hud').hidden=menu;
  $('hold').hidden=s!=='play';
  $('overlay').hidden=!overlay;
  $('menu').inert=overlay;
  document.querySelector('nav').inert=overlay;
  strokes.clear();trails=[];echoes=[];
  if(overlay) $('action').focus({preventScroll:true});
  else if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
function dialog(s,title,html,action,back){
  $('heading').textContent=title;$('heading').classList.toggle('rules',s==='help');
  $('details').innerHTML=html;
  $('action').hidden=false;
  $('action').textContent=action;
  $('back').hidden=!back;$('back').textContent=back||'';
  setState(s);
}
const howTo='Быстро проведи через весь фрукт пальцем или с зажатой кнопкой мыши. Два глубоких или три мелких надреза тоже разорвут фрукт.';
function help(){
  if(mode===3){
    dialog('help',modes[mode].name,'<p>'+howTo+'</p><p>'+modes[mode].rules+'</p>'+
      '<p><b>Бей босса насквозь.</b> У группы общий удар. В бою можно пропускать фрукты. После каждого круга из четырёх боссов добавляется ещё один.</p>'+
      '<p>Кокос даёт щит, гранат — 6 XP, лунная дыня — лёд и двойные очки.</p>','Понятно');
    return;
  }
  dialog('help',modes[mode].name,
    '<p>'+howTo+'</p><p>'+modes[mode].rules+'</p>'+
    '<p>Фрукт <b>+'+basePoints(false)+'</b>, кусочек <b>+'+basePoints(true)+'</b>. Комбо до <b>×5</b>.</p><div class="bonuses"></div>',
    'Понятно');
  const effects=[`Очки ×2 · ${duration(5)} с`,`Замедление · ${duration(5)} с`,`Ливень · ${duration(6)} с`,
    mode===1?`+${duration(5)} с к раунду`:`Долгое комбо · ${duration(8)} с`,
    `Сочный взрыв · ${duration(8)} с`,`Широкое лезвие · ${duration(8)} с`,`Режущий след · ${duration(8)} с`];
  [7,12,13,14,18,19,20].forEach((kind,i)=>{
    const row=document.createElement('div'),c=document.createElement('canvas');
    c.width=c.height=90;
    if(ready)c.getContext('2d').drawImage(slices.skins[kind],0,0,90,90);
    row.append(c,document.createElement('br'),effects[i]);
    document.querySelector('.bonuses').append(row);
  });
}
function resetFX(){
  $('board').style.transform='';
  zen=boss=null;team=[];teamHistory=[];bodies=[];drops=[];texts=[];flashes=[];juice.clear();
  explosive=wide=infinite=ice=rush=extraTime=boost=0;lastTimers='';$('boost').hidden=true;
  freeze=redFlash=shake=finishIn=missGrace=0;
  nextImpact=0;nextFade=.5;
}
function home(){
  run=null;resetFX();knifeUI();modeUI();setState('menu');
}
function start(){
  if(!ready) return;
  resetFX();
  run=mode===3?journey.create():null;
  zen=mode===2?{number:1,time:0,cleared:false}:null;
  $('journey').hidden=!run&&!zen;
  $('journey').classList.remove('danger');
  score=earned=elapsed=boost=wave=chain=chainLeft=fruits=bestChain=recuts=0;
  lives=3;remain=60;nextWave=.38;nextBonus=rand(3.2,4.2);bonusOrder=[];lastPattern='';lastSide=0;untilRest=4;
  $('score').textContent=0;$('score').classList.remove('long');
  $('hint').textContent=(matchMedia('(pointer:coarse)').matches?'Проведи пальцем':'Зажми кнопку мыши и проведи')+' быстро через весь фрукт';
  $('hint').style.opacity=1;
  if(run)stageHint();
  $('status').innerHTML=mode===0?icon('heart').repeat(3):mode===2?icon('zen'):'60';
  setState('play');sound.start();updateHud();
}
function pause(){
  if(state!=='play')return;
  showPause();
}
function showPause(){
  const skills=run?.names().join(' · ');
  dialog('pause','Пауза','<p>'+modes[mode].name+' · '+score+' очк. · '+money('+'+earned)+'</p><p>'+modes[mode].rules+'</p>'+(skills?'<p class="perks">'+skills+'</p>':'')+'<div class="gear"><button class="link" id="pauseKnives">Ножи · '+knives[knife].name+'</button><button class="link" id="pauseBoards">Доски · '+boards.items[board].name+'</button></div><button class="link" id="pauseAudio">Звук '+(audible?'вкл.':'выкл.')+'</button>','Продолжить','Завершить раунд');
  $('pauseKnives').onclick=knifeMenu;
  $('pauseBoards').onclick=boardMenu;
  $('pauseAudio').onclick=()=>{$('audio').click();$('pauseAudio').textContent='Звук '+(audible?'вкл.':'выкл.')};
}
function end(){
  if(state!=='play')return;
  setState('ending');finishIn=.6;
  $('hint').style.opacity=0;
}
function results(){
  const best=record(),won=score>best;
  if(won)save('best'+mode,score);
  dialog('results',won?'Новый рекорд!':'Итоги',
    '<strong>'+score+'</strong>'+(run||zen?'<p>Волна '+waveNumber()+' · Лучшая волна '+Math.max(waveNumber(),Number(read(waveKey()))||1)+'</p>':'')+'<p>'+modes[mode].name+' · Рекорд '+Math.max(score,best)+'</p>'+
    '<p>Заработано '+money('+'+earned)+' · Всего '+money(wallet.coins)+'</p><p>Фруктов '+fruits+'<br>Повторных разрезов '+recuts+'</p><p>Лучшая серия <b>'+bestChain+'</b></p>','Ещё раз','В меню');
  if(won)sound.star();else sound.over();
}
function act(){
  if(state==='help'||state==='tools')setState('menu');
  else if(state==='toolsPause')showPause();
  else if(state==='pause')setState('play');
  else if(state==='results')start();
}
function bind(id,fn){
  $(id).onclick=()=>{sound.unlock();sound.click();fn()};
}
knifeUI();bind('knives',knifeMenu);bind('boards',boardMenu);
$('boards').disabled=true;
bind('start',start);bind('hold',pause);bind('action',act);
bind('back',()=>state==='pause'?results():home());
bind('help',help);
$('audio').onclick=()=>{
  audible=!audible;save('audio',audible?'on':'off');audioUI();sound.unlock();sound.click();
};
bind('fullscreen',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('fullscreen').hidden=true}
});
document.addEventListener('fullscreenchange',fullUI);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);
window.addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    if(state==='play')pause();else if(['pause','help','tools','toolsPause'].includes(state))act();
  }
  if(e.code==='KeyM'){
    if(state==='tools'||state==='toolsPause')$('fx').click();
    else if(state==='pause')$('pauseAudio').click();
    else $('audio').click();
  }
  if(state==='menu'&&e.code.startsWith('Arrow')){
    modeUI(e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:2);
    if($('modes').contains(document.activeElement))document.activeElement.blur();
  }
  if((e.code==='Space'||e.code==='Enter')&&document.activeElement.tagName!=='BUTTON'){
    e.preventDefault();sound.unlock();
    if(state==='menu')start();else if(state==='play')pause();else act();
  }
});
audioUI();modeUI();setState('menu');
async function loadTexture(img){
  const url=img.src;
  for(let retry=0; ;retry++){
    try {await img.decode();return}
    catch(error){
      if(retry>=2||!/^https?:/.test(url))throw error;
      await new Promise(resolve=>setTimeout(resolve,400*(retry+1)));
      img.src=url+'?retry='+(retry+1);
    }
  }
}
const startButton=$('start'),startCaption=startButton.innerHTML;
startButton.disabled=true;
startButton.textContent='Загрузка…';
startButton.style.fontSize='calc(var(--u)*3.9)';
Promise.all([sheet,splash,extra,wood,$('logo')].map(loadTexture)).then(()=>{
  slices.init(sheet,extra);
  bosses.init();
  volume.init(slices.skins,slices.faces);
  ready=true;boardUI();$('boards').disabled=false;
  startButton.innerHTML=startCaption;
  startButton.style.fontSize='';
  startButton.disabled=false;
}).catch(()=>{
  startButton.textContent='Повторить';
  startButton.disabled=false;
  startButton.onclick=()=>location.reload();
});

// Relative radii in atlas order. Keep small berries hittable on a phone.
const radii=[1.78,.93,.91,.65,.56,.74,.52,.87,.91,1.12,.86,.29,.97,1.32,.71,1.08,.89,1.32,1,1,1];
const patterns=['banks','steps','arc','relay','drift'];
let lastSide=0,untilRest=4;
let lastPattern='';
const pick=list=>list[Math.floor(Math.random()*list.length)];
function fruitRadius(kind){
  const variance=kind===8?1:rand(.9,1.1);
  const radius=Math.max(unit*.63,unit*radii[kind]*variance);
  return run&&regular.includes(kind)?radius*run.stats.size/100:radius;
}
function pacing(seconds,mode){
  // Ease in and out. Interpolate through each wave instead of jumping on upgrade.
  const progress=mode===3?(run.index+Math.min(1,run.time/run.stage.seconds))/12:
    (seconds-7)/[125,53,160][mode];
  const t=clamp(progress,0,1),ramp=t*t*(3-2*t);
  const speed=.7+[.36,.34,.19,.4][mode]*ramp;
  const interval=[2.04,1.92,2.14,2][mode]-[.65,.62,.48,.74][mode]*ramp;
  return {ramp,speed,interval};
}
function launch(){
  const {ramp,speed,interval}=pacing(elapsed,mode);
  const raining=rush>0;
  const inFlight=bodies.reduce((n,f)=>n+Number(!f.depth),0);
  const room=(raining?6:5)-inFlight;
  // Delay a wave instead of removing an uncut fruit and charging a miss.
  if(room<3){nextWave=elapsed+.12;return}
  const pattern=pick(patterns.filter(name=>name!==lastPattern));
  lastPattern=pattern;
  const direction=lastSide&&Math.random()<.78?-lastSide:pick([-1,1]);
  const first=wave===0;
  const hasBonus=elapsed>=nextBonus;
  const activeBomb=bodies.find(f=>f.kind===8);
  const bombChance=run?run.stats.bomb/100:.12+.12*ramp;
  const hazard=mode!==2&&(run?run.index>=2&&wave>=1:elapsed>=10)&&!raining&&!hasBonus&&!activeBomb&&Math.random()<bombChance;
  const side=activeBomb?activeBomb.side:hazard?-direction:0;
  // Reserve a strip for the entire flight of a bomb, even across waves.
  const margin=side?unit*2.55:0;
  const left=side===-1?margin:0, right=width-(side===1?margin:0);
  const lead=side?-side:direction;
  const roll=Math.random();
  const opening=elapsed<3.2;
  const total=opening?1:first||hasBonus?2:raining?(roll<.67?2:1):
    roll<.42-.26*ramp?1:ramp>.22&&roll>1-.19*ramp&&room>3?3:2;
  const count=total-Number(hasBonus);
  lastSide=lead;
  const kinds=[];
  const available=run?run.pool('fruit'):regular;
  for(let i=0;i<count;i++){
    const choices=available.filter(k=>!kinds.includes(k)&&(!opening||[0,1,2,9,10].includes(k)));
    kinds.push(pick(choices));
  }
  if(hasBonus){
    if(!bonusOrder.length)bonusOrder=run?run.pool('bonus'):[7,12,13,14,18,19,20];
    const debut=first&&run?.stage.first;
    const slot=debut?bonusOrder.indexOf(debut):Math.floor(Math.random()*bonusOrder.length);
    const bonus=bonusOrder.splice(slot,1)[0];
    kinds.splice(Math.floor(Math.random()*(count+1)),0,bonus);
    nextBonus=elapsed+rand(5.2,7.2);
  }
  // Aim for a particular part of the board instead of converging on
  // the middle. Vary hang time separately from the launch angle.
  const gap=raining?rand(.19,.31):rand(.26,.43);
  const inward=Math.random()<.55?1:-1;
  for(let i=0;i<total;i++){
    const kind=kinds[i],r=fruitRadius(kind);
    const opposite=i%2===1;
    let bank=opposite?-lead:lead;
    let focus=rand(.16,.27),drift=rand(-.09,.09);
    let top=rand(.25,.5),delay=i*gap,pace=1;
    switch(pattern){
      case 'banks':
        // Separated high and low arcs, with the low toss arriving later.
        top=opposite?rand(.49,.61):rand(.2,.34);
        drift=rand(.04,.14);
        delay=i*.18;
        break;
      case 'steps':
        bank=lead;
        focus=.15+i*.19;
        top=.54-.15*i;
        drift=rand(.07,.17)*inward;
        break;
      case 'arc':
        // One longer diagonal, followed by short tosses on the far side.
        focus=i===0?rand(.34,.42):rand(.14,.22);
        drift=i===0?rand(.22,.33):rand(-.12,.1);
        top=i===0?rand(.2,.31):rand(.41,.6);
        pace=i===0?.89:1.04;
        break;
      case 'relay':
        delay=i*gap*1.25;
        top=opposite?rand(.21,.32):rand(.45,.56);
        pace=opposite?1.08:.92;
        break;
      case 'drift':
        drift=inward*rand(.12,.22);
        focus=rand(.22,.32);
        top=rand(.26,.58);
        break;
    }
    if(opening){focus=rand(.31,.44);drift=rand(.03,.11);top=rand(.33,.44);pace=1}
    const margin=r+Math.min(unit*.32,Math.max(0,(right-left-2*r)/2));
    const position=t=>clamp(width*(bank===-1?t:1-t),left+margin,right-margin);
    let best,leastBlocked=Infinity;
    for(let attempt=0;attempt<4;attempt++){
      const anchor=focus+(attempt?rand(-.095,.095):0);
      const x=position(anchor-drift),endX=position(anchor+drift);
      const target=attempt?rand(.22,.56):top;
      const apex=Math.max(height*target,height*.13+r);
      const rate=speed*pace*rand(.94,1.06)/(run?run.stats.flight/100:1);
      const wait=Math.min(delay,first?.28:.78)/speed;
      const candidate=trajectory(kind,r,x,endX,apex,rate,wait,raining,0);
      const blocked=obstruction(candidate);
      if(blocked<leastBlocked){best=candidate;leastBlocked=blocked}
      if(!blocked)break;
    }
    bodies.push(best);
  }
  if(hazard){
    const r=fruitRadius(8);
    const x=side===-1?1.18*unit:width-1.18*unit;
    const bomb=trajectory(8,r,x,x+rand(-.18,.18)*unit,rand(.29,.55)*height,speed,0,false,side);
    // Previous waves can still be descending through the new bomb's path.
    if(!bodies.some(f=>!f.depth&&crossesBomb(f,bomb)))bodies.push(bomb);
  }
  wave++;
  let wait=raining?1.12-.23*ramp:interval;
  if(!raining&&--untilRest<=0){
    wait+=rand(.28,.49);
    untilRest=pick([3,4,5]);
  }
  nextWave=elapsed+wait*rand(.91,1.09)*(ice>0?1.54:1);
  sound.toss();
}
function trajectory(kind,r,x,endX,apex,speed,delay,free,side){
  const y=height+r*1.45;
  const vy=-Math.sqrt(2*gravity*(y-apex));
  const vx=(endX-x)*gravity/(-2*vy);
  const gentle=kind===8||kind>=12;
  return {x,y,vx,vy,kind,r,speed,delay,side,free,cx:0,cy:0,
    angle:gentle?rand(-.45,.45):rand(-1,1),spin:gentle?rand(-.6,.6):rand(-3.2,3.2),
    poly:slices.shapes[kind],skin:slices.skins[kind],age:0,depth:0};
}
function obstruction(candidate){
  const peak=-candidate.vy/gravity;
  let blocked=0;
  for(let i=-3;i<=3;i++){
    const t=peak*(1+i*.16);
    const x=candidate.x+candidate.vx*t,y=candidate.y+(candidate.vy+gravity*t*.5)*t;
    for(const f of bodies){
      if(f.depth)continue;
      const a=(candidate.delay+t/candidate.speed-f.delay)*f.speed;
      if(a<=0)continue;
      const dx=x-f.x-f.vx*a,dy=y-f.y-(f.vy+gravity*a*.5)*a;
      if(dx*dx+dy*dy<(candidate.r+f.r)**2){blocked++;break}
    }
  }
  return blocked;
}
function crossesBomb(f,bomb){
  const end=-2*bomb.vy/(gravity*bomb.speed);
  for(let t=0;t<end;t+=.008){
    const a=(t-f.delay)*f.speed,b=t*bomb.speed;
    if(a<0)continue;
    const y=f.y+(f.vy+gravity*a*.5)*a;
    const by=bomb.y+(bomb.vy+gravity*b*.5)*b;
    const dx=f.x+f.vx*a-bomb.x-bomb.vx*b;
    if(Math.hypot(dx,y-by)<f.r+bomb.r+unit*.25)return true;
  }
  return false;
}
function updateHud(){
  if($('score').textContent!==String(score)){
    $('score').textContent=score;
    $('score').classList.toggle('long',score>=10000);
  }
  if(run||zen)stageHud();
  if(mode===0)Array.from($('status').children).forEach((el,i)=>el.classList.toggle('lost',i>=lives));
  if(mode===1){
    const t=Math.max(0,Math.ceil(remain));
    if($('status').textContent!==String(t))$('status').textContent=t;
    $('status').style.color=t<=10?'#ff6868':'';
  } else $('status').style.color='';
  const timers=[[boost,'×2','#ffe946'],[rush,'Ливень','#ff9d42'],[ice,'Лёд','#71eeff'],[extraTime,'Комбо','#bdff42'],
    [explosive,'Взрыв','#ffb355'],[wide,'Ширина','#7bffdb'],[infinite,'∞ След','#ebb4ff']]
    .filter(([t])=>t>0).map(([t,name,color])=>'<span style="color:'+color+'">'+name+' · '+Math.ceil(t)+'с</span>').join('');
  if(timers!==lastTimers){
    $('boost').innerHTML=lastTimers=timers;
    $('boost').hidden=!timers;
  }
}
function label(x,y,msg,color,size=1,life=.46){
  if(texts.length>=limits.labels)texts.shift();
  texts.push({x,y,msg,color,size,life,max:life,tilt:rand(-.12,.12)});
}
function burst(x,y,kind,amount,angle=0,strength=0){
  amount=Math.ceil(amount*(drops.length>70?.32:.65));
  for(let i=0;i<amount;i++){
    const stream=strength>0&&i%3!==0;
    const a=stream?angle+rand(-.58,.58)+(i%2?0:Math.PI):rand(0,tau);
    const speed=unit*rand(1.3,7.7)*(stream?1+.49*strength:1);
    const type=i%8===0?'spark':i%9===0&&kind===0?'seed':'juice';
    const color=type==='seed'?'#461326':palette[kind][Math.random()>.7?1:0];
    const life=rand(.16,.44);
    const drift=unit*(1+strength*2);
    drops.push({x,y,vx:Math.cos(a)*speed+Math.cos(angle)*drift,vy:Math.sin(a)*speed+Math.sin(angle)*drift-unit*1.8,
      size:unit*(stream&&i%4===1?rand(.105,.157):rand(.023,.1)),color,type,life,max:life});
  }
  if(drops.length>limits.drops)drops.splice(0,drops.length-limits.drops);
}
function penalty(x,y,bomb){
  if(!bomb&&!boss){
    if(missGrace>0)return;
    missGrace=run?run.stats.grace/1000:.52;
  }
  chain=chainLeft=0;
  shake=bomb?18:6;redFlash=bomb?.6:.28;
  if(bomb){
    sound.boom();burst(x,y,8,66);freeze=.085;
    flashes.push({x,y,age:0,boom:true});
  }else sound.miss();
  const shield=run&&run.shields>0;
  if(shield)run.shields--;
  else if(mode===0||run)lives--;
  else remain-=5;
  label(x,y,shield?'ЩИТ':mode===1?'−5 с':'−1 ♥',shield?'#8bfffa':'#ff5858',1.25);
  updateHud();
  if(lives<=0||remain<=0)end();
}
const basePoints=small=>small?3+(knives[knife].piece||0):10+(knives[knife].fruit||0);
const duration=base=>base+(knives[knife].duration||0);
function strike(f,cut,angle,speed){
  const {x,y,r,kind}=f;
  if(kind===8){penalty(x,y,true);return}
  if(kind===7){
    boost=duration(5);sound.star();burst(x,y,7,48);
    label(x,y,'×2 ОЧКИ!','#fff654',1.35,1.05);
    shake=6;updateHud();return;
  }
  const small=f.depth>0;
  if(!small&&!f.bossType&&kind>=12){
    let msg;
    if(kind===12){ice=duration(5);msg='ЗАМОРОЗКА!'}
    if(kind===13){rush=duration(6);nextWave=elapsed+.32;msg='ЛИВЕНЬ!'}
    if(kind===14){
      if(mode===1){remain+=duration(5);msg='+'+duration(5)+' СЕКУНД!'}
      else {extraTime=duration(8);msg='ДОЛГОЕ КОМБО!'}
    }
    if(kind===15){run.shields++;msg='+1 ЩИТ'}
    if(kind===16)msg='+6 XP';
    if(kind===17){ice=boost=duration(5);msg='ЛЁД И ×2!'}
    if(kind===18){explosive=duration(8);msg='СОЧНЫЙ ВЗРЫВ!'}
    if(kind===19){wide=duration(8);msg='ШИРОКОЕ ЛЕЗВИЕ!'}
    if(kind===20){infinite=duration(8);msg='БЕСКОНЕЧНОЕ ЛЕЗВИЕ!'}
    sound.power(kind);label(width*.5,height*.66,msg,palette[kind][1],1.13,1.15);
  }
  if(small)recuts++;else fruits++;
  chainWindow=((run?.stats.combo??1750)+(knives[knife].combo||0)+(extraTime>0?1050:ice>0?500:0))/1000;
  chain++;chainLeft=chainWindow;bestChain=Math.max(chain,bestChain);
  const multi=comboMultiplier();
  if(run)run.gain(kind,small);
  const points=Math.round(basePoints(small)*multi*(boost>0?2:1))+(f.bossType?100:0);
  score+=points;credit(points);
  const strength=bladePower(speed);
  sound.cut(kind,chain,small,knife,clamp(x/width*2-1,-1,1),strength);
  if(!boss)$('hint').style.opacity=0;
  label(x,y-r*.55,'+'+points,small?'#fffac2':'#fff',small?.7:1,small?.3:.46);
  if(chain%8===0){
    label(width/2,height*.32,['СОЧНО!','ОГОНЬ!','УРАГАН!','НЕВЕРОЯТНО!'][Math.min(3,chain/8-1)],'#ffde28',1.04,.52);
  }
  const ca=Math.cos(f.angle),sa=Math.sin(f.angle);
  const hx=x+((cut.x-f.cx)*ca-(cut.y-f.cy)*sa)*r;
  const hy=y+((cut.x-f.cx)*sa+(cut.y-f.cy)*ca)*r;
  const blast=explosive>0&&!small&&!f.bossType&&regular.includes(kind);
  const spray=juice.stain(hx,hy,f,cut,angle,speed,palette[kind],blast);
  burst(hx,hy,kind,spray,angle,strength);
  if(blast){
    sound.splat();
    burst(x,y,kind,reduced?18:66,angle+Math.PI/2,1);
    for(let i=0;i<(reduced?4:12);i++){
      const a=i*tau/12+rand(-.16,.16),v=unit*rand(4,10),life=rand(.3,.62);
      drops.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-unit*3,
        type:'pulp',kind,size:Math.min(r*.28,unit*.21),life,max:life,spin:rand(-18,18)});
    }
    drops.splice(0,Math.max(0,drops.length-limits.drops));
    shake=Math.max(shake,6);
  }
  const jets=Array.from({length:blast?12:small?2:5},(_,i)=>({
    angle:blast?i*tau/12:Math.PI*(i%2)+rand(-.59,.59),bend:rand(-.36,.36),
    length:rand(.58,1.4)+strength*.35,width:rand(.11,.23)
  }));
  flashes.push({x:hx,y:hy,age:0,angle,r:r*cut.w*(blast?1.38:1),kind,jets,strength,small,blast});
  if(!small)shake=Math.max(2.5,shake);
  if(!small&&elapsed>=nextImpact){
    freeze=Math.max(freeze,.018);
    nextImpact=elapsed+.15;
  }
  // Split each half through its own centre without awarding four strikes.
  for(const half of carvePieces(f,cut,angle)){
    const cross=blast&&slices.chord(half,half.cx,half.cy,-Math.sin(cut.angle),Math.cos(cut.angle));
    if(!cross){bodies.push(half);continue}
    for(const piece of carvePieces(half,cross,angle+Math.PI/2)){
      const a=Math.atan2(piece.y-y,piece.x-x);
      piece.vx+=unit*5*Math.cos(a);
      piece.vy=unit*(5*Math.sin(a)-4);
      piece.spin*=1.7;
      bodies.push(piece);
    }
  }
  updateHud();
}
function carvePieces(f,cut,angle){
  const {x,y,r,kind}=f;
  const ca=Math.cos(f.angle),sa=Math.sin(f.angle),small=f.depth>0;
  return cut.parts.map((part,i)=>{
    const side=i===0?1:-1;
    const dx=(part.cx-f.cx)*r,dy=(part.cy-f.cy)*r;
    const impulse=side*unit*rand(1.65,2.95)*(small?.65:1);
    // Recutting a falling piece must not launch it back into the air.
    const vy=small?Math.max(f.vy*.86,f.vy+Math.cos(angle)*impulse):
      Math.max(-height*.36,f.vy*.3-height*.11+Math.cos(angle)*impulse);
    return {...part,r,kind,depth:f.depth+1,age:0,angle:f.angle,spin:f.spin*.5+side*rand(1.25,4),
      fallTime:f.fallTime||0,
      solid:volume.ready?volume.carve(f,cut,part,side):null,
      skin:volume.ready?f.skin:slices.paint(f,cut,part,side),
      x:x+dx*ca-dy*sa,y:y+dx*sa+dy*ca,
      vx:f.vx*.65-Math.sin(angle)*impulse,vy};
  });
}

function startBoss(){
  const number=waveNumber(),types=bosses.lineup(number,teamHistory);
  team=types.map((type,i)=>bosses.create(number,type,i,types.length));
  boss=team[0];tossIndex=0;
  teamMax=team.reduce((total,f)=>total+f.max,0);
  if(run){
    bodies=[];texts=[];drops=[];flashes=[];strokes.clear();trails=[];echoes=[];
  }
  bodies.push(...team);
  $('hint').style.opacity=0;
  sound.enterBoss();updateHud();
}
function bossHint(){
  const frost=team.find(f=>f.bossType.id==='frost');
  $('hint').textContent=team.length===1?bosses.hint(boss):
    frost?'Ледяная груша · режь по стрелкам':'Одним взмахом можно задеть нескольких';
  $('hint').style.opacity=1;
}
function tossSideFruit(){
  const f=team[tossIndex%team.length];
  f.side=tossIndex++%2;
  bosses.toss(f);
  boss.nextToss=f.nextToss;
}
function fight(){
  if(run){strokes.clear();trails=[];echoes=[]}
  for(const f of team){
    if(f.bossType.id!=='pirate')continue;
    const orb=trajectory(zen?7:8,f.r*.405,0,0,height*.5,1,0,false,0);
    orb.orbit=f;f.bomb=orb;bodies.push(orb);
    bosses.move(f,0);
  }
  tossSideFruit();bossHint();updateHud();
}
function updateBoss(dt){
  if(boss.intro){
    const before=boss.intro;
    for(const f of team)f.intro=Math.max(0,before-dt);
    if(before>.59&&boss.intro<=.59){
      if(!reduced)shake=clamp(unit*.34,10,20);
      sound.impact();
    }
    if(!boss.intro){$('board').style.transform='';fight()}
    return;
  }
  for(const f of team)bosses.move(f,dt);
  if(boss.age>=boss.nextToss&&bodies.filter(f=>!f.depth&&f.free).length<3)tossSideFruit();
  if(zen)return;
  // One shared attack, regardless of team size.
  const before=Math.ceil(boss.attack);
  boss.attack-=dt;
  if(boss.attack<=0){
    boss.attack+=bosses.interval(boss.teamSize);
    penalty(boss.x,boss.y,false);
  }
  for(const f of team)f.attack=boss.attack;
  if(Math.ceil(boss.attack)!==before)stageHud();
}
function damageBoss(f,angle,pass){
  if(!bosses.hit(f,angle)){
    f.marks=f.marks?.filter(mark=>mark!==pass);
    return false;
  }
  pass.hit=true;
  rememberMark(f,pass);
  if(!f.hp){
    const next=boss.nextToss;
    team=team.filter(member=>member!==f);
    boss=team[0]||null;
    if(boss){
      boss.nextToss=next;
      bossHint();
    }else if(run)run.defeated=true;
    else zen.cleared=true;
    return true;
  }
  burst(f.x,f.y,f.kind,24,angle,1);shake=4;
  sound.cut(f.kind,1,false,knife);
  label(f.x,f.y-f.r,'−1',f.bossType.color,1.3);
  bossHint();stageHud();
  return false;
}
const bladeScale=()=>(run?.stats.blade??100)/100+(wide>0?1:0);
function bladeReach(e,dx,dy){
  // Project the contact ellipse across the swipe. Some phones report 1×1.
  const finger=e.pointerType==='touch'?Math.hypot((e.width||1)*dy,(e.height||1)*dx)/(2*Math.hypot(dx,dy)):0;
  return bladeScale()*Math.max(clamp(unit*.18,6,16),e.pointerType==='touch'?clamp(finger,11,22):0);
}
// Trace updates the same object until the blade exits. Keep every damaging
// hit, but bound cosmetic scratches during an arbitrarily long Zen fight.
function rememberMark(f,pass){
  const marks=f.marks??=[];
  if(marks.includes(pass))return;
  if(!pass.hit&&marks.filter(mark=>!mark.hit).length>=8){
    marks.splice(marks.findIndex(mark=>!mark.hit),1);
  }
  marks.push(pass);
}
function scoreNick(f,pass,motion){
  if(!f.scars)f.scars=[];
  if(!motion.marked.has(f)){
    motion.marked.add(f);
    f.scars.push(pass);
  }
  // The same pass grows as more input arrives, but only counts once.
  const damage=f.scars.reduce((sum,p)=>sum+(Math.hypot(p.tip.x-p.start.x,p.tip.y-p.start.y)>=.75?1.5:1),0);
  return damage>=3?slices.tear(f,pass):null;
}
function swipe(a,b,speed,motion){
  const dx=b.x-a.x,dy=b.y-a.y;
  const hits=[];
  for(const f of bodies){
    if(f.delay>0||f.intro||f.smoke||f.hurt||(f.depth&&(f.age<.1||f.depth>=volume.maxCuts||f.area*f.r*f.r<225)))continue;
    const t=clamp(((f.x-a.x)*dx+(f.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
    const distance=Math.hypot(a.x+dx*t-f.x,a.y+dy*t-f.y);
    const prev=motion.passes.get(f);
    if(!prev&&distance>f.r*2.2+motion.reach)continue;
    if(f.kind===7||f.kind===8){
      if(distance<=f.r*(f.kind===8?.83:.95))hits.push({f,t,cut:null});
      continue;
    }
    if(f.solid&&f.contourAge!==f.age){
      f.poly=volume.outline(f);
      f.contourAge=f.age;
    }
    const pass=slices.trace(f,a,b,prev);
    if(!pass||pass.exited)motion.passes.delete(f);
    else motion.passes.set(f,pass);
    let cut;
    if(pass){
      const {start,tip}=pass;
      const length=Math.hypot(tip.x-start.x,tip.y-start.y);
      const moved=Math.hypot(b.x-pass.x,b.y-pass.y);
      if(!f.depth&&length*f.r>7&&moved>7){
        rememberMark(f,pass);
        if(!f.bossType&&length>=.32&&moved>=length*f.r*.65)motion.wounds.set(f,pass);
      }
      if(pass.entered&&pass.exited&&moved>=length*f.r*.72)cut=slices.split(f,start,tip);
    }
    if(!cut&&!f.depth&&!f.bossType){
      if(!motion.guides.has(f))motion.guides.set(f,a);
      cut=slices.sweep(f,motion.guides.get(f),b,motion.reach);
    }
    if(cut)hits.push({f,t,cut,pass});
  }
  if(motion.active){
    for(const [f,pass] of motion.wounds){
      if(!bodies.includes(f))continue;
      const cut=scoreNick(f,pass,motion);
      if(cut)hits.push({f,t:1,cut});
    }
    motion.wounds.clear();
  }
  // Bank crossings until this same gesture clears the minimum distance.
  for(const hit of hits.sort((a,b)=>a.t-b.t))motion.pending.push(hit);
  if(!motion.active||!motion.pending.length)return;
  for(const {f,cut,pass} of motion.pending){
    if(state!=='play')break;
    const index=bodies.indexOf(f);
    if(index<0)continue;
    const angle=cut?cut.angle+f.angle:Math.atan2(dy,dx);
    if(f.bossType&&!damageBoss(f,angle,pass))continue;
    bodies.splice(index,1);
    if(f.orbit)f.orbit.bomb=null;
    if(f.bossType&&f.bomb)bodies=bodies.filter(other=>other!==f.bomb);
    strike(f,cut,angle,speed);
  }
  motion.pending.length=0;
  finishCuts();
}
function finishCuts(){
  if(zen?.cleared)nextZenWave();
  if(run?.done&&state==='play')end();
  if(flashes.length>limits.flashes)flashes.splice(0,flashes.length-limits.flashes);
  // Prioritize intact targets and recently cut pieces during a large combo.
  let pieces=0;
  for(let i=bodies.length-1;i>=0;i--){
    if(bodies[i].depth&&++pieces>limits.pieces)bodies.splice(i,1);
  }
}
const bladePower=speed=>clamp(speed/(unit*30),0,1);
const minSwipe=()=>clamp(unit*1.5,54,112);
function point(e){return {x:e.clientX,y:e.clientY,t:clock,ms:e.timeStamp}}
scene.onpointerdown=e=>{
  if((state!=='play'&&state!=='menu')||e.button!==0)return;
  sound.unlock();scene.setPointerCapture(e.pointerId);
  const trail=[point(e)];
  strokes.set(e.pointerId,trail);trails.push(trail);
};
function move(e){
  const trail=strokes.get(e.pointerId);
  if(!trail)return;
  const a=trail.lastPoint||trail[trail.length-1],b=point(e);
  const len=Math.hypot(a.x-b.x,a.y-b.y);
  if(len<1.6)return;
  trail.lastPoint=b;
  const speed=len*1000/Math.max(3,b.ms-a.ms);
  b.power=bladePower(speed);
  // Measure net travel, never the summed length of pointer jitter. A pause
  // or reversal starts a fresh gesture, even if the finger stays down.
  const min=minSwipe(),prev=trail.motion;
  const reverse=prev&&(b.x-a.x)*prev.dx+(b.y-a.y)*prev.dy<0;
  if(!prev||reverse||b.ms-a.ms>120||(!prev.active&&b.ms-prev.anchor.ms>220)||
     (prev.active&&b.ms-prev.anchor.ms>100)){
    trail.motion={anchor:a,active:false,path:[a],passes:new WeakMap(),pending:[],
      guides:new WeakMap(),wounds:new Map(),marked:new WeakSet()};
  }
  const m=trail.motion;
  m.dx=b.x-a.x;m.dy=b.y-a.y;
  b.reach=m.reach=bladeReach(e,m.dx,m.dy);
  const moved=Math.hypot(b.x-m.anchor.x,b.y-m.anchor.y);
  if(!m.active){
    m.path.push(b);
    if(moved>=min&&b.ms-m.anchor.ms<=220&&speed>=min*3){
      m.active=true;m.anchor=b;
      trail.length=0;trail.push(...m.path);
      m.path=null;
    }
  }else{
    if(moved>=min*.4)m.anchor=b;
    trail.push(b);
  }
  if(state==='play'&&(!boss?.intro||zen)){
    if(infinite>0&&m.active){
      const first=m.recording?trail.length-1:1;
      for(let i=first;i<trail.length;i++){
        echoes.push({a:trail[i-1],b:trail[i],time:elapsed,reach:m.reach});
      }
      if(echoes.length>192)echoes.splice(0,echoes.length-192);
      m.recording=true;
    }
    swipe(a,b,speed,m);
  }
  if(!m.active)return;
  sound.swoop(speed,knife);
  if(trail.length>72)trail.shift();
}
scene.onpointermove=e=>{
  const events=e.getCoalescedEvents?.();
  if(events?.length)events.forEach(move);else move(e);
};
scene.onpointerup=e=>{move(e);strokes.delete(e.pointerId)};
scene.onlostpointercapture=scene.onpointercancel=e=>strokes.delete(e.pointerId);
scene.oncontextmenu=e=>e.preventDefault();
// The same segments are used for collision and drawing. Old strokes cannot
// detonate bombs, hurt bosses or farm points from their own falling pieces.
const echoLife=.7;
function updateEchoes(){
  if(!echoes.length)return;
  if(infinite<=0){echoes=[];return}
  while(echoes.length&&elapsed-echoes[0].time>echoLife)echoes.shift();
  let hit=false;
  for(let i=bodies.length-1;i>=0;i--){
    const f=bodies[i];
    if(f.depth||f.delay>0||f.bossType||!regular.includes(f.kind))continue;
    for(const {a,b,time,reach} of echoes){
      if(elapsed-time<.065)break;
      const dx=b.x-a.x,dy=b.y-a.y;
      const t=clamp(((f.x-a.x)*dx+(f.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
      if(Math.hypot(f.x-a.x-dx*t,f.y-a.y-dy*t)>f.r*.85+reach*.7)continue;
      const angle=Math.atan2(dy,dx),local=angle-f.angle;
      const cut=slices.chord(f,0,0,Math.cos(local),Math.sin(local));
      if(!cut)continue;
      bodies.splice(i,1);strike(f,cut,angle,unit*24);hit=true;break;
    }
  }
  if(hit)finishCuts();
}
function drawEchoes(){
  ink.save();ink.lineCap='round';
  for(const [color,size] of [['#8634ff',1.65],['#f588ff',.86],['#fffaff',.28]]){
    ink.strokeStyle=color;
    for(const {a,b,time,reach} of echoes){
      const fade=1-(elapsed-time)/echoLife;
      ink.globalAlpha=fade*(size>1?.42:.84);
      ink.lineWidth=Math.max(1,size*reach*Math.sqrt(fade));
      ink.beginPath();ink.moveTo(a.x,a.y);ink.lineTo(b.x,b.y);ink.stroke();
    }
  }
  ink.restore();
}
function drawTrails(){
  ink.clearRect(0,0,width,height);
  if(echoes.length)drawEchoes();
  if(!trails.length)return;
  const alive=new Set(strokes.values());
  const life=reduced?.085:.143;
  trails=trails.filter(path=>alive.has(path)||clock-path[path.length-1].t<life);
  for(const path of trails){
    while(path.length>1&&clock-path[1].t>life)path.shift();
    const tip=path[path.length-1],fade=1-(clock-tip.t)/life;
    if(fade<=0||path.length<2)continue;
    const thickness=clamp(unit*(.15+.18*tip.power),6,23);
    const gold=boost>0&&state==='play';
    // Sample by distance too, so a single long touch event has a tapered tip.
    const spine=[];
    let length=0;
    for(let i=path.length-1;i>0&&length<unit*10&&spine.length<52;i--){
      const a=path[i],b=path[i-1],dx=b.x-a.x,dy=b.y-a.y;
      const dist=Math.hypot(dx,dy),steps=Math.max(path.length===2?2:1,Math.ceil(dist/(unit*.52)));
      if(!dist)continue;
      for(let j=0;j<steps&&length<unit*10&&spine.length<52;j++){
        const t=j/steps;
        spine.push({x:a.x+dx*t,y:a.y+dy*t,nx:dy/dist,ny:-dx/dist,d:length});
        length+=dist/steps;
      }
    }
    if(!spine.length)continue;
    const last=spine[spine.length-1];
    if(length<unit*10&&spine.length<52){
      const tail=path[0];
      spine.push({x:tail.x,y:tail.y,nx:last.nx,ny:last.ny,d:length});
    }
    const tool=knives[knife];
    const width=Math.min(Math.max(tool.width*thickness*bladeScale(),tip.reach),length*.39)*Math.sqrt(fade);
    for(const p of spine){
      const u=p.d/length;
      p.radius=width*Math.min(1,u*7)*Math.pow(1-u,.82);
    }
    ink.save();
    function ribbon(back,front,color,alpha){
      ink.beginPath();ink.moveTo(tip.x,tip.y);
      for(const p of spine)ink.lineTo(p.x+p.nx*p.radius*back,p.y+p.ny*p.radius*back);
      for(let i=spine.length-1;i>=0;i--){
        const p=spine[i];ink.lineTo(p.x+p.nx*p.radius*front,p.y+p.ny*p.radius*front);
      }
      ink.closePath();ink.globalAlpha=alpha*fade;ink.fillStyle=color;ink.fill();
    }
    if(wide>0)ribbon(-1.55,1.7,'#4affdb',.24);
    ribbon(-1.35,1.7,gold?'#ff8b17':tool.color,.17);
    ribbon(-.78,1.14,gold?'#ffb32f':tool.edge,.52);
    ribbon(-.46,.8,gold?'#ffe481':tool.color,.88);
    ribbon(-.38,.29,'#fff',1);
    ribbon(.57,.68,'#fff',.87);
    if(knife===3)ribbon(-.99,-.86,'#fff',.9);
    ink.globalAlpha=fade;
    if(knife===1)for(let i=2;i<spine.length;i+=4){
      const p=spine[i];shine(ink,p.x+p.nx*p.radius,p.y+p.ny*p.radius,p.radius*.56,'white',i);
    }
    ink.globalCompositeOperation='lighter';
    const head=spine[0];
    shine(ink,tip.x,tip.y,width*.82,'#e5ffff',Math.atan2(head.ny,head.nx)+.3);
    ink.restore();
  }
}
// The trailing edge follows the hand; this independent flash follows the
// actual chord through the fruit even when the pointer has already turned.
function bladeFlash(f){
  const t=f.age/.145;
  if(t>=1)return;
  const glow=(1-t)*(f.small?.67:1);
  const gold=boost>0,accent=gold?'#ffad38':knives[knife].color;
  const w=Math.min(f.r*.16,unit*.1)*(1-t*.58);
  const length=f.r+unit*(.46+.76*f.strength);
  g.rotate(f.angle);
  g.translate(t*unit*.44,0);
  function slash(h,color,alpha){
    g.globalAlpha=alpha*glow;
    g.fillStyle=color;g.beginPath();g.moveTo(-length,0);
    g.quadraticCurveTo(-.15*length,-h,length*1.14,0);
    g.quadraticCurveTo(.12*length,h*.76,-length,0);g.fill();
  }
  slash(w*4.4,accent,.32);
  slash(w*2.15,accent,.75);
  slash(w,'#fff',1);
  g.globalAlpha=glow;
  shine(g,f.r*(.82+.44*t),0,w*3.4,'#fff',.22);
  if(reduced||f.small)return;
  for(let i=0;i<5;i++){
    const side=i%2?1:-1;
    const x=(i<3?.86:-.8)*f.r+unit*t*(.27+i*.21);
    const y=unit*t*side*(.29+i*.14);
    g.fillStyle=i%2?'#ffce67':'#e9ffff';
    g.beginPath();g.moveTo(x,y);
    g.lineTo(x-w*2.3,y-w*(side+.21));g.lineTo(x-w*1.3,y-w*(side-.27));g.fill();
  }
}
function update(dt){
  if(state==='play'&&musicOn)sound.music(chain,rush>0,boost>0,boss?.bossType.id);
  missGrace-=dt;
  shake=Math.max(0,shake-dt*43);redFlash=Math.max(0,redFlash-dt*1.35);
  const step=dt*(freeze>0?.1:ice>0?.51:1);
  freeze=Math.max(0,freeze-dt);
  if(state==='play'){
    if(run&&boss?.intro){
      updateBoss(dt);
      return;
    }
    explosive-=dt;wide-=dt;infinite-=dt;
    elapsed+=dt;boost-=dt;chainLeft-=dt;ice-=dt;rush-=dt;extraTime-=dt;
    if(elapsed>=nextFade){juice.fade();nextFade=elapsed+.5}
    if(chainLeft<=0)chain=0;
    if(boss)updateBoss(dt);
    else if(zen){
      zen.time+=dt;
      if(zen.time>=zenSeconds){
        if(zen.number%3===0)startBoss();else nextZenWave();
      }else if(Math.floor((elapsed-dt)*10)!==Math.floor(elapsed*10))stageHud();
    }else if(run){
      const before=run.remaining;
      run.time+=dt;
      if(before!==run.remaining)stageHud();
      if(run.done)end();
      else if(run.quota)startBoss();
    }
    if(mode===1){remain-=dt;if(remain<=0)end()}
    if(!boss&&elapsed>=nextWave&&state==='play')launch();
    if(!boss&&(run?wave>=2:elapsed>4))$('hint').style.opacity=0;
    if(Math.floor((elapsed-dt)*10)!==Math.floor(elapsed*10)&&(mode===1||!$('boost').hidden))updateHud();
  }else{
    finishIn-=dt;
    if(finishIn<=0){
      if(run?.done&&lives>0)upgrade();else results();
      return;
    }
  }
  for(let i=bodies.length-1;i>=0;i--){
    const f=bodies[i];
    if(f.bossType||f.orbit)continue;
    const waiting=Math.min(f.delay||0,step);
    if(waiting>0)f.delay-=waiting;
    if(f.delay>0)continue;
    const motion=f.depth?dt*(ice>0?.72:1):(step-waiting)*(f.speed||1);
    const acceleration=f.depth?gravity*(f.depth===1?1.95:2.55):gravity;
    if(f.depth)f.fallTime+=motion;
    f.age+=dt;f.x+=f.vx*motion;
    f.y+=(f.vy+acceleration*motion*.5)*motion;
    f.vy+=acceleration*motion;
    f.angle+=f.spin*motion;
    if(f.solid)volume.tumble(f,motion);
    if((f.y>height+f.r*1.2&&f.vy>0)||(f.depth&&(f.fallTime>1||f.x < -2*f.r||f.x>width+2*f.r))){
      bodies.splice(i,1);
      if(!f.depth&&!f.free&&rush<=0&&regular.includes(f.kind)&&(mode===0||run)&&state==='play')penalty(f.x,height-unit,false);
    }
  }
  if(state==='play')updateEchoes();
  for(const d of drops){
    d.life-=dt;d.vy+=gravity*.62*step;d.x+=d.vx*step;d.y+=d.vy*step;
  }
  drops=drops.filter(d=>d.life>0);
  for(const t of texts){t.life-=dt;t.y-=unit*1.85*dt}
  texts=texts.filter(t=>t.life>0);
  for(const f of flashes)f.age+=dt;
  flashes=flashes.filter(f=>f.age<(f.boom?.42:.19));
}
function shine(c,x,y,r,color,a){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color;
  c.beginPath();c.moveTo(0,-r);
  for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,r,0);c.rotate(tau/4)}
  c.fill();c.restore();
}
function halo(x,y,r,color){
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
}
function titleArt(){
  const aspect=width/height;
  const t=reduced?0:clock;
  const span=Math.min(width,height*1.94);
  // index, horizontal displacement, vertical position, diameter, tilt
  const layout=aspect<.75?[
    [0,-.344,.858,.292,-.32],[1,.343,.865,.267,.23],
    [2,-.32,.183,.196,1.02],[3,.315,.163,.204,.28]
  ]:aspect<=1.32?[
    [0,-.39,.51,.215,-.27],[1,.382,.59,.21,.12],
    [2,-.312,.783,.132,.69],[3,.305,.245,.136,.45]
  ]:[
    [0,-.338,.438,.242,-.27],[1,.326,.56,.222,.12],
    [2,-.239,.745,.133,.69],[3,.265,.226,.122,.41]
  ];
  if(ready)for(const [index,dx,dy,size,tilt] of layout){
    const s=span*size,x=width*.5+span*dx,y=height*dy+Math.sin(t*1.65+index*2)*s*.04;
    g.save();g.translate(x,y);g.rotate(tilt+Math.sin(t*1.23+index)*.055);
    g.drawImage(splash,index%2*627,Math.floor(index/2)*627,627,627,-s/2,-s/2,s,s);
    g.restore();
    shine(g,x+s*.23,y-s*.32,s*(.045+.034*Math.sin(t*3+index*4)),'white',t*.35);
  }
  g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<64;i++){
    const x=(i*.618034%1)*width+Math.sin(i+t*.6)*15;
    const y=height*(1-(i*.371+t*(.012+.003*(i%5)))%1);
    const r=(.015+i%5*.008)*unit;
    g.globalAlpha=.38+.25*Math.sin(t*2+i);
    if(i%4===0)shine(g,x,y,r*3.1,'#fff2a1',i+.13*t);
    else {g.fillStyle='#ffcb6b';g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
  }
  g.restore();
}
function lettering(text,x,y,size,color,tilt=0){
  g.save();g.translate(x,y);g.rotate(tilt);
  g.font='italic 900 '+size+'px Rush, sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.lineJoin='round';g.lineWidth=size*.165;g.strokeStyle='#281032';
  g.strokeText(text,0,size*.06);g.strokeText(text,0,0);g.fillStyle=color;g.fillText(text,0,0);g.restore();
}
function splashJets(f){
  const p=f.age/.19;
  g.save();
  g.translate(f.x,f.y);g.rotate(f.angle);
  g.scale(f.r,f.r);
  g.globalAlpha=Math.min(1,(1-p)*2.1);
  const reach=1-Math.pow(1-p,3);
  const [base,tip]=palette[f.kind];
  if(f.blast){
    g.beginPath();g.arc(0,0,.4+reach*1.4,0,tau);
    g.strokeStyle='#fff7d1';g.lineWidth=.11*(1-p);g.stroke();
  }
  for(const jet of f.jets){
    g.save();
    g.rotate(jet.angle);g.translate(.48+.62*p,0);
    const length=jet.length*reach, h=jet.bend*reach;
    const w=jet.width*(1-p);
    g.fillStyle=base;g.beginPath();g.moveTo(0,-w);
    g.bezierCurveTo(length*.5,h-w*.12,length*.78,h-w*.23,length,-w);
    g.bezierCurveTo(length+w*1.65,-w,length+w*1.7,w,length,w);
    g.bezierCurveTo(length*.78,h+w*.23,length*.5,h+w*.12,0,w);
    g.fill();
    g.fillStyle=tip;g.beginPath();g.moveTo(0,-w*.69);
    g.quadraticCurveTo(length*.57,h-w*.51,length*.93,-w*.54);
    g.quadraticCurveTo(length*.51,h-w*.28,0,-w*.4);g.fill();
    g.beginPath();g.ellipse(length,-w*.36,w*.82,w*.34,0,0,tau);g.fill();
    g.restore();
  }
  g.restore();
}
function drawFruit(f){
  const {x,y,r,angle,kind}=f;
  if(!f.depth&&(kind===7||kind===8||kind>=12)){
    halo(x,y,r*(2+.22*Math.sin(clock*12)),kind===8?'#ff081d':palette[kind][0]);
    if(kind!==8)for(let i=0;i<6;i++)shine(g,x+Math.cos(i+clock)*r,y+Math.sin(i+clock)*r,r*.16,'#fff671',i);
  }
  if(volume.ready&&kind!==7&&kind!==8){
    const radius=r*(f.depth?Math.sqrt(f.area/Math.PI):1);
    halo(x+radius*.12,y+radius*.32,radius*1.35,'#13051ac9');
    return;
  }
  g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);
  if(!f.depth){
    g.shadowColor='#18042188';g.shadowBlur=r*.15;g.shadowOffsetY=r*.11;
  }
  g.drawImage(f.skin,-1.44-f.cx,-1.44-f.cy,2.88,2.88);
  if(kind===8)shine(g,.65,-1.33,.16+.1*Math.sin(clock*36),'#fffa83',clock*6);
  g.restore();
}
function gameArt(){
  g.save();
  if(shake&&!reduced&&(state==='play'||state==='ending')){
    const dx=rand(-shake,shake),dy=rand(-shake,shake);
    g.translate(dx,dy);
    if(boss?.intro)$('board').style.transform='translate('+dx+'px,'+dy+'px) scale(1.09)';
  }else if($('board').style.transform)$('board').style.transform='';
  if(ice>0||rush>0){
    const glow=g.createRadialGradient(width*.5,height*.5,unit*2,width*.5,height*.5,Math.hypot(width,height)*.5);
    glow.addColorStop(0,'transparent');glow.addColorStop(1,ice>0?'#29bffb70':'#ff640068');
    g.fillStyle=glow;g.fillRect(0,0,width,height);
  }
  if(redFlash){
    g.globalAlpha=redFlash;g.fillStyle='#ff1436';g.fillRect(-25,-25,width+50,height+50);g.globalAlpha=1;
  }
  for(const f of flashes)if(!f.boom)splashJets(f);
  // Keep the boss, its directional shield and its bomb above both renderers.
  const targets=boss?bodies.filter(f=>!f.bossType&&!f.orbit):bodies;
  for(const f of targets)if(!(f.delay>0))drawFruit(f);
  const visible=[];
  for(const f of team){
    const pose=bosses.pose(f);
    bosses.aura(g,pose);
    if(!pose.smoke)visible.push(pose);
  }
  volume.draw(g,visible.length?[...targets,...visible]:targets,width,height,dpr);
  for(const f of targets)if(f.marks)slices.drawMarks(g,f);
  for(const pose of visible){
    if(!volume.ready)bosses.fallback(g,pose);
    if(pose.marks)slices.drawMarks(g,pose);
    bosses.front(g,pose);
    if(pose.bomb)drawFruit(pose.bomb);
  }
  if(boss?.intro){
    const title=team.length===1?boss.bossType.name.toUpperCase():'БОССЫ ×'+team.length;
    lettering(title,width/2,height*.79,Math.min(unit*.94,width*.074),boss.bossType.color,-.045);
  }
  for(const d of drops){
    const r=d.size*Math.min(1,d.life*4);
    if(d.type==='pulp'){
      g.save();g.translate(d.x,d.y);g.rotate(d.spin*d.life);
      g.beginPath();g.moveTo(-r,-r*.45);g.lineTo(r,-r*.9);
      g.quadraticCurveTo(r*.75,r*.8,-r*.25,r);g.closePath();g.clip();
      g.drawImage(slices.faces[d.kind],-r,-r,2*r,2*r);
      g.drawImage(slices.skins[d.kind],-r,-r*1.65,2*r,2*r);
      g.restore();continue;
    }
    if(d.type==='spark'){shine(g,d.x,d.y,r*1.8,'#fff5b7',clock*5);continue}
    const a=Math.atan2(d.vy,d.vx);
    const stretch=1.19+.93*(d.life/d.max);
    if(r>unit*.077){
      g.fillStyle='#49092577';g.beginPath();g.ellipse(d.x,d.y+r*.2,r*stretch,r*.86,a,0,tau);g.fill();
    }
    g.fillStyle=d.color;g.beginPath();g.ellipse(d.x,d.y,r*stretch,r*.82,a,0,tau);g.fill();
    g.fillStyle='#ffffffaa';g.beginPath();g.arc(d.x-r*.24,d.y-r*.23,r*.29,0,tau);g.fill();
  }
  for(const f of flashes){
    g.save();g.translate(f.x,f.y);g.globalCompositeOperation='lighter';
    if(f.boom){
      const p=f.age/.42;g.globalAlpha=1-p;
      halo(0,0,unit*(2+p*5),'#ff8800');
      g.beginPath();g.arc(0,0,unit*5*p,0,tau);g.lineWidth=unit*.24*(1-p);g.strokeStyle='#ffdf62';g.stroke();
    }else bladeFlash(f);
    g.restore();
  }
  for(const t of texts){
    const phase=t.max-t.life;
    g.globalAlpha=Math.min(1,t.life*4.8);
    const size=unit*.68*t.size*(1+Math.sin(Math.min(1,phase*5)*Math.PI)*.23);
    const margin=Math.min(size*t.msg.length*.38,width*.49);
    lettering(t.msg,clamp(t.x,margin,width-margin),Math.max(size,t.y),size,t.color,t.tilt);
  }
  g.restore();
  if(!boss?.intro&&chain>=2&&chainLeft>0){
    const offset=boss?height*.11:0;
    const size=unit*.61*(1+.18*Math.max(0,(chainLeft-chainWindow+.18)/.18));
    const multi=comboMultiplier();
    lettering('КОМБО '+chain+(multi>1?'  ×'+String(multi).replace('.',','):''),width*.5,height*.844-offset,size,'#ffe93b',-.052);
    g.fillStyle='#260c45aa';g.fillRect(width*.5-unit*2.15,height*.902-offset,unit*4.3,5);
    g.fillStyle='#fff371';g.fillRect(width*.5-unit*2.15,height*.902-offset,unit*4.3*chainLeft/chainWindow,5);
  }
}
let previous=performance.now();
function frame(now){
  const dt=Math.max(0,Math.min(.045,(now-previous)/1000));
  previous=now;clock+=dt;
  if(state==='play'||state==='ending')update(dt);
  g.clearRect(0,0,width,height);
  if(state==='menu'||state==='help'||state==='tools')titleArt();else gameArt();
  drawTrails();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
