/* Virtual fit-up and its learning stack share the engineering project's component choices. */
(() => {
  'use strict';

  const parts = [
    {id:'frame',name:'承载车架',summary:'为动力、储能和轮端提供共同的安装基准。',parents:[],variant:'frame',
      units:['wheel-to-frame','vehicle-mass-budget','part-process','part-tolerance']},
    {id:'drive',name:'动力总成',summary:'将储存的能量转成驱动轮所需的轴上转矩。',parents:['frame'],variant:'type',
      units:['vehicle-architecture','vehicle-drive-match','assembly-interfaces']},
    {id:'energy',name:'储能总成',summary:'为动力总成供能，储能量和总成质量共同影响行程。',parents:['frame'],variant:'energy',
      units:['drive-path','vehicle-mass-budget','prototype-test']},
    {id:'transmission',name:'传动总成',summary:'将动力端的转矩和转速匹配到轮端。',parents:['drive'],variant:'ratio',
      units:['compare-drive-ratios','vehicle-gradeability','prototype-test']},
    {id:'wheels',name:'轮端与悬架',summary:'支承车身，将驱动转矩变为地面的牵引力，并提供轮速信号。',parents:['frame'],
      units:['wheel-to-frame','vehicle-gradeability','wheel-speed-calibration']},
    {id:'control',name:'电控与线束',summary:'连接驾驶请求、控制器、执行机构和轮速反馈。',parents:['drive','energy','wheels'],
      units:['pedal-feedback','vehicle-architecture','wheel-speed-calibration','prototype-test']},
    {id:'body',name:'车身覆盖件',summary:'形成乘员与载物空间。此样车的车身上盖会遮住动力模块的装配口。',parents:['control','transmission'],
      units:['load-bearing-frame','assembly-order','vehicle-mass-budget']}
  ];
  const byId = Object.fromEntries(parts.map(p=>[p.id,p]));
  const unitPurpose = {
    'wheel-to-frame':'追踪承载路径', 'load-bearing-frame':'识别承载结构',
    'vehicle-mass-budget':'核算载荷余量', 'part-process':'选择制备路线', 'part-tolerance':'检验接口尺寸',
    'vehicle-architecture':'确定配套总成', 'electric-shaft':'识别电机输出', 'crank-motion':'解释运动转换',
    'vehicle-drive-match':'选择传动比', 'assembly-interfaces':'核对安装接口', 'drive-path':'追踪能量路径',
    'prototype-test':'核对试车读数', 'compare-drive-ratios':'比较轮端输出', 'vehicle-gradeability':'预测爬坡能力',
    'wheel-speed-calibration':'标定轮速信号', 'pedal-feedback':'测量驾驶请求', 'assembly-order':'安排装配顺序'
  };
  const keys = ['type','frame','ratio','energy'];
  const project = () => window.VehicleProjectModel;
  const courses = () => window.VehicleCourseMap;

  function readConfiguration(book) {
    const {architecture,systems} = book.drafts;
    return {type:architecture.car,frame:systems.frame,ratio:systems.ratio,energy:systems.energy};
  }

  function getDraft(state) {
    const published = project().view(state);
    const book = state.projectBuild;
    const latest = readConfiguration(book);
    let draft = state.motorBuild;
    if (draft?.schema!==1) {
      const assembled=Boolean(book.attempts.assembly?.ok);
      draft = state.motorBuild = {schema:1,config:{...latest},base:{...latest},assemblySeen:assembled,fitTouched:false,
        selected:'frame',installed:assembled?parts.map(p=>p.id):[],spread:0.7,pins:{}};
    } else {
      // Rebase only fields edited in the project. A fresh project change wins on a conflicting field.
      // An unrelated pending builder choice (for example gearing) remains available for comparison.
      for (const key of keys) {
        if (draft.base[key]!==latest[key]) draft.config[key]=latest[key];
      }
      const assembled=Boolean(book.attempts.assembly?.ok);
      if (assembled && !draft.assemblySeen && !draft.fitTouched) draft.installed=parts.map(p=>p.id);
      draft.assemblySeen=assembled;
      draft.base={...latest};
    }
    return {draft,book,published};
  }

  function unitIds(part,type) {
    if (part.id==='drive') {
      const principles=type==='bev'?['electric-shaft']:type==='ice'?['crank-motion']:['crank-motion','electric-shaft'];
      return [part.units[0],...principles,...part.units.slice(1)];
    }
    if (part.id==='energy' && type!=='ice') return [part.units[0],'electric-shaft',...part.units.slice(1)];
    return part.units;
  }

  function unitFor(id,draft,partId) {
    const use=courses().getUse(id);
    if (!use) return null;
    const [base,query]=use.route.split('?');
    const params=new URLSearchParams(query);
    // Keep the educational rig for a dedicated real-car model, and use the build's powertrain for a shared path.
    if (base==='path' || (base==='explore' && params.has('part') && window.VehicleAtlas?.hasSystem(draft.config.type,params.get('part')))) {
      params.set('car',draft.config.type);
    }
    if (base==='explore' && id==='electric-shaft' && draft.config.type==='hev') {
      params.set('car','hev');params.set('part','hybrid');
    }
    params.set('use',id);
    return {id,course:use.course,courseName:courses().courses.find(c=>c.id===use.course)?.name || use.course,
      purpose:unitPurpose[id],concept:use.concept,question:use.question,explanation:use.explanation,action:use.action,
      route:base+'?'+params, pinned:draft.pins[partId]?.includes(id) || false};
  }

  function dependencies(part,installed) {
    return {prerequisites:part.parents,
      blockedBy:part.parents.filter(id=>!installed.includes(id)),
      removalBlockers:parts.filter(p=>p.parents.includes(part.id) && installed.includes(p.id)).map(p=>p.id)};
  }

  function applyStatus(draft,book,usage) {
    const ready=draft.installed.length===parts.length;
    const latest=readConfiguration(book);
    const different=keys.some(key=>draft.config[key]!==latest[key]);
    const needsConfirmation=different && Boolean(book.attempts.systems || book.attempts.manufacture || book.attempts.assembly || book.attempts.acceptance);
    const issued=Boolean(book.attempts.systems?.ok);
    const req=book.drafts.requirements;
    const message=!ready?'装齐七个总成后可冻结这辆车的物料清单，按图试制零件。':
      needsConfirmation?'此配置将替换已冻结的方案，并使本版的后续工序重新待验。历次整车验收仍可查阅。':
      issued && !different?'配置与已冻结的物料清单一致，可继续原有工程记录。':
      '按'+usage+'的指标（载荷 '+req.payload+' kg、行程 '+req.range+' km、坡度 '+req.grade+'%）保存需求、动力路径和整车物料清单。';
    return {enabled:ready,needsConfirmation,message};
  }

  function fits(part,p) {
    const items={frame:p.frame+' · 安装孔距 '+p.spacing+' mm',drive:p.drive,energy:p.store+' · '+p.capacity,
      transmission:p.gear,wheels:'四个轮端 · 教学轮胎半径 0.31 m',
      control:p.pulses+' 脉冲 / 轮转',body:'可拆车身上盖'};
    return items[part.id];
  }

  function view(state) {
    const {draft,book,published}=getDraft(state);
    const p=project().builderPreview(state,draft.config);
    const installed=[...draft.installed];
    const modules=parts.map(part=>{
      const option=part.variant && p.options[part.variant];
      const stack=unitIds(part,draft.config.type).map(id=>unitFor(id,draft,part.id));
      return {id:part.id,name:part.name,summary:part.summary,installed:installed.includes(part.id),
        ...dependencies(part,installed),mass:p.mass[part.id],spec:fits(part,p),
        variant:option?{...option,key:part.variant}:null,stack};
    });
    // Shared concepts have one entry with all of the parts to which the learner attached it.
    const pinnedById=new Map();
    for (const part of parts) {
      for (const id of draft.pins[part.id] || []) {
        if (!pinnedById.has(id)) {
          const unit=unitFor(id,draft,part.id);
          if (!unit) continue;
          pinnedById.set(id,{...unit,parts:[]});
        }
        pinnedById.get(id).parts.push(part.id);
      }
    }
    const assembledMass=installed.reduce((sum,id)=>sum+p.mass[id],0);
    const stats=[{id:'mass',label:'已装质量',value:assembledMass,unit:'kg'},
      {id:'payload',label:'预计有效载荷',value:p.predicted.payload,unit:'kg'},
      {id:'range',label:'预计行程',value:p.predicted.range,unit:'km'},
      {id:'grade',label:'预计爬坡度',value:p.predicted.grade,unit:'%'}];
    return {...draft.config,selected:draft.selected,installed,spread:draft.spread,modules,stats,
      typeLabel:p.car,completeMass:p.curb,targets:{...book.drafts.requirements},usage:published.profile,
      ready:installed.length===parts.length,apply:applyStatus(draft,book,published.profile),pinned:[...pinnedById.values()]};
  }

  function choose(state,key,value) {
    if (!keys.includes(key)) return {ok:false,message:'该选择不在当前方案中。'};
    const {draft}=getDraft(state);
    const field=project().builderPreview(state,draft.config).options[key];
    const choice=field.options.find(o=>o.value===String(value));
    if (!choice) return {ok:false,message:'找不到相应配置。'};
    draft.config[key]=choice.value;
    return {ok:true,message:key==='type'?'已切换到'+choice.label+'构型，动力、储能、传动及电控接口同步配套。':'当前方案已采用'+choice.label+'。'};
  }
  function select(state,id) {
    if (!byId[id]) return false;
    getDraft(state).draft.selected=id;return true;
  }
  function setSpread(state,value) {
    const amount=Number(value);
    if (!Number.isFinite(amount)) return false;
    getDraft(state).draft.spread=Math.max(0,Math.min(1,amount));return true;
  }
  function toggle(state,id) {
    const {draft}=getDraft(state),part=byId[id];
    if (!part) return {ok:false,message:'找不到这个总成。'};
    const installed=draft.installed.includes(id);
    const {blockedBy,removalBlockers}=dependencies(part,draft.installed);
    const blockers=installed?removalBlockers:blockedBy;
    if (blockers.length) {
      const names=blockers.map(key=>byId[key].name).join('、');
      return {ok:false,message:installed?'先拆下依附的'+names+'，再拆'+part.name+'。':'先装入'+names+'，再装'+part.name+'。'};
    }
    draft.installed=installed?draft.installed.filter(key=>key!==id):[...draft.installed,id];
    draft.fitTouched=true;
    return {ok:true,message:part.name+(installed?'已从样车移出。':'已装入样车。')};
  }

  function toggleCourse(state,partId,useId) {
    const {draft}=getDraft(state);
    const part=byId[partId];
    if (!part) return {ok:false,message:'找不到这个总成。'};
    const saved=draft.pins[partId] || [];
    if (saved.includes(useId)) {
      draft.pins[partId]=saved.filter(id=>id!==useId);
      return {ok:true,message:'已从这个总成的学习栈移出。'};
    }
    if (!unitIds(part,draft.config.type).includes(useId)) return {ok:false,message:'这个知识点不适用于当前总成。'};
    draft.pins[partId]=[...saved,useId];
    return {ok:true,message:'已叠入这个总成的学习栈。'};
  }

  function apply(state,{confirm=false}={}) {
    const {draft,book,published}=getDraft(state);
    const status=applyStatus(draft,book,published.profile);
    if (!status.enabled || (status.needsConfirmation && !confirm)) return {ok:false,...status};
    // Commit a complete engineering handoff together; a failed change must leave original evidence intact.
    const candidate={projectBuild:JSON.parse(JSON.stringify(book))};
    const config=draft.config;
    const choices={requirements:{},architecture:{car:config.type,path:config.type},
      systems:{frame:config.frame,ratio:config.ratio,energy:config.energy}};
    for (const [step,selected] of Object.entries(choices)) {
      for (const [key,value] of Object.entries(selected)) project().choose(candidate,step,key,value);
      if (!candidate.projectBuild.attempts[step]?.ok && !project().run(candidate,step)) {
        return {ok:false,message:'冻结前还需完成「'+project().steps.find(s=>s.id===step).title+'」。'};
      }
    }
    state.projectBuild=candidate.projectBuild;
    draft.base={...config};draft.assemblySeen=Boolean(candidate.projectBuild.attempts.assembly?.ok);
    return {ok:true,message:'本车的整车指标、动力架构和物料清单已冻结，可开始试制零件。'};
  }

  window.MotorBuildState={view,select,choose,setSpread,toggle,toggleCourse,apply};
})();
