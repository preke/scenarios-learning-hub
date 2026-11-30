// Virtual proving ground and a separate observer for a short longitudinal road trial.
window.VehicleTwinSync=(()=>{
  const duration=12, dt=0.1;
  function advance(car,mass,grade,power,state,drag,driveFraction){
    const theta=Math.atan(grade/100);
    const traction=Math.min(power*car.torqueLimit*car.ratio*car.efficiency/car.wheelRadius,
      0.55*0.75*mass*9.81*Math.cos(theta));
    const resistance=mass*9.81*(Math.sin(theta)+car.rolling*Math.cos(theta))+drag*state.v*state.v;
    const next=Math.max(0,state.v+dt*(traction*driveFraction-resistance)/mass);
    state.x+=dt*(state.v+next)/2;state.v=next;
  }
  function acquire(car){
    const actual={v:0,x:0},frames=[{t:0,v:0,x:0,grade:0,power:0}];
    for(let t=1;t<=duration;t++){
      const grade=t<=4?0:8,power=t<=8?0.72:0.42;
      for(let i=0;i<10;i++)advance(car,car.curb+car.payloadCapacity,grade,power,actual,0.38,0.97);
      frames.push({t,grade,power,v:Math.round(actual.v*36)/36,x:Math.round(actual.x*10)/10});
    }
    return frames;
  }
  function estimate(session){
    const {frames,at,cadence,loaded}=session;
    const car=session.modelRadius?{...session.car,wheelRadius:session.modelRadius}:session.car;
    let state={x:frames[0].x,v:frames[0].v},prior={...state},last=0;
    const history=[{t:0,prior:0,ref:frames[0].v}];
    for(let t=1;t<=at;t++){
      const frame=frames[t],mass=car.curb+(loaded?car.payloadCapacity:0);
      for(let i=0;i<10;i++)advance(car,mass,frame.grade,frame.power,state,0,1);
      prior={...state};
      history.push({t,prior:prior.v,ref:frame.v});
      if(cadence&&t%cadence===0){state={x:frame.x,v:frame.v};last=t;}
    }
    return {state,prior,last,history};
  }
  function plot(svg,rows){
    const x=t=>22+t*214/duration;
    const top=Math.max(10,Math.ceil(Math.max(...rows.flatMap(r=>[r.ref,r.prior]))*3.6/10)*10);
    const y=v=>68-v*3.6/top*55;
    const line=k=>rows.map(r=>x(r.t)+','+y(r[k])).join(' ');
    svg.innerHTML='<path d="M22 13V68H236" fill="none" stroke="#9facaa"/><text x="2" y="17">'+top+'</text><text x="8" y="69">0</text><polyline points="'+line('ref')+'" stroke="#19765b" stroke-width="2.5" fill="none"/><polyline points="'+line('prior')+'" stroke="#a05d26" stroke-width="2" stroke-dasharray="4 3" fill="none"/><text x="22" y="85">0 s</text><text x="210" y="85">12 s</text>';
  }
  function mount({snapshot,persist,onChange}){
    const el=id=>document.getElementById(id);
    function render(current=snapshot()){
      const s=current.state.wholeTwin?.syncRun;
      el('sync-lab').hidden=!s;
      el('sync-bind').textContent=s?'按当前配置重新试车':'模拟试车 12 秒';
      el('sync-stale').hidden=!s||s.key===current.key;
      if(!s){el('sync-id').textContent='开始试车后，这里会显示样车编号和记录版本。';return '等待试车';}
      const result=estimate(s),obs=s.frames[s.at];
      const tag=s.id+' · 记录 '+s.rev+' · '+(s.key===current.key?'与当前配置匹配':'来自之前的配置');
      el('sync-id').textContent=tag;
      el('sync-time').value=String(s.at);el('sync-period').value=String(s.cadence);el('sync-load').checked=s.loaded;
      el('sync-time-label').textContent=s.at+' 秒 · '+(obs.grade?obs.grade+'% 上坡':'平路');
      const speed=v=>(v*3.6).toFixed(1);
      const observed=speed(obs.v),predicted=speed(result.prior.v);
      const difference=Number((predicted-observed).toFixed(1));
      el('sync-observed').textContent=observed+' km/h';
      el('sync-predicted').textContent=predicted+' km/h';
      el('sync-estimated').textContent=speed(result.state.v)+' km/h';
      const verdict=difference?'模型比样车'+(difference>0?'快':'慢')+' '+Math.abs(difference).toFixed(1)+' km/h。':'两个车速读数相同。';
      el('sync-verdict').textContent='第 '+s.at+' 秒，'+verdict;
      el('sync-feedback').textContent=!s.at?'起点的车速相同。把回放拖到上坡时，再调整模型。':
        !s.loaded?'样车满载，模型按空车计算。勾选满载重量，看看偏差怎么变。':
        s.cadence===1?'模型每秒都用样车记录校正。改成只在起点校正，再看坡上的偏差。':
        '保留这个校正间隔，拖动回放，观察两次校正之间的预测。';
      if(s.loaded&&!s.cadence&&s.at)el('sync-feedback').textContent='模型只在起点使用了样车记录。拖到第 12 秒，再比较每秒校正的结果。';
      el('sync-age').textContent='最近一次校正在第 '+result.last+' 秒。';
      el('sync-distance').textContent='距起点：样车 '+obs.x.toFixed(1)+' m，模型预测 '+result.prior.x.toFixed(1)+' m，校正后 '+result.state.x.toFixed(1)+' m。';
      plot(el('sync-chart'),result.history);
      return tag+'，'+el('sync-verdict').textContent+'最近同步于第 '+result.last+' 秒。';
    }
    const commit=()=>{render();persist();onChange();};
    el('sync-bind').onclick=()=>{
      const {state,key,car}=snapshot(),book=state.wholeTwin??={};
      const id=book.syncRun?.id||car.type.toUpperCase()+'-'+Math.random().toString(36).slice(2,8).toUpperCase();
      const wheel=book.proposals?.frontwheelL;
      const modelRadius=wheel?wheel.value/(20*Math.PI):null;
      book.syncRun={modelRadius,id,rev:(book.syncRun?.rev||0)+1,key,car,frames:acquire(car),at:5,cadence:1,loaded:false};commit();
    };
    function change(key,val){
      const s=snapshot().state.wholeTwin?.syncRun;if(s){s[key]=val;commit();}
    }
    el('sync-time').oninput=e=>change('at',+e.target.value);
    el('sync-period').onchange=e=>change('cadence',+e.target.value);
    el('sync-load').onchange=e=>change('loaded',e.target.checked);
    function meanError(session){
      const rows=estimate({...session,at:duration}).history.slice(1);
      return rows.reduce((sum,r)=>sum+Math.abs(r.prior-r.ref)*3.6,0)/rows.length;
    }
    return {render,meanError};
  }
  return {mount};
})();
