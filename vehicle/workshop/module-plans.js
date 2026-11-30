// An accepted module design remains available while a student experiments with another draft.
window.ModulePlans=(()=>{
  const D=window.MotorDesign,cache=new Map();
  function key(id,kit,cargo=1){return kit.join('.')+'/'+(id==='spring'?cargo:'');}
  function valid(type,id,p){
    const slots=D.modules[id].slots;
    if(!p||!Array.isArray(p.kit)||p.kit.length!==slots.length||!p.kit.every((v,i)=>Number.isInteger(v)&&v>=0&&v<slots[i].choices.length))return false;
    const cargo=p.cargo??1;
    if(id==='spring'&&![0,1,2].includes(cargo))return false;
    const k=key(id,p.kit,cargo);
    if(p.key!==k)return false;
    const sig=type+'/'+id+'/'+k;
    if(!cache.has(sig))cache.set(sig,[0,1].every(m=>D.run(id,p.kit,m,type,{cargo}).pass));
    return cache.get(sig);
  }
  function choices(state,type,id){
    const db=state.subsystemStudio||{},plans=new Map();
    const draft=db.drafts?.[id];
    const tested=draft?.last?.both?{kit:draft.kit,cargo:draft.cargo,key:draft.last.key}:null;
    for(const p of [tested,db.fitted?.[id],...Object.values(db.plans?.[id]||{}),db.saved?.[id]]){
      if(valid(type,id,p))plans.set(p.key,p);
    }
    return [...plans.values()];
  }
  function save(db,type,id,rec){
    const p={kit:[...rec.kit],cargo:rec.cargo??1,key:key(id,rec.kit,rec.cargo)};
    if(!valid(type,id,p))return;
    const plans=(db.plans??={})[id]??={};
    for(const previous of choices({subsystemStudio:db},type,id))plans[previous.key]=structuredClone(previous);
    p.evidence=[0,1].map(mode=>D.run(id,p.kit,mode,type,{cargo:p.cargo}).checks);
    plans[p.key]=p;(db.saved??={})[id]=p;
  }
  // Each atlas assembly owns its required experiments. A part bench uses the assembly ID.
  const systemsByAssembly={
    body:['aero','door'],tank:['fuel'],battery:['battery'],engine:['drive'],motor:['drive'],
    chassis:['spring','brake','can']
  };
  const teachingOrder=['body','frame','tank','battery','battery48','isg','engine','motor','cooling','exhaust','chassis'];
  function progress(state,type){
    const atlas=window.MotorPowertrainAtlas;
    const assemblies=[...atlas.types[type]].sort((a,b)=>teachingOrder.indexOf(a)-teachingOrder.indexOf(b));
    const groups=assemblies.map(assembly=>{
      const units=systemsByAssembly[assembly];
      const tasks=(units||[assembly]).map(id=>{
        if(units)return {id,name:D.modules[id].name,passed:choices(state,type,id).length>0,
          href:'#systems?'+new URLSearchParams({car:type,unit:id})};
        const record=state.partTaskEvidence?.[id];
        return {id,name:window.TaskCatalog.get(type,id).title,passed:Boolean(record?.everPassed||record?.passed),
          href:'#parts?'+new URLSearchParams({car:type,part:id})};
      });
      return {name:atlas.assemblyName(assembly),tasks,complete:tasks.every(t=>t.passed)};
    });
    const tasks=groups.flatMap(g=>g.tasks),passed=tasks.filter(t=>t.passed);
    return {groups,tasks,passed,ready:passed.length===tasks.length};
  }
  function configured(state,type){
    return D.ids(type).every(id=>valid(type,id,state.subsystemStudio?.fitted?.[id]));
  }
  function label(id,p){
    return p.kit.map((v,i)=>D.modules[id].slots[i].choices[v]).join(' · ');
  }
  function continueLink(state,type){
    const next=progress(state,type).tasks.find(task=>!task.passed);
    const a=document.createElement('a');
    a.className='module-continue';
    a.href=next?next.href:'#road?car='+type;
    a.textContent=next?'继续实验 · '+next.name+' →':'配置整车 →';
    return a;
  }
  return {choices,save,progress,configured,label,key,continueLink};
})();
