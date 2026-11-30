window.PartTwinCourse={
  mount({getState,persist,onChange,edit,adopt}){
    const el=id=>document.getElementById(id);
    let task,proposal;
    function settings(){return getState().wholeTwin?.partCalibration?.[task.partId]||{}}
    function change(fields){
      const book=getState().wholeTwin??={};
      (book.partCalibration??={})[task.partId]={...settings(),...fields};persist();onChange();
    }
    function draw(current){
      task=current;proposal=null;
      const id=task.partId,s=window.PartTwinModels[id];
      el('part-model-lab').hidden=!s;
      if(!s)return null;
      const def=window.TaskCatalog.get(task.type,id),cfg=settings(),param=s.param;
      const model=cfg.model||'nominal',k=model==='adjusted'?(cfg.value??param.nominal):param.nominal;
      function predict(inputs){
        const m=def.evaluate(inputs).metrics.find(m=>m.label===s.metric);
        return {value:param.apply(m.value,k),unit:m.unit,digits:m.digits??1};
      }
      function setting(inputs){return def.controls.map(c=>c.label+' '+(inputs[c.id]??c.initial)+' '+c.unit).join('、')}
      const observable=s.observable||s.metric;
      const refs=window.PartTwinObservations[task.type][id];
      const a=predict(s.a),b=predict(s.b),design=predict(task.values);
      const fmt=v=>Number(v.toFixed(Math.max(b.digits,2)))+' '+b.unit;
      const err=100*Math.abs(b.value-refs[1])/Math.abs(refs[1]);
      const pass=cfg.tested&&err<=3;
      const [low,high]=typeof s.goal==='function'?s.goal(task.type,task.values):s.goal;
      const checks=s.otherChecks?.(def.evaluate(task.values),design.value,task.values)||[];
      const meets=checks.every(c=>c.passed)&&(low===null||design.value>=low)&&(high===null||design.value<=high);
      const limit=[low!==null?'≥ '+fmt(low):'',high!==null?'≤ '+fmt(high):''].filter(Boolean).join('，');
      const taskKey='parts?part='+id,uses=window.HubCurriculum.vehicle.find(t=>t.key===taskKey).uses;
      const use=uses.find(row=>row[0]===(cfg.tested?'ISE204':'COMP3424'))||uses[0];
      window.MotorTaskTopic(el('pt-topic'),taskKey,task.type,use,
        cfg.tested?'比较模型预测与工况 B 的台架记录，判断这个参数能否用于另一工况。':'对照工况 A 的预测和台架记录，调节模型参数让两者接近。');
      const links=el('pt-course'),signature=[task.type,id,location.hash].join('|');
      const codes=[...new Set(def.courses.map(c=>c.code))];
      if(links.dataset.signature!==signature){
        links.replaceChildren(...codes.map(code=>window.HubCourseLink(code,'parts?part='+id,task.type)));
        links.dataset.signature=signature;
      }
      el('pt-law').textContent=task.model+' 本课对照量：'+observable+'。校准时'+(param.nominal===1?'将名义值乘以':'给名义值加上')+param.name+'。';
      el('pt-model').value=model;el('pt-knob').hidden=model!=='adjusted';el('pt-param').textContent=param.name;
      const knob=el('pt-range');knob.min=param.min;knob.max=param.max;knob.step=param.step;knob.value=k;
      el('pt-value').textContent=k.toFixed(2);
      el('pt-a').textContent=setting(s.a)+'。模拟记录 '+fmt(refs[0])+'，模型预测 '+fmt(a.value)+'。';
      el('pt-b').textContent=setting(s.b)+'。本次预测 '+fmt(b.value)+'。本课验证误差限 3%。';
      el('pt-test').disabled=!!cfg.tested;
      el('pt-result').textContent=cfg.tested?'模拟记录 '+fmt(refs[1])+'，误差 '+err.toFixed(1)+'%。'+(pass?'通过独立工况验证。':'回到 A，检查模型或校准参数。'):'提交后显示 B 的模拟记录。';
      el('pt-design').textContent=s.aim+' 当前模型给出 '+fmt(design.value)+'，目标 '+limit+'。'+checks.map(c=>(c.passed?'✓ ':'待调整：')+c.label).join('，');
      el('pt-save').disabled=!(pass&&meets);
      if(pass&&meets)proposal={partId:id,name:task.title,values:{...task.values},model,param:k,metric:observable,value:design.value,unit:b.unit,error:err};
      const saved=getState().wholeTwin?.saved?.[id]||getState().wholeTwin?.proposals?.[id];
      el('pt-saved').textContent=saved?'已保存：'+saved.metric+' '+fmt(saved.value)+'。':'完成 B 验证且当前设计达到观察量目标后，可保存方案。';
      return {observable,readings:[['工况 A · 预测',a.value,a.unit],['工况 A · 台架记录',refs[0],a.unit],...(cfg.tested?[['工况 B · 预测',b.value,b.unit],['工况 B · 台架记录',refs[1],b.unit]]:[])],title:task.title+'孪生任务',question:s.question,course:codes.map(window.polyuCourseLabel).join(' · '),
        metrics:[el('pt-a').textContent,el('pt-result').textContent],criterion:limit,feedback:el('pt-design').textContent};
    }
    el('pt-model').onchange=e=>change({model:e.target.value,tested:false});
    el('pt-range').oninput=e=>change({value:Number(e.target.value),tested:false});
    el('pt-test').onclick=()=>change({tested:true});
    el('pt-edit').onclick=()=>edit(task.partId);
    el('pt-save').onclick=()=>{if(proposal)adopt(proposal)};
    return {draw};
  }
};
