// Reconstruct the instruments at one point in a saved teaching trial.
// Distances and forces come from that record, including when the design has since changed.
(() => {
  'use strict';

  const names = {load:'加配重',slope:'设坡度',power:'接通动力',drive:'运行路段',calibrate:'标定轮速计',read:'读取轮速'};
  const isNumber = value => typeof value === 'number' && Number.isFinite(value);
  const bound = (value,min,max) => Math.max(min,Math.min(max,value));
  const reading = (rows,key) => {
    const value=rows?.find(row=>row.key===key)?.value;
    return isNumber(value)?value:null;
  };
  const show = value => value.toLocaleString('zh-CN',{maximumFractionDigits:2});

  function initial(vehicle) {
    return {vehicle:vehicle || {},idle:false,grade:0,payload:0,power:null,calibration:vehicle?.pulses ?? null,
      distance:0,elapsed:0,work:0,totalDistance:null,speed:null,referenceSpeed:null,indicatedSpeed:null,pulseRate:null,
      forceRequired:null,forceAvailable:null,forceMargin:null,forceStepIndex:null,forceGrade:null,sampleStepIndex:null,
      routeProgress:0,moving:false,failed:false,stepId:null,stepName:'待运行',stepIndex:-1,stepCount:0,
      complete:false,phase:0,diagnostic:null};
  }
  function setup(frame,id,params) {
    if (id==='load' && isNumber(params.mass)) frame.payload=params.mass;
    if (id==='slope' && isNumber(params.grade)) frame.grade=params.grade;
    if (id==='power' && isNumber(params.percent)) frame.power=params.percent;
    if (id==='calibrate' && isNumber(params.pulses)) frame.calibration=params.pulses;
  }
  function preview(vm) {
    const frame=initial(vm?.car);
    frame.idle=true;
    // The preview describes the setup for the first road section without creating any test readings.
    for (const block of vm?.sequence || []) {
      if (block.id==='drive') break;
      setup(frame,block.id,block.params || {});
    }
    return frame;
  }

  function edit(block,field,label) {
    return {kind:'edit',uid:block.uid,id:block.id,field,label};
  }
  function insert(id,at,label) {
    return {kind:'insert',id,at,label};
  }
  function move(block,at,label) {
    return {kind:'move',uid:block.uid,id:block.id,at,label};
  }
  function issue(kind,level,title,message,actions) {
    return {kind,level,title,message,actions};
  }
  function diagnostic(run,scene,source) {
    const sequence=run.sequence || [], trace=run.trace || [], index=scene.stepIndex;
    const step=trace[index];
    if (!step) {
      return issue('empty','error','试验序列为空','加入动力和路段模块后，试验才能产生行驶记录。',[insert('power',0,'加入接通动力')]);
    }
    if (step.ok===false) {
      if (step.id==='drive' && scene.forceMargin!==null) {
        const actions=[];
        if (source.power && scene.power<100) actions.push(edit(source.power,'percent','调整可用转矩'));
        if (source.slope) actions.push(edit(source.slope,'grade','调整坡度'));
        actions.push({kind:'part',id:'transmission',part:'transmission',use:'compare-drive-ratios',label:'调整传动比'});
        if (source.load) actions.push(edit(source.load,'mass','调整载荷'));
        return issue('traction','error','轮端牵引力不足',step.message || '当前轮端牵引力不能维持设定工况。',actions);
      }
      if (step.id==='drive' && scene.power===null) {
        const power=sequence.slice(index+1).find(block=>block.id==='power');
        const action=power?move(power,index,'把动力模块移到路段前'):insert('power',index,'在路段前接通动力');
        return issue('missing-power','error','路段没有动力输入','路段开始前需要可用的动力输入。这一步没有产生行程。',[action]);
      }
      if (step.id==='read' && scene.referenceSpeed===null) {
        const next=sequence.findIndex((b,i)=>i>index && b.id==='drive');
        const action=next>=0 && sequence[index]?move(sequence[index],next,'把读数移到路段后'):insert('drive',index,'在读数前加入路段');
        return issue('missing-drive','error','尚无可读取的轮速','先完成一段行驶，轮速计才有该路段的脉冲可读。',[action]);
      }
      return issue('failure','error','当前动作中止',step.message || '检查本步的输入和前序工况。',
        sequence[index]?[edit(sequence[index],null,'检查本步')]:[]);
    }
    if (scene.failed) {
      const actions=[insert('drive',sequence.length,'在末尾加入运行路段')];
      if (scene.power===null) actions.unshift(insert('power',sequence.length,'加入接通动力'));
      return issue('no-drive','error','尚未执行行驶路段','序列只完成了工况设置，没有记录行驶时间或里程。',actions);
    }
    if (scene.indicatedSpeed!==null && scene.referenceSpeed!==null && Math.abs(scene.indicatedSpeed-scene.referenceSpeed)>.005) {
      if (source.sampleCalibration!==source.calibrate) {
        const next=sequence.slice(index+1).find(block=>block.id==='read');
        const action=next?edit(next,null,'查看下一次采样'):insert('read',index+1,'再次读取轮速');
        return issue('speed-mismatch','warning','标定已更新，等待读数',
          '上次采样的仪表值为 '+show(scene.indicatedSpeed)+' km/h。再次读取轮速，检验新标定与轮端参考值是否一致。',[action]);
      }
      const action=source.sampleCalibration ? edit(source.sampleCalibration,'pulses','检查轮速计标定') :
        insert('calibrate',scene.sampleStepIndex,'在读数前标定轮速计');
      return issue('speed-mismatch','warning','仪表与参考车速有偏差',
        '仪表 '+show(scene.indicatedSpeed)+' km/h，轮端参考 '+show(scene.referenceSpeed)+' km/h。检查这次采样使用的每转脉冲数。',[action]);
    }
    if (isNumber(scene.vehicle.payloadCapacity) && scene.payload>scene.vehicle.payloadCapacity) {
      return issue('overload','warning','试验载荷超出预算',
        '当前载荷 '+show(scene.payload)+' kg，样车预算 '+show(scene.vehicle.payloadCapacity)+' kg。行驶记录可以用于对比。',source.load?[edit(source.load,'mass','检查试验载荷')]:[]);
    }
    return null;
  }

  function frame(run,stepIndex,phase=1) {
    if (!run) return preview();
    const scene=initial(run.vehicle), trace=run.trace || [], sequence=run.sequence || [];
    scene.stepCount=trace.length;
    const index=trace.length?bound(Number.isFinite(stepIndex)?Math.trunc(stepIndex):trace.length-1,0,trace.length-1):-1;
    const part=bound(Number.isFinite(phase)?phase:1,0,1);
    scene.stepIndex=index;
    scene.phase=part;
    scene.totalDistance=reading(run.outputs,'distance');
    const lastDrive=trace.map(t=>t.ok!==false && t.id==='drive').lastIndexOf(true);
    if (scene.totalDistance===null) scene.totalDistance=trace.reduce((sum,t)=>sum+(t.ok!==false?reading(t.readings,'segmentDistance') || 0:0),0);
    const source={};
    for (let i=0;i<=index;i++) {
      const step=trace[i];
      const block=sequence[i]?.uid===step.uid?sequence[i]:sequence.find(b=>b.uid===step.uid);
      const params=block?.params || step.params || {};
      const progress=i===index?part:1;
      scene.stepId=step.id;
      scene.stepName=step.name || names[step.id] || '试验动作';
      if (step.ok!==false) {
        setup(scene,step.id,params);
        if (block) source[step.id]=block;
      }
      if (step.id==='drive') {
        scene.forceRequired=reading(step.readings,'requiredForce');
        scene.forceAvailable=reading(step.readings,'availableForce');
        scene.forceMargin=reading(step.readings,'forceMargin');
        scene.forceStepIndex=scene.forceRequired!==null?i:null;
        scene.forceGrade=scene.forceRequired!==null?scene.grade:null;
        scene.indicatedSpeed=null;scene.pulseRate=null;scene.sampleStepIndex=null;
        scene.referenceSpeed=reading(step.readings,'referenceSpeed');
        scene.speed=step.ok===false?0:scene.referenceSpeed;
        if (step.ok!==false) {
          // Individual segments were rounded for display when stored. On the last successful
          // drive, use the frozen cumulative totals to keep the scrubber and result table identical.
          const seconds=reading(run.outputs,'elapsed'), work=reading(run.outputs,'wheelWork');
          const dt=i===lastDrive && seconds!==null?Math.max(0,seconds-scene.elapsed):params.seconds || 0;
          const ds=i===lastDrive?Math.max(0,scene.totalDistance-scene.distance):reading(step.readings,'segmentDistance') || 0;
          const dw=i===lastDrive && work!==null?Math.max(0,work-scene.work):reading(step.readings,'segmentWork') || 0;
          scene.elapsed+=dt*progress;scene.distance+=ds*progress;scene.work+=dw*progress;
        }
      } else if (step.id==='read' && step.ok!==false) {
        scene.pulseRate=reading(step.readings,'pulseRate');
        scene.indicatedSpeed=reading(step.readings,'indicatedSpeed');
        scene.referenceSpeed=reading(step.readings,'referenceSpeed') ?? scene.referenceSpeed;
        scene.sampleStepIndex=i;
        source.sampleCalibration=source.calibrate;
      }
    }
    const current=trace[index], end=index===trace.length-1;
    scene.moving=Boolean(current?.id==='drive' && current.ok!==false && part>0 && part<1);
    scene.failed=!current || current.ok===false || (end && !run.ok && lastDrive<0);
    scene.complete=Boolean(end && run.ok && part>=1);
    scene.routeProgress=scene.totalDistance>0?bound(scene.distance/scene.totalDistance,0,1):0;
    scene.diagnostic=diagnostic(run,scene,source);
    return scene;
  }

  window.MotorTrialTimeline={frame,preview};
})();
