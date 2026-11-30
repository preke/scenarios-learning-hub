// One vehicle workspace owns its assembly, installed subsystems, test records and comparison baseline.
window.WholeVehicleTwin = {
  mount({getState,getVehicle,getTask,persist,onChange,onInstall,openPart}) {
    const $=id=>document.getElementById(id);
    const labels={ice:'燃油',hev:'48 V 轻混',bev:'纯电'};
    const num=(n,unit)=>Math.round(n).toLocaleString('zh-CN')+' '+unit;
    const delta=(n,unit)=>(Math.round(n)>0?'+':'')+num(n,unit);
    function list(id,rows){
      const nodes=[];
      for(const [label,value] of rows){
        const dt=document.createElement('dt'),dd=document.createElement('dd');
        dt.textContent=label;dd.textContent=value;nodes.push(dt,dd);
      }
      $(id).replaceChildren(...nodes);
    }
    function snapshot(){
      const state=getState(),car=getVehicle(),view=window.MotorBuildState.view(state);
      const systems=window.MotorDesign.ids(car.type);
      const fitted=state.subsystemStudio?.fitted||{};
      const key=JSON.stringify([car.type,car.frame,car.energy,car.ratio,view.targets,[...car.installed].sort(),systems.map(id=>fitted[id]?.key||null),...Object.entries(state.wholeTwin?.proposals||{}).sort().map(([,p])=>p)]);
      return {state,car,view,systems,fitted,key};
    }
    const sync=window.VehicleTwinSync.mount({snapshot,persist,onChange});
    function adopt(plan){
      const book=getState().wholeTwin??={};
      (book.saved??={})[plan.partId]=structuredClone(plan);
      persist();render();onChange();
    }
    const lessonHooks={getState,persist,onChange,adopt,edit:id=>openPart(id,true)};
    const cooling=window.CoolingTwinCourse.mount(lessonHooks);
    const parts=window.PartTwinCourse.mount(lessonHooks);
    let selected='task',taskContext=null,vehicleContext=null;
    $('install-module').onclick=()=>onInstall(getTask().partId,!$('install-gear-label').hidden&&$('install-gearset').checked);
    const taskPicker=$('whole-task');
    const wholeTasks=[...document.querySelectorAll('[data-whole-task]')];
    const vehicleTasks=new Map();
    function showWholeTask(task){
      taskPicker.value=task;
      for(const pane of wholeTasks)pane.hidden=pane.dataset.wholeTask!==task;
    }
    function selectWholeTask(task){
      vehicleTasks.set(getVehicle().type,task);
      showWholeTask(task);
    }
    taskPicker.onchange=()=>selectWholeTask(taskPicker.value);
    function selectView(view){
      selected=view;
      $('module-evidence').hidden=view!=='task';$('road-evidence').hidden=view==='task';
      $('twin-title').textContent=view==='task'?'模块数字孪生':'整车数字孪生';
    }
    function refreshTask(){
      if(selected!=='task')return;
      const task=getTask();
      if(!task)return;
      const thermal=cooling.draw(task),component=parts.draw(task);
      taskContext=thermal||component;
      $('twin-task-title').textContent=task.title;
      const book=getState().wholeTwin||{},stored=book.saved?.[task.partId]||book.proposals?.[task.partId];
      $('install-module').hidden=!stored;
      const system=getState().subsystemStudio;
      $('install-gear-label').hidden=!(stored&&['engine','powertrain'].includes(task.partId)&&system?.saved?.drive&&system.saved.drive.key!==system.fitted?.drive?.key);
      const installed=book.proposals?.[task.partId];
      $('module-fitted').textContent=installed?'当前装车 · '+installed.metric+' '+Number(installed.value.toFixed(2))+' '+installed.unit:'当前装车 · 参考配置';
      $('twin-task-question').textContent=taskContext?.observable||task.question;
      const values=taskContext?.readings||[];
      const readings=$('module-readings');
      readings.replaceChildren(...values.map(([name,value,unit])=>{
        const row=document.createElement('div'),label=document.createElement('span'),reading=document.createElement('strong');
        label.textContent=name;reading.textContent=Number(value.toFixed(2))+' '+unit;
        const track=document.createElement('meter');track.min=Math.min(0,...values.map(v=>v[1]));track.max=Math.max(.01,...values.map(v=>v[1]))*1.06;
        track.value=value;track.setAttribute('aria-label',name);row.append(label,reading,track);return row;
      }));
    }
    function render(){
      const {state,car,view,systems,fitted,key}=snapshot(),base=state.wholeTwin?.baseline;
      window.MhevLab.render();
      const syncStatus=sync.render({state,car,key});
      const slope=state.wholeTwin?.slope??22;
      $('twin-slope').value=String(slope);
      const fittedCount=systems.filter(id=>fitted[id]).length;
      showWholeTask(vehicleTasks.get(car.type)||'speed');
      $('twin-state').textContent=labels[car.type]+'样车 · 模拟试车数据';
      list('twin-config',[['已装总成',car.installed.length+' / '+view.modules.length],['已装子系统',fittedCount+' / '+systems.length],['动力构型',view.typeLabel],['总传动比',car.ratio+'∶1'],['储能容量',car.capacityLabel],['设计整备质量',num(car.curb,'kg')]]);
      const targets=view.stats.filter(stat=>['payload','range','grade'].includes(stat.id));
      $('twin-targets').replaceChildren(...targets.map(stat=>{
        const box=document.createElement('div'),name=document.createElement('strong'),reading=document.createElement('span');
        name.textContent=stat.label;
        reading.textContent=stat.value+' '+stat.unit+' / 目标 '+view.targets[stat.id]+' '+stat.unit;
        const meter=document.createElement('progress');meter.max=Math.max(1,Number(view.targets[stat.id]));meter.value=stat.value;
        meter.setAttribute('aria-label',stat.label+'的目标完成度');
        box.append(name,reading,meter);return box;
      }));
      const parts=view.modules.map(m=>m.name+' · '+(m.installed?'已装':'待装'));
      systems.forEach(id=>{
        const def=window.MotorDesign.modules[id],kit=fitted[id]?.kit;
        parts.push(def.name+' · '+(kit?def.slots.map((s,i)=>s.choices[kit[i]]).join(' / '):'待验收装车'));
      });
      $('twin-parts').replaceChildren(...parts.map(name=>{const li=document.createElement('li');li.textContent=name;return li;}));
      const inputs={payload:car.payloadCapacity,grade:slope,grip:'dry',power:100};
      const predict=c=>window.MotorGradeMission.runModel(c,inputs,'prediction');
      const run=predict(car),m=run.metrics;
      list('twin-predictions',[['有效牵引力',num(m.availableForce,'N')],['坡道总阻力',num(m.requiredForce,'N')],['牵引余量',num(m.margin,'N')]]);
      $('twin-conditions').textContent='按当前整车配置预测 · 载荷 '+num(inputs.payload,'kg')+' · 干燥路面 · 100% 转矩请求';
      $('twin-baseline').textContent=base?'已保存 '+labels[base.car.type]+'样车 · '+base.car.ratio+'∶1 · '+(base.key===key?'与当前配置一致':'当前配置已变化'):'保存一次设计配置，即可对照后续改动。';
      if(base){
        const ref=predict(base.car);
        $('twin-delta').textContent='同坡度、同载荷的牵引余量变化 '+delta(m.margin-ref.metrics.margin,'N')+(inputs.payload>base.car.payloadCapacity?' · 当前载荷超出基线车额定值':'')+'。';
      }else $('twin-delta').textContent='';
      const grade=state.gradeMissionRuns?.[0];
      $('twin-grade').textContent=grade?.metrics?(window.MotorGradeMission.corresponds(grade,car,grade.inputs)?'配置匹配':'历史配置')+' · '+(grade.mode==='assembled'?'虚拟装配校核':'设计预测')+' · '+grade.inputs.grade+'% 坡 · '+num(grade.metrics.margin,'N')+' 余量':'尚无坡道试验记录';
      const rows=state.subsystemStudio?.integration?.rows;
      $('twin-integrated').textContent=rows?.length?'上次联试 · '+rows.filter(r=>r.pass).length+'/'+rows.length+' 项通过':'尚无整车联合验收记录';
      const ws=state.wheelTelemetry,matched=ws&&ws.signature===window.MotorTelemetry.configKey(state,ws);
      let evidence='尚无本车轮速记录';
      if(ws?.recording){
        const prefix=matched?'当前配置':'历史配置';
        evidence=prefix+' · 已采集两个路段';
        if(ws.test?.revealed)evidence=prefix+' · B 段预测 '+ws.test.value.toFixed(2)+' m，模拟参考 '+ws.recording.B.distance.toFixed(2)+' m';
        else if(ws.model)evidence=prefix+' · 已标定有效半径 '+ws.model.toFixed(1)+' mm';
      }
      $('twin-telemetry').textContent=evidence;
      const hasRecording=Boolean(matched&&ws.recording);
      const next=$('distance-next');
      next.href=hasRecording?'#telemetry?pane=twin':'#telemetry?pane=bench';
      next.textContent=hasRecording?'打开里程校准 →':'采集轮速记录 →';
      $('distance-recapture').hidden=!hasRecording;
      const plans=Object.values(state.wholeTwin?.proposals||{});
      $('vehicle-part-summary').textContent='本车采用的部件方案（'+plans.length+'）';
      const wheel=state.wholeTwin?.proposals?.frontwheelL;
      $('vehicle-model-link').textContent=wheel?'车速预测采用左前轮十圈标定得到的等效滚动半径 '+(wheel.value*1000/(20*Math.PI)).toFixed(1)+' mm。':'车速预测使用车型默认轮径。采用左前轮方案后，整车预测会用它的标定半径。';
      $('vehicle-part-evidence').textContent=plans.map(p=>p.name+' · '+p.metric+' '+Number(p.value.toFixed(2))+' '+p.unit).join('；')||'先在部件任务中验证一个模型，调整设计，再把方案加入本车。';
      const runState=state.wholeTwin?.syncRun;
      const speedError=runState?.key===key?sync.meanError(runState):null;
      const distanceError=matched&&ws?.test?.revealed?Math.abs(ws.test.value-ws.recording.B.distance)/ws.recording.B.distance*100:null;
      const complete=plans.length>0&&speedError!==null&&speedError<=2&&distanceError!==null&&distanceError<=2;
      const checks=[speedError===null?'车速待用当前配置试车':'全程车速平均绝对误差 '+speedError.toFixed(2)+' km/h',
        distanceError===null?'里程待提交并揭晓 B 段预测':'B 段里程相对误差 '+distanceError.toFixed(2)+'%'];
      const verdict=(complete?'本版样车通过。':'本版样车待验证。')+checks.join('，')+'。本课要求至少采用一个部件方案，车速误差 ≤ 2 km/h、里程误差 ≤ 2%。';
      const passed=Number(plans.length>0)+Number(speedError!==null&&speedError<=2)+Number(distanceError!==null&&distanceError<=2);
      $('vehicle-twin-result').textContent=complete?'本版样车通过验收。':'已通过 '+passed+' / 3 项';
      function checkError(value,unit){
        if(value===null)return '待验证';
        return (value<=2?'通过':'超出误差要求')+' · '+value.toFixed(2)+unit;
      }
      list('whole-checks',[['部件方案',plans.length?'已采用 '+plans.length+' 项':'待采用'],['车速预测',checkError(speedError,' km/h')],['里程预测',checkError(distanceError,'%')]]);
      vehicleContext={title:'整车孪生任务',question:'这版样车能预测一段试车的车速和里程吗？',metrics:[...checks,evidence,syncStatus],feedback:verdict,
        course:window.vehicleTaskCourseNames('twin')};
      refreshTask();
    }
    $('twin-slope').onchange=e=>{const state=getState();(state.wholeTwin??={}).slope=Number(e.target.value);persist();render();onChange();};
    $('save-twin-baseline').onclick=()=>{const {state,car,key}=snapshot();(state.wholeTwin??={}).baseline={car,key};persist();render();onChange();};
    return {render,refreshTask,selectView,selectWholeTask,context:()=>selected==='task'?taskContext:getVehicle().type==='hev'?window.MhevLab.context('twin'):vehicleContext};
  }
};
