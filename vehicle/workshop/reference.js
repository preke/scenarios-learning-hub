(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const names = {frame:'承载车架', drive:'动力总成', energy:'储能总成', transmission:'传动总成', wheels:'轮端与悬架', control:'电控与线束', body:'车身覆盖件'};
  const car = {
    hev:{record:'hev', initial:'isg'},
    ice:{record:'ice', initial:'engine', groups:12},
    bev:{record:'bev', initial:'powertrain', groups:12}
  };
  const targets = {
    battery48:['energy'],isg:['drive','control'],skin:['body'],cas:['body'],frame:['frame'],engine:['drive','transmission'],tank:['energy'],
    exhaust:['drive'],cooling:['drive'],frontaxle:['wheels'],front2:['wheels'],
    rearaxle:['wheels'],reararms:['wheels'],steering:['wheels'],
    traction:['energy'],battery:['energy'],inverter:['control'],controller:['control'],
    edrive:['drive','transmission'],powertrain:['drive','transmission'],
    frontwheelL:['wheels'],frontwheelR:['wheels'],rearwheelL:['wheels'],rearwheelR:['wheels']
  };
  const reverse = {
    hev:{frame:'frame',drive:'isg',energy:'battery48',transmission:'engine',wheels:'frontaxle',control:'isg',body:'skin'},
    ice:{frame:'frame',drive:'engine',energy:'tank',transmission:'engine',wheels:'frontaxle',control:null,body:'skin'},
    bev:{frame:'frame',drive:'powertrain',energy:'battery',transmission:'powertrain',wheels:'front2',control:'controller',body:'cas'}
  };
  let type='hev', current=null;
  let bench=null, atlas=null, tutor=null, studio=null, trials=null, design=null, road=null, project=null;
  const storageKey='iherd.vehicle-workshop.cars.48v.v2';
  let states={};
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(saved && typeof saved==='object' && !Array.isArray(saved)) states=saved;
    else {
      const prior=JSON.parse(localStorage.getItem('iherd.vehicle-workshop.cars.v1'))||{};
      for(const key of ['ice','bev'])if(prior[key])states[key]=prior[key];
      const old=JSON.parse(localStorage.getItem('iherd.motor-lab.undergrad.v1'));
      const oldType=old?.motorBuild?.config?.type||old?.projectBuild?.drafts?.architecture?.car||old?.type;
      if(oldType!=='hev' && !states[oldType] && Object.hasOwn(car,oldType))states[oldType]=old;
    }
  } catch {}
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify(states))}catch {}
  }
  const areas=['road','telemetry','systems','overview','parts','assembly','grade','experiment','project'];
  const labels={road:'整车装配与试车',telemetry:'轮速与 CAN 通信',systems:'子系统设计',overview:'整车总览',parts:'部件任务',assembly:'整车装配台',grade:'满载车辆能否爬上坡？',experiment:'模块组合试验台',project:'制造与验收'};
  function partContext(snapshot) {
    if(!snapshot){
      const lesson=studio?.getLessonContext();if(lesson)return lesson;
    }
    const task=snapshot||studio?.getSnapshot();if(!task)return null;
    const metrics=(task.metrics||[]).map(m=>m.label+' '+(Number.isFinite(m.value)?Number(m.value.toFixed(m.digits??2)):m.value)+' '+(m.unit||''));
    return {title:task.title,question:task.question,criterion:task.criteria||task.criterion||'',
      controls:(task.controls||[]).map(c=>c.label+' '+(task.values?.[c.id]??c.value??c.initial)+' '+(c.unit||'')),
      metrics,checks:(task.checks||[]).map(c=>c.label+' · '+(c.passed?'通过':'未通过')),
      feedback:task.feedback||'',passed:typeof task.passed==='boolean'?task.passed:null,
      course:(task.courses||currentCourses()).map(c=>c.name+' · '+c.knowledge).join('、'),
      previous:(task.records||[]).slice(-2).map(r=>'第 '+r.no+' 次，'+(r.passed?'达标':'未达标')+'（'+(task.controls||[]).map(c=>c.label+' '+r.values[c.id]+' '+c.unit).join('，')+'）'),
      dirty:!!task.dirty};
  }
  function taskContext() {
    if(activeStage==='road-workbench'||activeStage==='road')return road?.context();
    if(activeStage==='systems')return design?.context();
    if(activeStage==='parts')return partContext();
    if(activeStage==='grade'&&type==='hev')return window.MhevLab.context('road');
    if(activeStage==='grade'||activeStage==='experiment')return trials?.context(activeStage)||null;
    if(activeStage==='project')return project?.context()||null;
    return null;
  }
  let activeStage='overview';
  function currentCourses(){
    if(!current)return [];
    return window.TaskCatalog.get(type,current.id)?.courses||[];
  }
  function context(){
    const assembly=bench?.snapshot()||null;
    const courses=currentCourses();
    const record=window.MotorPowertrainModelData.find(v=>v.id===car[type].record);
    const part=current?{id:current.id,name:current.name,description:current.description,courses,modules:(targets[current.id]||[]).map(id=>names[id])}:null;
    const stage=activeStage==='road-workbench'?'road':activeStage;
    const task=taskContext();
    return {type,car:record.label,stage,topic:({assembly:'build',overview:'atlas'})[stage]||stage,
      title:task?.title||(stage==='assembly'?assembly?.name:stage==='overview'?part?.name:null)||labels[stage],
      part,course:stage==='overview'?courses[0]||null:null,assembly,task};
  }
  let shownUnit='',progressSignature='';
  function refreshProgress(){
    if(!bench)return;
    const progress=window.ModulePlans.progress(bench.getState(),type);
    const {groups,tasks,passed,ready}=progress;
    const assemblyRequested=location.hash.split('?')[0]==='#assembly';
    const sig=[type,shownUnit,assemblyRequested,...passed.map(t=>t.id)].join('/');
    if(sig===progressSignature)return;
    progressSignature=sig;
    const complete=groups.filter(g=>g.complete).length;
    $('module-count').textContent='已完成 '+complete+' / '+groups.length+' 个总成 · 已通过 '+passed.length+' / '+tasks.length+' 项实验';
    $('module-meter').max=tasks.length;$('module-meter').value=passed.length;
    $('module-list').replaceChildren(...groups.map(group=>{
      const block=node('div',null,{class:'mp-assembly',role:'group','aria-label':group.name});
      block.append(node('strong',group.name));
      const links=node('div',null,{class:'mp-links'});
      for(const task of group.tasks){
        const link=node('a',task.name,{href:task.href,'aria-label':task.name+' · '+(task.passed?'已通过':'待通过')});
        link.dataset.passed=String(task.passed);
        if(task.id===shownUnit)link.setAttribute('aria-current','page');
        links.append(link);
      }
      block.append(links);
      return block;
    }));
    $('module-next-note').textContent=ready?'各总成的实验均已通过，可以配置整车。':(assemblyRequested?'当前尚不能装配样车。':'')+'通过各总成的实验后，即可配置整车。';
    $('module-config').disabled=!ready;
    document.querySelector('.workspace').dataset.ready=String(ready);
  }
  $('module-config').onclick=()=>{if(window.ModulePlans.progress(bench.getState(),type).ready)navigate('road?car='+type);};
  function syncTutor(){
    refreshProgress();
    if(current&&bench){
      const unit=window.SubsystemStudio.partMap[current.id];
      const state=bench.getState();
      if(unit)$('atlas-installed').textContent=state.subsystemStudio?.fitted?.[unit]?'当前装车 · 已验收组合':'参考样车 · 模块方案待选装';
      else {
        const result=state.partTaskEvidence?.[current.id];
        $('atlas-installed').textContent=result?.everPassed||result?.passed?'台架实验已通过':'台架实验待通过';
      }
    }
    if(activeStage==='systems'&&bench&&!$('shaft-rig').hidden)rotateShaft();
    if(tutor)tutor.update(context());
  }

  function activity(){
    persist();trials?.refresh();project?.refresh();syncTutor();
  }
  function askAbout(scope,question,trigger){
    tutor?.open(context(),{trigger,question});
  }
  function onGuide(kind,hint,trigger){
    tutor?.open(context(),{trigger,guidance:{kind,hint}});
  }
  function openDiagnosis(trigger){
    activeStage='assembly';
    const ctx=context();
    const action=ctx.assembly.installed?'拆下':'装入';
    tutor.open(ctx,{trigger,question:'为什么现在不能'+action+ctx.assembly.name+'？我应该先做哪一步？'});
  }
  $('ask-part').addEventListener('click',event=>{
    const ctx={...context(),stage:'overview',topic:'atlas',task:null,title:current?.name,course:null};
    tutor.open(ctx,{trigger:event.currentTarget,question:current.name+'在这辆车上起什么作用？'});
  });
  function node(tag, content, attrs) {
    const el=document.createElement(tag); if(content) el.textContent=content;
    Object.entries(attrs||{}).forEach(([key,value])=>el.setAttribute(key,value));
    return el;
  }
  function paintPart(part) {
    current=part;

    $('ask-part').hidden=!part;
    const task=part && window.TaskCatalog.get(type,part.id);
    $('part-challenge').hidden=!task;
    const fuel=part?.id==='tank';
    $('part-challenge-title').textContent=fuel?window.FuelTankLesson.title:task?.title||'';
    $('start-part-task').textContent=fuel?'探索燃油箱 →':'开始试验 →';
    $('part-challenge-guide').textContent=fuel?window.FuelTankLesson.guide:task?.procedure||'';
    const unit=window.SubsystemStudio.partMap[part?.id];
    if(unit){
      const system=window.MotorDesign.modules[unit];
      $('part-challenge').querySelector('h4').textContent=system.name+'设计';
      $('part-challenge-title').textContent=system.title;
      $('part-challenge-guide').textContent=system.goal;
      $('start-part-task').textContent='查看下方工作台 ↓';
    }else $('part-challenge').querySelector('h4').textContent='部件试验';
    if(task && studio && studio.getSnapshot()?.partId!==part.id)studio.select(part.id);
    updateNextAction(part?.id);
    const panel=$('part-panel');
    panel.querySelector('.section-label').textContent='已选部件';
    $('selected-title').textContent=part?.name||'探索整车总成';
    $('part-description').textContent=part?.description?.replaceAll('；','。')||'点选图中的部件或标注，可查看部件说明和对应的实验任务。';
    syncTutor();
  }
  function showWorkbenchModule(id,scroll){
    if(!atlas)return;
    if(!current || !targets[current.id]?.includes(id)){
      const picked=reverse[type][id];
        atlas.selectPart(picked);
        if(!picked){
          $('part-panel').querySelector('.section-label').textContent='当前装配模块';
          $('selected-title').textContent=names[id];
          $('part-description').textContent='燃油版整车图没有单独展开电控与线束。可以在样车装配台操作这一模块。';
        }
    }
    syncTutor();
    if(scroll)goArea('overview');
  }
  function openProject(route){
    navigate(route.startsWith('project')?route:'project?'+new URLSearchParams({mode:route}));
  }
  function goArea(id){
    const params=new URLSearchParams({car:type});
    if(id==='parts' && current)params.set('part',current.id);
    navigate(id+'?'+params);
  }
  function updateNextAction(id) {
    const link=$('next-task-link');link.replaceChildren();if(!id)return;
    const shot=studio?.getSnapshot();
    if(studio?.getLessonContext()||!shot||shot.partId!==id||!shot.passed||shot.dirty)return;
    const unit=window.SubsystemStudio.partMap[id];
    const nextBench=node('button',unit?'继续模块组合测试 →':'查看必修模块进度 →',{type:'button',class:'next-build'});
    nextBench.addEventListener('click',()=>{
      if(unit)navigate('systems?'+new URLSearchParams({car:type,unit,stage:'test'}));
      else{$('module-progress').focus({preventScroll:true});$('module-progress').scrollIntoView({block:'start'});}
    });
    let text='在整车上验证满载爬坡能力',next=()=>goArea('grade');
    if(['skin','cas','frame','traction','tank','battery'].includes(id)){
      text='在制造工作包核对接口与检验记录';next=()=>openProject('project?step=manufacture');
    }else if(id==='steering'){
      text='对照底盘几何与转向轨迹';next=()=>openProject('design');
    }else if(['controller','inverter','cooling','exhaust'].includes(id)){
      text='用模块组合试验观察动力与轮速';next=()=>goArea('experiment');
    }
    const button=node('button',text+' →',{type:'button'});button.addEventListener('click',next);
    const more=node('details'),summary=node('summary','相关整车试验');more.append(summary,button);
    link.append(node('span','本次部件试验已达标'),nextBench,more);
  }
  $('start-part-task').addEventListener('click',()=>{
    const unit=window.SubsystemStudio.partMap[current?.id];
    if(unit){navigate('systems?unit='+unit+'&car='+type);return;}
    if(current)studio?.select(current.id);
    goArea('parts');
  });
  bench=window.LayoutAssembly.mount($('bench-host'),{type,states,onSelect:id=>showWorkbenchModule(id,false),onLocate:id=>showWorkbenchModule(id,true),onActivity:activity,onAskTutor:openDiagnosis,onVerify:()=>goArea('grade')});
  atlas=window.MotorPowertrainAtlas.mount($('atlas-host'),{type,detailHost:$('accent-detail'),onSelect:paintPart,onPick:(part,detail)=>{
    if(!part)return;
    const params=new URLSearchParams({part:part.id,car:type,stage:'structure'});
    const unit=window.SubsystemStudio.partMap[part.id];
    if(unit)params.set('unit',unit);
    navigate((unit&&!detail?'systems':'parts')+'?'+params,{focus:false});
  }});
  function setVehicle(next,initial=false){
    if(!initial&&type===next)return;
    type=next;document.querySelector('.workspace').dataset.car=type;
    $('fuel-route-link').hidden=type==='bev';
    const record=window.MotorPowertrainModelData.find(v=>v.id===car[type].record);
    $('model-label').textContent=record.label+'　·　'+window.MotorPowertrainAtlas.types[type].length+' 个总成';
    document.querySelectorAll('button[data-car]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.car===type)));
    if(!initial){bench.setType(type);studio?.setType(type);atlas.setType(type);trials?.refresh();project?.refresh()}
    atlas.selectPart(car[type].initial);
  }

  setVehicle('hev',true);
  studio=window.PartTaskStudio.mount($('part-studio'),{type,partId:current?.id,
    onSelect:(vehicle,id)=>{
      if(vehicle!==type || current?.id===id)return;
      navigate('parts?'+new URLSearchParams({part:id,car:type}),{focus:false});
    },
    onLocate:(_vehicle,id)=>{atlas.selectPart(id);goArea('overview')},
    onChange:(shot,{reason})=>{
      if(reason==='run' && shot.lastRun){
        const state=bench.getState();
        state.partTaskEvidence??={};
        const task=partContext();
        state.partTaskEvidence[shot.partId]={
          partId:shot.partId,partName:shot.partName,title:shot.title,
          runNo:shot.lastRun.no,passed:shot.passed,everPassed:shot.everPassed,
          values:task.controls,metrics:task.metrics,criterion:task.criterion,recordedAt:shot.lastRun.at
        };
        persist();project?.refreshEvidence();
      }
      updateNextAction(shot.partId);
      if(activeStage==='parts'){
        const host=$('task-courses');
        host.dataset.task='parts?part='+shot.partId;
        syncTutor();
      }
    },
    onAsk:(snapshot,question,trigger,guidance)=>{
      if(guidance)tutor?.open({...context(),task:partContext(snapshot)},{trigger,guidance});
      else askAbout('parts',question,trigger);
    }
  });
  const locateModule=id=>{
    if(!Object.hasOwn(names,id))id='frame';
    navigate('assembly?'+new URLSearchParams({car:type,module:id}));
  };
  trials=window.VehicleTrials.mount({gradeHost:$('grade-host'),experimentHost:$('experiment-host')},{
    getState:()=>bench.getState(),commit:()=>{persist();project?.refreshEvidence();if(activeStage==='grade')window.MhevLab.render();syncTutor()},
    refreshAssembly:()=>bench.refresh(),
    onPart:(id,_use,options)=>options?.scroll?locateModule(id):bench.select(id),
    onAsk:(q,ctx,trigger)=>askAbout(ctx?.stage==='grade'?'grade':'experiment',q,trigger)
  });
  project=window.LegacyCourse.mount($('project-host'),{getState:()=>bench.getState(),
    onTaskChange:key=>{
      if(activeStage!=='project')return;
      lastRoute=key+'&car='+type;
      pushRoute(lastRoute);
    },
    canEnterFinal:()=>window.ModulePlans.configured(bench.getState(),type),
    onNeedConfiguration:()=>navigate('road?car='+type),
    commit:()=>{persist();bench.refresh();trials.refresh();syncTutor()},
    onBuild:locateModule,
    onOverview:spec=>{if(spec?.car && Object.hasOwn(car,spec.car))setVehicle(spec.car);
      const id=spec?.part;
      const aliases={body:type==='bev'?'cas':'skin',chassis:'frame',hybrid:'isg',motor:type==='bev'?'powertrain':'isg',
        transmission:car[type].initial, wheels:'frontwheelL',battery:type==='hev'?'battery48':'battery',
        controller:type==='hev'?'isg':'controller',control:type==='hev'?'isg':'controller'};
      const candidate=window.TaskCatalog.get(type,id)?id:aliases[id];
      atlas.selectPart(candidate && window.TaskCatalog.get(type,candidate)?candidate:car[type].initial);
      navigate('overview?'+new URLSearchParams({car:type,...(current?{part:current.id}:{})}))},
    onTrial:(route,record)=>{
      if(route==='grade' && record){navigate('grade?'+new URLSearchParams({car:type,record}));return;}
      goArea(route==='grade'?'grade':'experiment');
    },
    onPartTask:id=>{if(!window.TaskCatalog.get(type,id))return;atlas.selectPart(id);studio.select(id);goArea('parts')},onActivity:()=>{if(activeStage==='project'&&project){$('task-courses').dataset.task=project.courseKey();updatePhase();syncTutor()}},
    onTutor:trigger=>askAbout('project','怎样判断当前工程任务是否达标？',trigger)
  });
  updateNextAction(current?.id);
  tutor=window.LayoutTutor.mount($('tutor-host'),{context:context()});
  road=window.VehicleRoadLab.mount({getState:()=>bench.getState(),getBase:trials.getBaseVehicle,persist,onGuide,
    refresh:()=>{trials.refresh();syncTutor()}});
  design=window.SubsystemStudio.mount($('systems-host'),{getState:()=>bench.getState(),persist,onGuide,update:syncTutor,go:unit=>navigate('systems?unit='+unit+'&car='+type)});
  window.MhevLab.mount({getState:()=>bench.getState(),getVehicle:trials.getVehicle,persist,onChange:syncTutor});
  const directory=$('task-directory');
  $('open-directory').addEventListener('click',()=>directory.showModal());
  $('close-directory').addEventListener('click',()=>directory.close());
  directory.addEventListener('click',e=>{if(e.target===directory)directory.close()});
  let lastRoute='';
  function phase(){
    if(activeStage==='project'){
      const task=project?.context();
      if(task?.mode==='project')return ['manufacture','assembly'].includes(task.step)?'assembly':task.step==='acceptance'?'grade':'systems';
      return ['validate','upgrade'].includes(task?.mode)?'grade':'systems';
    }
    return activeStage==='parts'?'systems':activeStage==='experiment'?'grade':activeStage;
  }
  function updatePhase(){
    const selected=phase();
    for(const link of document.querySelectorAll('[data-phase]')){
      if(link.dataset.phase===selected)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');
    }
  }
  function rotateShaft(){
    const kit=bench.getState().subsystemStudio?.drafts?.drive?.kit||window.MotorDesign.kit('drive');
    const ratio=window.MotorDesign.run('drive',kit,Number($('shaft-gear').value),type).signal.ratio;
    const angle=Number($('shaft-turn').value),out=angle/ratio;
    $('shaft-in').style.transform='rotate('+angle+'deg)';$('shaft-out').style.transform='rotate('+out+'deg)';
    $('shaft-reading').textContent='输入 '+angle+'° · 输出 '+out.toFixed(1)+'° · 总传动比 '+ratio.toFixed(1)+'∶1';
  }
  $('shaft-turn').oninput=rotateShaft;$('shaft-gear').onchange=rotateShaft;
  function applyRoute(route,{focus=true}={}){
    let [area,query]=route.split('?');
    const params=new URLSearchParams(query);
    const original=area+'?'+params;
    if(area==='twin'){
      area=params.get('pane')==='assist'&&params.get('car')==='hev'?'grade':'road';
      params.delete('pane');
    }
    if(area==='telemetry'){
      area='systems';params.set('unit','can');params.delete('pane');
    }
    if((area==='parts'||area==='systems')&&params.get('stage')==='calibrate')params.set('stage','test');
    if(!areas.includes(area))return;
    const routeArea=area,viewingRoad=area==='road';
    const currentCar=params.get('car'),overview=area==='overview';
    if(viewingRoad)area='road-workbench';
    design?.stop();
    const requestedPart=params.get('part');
    const compatible=area==='parts'&&requestedPart&&!window.TaskCatalog.get(type,requestedPart)
      ?Object.keys(car).find(t=>window.TaskCatalog.get(t,requestedPart)):null;
    const requested=currentCar||compatible||type;
    if(Object.hasOwn(car,requested))setVehicle(requested);
    if(params.has('car')&&currentCar!==type)params.set('car',type);
    if(routeArea==='project'&&!params.has('mode')&&!params.has('step')){
      params.set('step',window.VehicleProjectModel.view(bench.getState()).current||'requirements');
    }
    if(area==='grade'&&type!=='hev'&&params.get('pane')==='assist')params.delete('pane');
    if((overview||area==='parts'||area==='systems')&&params.has('part')){
      if(type==='hev'){
        const aliases={edrive:'isg',traction:'battery48',inverter:'isg'};
        if(Object.hasOwn(aliases,requestedPart))params.set('part',aliases[requestedPart]);
      }
      if(!window.TaskCatalog.get(type,params.get('part'))){
        if(area==='systems')params.delete('part');
        else params.set('part',car[type].initial);
      }
    }
    const part=params.get('part');
    if((overview||area==='parts'||area==='systems')&&window.TaskCatalog.get(type,part))atlas.selectPart(part);
    const map=window.SubsystemStudio.partMap;
    if(overview)area=map[current?.id]||!current?'systems':'parts';
    let unit;
    if(area==='systems'){
      unit=params.get('unit')||map[current?.id]||'drive';
      if(unit!=='vehicle'&&!window.MotorDesign.ids(type).includes(unit))unit=map[part]||'drive';
      if(unit!=='vehicle'&&map[current?.id]!==unit){
        const match=Object.keys(map).find(p=>map[p]===unit&&window.TaskCatalog.get(type,p));
        if(match)atlas.selectPart(match);
        else if(unit==='aero')atlas.selectPart(type==='bev'?'cas':'skin');
        else if(unit==='can')atlas.selectPart('frontwheelR');
      }
      if(params.has('unit'))params.set('unit',unit);
      if(params.has('part')&&unit!=='vehicle'&&current)params.set('part',current.id);
    }
    if(original!==routeArea+'?'+params){
      route=routeArea+(params.size?'?'+params:'');
      history.replaceState(history.state,'','#'+route);
    }
    lastRoute=route;
    if(area==='systems')params.set('unit',unit);
    const ws=document.querySelector('.workspace');
    const isFinal=area==='systems'&&params.get('unit')==='vehicle'||['assembly','grade','experiment'].includes(area)||
      area==='project'&&(['assembly','acceptance'].includes(params.get('step'))||['validate','upgrade'].includes(params.get('mode')));
    const state=bench.getState(),ready=window.ModulePlans.progress(state,type).ready;
    if(isFinal&&ready&&!window.ModulePlans.configured(state,type)){
      navigate('road?car='+type);return;
    }
    const locked=(viewingRoad||isFinal)&&!ready;
    ws.dataset.locked=String(locked);
    shownUnit=area==='parts'?current?.id:area==='systems'&&params.get('unit')!=='vehicle'?params.get('unit'):'';
    refreshProgress();
    if(locked){
      activeStage='modules';$('task-courses').dataset.car=type;delete $('task-courses').dataset.task;$('vehicle-workbench').hidden=true;$('road-workbench').hidden=true;
      $('module-progress').focus({preventScroll:true});$('module-progress').scrollIntoView({block:'start'});return;
    }
    activeStage=area;
    const moduleMode=area==='parts'||area==='systems'&&params.get('unit')!=='vehicle';
    const requestedStage=params.get('stage');
    const stage=moduleMode&&['structure','principle','test'].includes(requestedStage)?requestedStage:'structure';
    ws.dataset.area=area;ws.dataset.module=String(moduleMode);
    ws.dataset.unit=shownUnit;
    $('map-caption').textContent=current?.name||'';
    $('bench-scale').textContent=moduleMode?'模块工作台':'整车工作台';
    const moduleTitle=area==='parts'?window.TaskCatalog.get(type,current?.id)?.partName:window.MotorDesign.modules[shownUnit]?.name;
    $('bench-title').textContent=moduleMode?moduleTitle||'模块学习':viewingRoad?'整车配置与试车':labels[area]||'样车联合验收';
    $('switch-scale').textContent=moduleMode?'整车装配与试车 →':'返回模块学习 →';
    $('switch-scale').href=moduleMode?'#road':'#parts?'+new URLSearchParams({part:bench.getState().roadWorkshop?.part||current?.id||car[type].initial,stage:'structure'});
    $('shaft-rig').hidden=!(moduleMode&&area==='systems'&&params.get('unit')==='drive');
    if(!$('shaft-rig').hidden)rotateShaft();
    for(const id of areas){if(id!=='road'&&id!=='telemetry')$(id).hidden=id!=='overview'&&id!==area;}
    $('vehicle-workbench').hidden=!moduleMode&&area!=='systems';
    $('road-workbench').hidden=!viewingRoad;
    if(moduleMode&&current){
      const r=bench.getState().roadWorkshop??={};
      r.part=current.id;r.unit=area==='systems'?params.get('unit'):null;
    }
    if(viewingRoad)road.render();
    if(area==='grade')window.MhevLab.render();
    {
      if(area==='systems')design.open(type,params.get('unit'),current?.id,stage);
      else if(area==='assembly'){
        const module=params.get('module');
        if(Object.hasOwn(names,module)){bench.select(module);showWorkbenchModule(module,false)}
        else bench.start?.();
      }else if(area==='project' && (params.has('mode')||params.has('step')||params.has('find')||params.has('use')||params.has('evidence'))){
        const mode=params.get('mode')||'project';
        project.show(mode+'?'+params,null,true);
      }else if((area==='parts'||area==='overview') && window.TaskCatalog.get(type,params.get('part'))){
        atlas.selectPart(params.get('part'));
      }else if(area==='grade' && params.has('record'))trials.selectGradeRecord(params.get('record'));
      if(area==='parts'){
        updateNextAction(studio.getSnapshot()?.partId);
        if(params.get('browse')==='courses')$('part-studio').querySelector('.pts-nav').open=true;
      }
    }
    const courseHost=$('task-courses');
    const courseAnchor=$(area);
    courseAnchor.after(courseHost);
    courseHost.dataset.car=type;
    courseHost.dataset.task=viewingRoad?'road':area==='grade'&&type==='hev'&&params.get('pane')==='assist'?'grade?pane=assist':area==='parts'?'parts?part='+studio.getSnapshot().partId:area==='systems'?'systems?unit='+params.get('unit'):
      area==='project'?project.courseKey():area;
    updatePhase();syncTutor();
    if(focus){
      let destination=$(overview?'overview':moduleMode?'vehicle-workbench':area);
      if(moduleMode&&!overview&&stage!=='structure'){
        const selector=area==='systems'?(stage==='test'?'.su-assembly':'.su-principles'):(stage==='test'?'.pts-test':'.pts-principle');
        destination=$(area).querySelector(selector)||destination;
      }
      if(overview)$('vehicle-map').open=true;
      destination.focus({preventScroll:true});destination.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function pushRoute(route){
    if(location.hash.slice(1)!==route){
      try{history.pushState(history.state,'','#'+route)}catch{try{location.hash=route}catch{}}
    }
  }
  function navigate(route,options){
    pushRoute(route);
    applyRoute(route,options);
  }
  document.querySelectorAll('a[data-route]').forEach(a=>a.addEventListener('click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();if(directory.open)directory.close();
    const [area,query]=a.hash.slice(1).split('?');
    const params=new URLSearchParams(query);params.set('car',type);
    navigate(area+'?'+params);
  }));
  document.querySelectorAll('button[data-car]').forEach(btn=>btn.addEventListener('click',()=>{
    if(btn.dataset.car===type)return;
    const [area,query]=lastRoute.split('?'),params=new URLSearchParams(query);
    if((area==='parts'||area==='overview')&&current&&!params.has('part'))params.set('part',current.id);
    if(area==='systems'&&shownUnit&&!params.has('unit'))params.set('unit',shownUnit);
    params.set('car',btn.dataset.car);params.delete('record');
    navigate(area+'?'+params,{focus:false});
  }));
  $('task-courses').addEventListener('open-vehicle-task',event=>{
    const [area,query]=event.detail.split('?'),params=new URLSearchParams(query);
    params.set('car',type);navigate(area+'?'+params);
  });
  function restoreLocation(){
    const route=location.hash.slice(1)||'overview';
    if(route!==lastRoute)applyRoute(route);
  }
  window.addEventListener('hashchange',restoreLocation);
  window.addEventListener('popstate',restoreLocation);
  const entry=location.hash.slice(1);
  const recognized=[...areas,'twin'].includes(entry.split('?')[0]);
  applyRoute(recognized?entry:'overview',{focus:recognized});
})();
