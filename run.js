// A run owns its upgrades. Wave time counts only active play.
const journey=(()=>{
  const stages=[
    {goal:14,seconds:15,fruit:[0,1,2,3,6],bonus:[7,18,19,20],title:'Проведи быстрым свайпом от края до края фрукта'},
    {goal:20,seconds:18,fruit:[4,5],bonus:[12],title:'Сливы, лимоны и ледяная груша',first:12},
    {goal:26,seconds:21,fruit:[9,10],bonus:[14],title:'Питайя, персик и долгое комбо. Берегись бомб!',first:14},
    {goal:32,seconds:24,fruit:[11],bonus:[15],title:'Кокос даёт защиту от одной ошибки',first:15},
    {goal:40,seconds:27,fruit:[],bonus:[16],title:'Гранат даёт 6 опыта за разрез',first:16},
    {goal:48,seconds:30,fruit:[],bonus:[17,13],title:'Лунная дыня даёт лёд и двойные очки',first:17}
  ];
  function stageAt(index){
    if(index<stages.length)return stages[index];
    const step=Math.min(5,index-5);
    const goal=48+6*step,seconds=30+2*step;
    // Rotate the guaranteed opening bonus without growing the random pool.
    const first=[13,15,16,12,17,14,7][(index-6)%7];
    return {goal,seconds,first,title:'Волна '+(index+1)+' · '+seconds+' с · '+goal+' XP'};
  }
  const rewards={
    aim:{id:'ice',title:'Ледяной старт',change:'8 с замедления',note:'В начале следующей волны.',kind:12},
    chain:{id:'double',title:'Золотой старт',change:'Очки ×2 на 8 с',note:'В начале следующей волны.',kind:7},
    guard:{id:'shield',title:'Запасной щит',change:'+1 щит',note:'Поглотит один удар или промах.',kind:15}
  };
  // Integer units keep the displayed increment and the applied cap identical.
  // Time is stored in milliseconds, relative sizes and probabilities in percent.
  const balance={
    blade:{group:'aim',title:'Ширина лезвия',note:'Шире след и зона разреза фруктов.',kind:19,
      start:100,step:25,cap:200},
    size:{group:'aim',title:'Размер фруктов',note:'Легче попасть по мелким фруктам.',kind:0,
      start:100,step:8,cap:132},
    flight:{group:'aim',title:'Время полёта',note:'Больше времени поймать фрукты вместе.',kind:9,
      start:100,step:8,cap:132},
    combo:{group:'chain',title:'Окно комбо',note:'Больше времени между ударами.',kind:14,
      start:1750,step:100,cap:2150,ms:true},
    power:{group:'chain',title:'Сила комбо',note:'Больше очков за каждую ступень серии.',kind:7,
      start:100,step:10,cap:140},
    grace:{group:'guard',title:'Защита после промаха',note:'Второй пропуск подряд не заберёт жизнь.',kind:15,
      start:520,step:50,cap:720,ms:true},
    bomb:{group:'guard',title:'Шанс бомбы',note:'Меньше бомб в обычных бросках.',kind:8,
      start:20,step:-2,cap:12,from:3}
  };
  const ids=Object.keys(balance);
  const number=n=>String(n).replace('.',',');
  const format=(stat,n,delta=false)=>stat.ms?number(n/1000)+' с':n+(delta?' п.п.':'%');
  function create(){
    const stats=Object.fromEntries(ids.map(id=>[id,balance[id].start]));
    const taken=[];
    let offered=[],stage=stageAt(0);
    return {
      index:0,xp:0,time:0,shields:0,taken,stats,
      defeated:false,
      get stage(){return stage},
      get next(){return stageAt(this.index+1)},
      get remaining(){return Math.max(0,Math.ceil(stage.seconds-this.time))},
      get quota(){return !this.remaining&&this.xp>=stage.goal},
      get bossWave(){return (this.index+1)%3===0},
      get done(){return this.quota&&(!this.bossWave||this.defeated)},
      pool(key){return stages.slice(0,this.index+1).flatMap(s=>s[key])},
      gain(kind,small){
        this.xp=Math.min(this.stage.goal,this.xp+(small?1:kind===16?6:2));
      },
      offer(){
        if(!this.done)return [];
        if(offered.length)return offered;
        const pool=[];
        for(const id of ids){
          const stat=balance[id],before=stats[id];
          if(this.index+2<(stat.from||1))continue;
          const limit=stat.step>0?Math.min:Math.max;
          const after=limit(stat.cap,before+stat.step);
          if(before===after)continue;
          const delta=(after>before?'+':'−')+format(stat,Math.abs(after-before),true);
          const change=delta+' · '+format(stat,before)+' → '+format(stat,after);
          pool.push({id,...stat,before,after,change});
        }
        // Keep the last investment available for a focused build, until capped.
        for(const group of ['aim','chain','guard']){
          const choices=pool.filter(c=>c.group===group);
          if(!choices.length){offered.push({group,...rewards[group]});continue}
          const same=choices.find(c=>c.id===(taken.at(-1)??'blade'));
          offered.push(same||choices[Math.floor(Math.random()*choices.length)]);
        }
        return offered;
      },
      advance(id){
        const card=offered.find(c=>c.id===id);
        if(!card||!this.done)return false;
        if(balance[id]){
          stats[id]=card.after;
          taken.push(id);
        }else if(id==='shield')this.shields++;
        offered=[];
        stage=stageAt(++this.index);
        this.xp=this.time=0;
        this.defeated=false;
        return true;
      },
      names(){return [...new Set(taken)].map(id=>balance[id].title+' '+format(balance[id],stats[id]))}
    };
  }
  return {create,balance};
})();
