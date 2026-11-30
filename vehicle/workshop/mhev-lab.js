// Classroom comparison of 48 V assist and regenerative braking.
window.MhevLab=(()=>{
  const nominal=.50, assistPower=6, regenPower=8, floor=30, ceiling=80;
  const socDelta=(kw,seconds,capacity)=>kw*seconds/(36*capacity);
  function drive(car,{soc=60,grade=8,assist=true,regen=false,coupled=true,capacity=nominal,efficiency=.9}={}){
    const mass=Number(car.curb)+Number(car.payloadCapacity),angle=Math.atan(grade/100);
    const resistance=mass*9.81*(Math.sin(angle)+car.rolling*Math.cos(angle));
    const grip=.55*.75*mass*9.81*Math.cos(angle),dt=.1;
    let speed=30/3.6,energy=soc/100*capacity,active=0;
    const samples=[{time:0,speed:30,soc,kw:0}];
    for(let i=0;i<300;i++){
      const t=i*dt;
      const engine=regen||!coupled?0:Math.min(grip,car.torqueLimit*.55*car.ratio*car.efficiency/car.wheelRadius);
      let kw=0,extra=0;
      if(regen&&coupled&&speed>0){
        const available=Math.max(0,.5*mass*speed**2/dt-Math.max(0,resistance)*speed);
        kw=-Math.min(regenPower,grip*speed*.8/1000,available*.8/1000,Math.max(0,ceiling/100*capacity-energy)*3600/dt);
        extra=1000*kw/(.8*speed);
      }else if(!regen&&assist&&coupled&&t<20&&speed>0){
        const request=Math.min(assistPower,Math.max(0,grip-engine)*speed/(1000*efficiency*car.efficiency));
        kw=Math.min(request,Math.max(0,energy-floor/100*capacity)*3600/dt);
        extra=1000*efficiency*kw*car.efficiency/speed;
        if(kw>1e-9)active=t+dt*kw/request;
      }
      energy-=kw*dt/3600;
      speed=Math.max(0,speed+(engine+extra-resistance)*dt/mass);
      samples.push({time:(i+1)*dt,speed:speed*3.6,soc:100*energy/capacity,kw});
    }
    return {samples,exit:active,end:samples.at(-1),at20:samples[200]};
  }
  let hooks,road,signature='',ctx={};
  const number=(v,d=1)=>Number(v).toFixed(d);
  function plot(series,property,label){
    const colors=['#176a59','#b26133'];const low=Math.floor(Math.min(...series.flatMap(s=>s.samples.map(p=>p[property])))),high=Math.max(low+1,Math.ceil(Math.max(...series.flatMap(s=>s.samples.map(p=>p[property])))));
    const lines=series.map((s,i)=>'<polyline fill="none" stroke="'+colors[i]+'" stroke-width="2.7" '+(i?'stroke-dasharray="5 4"':'')+' points="'+s.samples.filter((_,j)=>j%5===0).map(p=>(35+p.time*8.9).toFixed(1)+','+(88-(p[property]-low)*70/(high-low)).toFixed(1)).join(' ')+'"/>').join('');
    return '<svg viewBox="0 0 320 111" role="img" aria-label="'+label+'"><path fill="none" stroke="#a9bcb3" d="M34 15V89H305"/>'+lines+'<g fill="#48655a" font-size="10"><text x="3" y="20">'+high+'</text><text x="3" y="89">'+low+'</text><text x="34" y="106">0 s</text><text x="279" y="106">30 s</text></g></svg>';
  }
  function roadPanel(car,s){
    const options=s.options||{soc:60,grade:8,regen:false,coupled:true};
    road.innerHTML='<h3>满载上坡，20 秒电助力能带来什么变化？</h3><p>使用当前样车的质量、传动比和前轴参数。两次试车均以 30 km/h 入坡。</p>'+
      '<div class="mh-controls"><label>试车工况 <select data-mode><option value="assist">上坡助力</option><option value="regen">减速回收</option></select></label><label>入段 SOC <input type="number" data-soc min="30" max="80" required> %</label><label>坡度 <input type="number" data-grade min="-12" max="12" required> %</label><label><input data-clutch type="checkbox"> 接合离合器</label><button data-run>运行对照试验</button></div><div data-road-result aria-live="polite"></div>';
    const q=x=>road.querySelector(x);
    q('[data-soc]').value=options.soc;q('[data-grade]').value=options.grade;q('[data-mode]').value=options.regen?'regen':'assist';q('[data-clutch]').checked=options.coupled;
    const refresh=()=>{const last=s.run;const panel=q('[data-road-result]');if(!last){panel.textContent='运行后对比车速曲线与电池能量变化。';return}
      if(last.key!==signature){panel.textContent='样车配置已变化，请重新运行。';return}
      const a=drive(car,last),b=drive(car,{...last,assist:false,coupled:last.regen?false:last.coupled});
      const msg='第 20 秒车速 '+number(a.at20.speed)+' / '+number(b.at20.speed)+' km/h，结束 SOC '+number(a.end.soc,2)+'%。'+(last.regen?' 回收到电池 '+number((a.end.soc-last.soc)*nominal*10,1)+' Wh。':' 助力持续 '+number(a.exit)+' s。');
      panel.innerHTML='<strong>'+msg+'</strong>'+plot([a,b],'speed','车速变化')+'<small>车速（km/h） · 绿实线为所选工况，橙虚线为关闭电助力或回收的对照。</small>';
      ctx.road={title:'48 V 满载试车',question:'短时助力和减速回收如何影响车速与电量？',metrics:[msg],feedback:'按相同工况比较两条曲线。'};};
    q('[data-mode]').onchange=()=>{const brake=q('[data-mode]').value==='regen';q('[data-grade]').value=brake?-3:8;};
    q('[data-run]').onclick=()=>{if(!q('[data-soc]').reportValidity()||!q('[data-grade]').reportValidity())return;
      const opts={soc:+q('[data-soc]').value,grade:+q('[data-grade]').value,regen:q('[data-mode]').value==='regen',coupled:q('[data-clutch]').checked};
      s.options=opts;s.run={...opts,key:signature};refresh();hooks.persist();hooks.onChange();};
    refresh();
  }
  function render(){
    const car=hooks.getVehicle(),active=car.type==='hev';
    road.hidden=!active;
    if(!active){signature='';return}
    const key=JSON.stringify([car.frame,car.ratio,car.curb,car.payloadCapacity,car.energy,[...car.installed].sort()]);
    if(signature===key)return;signature=key;ctx={};
    const s=hooks.getState().mhevLab??={};roadPanel(car,s);
  }
  function mount(options){hooks=options;road=document.getElementById('mhev-road');}
  return {socDelta,drive,mount,render,context:stage=>ctx[stage]||{title:'48 V 满载试车',question:'助力何时退出？'}};
})();
