// Parameters shared between the module benches, the installed sample and the proving ground.
window.VehicleRoadLab=(()=>{
  const $=id=>document.getElementById(id);
  function configuration(base,state){
    const kit=state.subsystemStudio?.fitted?.drive?.kit;
    const gear=mode=>window.MotorDesign.run('drive',kit,mode,base.type).signal;
    const fitted=state.subsystemStudio?.fitted||{};
    const aero=fitted.aero?window.VehicleFixtures.aero(fitted.aero.kit,base.type,80):null;
    return {...base,wheelRadius:fitted.can?window.VehicleFixtures.wheels[base.type].radius:base.wheelRadius,dragFactor:aero?.dragFactor??.40,canKit:fitted.can?.kit,ratio:kit?gear(0).ratio:base.ratio,high:kit?gear(1).ratio:base.ratio,
      torqueLimit:kit?gear(0).torque:base.torqueLimit,rpmLimit:base.type==='bev'?7200:5300,
      twoGears:Boolean(kit),driveSource:kit?'已装两挡齿组':'参考传动'};
  }
  const roadEfficiency={ice:.775,bev:.82,hev:.80};
  function trace(car,condition,load){
    const hill=condition==='hill',target=hill?30:80,ratio=hill?car.ratio:car.high;
    const radius=car.wheelRadius,eta=roadEfficiency[car.type];
    const mass=car.curb+load*car.payloadCapacity;
    const maxSpeed=car.rpmLimit/ratio*radius*2*Math.PI/60;
    const points=[target];let v=target/3.6;
    for(let i=0;i<120;i++){
      const slope=hill&&i>=40 ? .08 : 0,angle=Math.atan(slope);
      const resistance=mass*9.81*(Math.sin(angle)+car.rolling*Math.cos(angle))+(car.dragFactor??.40)*v*v;
      const available=v>maxSpeed?0:Math.min(.55*car.torqueLimit*ratio*eta/radius,.41*mass*9.81*Math.cos(angle));
      // A simple speed governor requests just enough force to maintain the target when possible.
      const demand=slope>0?available:resistance+mass*(target/3.6-v);
      v=Math.max(0,v+.1*(Math.min(available,demand)-resistance)/mass);
      if(i%10===9)points.push(v*3.6);
    }
    return points;
  }
  function plot(lines,target,at){
    const values=[target,...lines.flatMap(line=>line.points)],low=Math.max(0,Math.floor((Math.min(...values)-2)/5)*5);
    const high=Math.ceil((Math.max(...values)+2)/5)*5;
    const x=t=>35+t*21,y=v=>121-(v-low)*96/(high-low);
    const route=points=>points.map((v,t)=>x(t).toFixed(1)+','+y(v).toFixed(1)).join(' ');
    $('road-chart').innerHTML='<g fill="#50685e" font-size="10"><text x="2" y="13">km/h</text><text x="8" y="29">'+high+'</text><text x="8" y="123">'+low+'</text><text x="31" y="142">0 s</text><text x="262" y="142">12 s</text></g><path d="M35 25V121H287" fill="none" stroke="#afc0b9"/><path d="M35 '+y(target)+'H287" stroke="#a5b1ac" stroke-dasharray="2 3"/>'+
      lines.map(l=>'<polyline points="'+route(l.points)+'" fill="none" stroke="'+l.color+'" stroke-width="2.5" stroke-dasharray="'+l.dash+'"/>').join('')+
      (at==null?'':'<path d="M'+x(at)+' 25V122" stroke="#6a7971"/>'+lines.map(l=>'<circle cx="'+x(at)+'" cy="'+y(l.points[at])+'" r="3" fill="'+l.color+'"/>').join(''));
    $('road-legend').replaceChildren(...lines.map(l=>{const tag=document.createElement('span');tag.style.borderColor=l.color;tag.style.borderTopStyle=l.dash?'dashed':'solid';tag.textContent=l.name;return tag;}));
  }
  // A comparison must point to a completed trial of the previous build on this route and load.
  function comparisonRun(r,currentKey,beforeKey){
    if(!beforeKey||beforeKey===currentKey)return null;
    const slot=r.condition+'/'+r.load;
    const record=r.roadTests?.[slot+'/'+beforeKey]||r.roadTests?.[slot];
    return record?.key===beforeKey&&record.measured?.length===13&&record.measured.every(Number.isFinite)?record:null;
  }
  function readingHint(sample,hill,target,trial){
    const at=trial.at??12,speed=trial.measured[at],bus=trial.instrument?.[at];
    const minimum=Math.min(...trial.measured),minimumAt=trial.measured.indexOf(minimum),limit=target-.5;
    const readings=sample+'，轮端参考车速在第 '+at+' 秒为 '+speed.toFixed(1)+' km/h。全程最低 '+minimum.toFixed(1)+' km/h，首次出现在第 '+minimumAt+' 秒，验收下限为 '+limit+' km/h。';
    let signal='';
    if(bus && (bus.value==null||bus.value.toFixed(1)!==speed.toFixed(1))){
      signal='先核对第 '+at+' 秒的 CAN 状态“'+bus.status+'”'+(bus.value==null?'，此刻仪表没有有效车速。':'，仪表显示 '+bus.value.toFixed(1)+' km/h。')+'用轮端曲线判断样车是否保持车速。';
    }
    const next=minimum<limit
      ?'保持载荷、路线和其余模块不变，只换传动齿组，复测后比较'+(hill?'入坡后':'巡航段')+'的最低车速。'
      :'回放整段曲线，选出一个能支持你判断的时刻。这个读数和全程最低值各说明什么？';
    return readings+signal+next;
  }
  function mount({getState,getBase,persist,refresh,onGuide}){
    function store(){
      const r=getState().roadWorkshop??={};r.condition??='hill';r.load??=1;return r;
    }
    const current=()=>configuration(getBase(),getState());
    const plans=window.ModulePlans;
    function choicesForCar(){
      const state=getState(),type=getBase().type,r=store();
      return window.MotorDesign.ids(type).map(id=>{
        const choices=plans.choices(state,type,id);
        const preferred=r.selection?.[id]||state.subsystemStudio?.fitted?.[id]?.key;
        return {id,choices,selected:choices.find(p=>p.key===preferred)||choices.at(-1)};
      });
    }
    function changed(items){
      const fitted=getState().subsystemStudio?.fitted||{};
      return items.some(row=>!row.selected||row.selected.key!==fitted[row.id]?.key);
    }
    function selectPlans(items){
      const st=getState(),db=st.subsystemStudio;
      if(items.some(row=>!row.selected))return false;
      if(changed(items)){
        const r=store();
        if(plans.configured(st,getBase().type)){
          r.beforeKey=JSON.stringify([current(),db.fitted]);
          r.compare=true;
        }
        db.fitted=Object.fromEntries(items.map(row=>[row.id,structuredClone(row.selected)]));
        db.integration=null;
      }
      return true;
    }
    $('saved-modules').onchange=e=>{
      const id=e.target.dataset.plan;if(!id)return;
      (store().selection??={})[id]=e.target.value;persist();render();refresh();
    };
    // Keep an earlier speed recording when the installed sample and road conditions still match.
    function priorRun(r,slot,key,car,fitted){
      const old=r.trials?.[slot]||r.prediction;
      if(!Array.isArray(old?.measured)||old.measured.length!==13||!old.measured.every(Number.isFinite))return null;
      let saved;
      try{saved=JSON.parse(old.key)}catch{return null}
      if(!Array.isArray(saved)||!saved[0])return null;
      const [sample,,kits,condition,load]=saved;
      const fields=['type','frame','ratio','high','energy','curb','payloadCapacity','torqueLimit','rpmLimit','wheelRadius','rolling'];
      if(condition!==r.condition||load!==r.load||fields.some(k=>sample[k]!==car[k])||
        JSON.stringify(kits)!==JSON.stringify(fitted)||JSON.stringify(sample.installed)!==JSON.stringify(car.installed))return null;
      return {key,measured:old.measured,at:old.at??12,draft:old.draft,conclusion:old.conclusion};
    }
    function setup(){
      const state=getState(),r=store(),car=current();
      const key=JSON.stringify([car,state.subsystemStudio?.fitted||{}]);
      const slot=r.condition+'/'+r.load+'/'+key;
      const records=r.roadTests??={};
      if(!records[slot]){
        const oldSlot=r.condition+'/'+r.load;
        const previous=records[oldSlot]?.key===key?records[oldSlot]:priorRun(r,oldSlot,key,car,state.subsystemStudio?.fitted||{});
        if(previous)records[slot]=previous;
      }
      const trial=records[slot]?.key===key?records[slot]:null;
      return {r,car,key,slot,trial,target:r.condition==='hill'?30:80};
    }
    function progress(done){
      const labels=$('road-steps').children;
      for(let i=0;i<labels.length;i++){
        const item=labels[i];
        item.dataset.state=i<done?'done':i===done?'active':'pending';
        item.setAttribute('aria-label',item.textContent+(i<done?'，已完成':i===done?'，当前步骤':'，待完成'));
        if(i===done)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
      }
      $('road-progress').textContent=done===3?'本次试车已完成 · 3 / 3':'本次试车已完成 '+done+' / 3 · 当前步骤为'+labels[done].textContent;
    }
    function render(){
      const items=choicesForCar();
      if(items.some(row=>!row.selected))return;
      const {r,car,key,target,trial:existing,slot}=setup();
      const trial=changed(items)?null:existing;
      const measured=trial?.measured,at=trial?.at??12;
      const done=trial?.conclusion?3:measured?2:trial?1:0;
      progress(done);
      const loadName=r.load===1?'满载':r.load===0?'空载':'半载';
      const hill=r.condition==='hill';
      $('road-mission').textContent=loadName+'样车'+(hill?'上 8% 坡':'平路巡航')+'，能维持 '+target+' km/h 吗？';
      const settings=$('road-settings'),settingsKey=key+':'+done;
      if(settings.dataset.view!==settingsKey){settings.open=done===0;settings.dataset.view=settingsKey}
      $('road-condition').value=r.condition;$('road-load').value=r.load;
      const ratios=car.twoGears?'低挡 '+car.ratio.toFixed(1)+'∶1 / 高挡 '+car.high.toFixed(1)+'∶1':'教学等效速比 '+car.ratio.toFixed(1)+'∶1';
      $('road-config').textContent=car.driveSource+' · '+ratios+' · 道路试验等效传动效率 '+(roadEfficiency[car.type]*100).toFixed(1)+'%';
      const typeName={ice:'燃油样车',hev:'48 V 轻混样车',bev:'纯电样车'}[car.type];
      $('road-sources').textContent='选择每个模块通过双工况测试的方案，再确认装车。';
      $('saved-modules').replaceChildren(...items.map(({id,choices,selected})=>{
        const row=document.createElement('label'),sel=document.createElement('select');sel.dataset.plan=id;
        row.append(window.MotorDesign.modules[id].name);
        choices.forEach(p=>sel.add(new Option(plans.label(id,p),p.key)));
        sel.value=selected.key;row.append(sel);return row;
      }));
      $('module-receipts').replaceChildren(...items.map(({id,selected})=>{
        const block=document.createElement('details'),summary=document.createElement('summary');
        const definition=window.MotorDesign.modules[id];
        summary.textContent=definition.name;block.append(summary);
        definition.cases.forEach((name,mode)=>{
          const line=document.createElement('p');
          const checks=selected.evidence?.[mode]||window.MotorDesign.run(id,selected.kit,mode,car.type,{cargo:selected.cargo}).checks;
          line.textContent=name+' · '+checks.map(c=>c.name+' '+c.value+'（'+c.limit+'）').join(' / ');block.append(line);
        });
        return block;
      }));
      const drivePlan=items.find(row=>row.id==='drive').selected;
      $('road-sample-line').textContent=typeName+' · '+plans.label('drive',drivePlan)+' · '+loadName+' · '+(hill?'8% 坡道':'平路巡航');
      if(changed(items))$('road-config').textContent='待确认的模块方案见下表。';
      $('road-brief').textContent=r.condition==='hill'?'以 30 km/h 入场，4 秒后驶上 8% 坡。固定 55% 转矩请求，能维持入坡车速吗？':'以 80 km/h 进入平路，检验高挡能否维持巡航车速。';
      if(car.type==='hev')$('road-brief').textContent+=' 本工况关闭电助力，可在专项试验中测试 48 V 助力。';
      const gearWhy=$('road-gear-why'),gearLocation=measured?$('road-return'):$('road-brief');
      if(gearLocation.nextElementSibling!==gearWhy)gearLocation.after(gearWhy);
      const sample=typeName+'，'+loadName+'，'+(hill?'8% 坡道低挡':'平路高挡巡航')+(car.type==='hev'?'（电助力关闭）':'');
      $('road-guide-start').hidden=!onGuide||!!measured;
      $('road-guide-start').onclick=e=>{
        const action=hill
          ?'保持样车配置和载荷不变。运行 12 秒，在回放里标出第 4 秒入坡，观察入坡后车速是否偏离 30 km/h。'
          :'保持样车配置和载荷不变，以 80 km/h 运行 12 秒平路巡航。先找车速曲线的最低点，再对照 80 km/h 目标线。';
        onGuide?.('start',sample+'。'+action,e.currentTarget);
      };
      $('road-reading-guide').hidden=!measured;
      $('road-guide-analysis').hidden=!onGuide;
      $('road-guide-analysis').onclick=e=>{if(measured)onGuide?.('analysis',readingHint(sample,hill,target,trial),e.currentTarget)};
      $('road-status').textContent=[
        r.roadTests[slot]?'样车配置已变化，请重新确认试车条件。':'各总成的实验均已通过。确认所选的方案与试车条件。',
        '工况已确认，运行 12 秒并观察车速。','拖动回放，选一个能支持你判断的时刻。','已保存本次试车的读数与判断。'
      ][done];
      $('road-confirm').hidden=done!==0;
      $('road-test').hidden=done!==1;
      $('road-review').hidden=done!==2;$('road-conclusion').hidden=done!==3;
      $('road-return').hidden=done<2;
      $('road-evidence').hidden=$('road-replay').hidden=!measured;$('road-time').value=at;
      const beforeKey=trial?.conclusion?.beforeKey??r.beforeKey;
      const comparison=measured&&comparisonRun(r,key,beforeKey);
      $('road-before-label').hidden=!comparison;$('road-before').checked=!!comparison&&!!r.compare;
      $('road-performance').textContent='';
      if(measured){
        const lines=[{name:'当前样车',color:'#176d58',dash:'',points:measured}];
        if(comparison&&r.compare)lines.push({name:'装车前的试车记录（同路线、同载荷）',color:'#6876af',dash:'4 3',points:comparison.measured});
        plot(lines,target,at);
        $('road-chart-title').textContent=(hill?'坡道':'巡航')+'车速 · 虚线基准 '+target+' km/h';
        const minimum=Math.min(...measured);
        $('road-reading-why').textContent='这次试车的验收下限是 '+target+' − 0.5 = '+(target-.5)+' km/h。全程最低车速为 '+minimum.toFixed(1)+' km/h，首次出现在第 '+measured.indexOf(minimum)+' 秒。将回放移到这一秒，再选出你想引用的读数。';
        const bus=trial.instrument?.[at],v=measured[at]/3.6;
        $('road-signals').replaceChildren();
        for(const [name,value] of [['轮端参考车速',measured[at].toFixed(1)+' km/h'],['CAN 仪表',bus?.value!=null?bus.value.toFixed(1)+' km/h · '+bus.status:bus?.status||'未记录'],['克服风阻所需功率',(car.dragFactor*v*v*v/1000).toFixed(2)+' kW']]){
          const cell=document.createElement('div'),small=document.createElement('small'),strong=document.createElement('strong');
          small.textContent=name;strong.textContent=value;cell.append(small,strong);$('road-signals').append(cell);
        }
        $('road-performance').textContent='最低车速 '+minimum.toFixed(1)+' km/h · '+(minimum>=target-.5?'达到试车要求':'低于试车要求');
        $('road-frame').textContent=at+' s · '+measured[at].toFixed(1)+' km/h';
      }
      if(done===2&&$('road-note').value!==(trial.draft||'')){
        $('road-note').value=trial.draft||'';$('road-note').setCustomValidity('');
      }
      if(done===3){
        const decision=trial.conclusion,sec=decision.at;
        $('road-saved-note').textContent=decision.note;
        $('road-citation').textContent='引用第 '+sec+' 秒 · 车速 '+measured[sec].toFixed(1)+' km/h';
      }
      const part=r.part||(car.type==='bev'?'powertrain':'engine');
      $('road-return').textContent='返回模块复验 →';
      $('road-return').href=r.unit?'#systems?'+new URLSearchParams({car:car.type,part,unit:r.unit,stage:'test'}):'#parts?'+new URLSearchParams({car:car.type,part,stage:'test'});
      if(done===3){
        const drivePart=car.type==='bev'?'powertrain':'engine';
        if(Math.min(...measured)<target-.5){
          $('road-return').textContent='调整传动组合，再测同一工况 →';
          $('road-return').href='#systems?'+new URLSearchParams({car:car.type,part:drivePart,unit:'drive',stage:'test'});
        }
      }
    }
    for(const [id,field] of [['road-condition','condition'],['road-load','load']])$(id).onchange=e=>{
      store()[field]=field==='load'?Number(e.target.value):e.target.value;persist();render();refresh();
    };
    function updateTrial(){persist();render();refresh()}
    $('road-confirm').onclick=()=>{
      if(!selectPlans(choicesForCar()))return;
      const {r,key,slot,trial}=setup();
      if(trial){updateTrial();return;}
      if(!trial){r.roadTests[slot]={key};updateTrial();$('road-test').focus()}
    };
    $('road-test').onclick=()=>{
      const {r,car,trial}=setup();if(!trial||trial.measured||!plans.configured(getState(),car.type)||changed(choicesForCar()))return;
      trial.measured=trace(car,r.condition,r.load);
      const receiver=window.VehicleFixtures.newReceiver(),cfg=window.VehicleFixtures.canSettings(car.canKit,car.type);
      trial.instrument=trial.measured.map((speed,i,points)=>{
        if(i)for(let sample=1;sample<=10;sample++){
          window.VehicleFixtures.advance(receiver,cfg,points[i-1]+(speed-points[i-1])*sample/10);
        }
        return window.VehicleFixtures.read(receiver,cfg);
      });
      trial.at=12;updateTrial();$('road-time').focus();
    };
    $('road-before').onchange=e=>{store().compare=e.target.checked;persist();render()};
    $('road-time').oninput=e=>{const {trial}=setup();if(trial?.measured){trial.at=Number(e.target.value);persist();render()}};
    $('road-note').oninput=e=>{
      const {trial}=setup();if(!trial?.measured||trial.conclusion)return;
      e.target.setCustomValidity('');trial.draft=e.target.value;persist();
    };
    $('road-review').onsubmit=e=>{
      e.preventDefault();const {r,key,trial}=setup();if(!trial?.measured)return;
      const field=$('road-note'),note=field.value.trim();
      if(!note){field.setCustomValidity('请写下一句试车判断。');field.reportValidity();return}
      trial.conclusion={note,at:trial.at??12};
      if(comparisonRun(r,key,r.beforeKey))trial.conclusion.beforeKey=r.beforeKey;
      delete trial.draft;updateTrial();$('road-revise').focus();
    };
    $('road-revise').onclick=()=>{
      const {trial}=setup();if(!trial?.conclusion)return;
      trial.at=trial.conclusion.at;trial.draft=trial.conclusion.note;delete trial.conclusion;
      updateTrial();$('road-note').focus();
    };
    return {render,context:()=>({
      title:'整车装配与试车',question:$('road-mission').textContent,controls:[$('road-sample-line').textContent],
      criterion:'全程最低车速达到目标车速减 0.5 km/h。',
      metrics:[$('road-config').textContent,...($('road-evidence').hidden?[]:[$('road-frame').textContent,$('road-performance').textContent])],
      feedback:$('road-status').textContent
    })};
  }
  return {configuration,mount};
})();
