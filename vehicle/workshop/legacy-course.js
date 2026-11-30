/* Integrates the original Motor Lab project, coursework and specialty benches with the selected car. */
(() => {
  'use strict';
  const names={project:'工程档案',path:'动力路径',compare:'动力构型对照','gearing-lab':'减速比选型',design:'底盘选型',validate:'转弯半径验收',upgrade:'自动泊车'};
  const activityIndex={design:1,validate:2,upgrade:3};
  const vehicleNames={bev:'纯电',ice:'燃油',hev:'48 V P0 轻混'};
  const branchNames={fuel:'燃油支路',electric:'短时助力',regen:'减速回收'};
  const pathLabels={tank:'油箱',engine:'发动机',frontGear:'前轴变速器',frontWheels:'前轮',battery:'动力电池',inverter:'逆变器',motor:'驱动电机',reducer:'减速器',driveWheels:'驱动轮',battery48:'48 V 电池',isg:'启动发电机',belt:'皮带',crank:'曲轴',pedal:'踏板传感器'};
  const chains={ice:['tank','engine','frontGear','frontWheels'],bev:['battery','inverter','motor','reducer','driveWheels'],fuel:['tank','engine','frontGear','frontWheels'],electric:['battery48','isg','belt','crank','frontGear','frontWheels'],regen:['frontWheels','frontGear','crank','belt','isg','battery48']};
  function el(tag,cls,content){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(content!==undefined)node.textContent=content;
    return node;
  }
  function button(label,onClick,cls='lc-button'){
    const b=el('button',cls,label);b.type='button';b.addEventListener('click',onClick);return b;
  }
  function mount(host,options){
    const {getState}=options;
    let mode='project',step='requirements',currentState;
    let pathFeedback='',drawn=[],branch='electric',compare=[],peer,compareParts,applyWarning=false;
    const expandedEvidence=new WeakMap();
    const root=el('div','lc');
    root.innerHTML='<header class="lc-head"><h2 data-lc-title tabindex="-1"></h2><button type="button" data-lc-tutor class="context-tutor">问导师 ↗</button></header><div class="lc-content"><div id="project-curriculum" tabindex="-1"></div><div data-lc-main></div><details class="lc-disclosure lc-handoff-panel"><summary>从装配台同步样车方案</summary><div data-lc-bridge></div></details><details class="lc-disclosure lc-modes"><summary>切换工程任务</summary><nav class="lc-nav" aria-label="工程工作包和专项实验"></nav></details></div>';
    host.replaceChildren(root);
    const q=sel=>root.querySelector(sel);
    const work=q('[data-lc-main]'),bridge=q('[data-lc-bridge]'),courseSlot=q('#project-curriculum');
    const state=()=>getState();
    const type=()=>window.MotorBuildState.view(state()).type;
    const commit=()=>{options.commit?.();queueMicrotask(()=>{if(currentState===state()){options.onActivity?.();}})};

    Object.entries(names).forEach(([id,name])=>{
      const b=button(name,()=>show(id),'lc-tab');b.dataset.lcMode=id;q('.lc-nav').append(b);
    });
    if(options.onTutor)q('[data-lc-tutor]').addEventListener('click',e=>options.onTutor(e.currentTarget));
    else q('[data-lc-tutor]').hidden=true;
    function cleanComparison(){compare.forEach(a=>a?.dispose());compare=[]}
    function currentReading(){
      if(mode==='project'){
        const panel=window.VehicleProjectModel.panel(state(),step);
        return [panel.feedback?.text,...panel.checks.filter(c=>c.observation&&c.observation!=='待试验').map(c=>c.label+' '+c.observation)].filter(Boolean).join(' · ')||panel.lead;
      }
      if(mode==='gearing-lab'){
        const read=k=>work.querySelector('[data-ex="'+k+'"]')?.textContent?.trim();
        return '当前减速比 '+(read('ratio-value')||'—')+'，轮端 '+(read('torque')||'—')+' N·m，车速 '+(read('speed')||'—')+' km/h。';
      }
      if(mode==='path')return pathFeedback||'当前连接：'+(drawn.length?drawn.map(id=>pathLabels[id]).join(' → '):'尚未选择部件。');
      if(mode==='compare')return '当前对照 '+vehicleNames[type()]+' 与 '+vehicleNames[peer]+'。'+(compareParts||[]).filter(Boolean).join(' · ');
      const result=[...(work.querySelectorAll('.va-note[role="status"],.va-table tbody tr,.va-metrics>div'))].map(x=>x.textContent.trim());
      return result.filter(Boolean).slice(-3).join(' · ')||work.querySelector('.va-heading p')?.textContent||'';
    }
    function context(){
      const task=window.VehicleProjectModel.steps.find(s=>s.id===step);
      const observation=currentReading();
      const panel=mode==='project'?window.VehicleProjectModel.panel(state(),step):null;
      const signal=panel?.feedback?.ok;
      return {id:'legacy-'+(mode==='project'?step:mode),title:mode==='project'?task.title:names[mode],
        question:mode==='project'?task.question:work.querySelector('h2,h3')?.textContent||names[mode],
        observation,feedback:observation,criterion:mode==='project'?'工程交付件：'+task.output:'',
        checks:panel?.checks.map(c=>c.label+'，目标 '+c.target+(c.observation?'，当前记录 '+c.observation:''))||[],
        controls:panel?.inputs.map(i=>i.label)||[],metrics:observation?[observation]:[],
        passed:typeof signal==='boolean'?signal:mode==='path'?!!state().legacyPathDone?.['path-'+(type()==='hev'?branch:type())]:null,
        previous:[],courses:[window.vehicleTaskCourseNames(courseKey())].filter(Boolean),
        mode,step:mode==='project'?step:undefined};
    }
    function courseKey(){return 'project?'+(mode==='project'?'step='+step:'mode='+mode);}
    function overviewPart(params,car){
      const group=params.get('group'),part=params.get('part');
      if(params.get('model')==='yaris')return group==='冷却系统'?'cooling':'frame';
      return ({chassis:car==='bev'?'front2':'frontaxle',engine:'engine',edrive:car==='bev'?'powertrain':'isg',electronics:car==='bev'?'controller':'isg',body:car==='bev'?'cas':'skin',fuel:'tank',hybrid:'isg',gearbox:car==='bev'?'powertrain':'engine'})[part]||part||null;
    }
    function route(raw,use){
      const at=String(raw).replace(/^#/,'').split('?'),name=at[0]||'project',params=new URLSearchParams(at[1]);
      if(name==='experiment'||name==='grade'){options.onTrial?.(name,params.get('record'));return;}
      if(name==='build'){options.onBuild?.(params.get('part')||'frame');return;}
      if(name==='explore'&&!params.get('peer')){
        const car=params.get('car')||type();
        options.onOverview?.({car,part:overviewPart(params,car)});return;
      }
      if(name==='explore'){peer=params.get('peer');show('compare',use);return;}
      if(Object.hasOwn(names,name))show(at.join('?'),use);
    }
    function show(raw='project',use,fromRoute=false){
      const [requested,query]=raw.split('?');
      if(!Object.hasOwn(names,requested)){route(raw,use);return;}
      const previous=courseKey();
      const requestedStep=new URLSearchParams(query).get('step')||step;
      if((['validate','upgrade'].includes(requested)||requested==='project'&&['assembly','acceptance'].includes(requestedStep))&&options.canEnterFinal&&!options.canEnterFinal()){
        options.onNeedConfiguration();return;
      }
      const focusWork=root.contains(document.activeElement);
      cleanComparison();mode=requested;
      const params=new URLSearchParams(query);
      step=window.VehicleProjectModel.steps.find(s=>s.id===params.get('step'))?.id||step;
      q('.lc-modes').open=false;
      q('.lc-handoff-panel').open=false;
      applyWarning=false;
      paint();
      if(mode==='project'&&params.get('evidence')==='1'){
        const evidence=work.querySelector('.lc-dossier-panel');
        if(evidence){evidence.open=true;evidence.classList.add('lc-foreground');}
      }
      if(focusWork){
        const target=use||params.has('find')||params.has('use')?courseSlot:q('[data-lc-title]');
        target.focus();
      }
      if(!fromRoute&&previous!==courseKey())options.onTaskChange?.(courseKey());
      options.onActivity?.();
    }
    root.addEventListener('click',e=>{
      const a=e.target.closest('a[href^="#"]');if(!a||!root.contains(a))return;
      e.preventDefault();route(a.getAttribute('href'));
    });
    root.addEventListener('vehicle-stage',e=>{
      const target=Object.keys(activityIndex).find(k=>activityIndex[k]===e.detail);
      show(target||'path');
    });
    root.addEventListener('input',()=>{queueMicrotask(()=>{options.onActivity?.()})});
    root.addEventListener('change',()=>{queueMicrotask(()=>{options.onActivity?.()})});
    let projectHost;
    function disclosure(className,label) {
      const panel=el('details','lc-disclosure '+className);
      panel.append(el('summary','',label));return panel;
    }
    function organizeProject(){
      const progress=work.querySelector('[data-project-rail]');
      if(progress&&!progress.closest('.lc-progress-panel')){
        const panel=disclosure('lc-progress-panel','工程进度');
        work.querySelector('.ps-work-heading')?.remove();
        progress.closest('.ps-studio').append(panel);panel.append(progress);
      }
      if(progress){
        const count=progress.querySelectorAll('[data-status="done"]').length;
        progress.parentElement.querySelector('summary').textContent='工程进度 · '+count+' / '+progress.children.length+' 项已交付';
      }
      const file=work.querySelector('.ps-dossier');
      if(file&&!file.closest('.lc-dossier-panel')){
        const panel=disclosure('lc-dossier-panel','样车档案与试验记录');file.before(panel);panel.append(file);
      }
      const decision=work.querySelector('[data-project-decision]');
      const locked=decision?.querySelector(':scope > .ps-prereq');
      const references=decision?.querySelectorAll(locked
        ? ':scope > fieldset:disabled, :scope > .ps-facts, :scope > .ps-table-wrap'
        : ':scope > .ps-facts');
      if(references?.length){
        const panel=disclosure('lc-model-notes',locked?'预览本步参数与验收条件':'模型与设计依据');
        decision.append(panel);panel.append(...references);
      }
    }
    function bindProjectControls(){
      if(mode!=='project')return;
      organizeProject();
      const car=type();
      work.querySelectorAll('[data-project-field="car"]').forEach(b=>{
        if(b.dataset.projectValue!==car){b.disabled=true;b.title='可在页面顶部切换车型，每种车型单独保存工程档案。';}
      });
      work.querySelectorAll('a[href*="model=wikispeed"]').forEach(a=>{
        a.href='#build?part=frame';a.textContent='在本车装配台核对车架与总成';
      });
      work.querySelectorAll('a[href*="plate=photo"]').forEach(a=>a.textContent='观察选定样车的整车布置');
      work.querySelectorAll('a[href*="model=yaris"]').forEach(a=>a.textContent='在燃油整车图中查看车身骨架');
      if(step==='architecture'&&!work.querySelector('.lc-car-note')){
        const fs=work.querySelector('[data-project-field="car"]')?.closest('fieldset');
        if(fs)fs.after(el('small','lc-car-note','工程档案沿用页首车型。分别切换车型，可对比三辆样车的工作包。'));
      }
      gradeEvidence();partEvidence();
    }
    const projectRendered=()=>{if(mode==='project'&&projectHost?.isConnected)bindProjectControls()};
    window.addEventListener('motor-project-rendered',projectRendered);
    function handoff(){
      bridge.replaceChildren();
      const car=window.MotorBuildState.view(state());
      const bar=el('div','lc-handoff');
      const text=el('div');text.append(el('strong','',vehicleNames[car.type]+'样车 · 装配方案交接'),el('p','','已装入 '+car.installed.length+'/7 个模块。'+car.apply.message));
      bar.append(text);
      const act=button(applyWarning?'确认以当前装配方案重建交付件':'从装配台冻结当前方案',()=>{
        if(!car.apply.enabled){options.onBuild?.('frame');return}
        if(car.apply.needsConfirmation&&!applyWarning){applyWarning=true;handoff();return;}
        const result=window.MotorBuildState.apply(state(),{confirm:applyWarning});
        applyWarning=false;
        if(result.ok){
          if(state().projectBuild?.attempts.systems?.ok&&step!=='manufacture'){
            step='manufacture';options.onTaskChange?.(courseKey());
          }
          paint();commit();options.onActivity?.();
        }else {text.querySelector('p').textContent=result.message;}
      });
      if(!car.apply.enabled)act.textContent='回到整车装配台';
      bar.append(act);if(applyWarning)bar.append(button('取消',()=>{applyWarning=false;handoff()}));
      bridge.append(bar);
    }
    function renderPath(){
      const car=type(),chosen=car==='hev'?branch:car, chain=chains[chosen];
      const stateObj=state(),key='path-'+chosen;
      const section=el('section','lc-path');
      section.append(el('h3','',car==='hev'?'同一套皮带传动如何助力和回收？':'动力从储能端经过哪些部件才能到达驱动轮？'));
      if(car==='hev'){
        const switches=el('div','lc-row');
        for(const [id,label] of Object.entries(branchNames)){
          const b=button(label,()=>{branch=id;drawn=[];pathFeedback='';renderPath();options.onActivity?.()});
          b.setAttribute('aria-pressed',String(id===branch));switches.append(b);
        }
        section.append(switches);
      }
      const components=el('div','lc-row');
      const candidates=[...new Set([chain[chain.length-1],...chain.slice(1,-1).reverse(),chain[0],'pedal'])];
      for(const id of candidates){
        const b=button(pathLabels[id],()=>{if(!drawn.includes(id))drawn.push(id);pathFeedback='';renderPath();options.onActivity?.()});
        b.disabled=drawn.includes(id);components.append(b);
      }
      const chainView=el('div','lc-chain');chainView.setAttribute('aria-label','当前连接顺序');
      drawn.forEach((id,i)=>{if(i)chainView.append(el('span','lc-arrow','→'));chainView.append(el('strong','',pathLabels[id]))});
      if(!drawn.length)chainView.append(el('span','','从供能端开始，依次点选部件。'));
      const controls=el('div','lc-row');
      const verify=button('检查动力路径',()=>{
        const wrong=drawn.findIndex((id,i)=>id!==chain[i]);
        if(wrong>=0)pathFeedback='第 '+(wrong+1)+' 个位置的连接需要复核。'+(drawn[wrong]==='pedal'?'踏板传感器传递请求信号。请沿能量与机械转矩的通路连接。':'从前一个部件的输出端，寻找接收该能量或转矩的部件。');
        else if(drawn.length<chain.length)pathFeedback='已有 '+drawn.length+' 段顺序正确，还需要连接到'+pathLabels[chain[chain.length-1]]+'。';
        else{pathFeedback='已验证 '+chain.map(id=>pathLabels[id]).join(' → ')+'。';stateObj.legacyPathDone={...stateObj.legacyPathDone,[key]:true};commit();}
        renderPath();options.onActivity?.();
      },'lc-button lc-primary');
      const undo=button('退回一步',()=>{drawn.pop();pathFeedback='';renderPath();options.onActivity?.()});undo.disabled=!drawn.length;
      controls.append(verify,undo);
      const result=el('output','lc-path-feedback',pathFeedback||(stateObj.legacyPathDone?.[key]?'已保存本支路的通过记录。':''));
      result.setAttribute('aria-live','polite');
      section.append(components,chainView,controls,result);work.replaceChildren(section);
    }
    function renderCompare(){
      cleanComparison();const car=type();if(!vehicleNames[peer]||car===peer)peer=car==='ice'?'bev':'ice';
      const area=el('div','lc-compare'),head=el('div','lc-compare-head');head.append(el('h3','','同一项功能，在另一种动力构型中由谁完成？'));
      const selector=el('label','','比较车型 '),select=el('select');
      Object.entries(vehicleNames).filter(([id])=>id!==car).forEach(([id,name])=>select.append(new Option(name,id)));
      select.value=peer;select.onchange=()=>{peer=select.value;renderCompare();options.onActivity?.()};selector.append(select);
      head.append(selector);area.append(head);
      const grid=el('div','lc-compare-grid');area.append(grid);work.replaceChildren(area);
      compareParts=[];
      [car,peer].forEach((id,index)=>{
        const card=el('section','lc-compare-card'),mountPoint=el('div','lc-compare-atlas'),info=el('p','lc-compare-info','点选总成，查看它在这辆车上的作用。');
        card.append(el('h4','',vehicleNames[id]),mountPoint,info);grid.append(card);
        const api=window.MotorPowertrainAtlas.mount(mountPoint,{type:id,onSelect:p=>{
          compareParts[index]=p?vehicleNames[id]+' · '+p.name:'';info.textContent=p?p.name+'。'+p.description:'点选总成，查看它在这辆车上的作用。';
          options.onActivity?.();
        }});compare.push(api);
      });
    }
    function paint(){
      currentState=state();
      if(!Array.isArray(currentState.completed))currentState.completed=[false,false,false,false];
      currentState.type=type();
      const book=currentState.projectBuild;
      if(!book.attempts.architecture?.ok)book.drafts.architecture.car=currentState.type;
      q('[data-lc-title]').textContent=mode==='project'?window.VehicleProjectModel.steps.find(s=>s.id===step).title:names[mode];
      q('.lc-handoff-panel').hidden=mode!=='project';
      root.querySelectorAll('[data-lc-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lcMode===mode)));
      work.replaceChildren();bridge.replaceChildren();projectHost=null;
      if(mode==='project'){
        handoff();projectHost=el('div','lc-project');work.append(projectHost);
        window.VehicleProjectStudio.render(projectHost,step,currentState,commit);bindProjectControls();
      }else if(mode==='path')renderPath();
      else if(mode==='compare')renderCompare();
      else if(mode==='gearing-lab'){
        window.VehicleExploration.mount(work,{state:currentState,commit,onLearn:id=>{
          courseSlot.focus();courseSlot.scrollIntoView({block:'center'});
        }});
      }else window.VehicleActivities.render(work,activityIndex[mode],currentState,commit);
    }
    function refresh(){
      if(currentState!==state()){
        q('.lc-handoff-panel').open=false;q('.lc-modes').open=false;
        mode='project';step=window.VehicleProjectModel.view(state()).current||'requirements';drawn=[];branch='electric';pathFeedback='';peer=null;applyWarning=false;cleanComparison();paint();
      }else if(mode==='project'){handoff();refreshEvidence();}
    }
    function gradeEvidence(){
      const dossier=projectHost?.querySelector('[data-project-evidence]');
      if(!dossier)return;
      dossier.querySelector('.lc-grade-evidence')?.remove();
      const grade=state().gradeMissionRuns?.[0];
      if(!grade?.inputs||!Number.isFinite(grade.metrics?.margin))return;
      const report=el('div','lc-grade-evidence');
      const margin=Math.round(grade.metrics.margin),pass=grade.ok?'通过':'待改进';
      report.append(el('h3','','满载坡道记录'),el('strong','',(grade.mode==='assembled'?'装配校核':'设计预测')+' · '+pass),
        el('p','',grade.inputs.payload+' kg 载荷 · '+grade.inputs.grade+'% 坡度 · '+grade.vehicle.ratio+'∶1'),
        el('p','','牵引力余量 '+(margin>0?'+':'')+margin+' N'));
      const link=el('a','','回到坡道查看限制与复测');link.href='#grade?'+new URLSearchParams({record:grade.id});report.append(link);dossier.append(report);
    }
    function partEvidence(){
      const dossier=projectHost?.querySelector('[data-project-evidence]');
      if(!dossier)return;
      dossier.querySelector('.lc-part-evidence')?.remove();
      const activeCar=state();
      const records=Object.values(activeCar.partTaskEvidence||{}).filter(r=>r?.partId&&r?.title);
      if(!records.length)return;
      const order=r=>new Date(r.recordedAt||0).getTime()||0;
      records.sort((a,b)=>order(b)-order(a));
      const panel=el('details','lc-part-evidence');
      const passes=records.filter(r=>r.everPassed||r.passed).length;
      panel.append(el('summary','','部件台架记录 · '+records.length+' 项已试，'+passes+' 项曾通过'));
      panel.open=expandedEvidence.get(activeCar)===true;
      panel.addEventListener('toggle',()=>{if(panel.isConnected)expandedEvidence.set(activeCar,panel.open)});
      const list=el('ul','lc-evidence-list');panel.append(list);
      records.forEach(r=>{
        const entry=el('li','');
        const top=el('div','lc-evidence-row');
        top.append(el('strong','',r.partName||r.partId),el('span',r.passed?'lc-bench-pass':'lc-bench-review',r.passed?'最近通过':r.everPassed?'最近待复测 · 曾通过':'最近待复测'));
        entry.append(top,el('p','',r.title+(r.runNo?' · 第 '+r.runNo+' 次':'')));
        const metrics=Array.isArray(r.metrics)?r.metrics.filter(x=>typeof x==='string'&&x):[];
        if(metrics.length)entry.append(el('small','',metrics.join(' · ')));
        if(options.onPartTask)entry.append(button('查看部件台架',()=>options.onPartTask(r.partId),'lc-evidence-link'));
        list.append(entry);
      });
      dossier.append(panel);
    }
    function refreshEvidence(){
      if(mode==='project'&&projectHost){
        window.VehicleProjectStudio.refreshEvidence(projectHost,state());
        gradeEvidence();partEvidence();
      }
    }
    paint();
    return {show,refresh,refreshEvidence,context,courseKey,dispose(){cleanComparison();window.removeEventListener('motor-project-rendered',projectRendered);root.remove()}};
  }
  window.LegacyCourse={mount};
})();
