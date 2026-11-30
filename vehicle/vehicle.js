(() => {
  'use strict';
  const stages = [
    {name:'整车拆解', note:'三类动力构型', icon:'layers', link:'explore'},
    {name:'底盘选型', note:'比较转向几何', icon:'route', link:'design'},
    {name:'转弯试验', note:'核对转弯半径', icon:'activity', link:'validate'},
    {name:'泊车扩展', note:'检验功能边界', icon:'computer', link:'upgrade'}
  ];
  const types = {
    bev:{label:'纯电',title:'纯电动力总成',parts:['battery','motor','transmission','wheels','controller','body']},
    ice:{label:'燃油',title:'燃油动力总成',parts:['tank','engine','transmission','wheels','controller','body']},
    hev:{label:'混动',title:'混动动力路径（可并联驱动）',parts:['battery','motor','tank','engine','transmission','wheels','controller','body']}
  };
  const detail = {
    battery:{name:'动力电池', color:'#238784',intro:'储存电能。车辆行驶时，电能经功率电子装置送到驱动电机。',label:'下一站',next:'驱动电机',q:'电池能直接让车轴转起来吗？',a:'找一找负责能量转换的圆柱形电机。电池提供电能，电机输出轴上的转矩。'},
    motor:{name:'驱动电机',color:'#289f9e',intro:'把电能转为转矩和转速，由输出轴驱动后面的传动机构。',label:'输出到',next:'传动装置',q:'电机转一圈，车轮也一定转一圈吗？',a:'看电机与车轮之间的减速机构。齿轮的传动比决定两端的转速关系。'},
    tank:{name:'油箱',color:'#d79753',intro:'储存燃料，经供油系统把燃料送到发动机。',label:'下一站',next:'发动机',q:'油箱和动力电池在各自车型里负责哪一项相同的工作？',a:'两者都储存驱动车辆所需的能量，储存和输送的形式不同。'},
    engine:{name:'发动机',color:'#c97c42',intro:'燃料在发动机内燃烧，活塞与曲轴将其转为旋转运动。',label:'输出到',next:'传动装置',q:'发动机与电机最后交给传动装置的是什么？',a:'两者都能在输出轴上提供转矩和转速。切换构型，观察它们后面共用的传动功能。'},
    transmission:{name:'传动装置',color:'#869bac',intro:'通过齿轮匹配转速与转矩，再把动力送向驱动轮。纯电示意车采用减速机构。',label:'输出到',next:'驱动轮',q:'为什么不同动力源的车都需要把动力传到轮端？',a:'动力源的输出轴和车轮有不同的转速与转矩要求。沿传动轴观察轮端接口。'},
    wheels:{name:'驱动轮',color:'#475767',intro:'传动系统把转矩交给驱动轮，轮胎与地面之间的作用使整车运动。模型同时显示四个车轮。',label:'作用对象',next:'轮胎与路面',q:'在路面上向前推动车辆的力来自哪里？',a:'关注驱动轮与地面的接触处。驱动轮对地面施力，地面同时对轮胎施加向前的力。'},
    controller:{name:'控制单元',color:'#9883b8',intro:'接收踏板等信号，并向动力系统发出控制指令。观察它的信号与动力源输出的能量各走哪条路径。',label:'传递内容',next:'控制指令',q:'把踏板踩得更深，踏板送出的是能量还是请求？',a:'踏板传递驾驶意图。驱动车轮所需的能量由油箱或动力电池供给。'},
    body:{name:'车身',color:'#e7834a',intro:'包围乘员与载物空间。沿拆解滑杆抬起车身，可以看见被外壳遮住的动力部件。',label:'设计关联',next:'空间、质量与底盘布置',q:'如果保留载物能力，车辆还能怎样改善转弯表现？',a:'在“改进设计”中比较轴距和前轮转角，再看两套底盘的转弯半径。'}
  };
  const key = 'iherd.motor-lab.undergrad.v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  const state = {...saved};
  state.type = Object.hasOwn(types,state.type) ? state.type : 'bev';
  state.completed = Array.from({length:4},(_,i)=>state.completed?.[i]===true);
  state.paths = Array.isArray(state.paths) ? state.paths.filter(x=>['bev','ice','hev-electric','hev-fuel'].includes(x)) : [];
  const $ = id=>document.getElementById(id);
  const icon = name=>'<i data-icon="'+name+'"></i>';
  let stage = 0, part='body', branch='electric';
  let explode=.62, flow=false, model, usingFallback=false, drawOrder=[], picked=[], checked=false;
  let pathMode=false;
  let mountedActivity=0, labMounted=false;
  function commit(){
    try {localStorage.setItem(key,JSON.stringify(state));} catch {}
    const packages=window.VehicleProjectModel.view(state).steps;
    const count=packages.filter(step=>step.status==='done').length;
    $('progress-count').textContent=count+' / '+packages.length;
    $('project-progress').href='#project?step='+(packages.find(step=>step.status!=='done')?.id || 'acceptance');
    $('progress-ring').style.setProperty('--p',count/packages.length*360+'deg');
    document.querySelectorAll('[data-stage]').forEach((btn,i)=>{
      btn.setAttribute('aria-label',stages[i].name+(state.completed[i]?'，已完成':''));
      btn.querySelector('.step-num').innerHTML=icon(state.completed[i]?'check':stages[i].icon);
    });
    window.fillWorkbenchIcons?.($('stage-nav'));
  }
  function makeButton(text,click){
    const b=document.createElement('button'); b.type='button'; b.textContent=text; b.addEventListener('click',click);return b;
  }
  function setUrl(hash,scroll=true){
    const target=splitRoute(hash);
    const origin=workspace==='project'?projectStep:benchOrigin;
    if (origin && benches.includes(target.name) && !target.params.has('return')) {
      target.params.set('return',origin);
    }
    if (target.name!=='build') carryBuildOrigin(target.params);
    hash=joined(target.name,target.params);
    if(location.hash.slice(1)!==hash) location.hash=hash;
    else showRoute(scroll);
  }
  function atlasRoute(){
    const context=window.VehicleAtlas.context();
    const params=new URLSearchParams({car:context.type});
    if(context.returnPlateMode) params.set('plate',context.returnPlateMode);
    if(context.returnPlateMode==='cad' && context.returnCadModel) params.set('model',context.returnCadModel);
    if(context.cadTitle && context.cadGroup) params.set('group',context.cadGroup);
    if(context.moduleId)params.set('part',context.moduleId);
    if(context.compareType)params.set('peer',context.compareType);
    if(context.compareType && context.firstPane)params.set('first',context.firstPane);
    if(Number.isFinite(context.spread))params.set('spread',String(context.spread));
    return 'explore?'+params;
  }
  const map = window.VehicleCourseMap;
  const benches = ['explore','path','gearing-lab','design','validate','upgrade'];
  const workspaces = ['build','project','experiment',...benches];
  const projectSteps = window.VehicleProjectModel.steps;
  const projectHasStep = id=>projectSteps.some(step=>step.id===id);
  const courseHost = $('course-workbench');
  const defaultBenchOrigin = {explore:'architecture',path:'architecture','gearing-lab':'systems',design:'systems',validate:'acceptance',upgrade:'acceptance'};
  let workspace = 'project', activeArea = 'build', mainAnchor = 'build';
  let studioMounted = false;
  let projectStep = projectHasStep(state.projectLastStep)?state.projectLastStep:'requirements';
  let benchOrigin = null, renderedProjectStep = '';
  let buildOrigin = null;
  let knowledge = {selected:null,course:null,findOpen:false,deepOpen:false};
  let pendingFocus = null;
  let ready = false;
  let lastTaskLocation = '';
  function splitRoute(hash) {
    const mark = hash.indexOf('?');
    return {name:mark < 0 ? hash : hash.slice(0,mark), params:new URLSearchParams(mark < 0 ? '' : hash.slice(mark+1))};
  }
  function joined(name,params) {
    return name+(params.size?'?'+params.toString():'');
  }
  function carryBuildOrigin(params) {
    if (!buildOrigin || params.has('fromBuild')) return;
    params.set('fromBuild',buildOrigin.part);
    if (buildOrigin.course) params.set('fromCourse',buildOrigin.course);
  }
  function buildRoute(origin) {
    if (!origin?.part) return 'build';
    const params=new URLSearchParams({part:origin.part});
    if (origin.course) params.set('course',origin.course);
    return joined('build',params);
  }
  function refreshBuildLinks(root) {
    if (!root) return;
    root.querySelectorAll('a[href^="#"]').forEach(a=>{
      const {name,params}=splitRoute(a.getAttribute('href').slice(1));
      if (name!=='project' && !benches.includes(name)) return;
      if (!buildOrigin && !params.has('fromBuild')) return;
      params.delete('fromBuild');params.delete('fromCourse');
      carryBuildOrigin(params);
      a.setAttribute('href','#'+joined(name,params));
    });
  }
  function taskLocation() {
    const base=workspace==='project'?'project?step='+projectStep:workspace==='explore'?atlasRoute():workspace==='path'?'path?'+new URLSearchParams({car:state.type,branch,part}):workspace;
    const {name,params}=splitRoute(base);
    if (benchOrigin && name!=='project') params.set('return',benchOrigin);
    carryBuildOrigin(params);
    return joined(name,params);
  }
  function withKnowledge(base, selected, course, practice=false) {
    const {name,params} = splitRoute(base);
    if (selected) params.set('use',selected.id);
    if (course) params.set('find',course);
    if (selected?.lesson && practice) params.set('practice','1');
    return joined(name,params);
  }
  function localUses(route,ctx) {
    if (route==='project') return map.forProject(ctx.step);
    const step = stages.find(s=>s.link===route);
    return map.forTask(step?.link || 'explore',ctx);
  }
  function readContext() {
    const ctx = {mode:workspace,type:state.type,reading:''};
    if (workspace==='project') {
      const panel=window.VehicleProjectModel.panel(state,projectStep);
      return {mode:'project',step:projectStep,reading:window.MotorTutorContext.projectReading(panel,projectStep,window.MotorProcessLab?.context?.(state,projectStep))};
    } else if (workspace === 'explore') {
      Object.assign(ctx,window.VehicleAtlas.context(),{mode:'atlas'});
      ctx.reading = ctx.cadGroup ? ctx.cadTitle+' · '+ctx.cadGroup : $('atlas-title').textContent;
    } else if (workspace === 'gearing-lab') {
      const lab = $('gearing-workspace');
      const read = key => lab.querySelector('[data-ex="'+key+'"]')?.textContent || '';
      ctx.reading = '当前减速比 '+read('ratio-value')+'，轮端 '+read('torque')+' N·m，车速 '+read('speed')+' km/h';
    } else if (workspace === 'path') {
      ctx.reading = types[state.type].label+' · '+detail[part].name+(picked.length?' · 已连接 '+picked.map(id=>detail[id].name).join(' → '):'');
    } else {
      const mount = $('activity-mount');
      const rows = Array.from(mount.querySelectorAll('.va-metrics > div,.va-table tbody tr'),row=>
        Array.from(row.children,cell=>cell.textContent.trim()).join(' '));
      const sample = mount.querySelector('[data-va-action^="sample-"][aria-pressed="true"]');
      const choice = sample?.textContent.trim() || mount.querySelector('.va-choice[aria-pressed="true"] strong')?.textContent;
      const bay = mount.querySelector('[data-va-action^="bay-"][aria-pressed="true"]');
      ctx.reading = [sample&&'样例底盘',choice,bay?.textContent.trim(),...rows.slice(-3)].filter(Boolean).join(' · ');
      if (!ctx.reading && workspace==='validate') ctx.reading = '运行转向试验，核对后轴中点的转弯半径。';
    }
    return ctx;
  }
  function destination(use) {
    const {name,params} = splitRoute(use.route);
    if (name !== 'explore') return use.route;
    // Common assemblies can be inspected on the vehicle already on the bench.
    const target = params.get('part');
    if (target && window.VehicleAtlas.hasSystem(state.type,target)) params.set('car',state.type);
    return joined(name,params);
  }
  function alreadyAt(use,ctx) {
    const {name,params} = splitRoute(destination(use));
    if (workspace !== name) return false;
    if (name==='project') return projectStep===params.get('step');
    if (name !== 'explore') return true;
    if (params.has('model')) return Boolean(ctx.cadTitle) && ctx.returnCadModel===params.get('model') &&
      (!params.has('group') || params.get('group')===ctx.cadGroup);
    return ctx.moduleId===params.get('part') && (!params.has('car') || ctx.type===params.get('car'));
  }
  function updateKnowledge(selected, course, practice, focus) {
    pendingFocus = focus;
    setUrl(withKnowledge(taskLocation(),selected,course,practice),false);
  }
  function applyUse(use) {
    pendingFocus = 'current';
    setUrl(withKnowledge(alreadyAt(use,readContext())?taskLocation():destination(use),use,null),false);
  }
  function renderKnowledge() {
    if (!ready) return;
    const ctx = readContext();
    const uses = localUses(workspace,ctx);
    const current = taskLocation();
    if (lastTaskLocation && lastTaskLocation!==current) {
      if (knowledge.selected && !uses.some(use=>use.id===knowledge.selected.id)) {
        knowledge={...knowledge,selected:null,deepOpen:false};
      }
      window.history?.replaceState?.(null,'','#'+withKnowledge(current,knowledge.selected,knowledge.course,knowledge.deepOpen));
    }
    lastTaskLocation=current;
    const {selected,course,findOpen,deepOpen} = knowledge;
    if (selected && !alreadyAt(selected,ctx)) {
      const labels = {path:'去追踪动力', 'gearing-lab':'去做减速比实验', explore:'打开对应的车辆结构'};
      ctx.applicationLabel = labels[splitRoute(selected.route).name] || '进入对应实验';
    }
    const host = courseHost;
    const slot = $(workspace==='project'?'project-course-slot':stage?'activity-course-slot':'explore-course-slot');
    if (!slot) return;
    if (host.parentNode !== slot) slot.append(host);
    window.VehicleCourseWorkbench.render(host,{
      stage:workspace==='project'?'project':stages[stage].link, context:ctx, uses, selected, course, findOpen, deepOpen, state,commit,
      onSelect:use=>updateKnowledge(use,null,false,'current'),
      onDeep:use=>updateKnowledge(use,null,!deepOpen,'deep'),
      onDismiss:()=>updateKnowledge(null,null,false,selected?'chip:'+selected.id:'finder'),
      onFind:id=>updateKnowledge(null,id,false,'finder'),
      onApply:applyUse,
      onResume:()=>updateKnowledge(null,null,false,'work')
    });
  }
  function openLesson(id) {
    const choices = localUses(workspace,readContext());
    const use = choices.find(u=>u.lesson===id) || choices.find(u=>u.course===id);
    if (use) updateKnowledge(use,null,Boolean(use.lesson),'current');
    else {
      const next = map.forCourse(id).find(u=>u.lesson===id);
      if (next) applyUse(next);
    }
  }
  // URLs shared by previous versions now open the corresponding lesson inside its workbench.
  function upgradeLink(name,params) {
    const course = /^courses(?:-(\d+))?$/.exec(name);
    if (course) return withKnowledge(taskLocation(),null,map.courses[Number(course[1]||0)]?.id || map.courses[0].id);
    const step = /^courses-for-(explore|design|validate|upgrade)$/.exec(name);
    if (step) {
      const same = benches.includes(workspace) && step[1]===stages[stage].link;
      const base = same ? taskLocation() : step[1];
      const use = same ? localUses(workspace,readContext())[0] : map.forTask(step[1])[0];
      return withKnowledge(base,use,null);
    }
    if (!name.startsWith('learn-')) return null;
    const id = name.slice(6);
    const all = map.forCourse(id);
    if (!all.length) return 'explore';
    const from = params.get('from') || '';
    const origin = splitRoute(from);
    if (workspaces.includes(origin.name)) {
      const ctx = {mode:origin.name==='explore'?'atlas':origin.name, type:origin.params.get('car') || state.type,
        moduleId:origin.params.get('part'), cadGroup:origin.params.get('group'),
        plateMode:origin.params.get('plate'), compareType:origin.params.get('peer')};
      const match = localUses(origin.name,ctx).find(use=>use.lesson===id);
      if (match) return withKnowledge(from,match,null,true);
    }
    const use = all.find(u=>u.lesson===id) || all[0];
    return withKnowledge(use.route,use,null,true);
  }
  function workFocus() {
    if (workspace==='project') return $('project-view').querySelector('fieldset:not([disabled]) [data-project-field][aria-pressed="true"],fieldset:not([disabled]) [data-project-field]') || $('ps-question');
    if (workspace==='gearing-lab') return $('ex-ratio');
    if (workspace==='explore') return $('atlas-title');
    if (workspace==='path') return $('part-list').querySelector('[aria-pressed="true"]');
    return $('activity-mount').querySelector('.va-choice[aria-pressed="true"], input:not([disabled]), [data-va-action^="bay-"][aria-pressed="true"], select') || $('activity-mount');
  }
  function focusRoute(focus) {
    const host = courseHost;
    let el;
    if (focus==='work') el=workFocus();
    if (focus==='finder') el=host.querySelector('[data-cw-course][aria-pressed="true"],[data-cw-find]');
    if (focus==='deep') el=host.querySelector('[data-cw-lesson] h2,[data-cw-deep]');
    if (focus==='current') el=host.querySelector('[data-cw-select][aria-pressed="true"],[data-cw-select][aria-expanded="true"]')||host;
    if (focus?.startsWith('chip:')) el=Array.from(host.querySelectorAll('[data-cw-select]')).find(b=>b.dataset.cwSelect===focus.slice(5))||host;
    if (!el) return;
    if (!el.matches('button,select,input,textarea,[tabindex]')) el.tabIndex=-1;
    el.focus({preventScroll:true});
    el.scrollIntoView?.({block:'nearest'});
  }
  function scrollMain() {
    const id=mainAnchor==='experiment'?'vehicle-experiment':mainAnchor==='project'?'project-view':'build-view';
    $(id)?.scrollIntoView?.({block:'start'});
  }
  const experimentActions = {
    onPart(partId,useId,{scroll=false}={}) {window.MotorBuildStudio.focusPart(partId,{scroll,useId});},
    onRun() {window.VehicleProjectStudio.refreshEvidence?.($('project-view'),state);}
  };
  function renderExperiment() {
    window.MotorExperimentBench.render($('vehicle-experiment'),state,commit,experimentActions);
  }
  function showRoute(scroll=false) {
    let {name,params} = splitRoute(location.hash.slice(1));
    if (name==='main') {
      $('main').focus();
      history.replaceState(null,'','#'+(workspace==='project' && mainAnchor!=='project'?mainAnchor:withKnowledge(taskLocation(),knowledge.selected,knowledge.course,knowledge.deepOpen)));
      return;
    }
    const legacy = upgradeLink(name,params);
    if (legacy !== null) {
      ({name,params}=splitRoute(legacy));
      window.history?.replaceState?.(null,'','#'+legacy);
    }
    const previous = workspace, previousAnchor=mainAnchor, previousStep=projectStep;
    const targetName=workspaces.includes(name)?name:'build';
    const inProject=!benches.includes(targetName);
    workspace=inProject?'project':targetName;
    mainAnchor=inProject?targetName:null;
    activeArea=targetName;
    stage=Math.max(0,stages.findIndex(s=>s.link===workspace));
    $('build-view').hidden=!inProject;
    $('project-view').hidden=!inProject;
    $('task-view').hidden=inProject;
    $('explore').hidden=inProject || stage!==0;
    $('activity-view').hidden=inProject || stage===0;
    document.body.classList.toggle('in-build-studio',inProject);
    document.querySelectorAll('[data-stage]').forEach((btn,i)=>!inProject && i===stage?btn.setAttribute('aria-current','step'):btn.removeAttribute('aria-current'));
    buildOrigin=null;
    if (params.has('fromBuild')) {
      const item=window.MotorBuildState.view(state).modules.find(m=>m.id===params.get('fromBuild'));
      if (item) buildOrigin={part:item.id,course:params.get('fromCourse'),name:item.name};
    }
    $('build-return').hidden=!buildOrigin;
    if (buildOrigin) {
      $('build-return').href='#'+buildRoute(buildOrigin);
      $('build-return').textContent='回看'+buildOrigin.name;
    }
    benchOrigin=!inProject && projectHasStep(params.get('return'))?params.get('return'):null;
    if (inProject) {
      const step=params.get('step');
      if (mainAnchor==='project' && step) projectStep=projectHasStep(step)?step:'requirements';
      state.projectLastStep=projectStep;
      $('workspace-crumb').textContent='样车工作台';
      if (!studioMounted || (mainAnchor==='build' && (params.has('part') || params.has('course')))) {
        const options=mainAnchor==='build'?{part:params.get('part'),course:params.get('course')}:buildOrigin || {};
        window.MotorBuildStudio.render($('build-view'),state,commit,options);
      }
      if (!studioMounted || renderedProjectStep!==projectStep) {
        window.VehicleProjectStudio.render($('project-view'),projectStep,state,commit);
        renderedProjectStep=projectStep;
      }
      if (!studioMounted) renderExperiment();
      studioMounted=true;
    } else {
      if (studioMounted) {
        window.MotorExperimentBench.leave();
        window.MotorBuildStudio.leave();
        studioMounted=false;
      }
      const back=benchOrigin || defaultBenchOrigin[workspace];
      $('project-return').href='#project?step='+back;
      $('project-return').textContent='返回样车工作台 · '+projectSteps.find(s=>s.id===back).title;
      $('workspace-crumb').textContent='专项实验 · '+stages[stage].name;
    }
    if (!inProject && stage===0) {
      showWorkspace(workspace);
      const car = params.get('car');
      if (Object.hasOwn(types,car)) {
        if (state.type!==car) chooseType(car);
        if (workspace==='explore') {
          const {params:live} = splitRoute(atlasRoute());
          const keys=['car','part','peer','first','plate','model','group','spread'];
          if (keys.some(k=>(params.get(k)??'')!==(live.get(k)??''))) {
            window.VehicleAtlas.restore({type:car,moduleId:params.get('part'),compareType:params.get('peer'),firstPane:params.get('first'),
              plateMode:params.get('plate'),returnCadModel:params.get('model'),cadGroup:params.get('group'),...(params.has('spread')?{spread:Number(params.get('spread'))}:{})});
          }
        } else if (workspace==='path') {
          const nextBranch=params.get('branch');
          if (car==='hev' && ['electric','fuel'].includes(nextBranch) && nextBranch!==branch) {
            branch=nextBranch;renderType();
          }
          if (params.has('part') && params.get('part')!==part) selectPart(params.get('part'));
        }
      }
    } else if (!inProject && mountedActivity!==stage) {
      window.VehicleActivities.render($('activity-mount'),stage,state,commit,$('activity-brief'));
      mountedActivity=stage;
    }
    const use=map.getUse(params.get('use'));
    const selected=(inProject?use?.stage==='project' && use.step===projectStep:use?.stage===stages[stage].link) ? use : null;
    const course=map.courses.find(c=>c.id===params.get('find'))?.id || null;
    knowledge={selected,course,findOpen:Boolean(course),deepOpen:Boolean(selected?.lesson && params.get('practice')==='1')};
    lastTaskLocation=taskLocation();
    renderKnowledge();
    refreshBuildLinks(inProject?$('project-view'):$('task-view'));
    model?.setFlow(!inProject && stage===0 && pathMode && flow);
    window.fillWorkbenchIcons?.();commit();
    window.dispatchEvent(new CustomEvent('motor-tutor-context'));
    if (pendingFocus) focusRoute(pendingFocus);
    else if (legacy!==null && course) focusRoute('finder');
    else if (inProject && (scroll || (name==='project' || name==='experiment')) &&
      (previous!==workspace || previousStep!==projectStep || previousAnchor!==mainAnchor || !scroll)) {
      scrollMain();
    } else if (scroll && !inProject && previous!==workspace) {
      $(stage?'activity-brief':'explore-title').scrollIntoView?.({block:'start'});
    }
    pendingFocus=null;
  }
  function selectPart(id){
    if(!types[state.type].parts.includes(id))return;
    part=id; model?.select(id);
    const d=detail[id]; $('part-name').textContent=d.name; $('part-intro').textContent=d.intro;
    $('handoff-label').textContent=d.label; $('handoff-text').textContent=d.next;
    $('coach-q').textContent=d.q;$('coach-answer').textContent=d.a;$('coach-answer').hidden=true;
    $('hint-toggle').setAttribute('aria-expanded','false');$('hint-toggle').textContent='看观察提示';
    $('part-list').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)));
  }
  function pathKey(){return state.type==='hev'?'hev-'+branch:state.type;}
  function routeParts(){return state.type==='ice'||(state.type==='hev'&&branch==='fuel')?['tank','engine','transmission','wheels']:['battery','motor','transmission','wheels'];}
  function solvedTypes(){return new Set(state.paths.map(x=>x.split('-')[0]));}
  function updateChain(){
    const route=routeParts(), pool=$('chain-pool'), tray=$('chain-tray');pool.replaceChildren();tray.replaceChildren();
    $('path-intro').textContent='试着用四个部件串起一种驱动方式。换动力构型后，观察哪一段仍然相同。';
    $('path-score').textContent='已比较 '+solvedTypes().size+' / 3 种构型';
    route.forEach((_,i)=>{
      if(i){const arrow=document.createElement('span');arrow.className='link-arrow';arrow.textContent='→';arrow.setAttribute('aria-hidden','true');tray.append(arrow);}
      const slot=document.createElement('span');slot.className='chain-slot'+(picked[i]?' filled':'');
      slot.textContent=picked[i]?detail[picked[i]].name:['能源起点','能量转换','机械传动','轮端输出'][i];tray.append(slot);
    });
    for(const id of drawOrder){
      const b=makeButton(detail[id].name,()=>{
        if(picked.length>=route.length)return;
        picked.push(id);selectPart(id);$('path-feedback').textContent='';updateChain();
      });b.disabled=checked||picked.includes(id)||picked.length>=route.length;pool.append(b);
    }
    $('chain-undo').disabled=checked||picked.length===0;$('chain-check').disabled=checked||picked.length!==route.length;
    $('chain-next').hidden=!checked;
    if(checked)$('chain-next').textContent=solvedTypes().size>=2?'回到整车架构':'换一种构型比较';
  }
  function resetChain(){
    checked=state.paths.includes(pathKey());picked=checked?[...routeParts()]:[];
    const r=routeParts();drawOrder=[r[2],'controller',r[3],r[0],r[1]];
    $('path-feedback').textContent=checked?'已完成这条动力路径。':'';updateChain();
  }
  function renderType(){
    const t=types[state.type];$('model-title').textContent=t.title;
    window.VehicleAtlas.showCar(state.type);
    $('type-switch').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===state.type)));
    $('branch-options').hidden=state.type!=='hev';
    $('branch-options').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.branch===branch)));
    const list=$('part-list');list.replaceChildren();
    for(const id of t.parts){const b=makeButton(detail[id].name,()=>selectPart(id));b.dataset.part=id;b.style.setProperty('--part',detail[id].color);list.append(b);}
    model?.setType(state.type);model?.setBranch?.(branch);
    selectPart(t.parts.includes(part)?part:t.parts[0]);resetChain();
  }
  function chooseType(id){
    if(!Object.hasOwn(types,id))return;
    if(state.type!==id)mountedActivity=0;
    state.type=id;part=types[id].parts[0];renderType();commit();
  }
  const nav=$('stage-nav');
  stages.forEach((s,i)=>{
    const b=makeButton('',()=>setUrl(s.link));b.className='step';b.dataset.stage=i;
    b.innerHTML='<span class="step-num">'+icon(s.icon)+'</span><span><b>'+s.name+'</b><small>'+s.note+'</small></span>';nav.append(b);
  });
  for(const id of ['ice','hev','bev']){const b=makeButton(types[id].label,()=>chooseType(id));b.dataset.type=id;$('type-switch').append(b);}
  $('branch-options').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    branch=b.dataset.branch;model?.setBranch?.(branch);
    $('branch-options').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));resetChain();
  });
  const mount=$('car-mount');
  function showWorkspace(route){
    const next=route==='path', lab=route==='gearing-lab';
    pathMode=next;
    $('assembly-atlas').hidden=next||lab;
    $('gearing-workspace').hidden=!lab;
    $('type-switch').hidden=lab;
    $('path-workspace').hidden=!next;
    $('atlas-mode').setAttribute('aria-pressed',String(!next&&!lab));
    $('gearing-mode').setAttribute('aria-pressed',String(lab));
    $('path-mode').setAttribute('aria-pressed',String(next));
    $('explore-title').textContent=lab?'换一组齿轮，轮端转矩和车速会怎样变化？':next?'能量从哪里来，转矩又怎样到达车轮？':'一辆车是怎样动起来的？';
    $('explore-intro').hidden=lab;
    if(lab && !labMounted){
      window.VehicleExploration.mount($('gearing-workspace'),{state,commit,
        onLearn:openLesson,
        onEvidence:()=>{state.completed[0]=true;commit();}
      });
      labMounted=true;
    }
    if(next && !model){
      try {model=window.createVehicleModel(mount,selectPart);}
      catch {mount.replaceChildren();model=window.createVehicleFallback(mount,selectPart);usingFallback=true;}
      if(usingFallback){$('drawing-tip').textContent='分层结构图 · 点选部件';$('reset-model').title='复位拆解视图';$('reset-model').setAttribute('aria-label','复位拆解视图');}
      model.setType(state.type);model.setBranch?.(branch);model.select(part);setExplode(explode);
    }
    model?.setFlow(next && flow);
  }
  $('atlas-mode').onclick=()=>setUrl(atlasRoute());
  $('path-mode').onclick=()=>setUrl('path');
  $('gearing-mode').onclick=()=>setUrl('gearing-lab');
  $('assembly-atlas').addEventListener('vehicle-type-request',event=>chooseType(event.detail));
  $('assembly-atlas').addEventListener('vehicle-learn',event=>openLesson(event.detail));
  $('assembly-atlas').addEventListener('vehicle-course',event=>{
    const entry=map.courses.find(c=>c.name===event.detail);
    if(entry) updateKnowledge(null,entry.id,false,'finder');
  });
  $('assembly-atlas').addEventListener('vehicle-investigate',event=>{
    if(['gearing-lab','design','upgrade','path'].includes(event.detail))setUrl(event.detail);
  });
  function setExplode(amount){
    explode=amount;$('explode').value=String(Math.round(amount*100));$('explode-value').textContent=$('explode').value+'%';model?.setExplode(amount);
  }
  $('explode').addEventListener('input',()=>setExplode(Number($('explode').value)/100));
  $('reset-model').onclick=()=>{model.reset();setExplode(.62);};
  $('flow').onclick=()=>{flow=!flow;$('flow').setAttribute('aria-pressed',String(flow));model.setFlow(flow);};
  $('hint-toggle').onclick=()=>{
    const el=$('coach-answer');el.hidden=!el.hidden;$('hint-toggle').setAttribute('aria-expanded',String(!el.hidden));$('hint-toggle').textContent=el.hidden?'看观察提示':'收起提示';
  };
  $('chain-undo').onclick=()=>{picked.pop();$('path-feedback').textContent='';updateChain();};
  $('chain-check').onclick=()=>{
    const r=routeParts(),error=r.findIndex((id,i)=>picked[i]!==id);
    if(error>=0){
      const wrong=picked[error];$('path-feedback').textContent=wrong==='controller'?'控制单元传递控制指令。已保留正确的前缀，请沿能量来源与机械传动继续选择。':'从“'+detail[picked[error]].name+'”这一步再看：'+['先找储存能量的部件。','找出把电能或燃料变成轴上转矩的部件。','找出连接动力源与车轮的部件。','观察哪个部件和地面接触。'][error];
      picked=picked.slice(0,error);updateChain();return;
    }
    checked=true;
    if(!state.paths.includes(pathKey()))state.paths.push(pathKey());
    if(solvedTypes().size>=2)state.completed[0]=true;
    commit();updateChain();
    $('path-feedback').textContent=solvedTypes().size>=2?'你已比较两种动力构型。两条路径在机械传动与轮端汇合。':'路径正确。换一种动力来源，看看它们从哪一步开始相同。';
  };
  $('chain-next').onclick=()=>{if(solvedTypes().size>=2)setUrl('project?step='+(benchOrigin||'architecture'));else chooseType(state.type==='bev'?'ice':'bev');};
  $('activity-mount').addEventListener('vehicle-stage',e=>{if(stages[e.detail])setUrl(stages[e.detail].link);});
  window.addEventListener('hashchange',()=>showRoute(true));
  $('main').addEventListener('click',event=>{
    const anchor=event.target.closest?.('a[href^="#"]');
    if (!anchor || anchor.getAttribute('href')!==location.hash || workspace!=='project') return;
    const route=splitRoute(location.hash.slice(1));
    if (!['build','experiment','project'].includes(route.name)) return;
    activeArea=route.name;mainAnchor=route.name;
    scrollMain();
  });
  function setArea(area) {
    if (workspace!=='project' || activeArea===area) return;
    activeArea=area;
    window.dispatchEvent(new CustomEvent('motor-tutor-context'));
  }
  function locateControl(event) {
    const target=event.target;
    if (target.closest?.('#vehicle-experiment')) setArea('experiment');
    else if (target.closest?.('#project-view')) setArea('project');
    else if (target.closest?.('#build-view')) setArea('build');
  }
  for (const event of ['pointerdown','focusin','click','input']) $('main').addEventListener(event,locateControl,true);
  window.addEventListener('motor-bench-context',()=>{
    if (workspace==='project' && activeArea==='experiment') window.dispatchEvent(new CustomEvent('motor-tutor-context'));
  });
  window.addEventListener('motor-builder-updated',event=>{
    if (workspace!=='project' || !studioMounted) return;
    renderExperiment();
    if (event.detail?.kind==='handoff') {
      projectStep=window.VehicleProjectModel.view(state).current;
      state.projectLastStep=projectStep;renderedProjectStep=projectStep;
      window.VehicleProjectStudio.render($('project-view'),projectStep,state,commit);
      commit();
    } else window.VehicleProjectStudio.refreshEvidence?.($('project-view'),state);
  });
  window.addEventListener('motor-project-updated',()=>{
    if (workspace!=='project' || !studioMounted) return;
    window.MotorBuildStudio.render($('build-view'),state,commit);
    renderExperiment();
  });
  window.VehicleTutorState = () => {
    if (workspace==='project' && activeArea==='experiment') {
      const experiment=window.MotorExperimentBench.context() || {};
      return {workspace,topic:'experiment',stage:'模块组合试验',type:window.MotorBuildState.view(state).type,experiment,knowledge:{}};
    }
    if (workspace==='project' && activeArea==='build') {
      const build=window.MotorBuildStudio.context() || {};
      return {workspace:'build',topic:'build',stage:'整车搭建',type:build.type,build,knowledge:{}};
    }
    if (workspace==='project') {
      const view=window.VehicleProjectModel.view(state);
      const step=view.steps.find(item=>item.id===projectStep);
      const panel=window.VehicleProjectModel.panel(state,projectStep);
      return {workspace,topic:'project',stage:step.title,type:view.powertrain,knowledge,
        project:{...panel,step:projectStep,title:step.title,question:step.question,status:step.status,steps:view.steps,records:view.records,
          outcomes:view.outcomes,powertrain:view.powertrain,prototypeId:view.prototypeId,
          process:window.MotorProcessLab?.context?.(state,projectStep)}};
    }
    const base = {type:state.type, stage:stages[stage].name, knowledge};
    if (stage) return {...base, topic:stages[stage].link, chassis:state.vehicleActivities?.choice};
    if (pathMode) return {...base, topic:'path', part:detail[part].name, branch,
      path:picked.map(id=>detail[id].name)};
    if ($('gearing-workspace').hidden) return {...base, topic:'atlas'};
    const {ratio, trials, a, b, goal} = state.gearingLab;
    return {...base, topic:'gearing-lab', ratio, trials:[...trials], a, b, goal};
  };
  let queued = false;
  function scheduleKnowledge() {
    if (!ready || queued) return;
    queued = true;
    queueMicrotask(()=>{queued=false;renderKnowledge();});
  }
  for (const event of ['input','change','click']) {
    $('task-view').addEventListener(event,e=>{
      if (!e.target.closest('#course-workbench')) scheduleKnowledge();
    });
  }
  window.addEventListener('motor-project-rendered',()=>{
    if (workspace==='project') {
      refreshBuildLinks($('project-view'));
      scheduleKnowledge();
      window.dispatchEvent(new CustomEvent('motor-tutor-context'));
    }
  });
  window.addEventListener('motor-tutor-context',scheduleKnowledge);
  setExplode(explode);renderType();ready=true;showRoute();
})();
