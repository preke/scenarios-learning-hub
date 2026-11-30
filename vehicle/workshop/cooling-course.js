// The two teaching records are fixed observations, separate from the adjustable predictor.
window.CoolingTwinCourse={
  mount({getState,persist,onChange,edit,adopt}){
    const el=id=>document.getElementById(id), host=el('cooling-course');
    const calibration={open:50,speed:3,reference:2.18}, validation={open:80,speed:4.5,reference:5.08};
    const courses=window.HubCurriculum.vehicle.find(task=>task.key==='parts?part=cooling').uses;
    let current,proposal;
    function settings(){return getState().wholeTwin?.coolingCourse||{step:'model',model:'ideal',k:1,tested:false}}
    function update(changes){
      const book=getState().wholeTwin??={};
      book.coolingCourse={...settings(),...changes};persist();onChange();
    }
    function draw(task){
      current=task;proposal=null;
      host.hidden=task.partId!=='cooling';
      if(host.hidden)return null;
      const list=el('cool-courses');
      if(list.dataset.type!==task.type){
        list.replaceChildren(...courses.map(use=>{
          const item=document.createElement('li');
          item.append(window.HubTopicRow(use));
          if(use[2]){
            const note=document.createElement('p');
            note.textContent=use[2];
            note.lang='en';
            item.append(note);
          }
          return item;
        }));
        list.dataset.type=task.type;
      }
      const cfg=settings(),effective=cfg.model==='effective',k=effective?cfg.k:1;
      const model=window.TaskCatalog.get(task.type,'cooling');
      function predict(values){
        const ideal=model.evaluate(values).metrics.find(m=>m.unit==='kW').value;
        return ideal*k;
      }
      const a=predict(calibration),b=predict(validation),design=predict(task.values);
      const error=Math.abs(b-validation.reference)/validation.reference*100,pass=cfg.tested&&error<=5;
      const demand=model.heatTarget;
      const f=v=>v.toFixed(2)+' kW';
      const phase=cfg.step;
      const topicCode={model:'ME44004',validate:'ISE204',design:'COMP3424'}[phase];
      window.MotorTaskTopic(el('cool-topic'),'parts?part=cooling',task.type,courses.find(row=>row[0]===topicCode));
      for(const section of host.querySelectorAll('[data-cool-page]'))section.hidden=section.dataset.coolPage!==phase;
      el('cool-step').value=phase;el('cool-model').value=cfg.model;el('cool-k').value=cfg.k;
      el('cool-k-label').hidden=!effective;el('cool-k-value').value=cfg.k.toFixed(2);
      el('cool-law').textContent=effective?'Q = k × ρAv × cₚΔT。调小 k 表示只有部分估算流量有效。用 A 的记录确定 k。':'Q = ρAv × cₚΔT。先按全部空气都通过芯体估算。若预测偏高，试试有效流量模型。';
      el('cool-a').textContent='模拟记录 '+f(calibration.reference)+'，模型 '+f(a)+'，相差 '+f(Math.abs(a-calibration.reference))+'。';
      el('cool-b-pred').textContent='当前模型预测 '+f(b)+'（k = '+k.toFixed(2)+'）。';
      el('cool-lock').disabled=cfg.tested;
      el('cool-b-result').textContent=cfg.tested?'模拟记录 '+f(validation.reference)+'，相对误差 '+error.toFixed(1)+'%。'+(pass?'达到本课 5% 误差要求。':'超出本课 5% 误差要求。回到工况 A 检查模型与参数。'):'本课要求相对误差不超过 5%。';
      el('cool-apply').hidden=!pass;
      el('cool-design').textContent=pass?'保持 k = '+k.toFixed(2)+' 计算校准模型；中间台架保留理想值作对照。当前开口 '+task.values.open+'%，风速 '+task.values.speed+' m/s，预测 '+f(design)+'，目标 '+f(demand)+'。'+(design>=demand&&task.values.speed<=5?'当前方案满足带热功率与风速要求。试着降低风速，检查余量。':'试着增大开口，在风速 ≤ 5 m/s 下达到散热目标。'):'先用工况 B 验证模型，再用通过验证的参数检查当前样车。';
      el('cool-adjust').hidden=!pass;
      if(pass&&design>=demand&&task.values.speed<=5)proposal={partId:'cooling',name:task.title,values:{...task.values},model:cfg.model,param:k,metric:'空气侧带热功率',value:design,unit:'kW',error};
      el('cool-save').hidden=!proposal;
      const saved=getState().wholeTwin?.saved?.cooling||getState().wholeTwin?.proposals?.cooling;
      el('cool-saved').textContent=saved?'已保存：'+f(saved.value):'';
      return {observable:'空气侧带热功率',readings:[['工况 A · 预测',a,'kW'],['工况 A · 台架记录',calibration.reference,'kW'],...(cfg.tested?[['工况 B · 预测',b,'kW'],['工况 B · 台架记录',validation.reference,'kW']]:[])],title:'散热器模型实验',question:phase==='model'?'为什么理想模型与模拟台架有偏差？':phase==='validate'?'校准后的模型能预测另一工况吗？':'怎样调进风口和风速才能满足需求？',
        course:courses.map(row=>window.polyuCourseLabel(row[0])).join('、'),metrics:[el('cool-a').textContent,...(cfg.tested?[el('cool-b-result').textContent]:[])],
        feedback:phase==='design'?el('cool-design').textContent:phase==='validate'?el('cool-b-pred').textContent:el('cool-law').textContent};
    }
    el('cool-step').onchange=e=>update({step:e.target.value});
    el('cool-model').onchange=e=>update({model:e.target.value,tested:false});
    el('cool-k').oninput=e=>update({k:Number(e.target.value),tested:false});
    el('cool-next').onclick=()=>update({step:'validate'});
    el('cool-lock').onclick=()=>update({tested:true});
    el('cool-apply').onclick=()=>update({step:'design'});
    el('cool-adjust').onclick=()=>edit(current.partId);
    el('cool-save').onclick=()=>{if(proposal)adopt(proposal)};
    return {draw};
  }
};
