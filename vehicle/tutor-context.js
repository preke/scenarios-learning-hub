(() => {
  'use strict';
  const carNames = {ice:'燃油车', hev:'混动车', bev:'纯电车'};
  const q = selector => document.querySelector(selector);
  const read = selector => q(selector)?.textContent.trim() || '';
  const texts = selector => Array.from(document.querySelectorAll(selector), node => node.textContent.trim());
  const pressedAction = prefix => q('[data-va-action^="'+prefix+'-"][aria-pressed="true"]')?.dataset.vaAction.slice(prefix.length+1);
  function addCourseContext(result, knowledge) {
    const map = window.VehicleCourseMap;
    if (!map || !knowledge) return;
    const {topic, data} = result;
    const stage = ['atlas','path','gearing-lab'].includes(topic) ? 'explore' : topic;
    const courseName = id => map.courses.find(course=>course.id===id)?.name;
    const onsite = map.forTask(stage, {...data,mode:topic});
    const uses = onsite.map(use=>({course:use.course, name:courseName(use.course), concept:use.concept, question:use.question}));
    const selected = knowledge.selected;
    const relatedTo = id => map.forCourse(id).map(use=>({id:use.id, stage:use.stage, step:use.step, question:use.question, concept:use.concept}));
    const lesson = {uses};
    if (selected) {
      const {id, course, question, concept, action, explanation} = selected;
      lesson.selected = {id, course, name:courseName(course), question, concept, action, explanation};
      lesson.applications = relatedTo(course);
      result.facts.splice(1,0,'正在应用 · '+lesson.selected.name+' · '+concept);
      result.prompts = [topic==='project'?'这个知识点怎样用到这一步？':'这个知识点怎样用到当前实验？', ...result.prompts.slice(0,1), '这门课还在哪些工程问题中用得上？'];
      if (knowledge.deepOpen && q('#course-workbench .ln-lesson')) {
        const inLesson = selector => read('#course-workbench '+selector);
        lesson.practice = {question:inLesson('.ln-prompt'), variant:inLesson('.ln-variants [aria-pressed="true"]'),
          prediction:inLesson('.ln-options [aria-pressed="true"]'), feedback:inLesson('.ln-feedback:not([hidden])')};
        result.prompts[1] = '怎样判断这道练习里的预测？';
      }
    }
    if (knowledge.findOpen && courseName(knowledge.course)) {
      const id = knowledge.course;
      lesson.finder = {course:id, name:courseName(id), applications:relatedTo(id)};
      result.facts.splice(selected?2:1,0,'按课程找任务 · '+lesson.finder.name);
      result.prompts = [lesson.finder.name+'在哪些工程问题中用得上？', ...result.prompts.slice(0,2)];
    }
    result.knowledge = lesson;
  }

  const projectPrompts = {
    requirements:['应该怎样把用途变成验收指标？','这三项指标要分别在什么工况下验证？'],
    architecture:['换一种动力构型，哪些部件和接口会跟着改变？','这次构型选择会影响下一步哪些指标？'],
    systems:['怎样判断当前方案最先碰到哪项整车约束？','为什么传动比会影响满载爬坡？'],
    manufacture:['这块安装板能交给装配吗？','改用外购件还要核对哪些尺寸？'],
    assembly:['怎样区分装配顺序问题和接口不匹配？','为什么轮速脉冲也算装配检查的一部分？'],
    acceptance:['怎样用模拟记录判断这辆车是否达标？','该把这项偏差追溯到哪个工作包？']
  };

  function selectedInputs(panel) {
    return (panel.inputs || []).map(field=>{
      const selected=field.options.find(option=>option.value===field.value);
      return selected ? field.label+' · '+selected.label : '';
    }).filter(Boolean);
  }

  function projectReading(panel,step,process) {
    if (panel.locked) return '预览工作包 · 先完成「'+panel.prerequisiteLabel+'」，再操作这一步。';
    if (process) return [process.settings.join('，'),process.latest && '最近运行 · '+process.latest.summary].filter(Boolean).join('。');
    if (step==='acceptance') return (panel.checks || []).map(row=>row.label+' '+(row.pass==null?'预测 '+row.prediction:'模拟记录 '+row.observation)).join(' · ');
    return selectedInputs(panel).join('，');
  }

  function projectSnapshot(result, project) {
    const step = project.step || 'requirements';
    const name = project.title || window.VehicleCourseMap.projectNames[step] || '整车项目';
    result.data.step = step;
    result.title = name;
    result.summary = project.steps?.find(item=>item.id===step)?.question || window.VehicleCourseMap.forProject(step)[0]?.question || '';
    result.prompts = projectPrompts[step] || projectPrompts.requirements;
    const asText = value => ['string','number'].includes(typeof value) ? String(value).slice(0,220) : '';
    const rowText = row => typeof row === 'string' ? asText(row) : [asText(row?.label),asText(row?.value)].filter(Boolean).join(' · ');
    const process=project.process;
    const checks = (process?.checks || project.checks || []).slice(0,8).map(row => {
      const words = [asText(row.label)];
      for (const [field,label] of [['target','要求'],['prediction','预测'],['observation','模拟记录']]) {
        const value = asText(row[field]);
        if (value) words.push(label+' '+value);
      }
      return words.join(' · ');
    });
    // The panel includes only disclosed work-package readings. Do not send the raw project state.
    const displayed = [...(project.facts || []),...(project.artifact || [])].map(rowText).filter(Boolean);
    const feedback = asText(project.feedback?.text);
    if (feedback) result.data.feedback = feedback;
    if (project.locked) {
      result.data.prerequisite = asText(project.prerequisiteLabel);
      result.facts.push('工作包预览 · 先完成「'+result.data.prerequisite+'」');
    }
    if (project.prototypeId && !project.locked && step!=='requirements') result.data.prototype = asText(project.prototypeId);
    const choices = project.locked?[]:process?process.settings:selectedInputs(project);
    if (process) {
      result.data.process=process;
      if (process.changed) result.facts.push('工艺设置已改动，最近一次记录对应上次运行的设定。');
      result.prompts=step==='manufacture'?['当前孔距设定与上一次模拟测量有什么区别？','下一件应该怎样调整定位孔？']:
        ['哪一道工序最先中断，该怎样重排？','怎样用轮端的脉冲记录核对标定？'];
    }
    result.facts.push(...checks,...choices,...displayed);
    if (feedback) result.facts.unshift(feedback);
    result.facts.splice(0,result.facts.length,...new Set(result.facts));
  }
  const buildQuestions = {
    body:'合上车身上盖，会遮住哪个模块的安装口？',
    frame:'换车架时，为什么要同时看整备质量和有效载荷？',
    drive:'这套动力总成接收什么，又向传动装置输出什么？',
    energy:'改变储能容量，会怎样影响行程和载荷？',
    transmission:'同一辆车只换传动比，爬坡预测为什么会变？',
    wheels:'转矩传到车轮后，怎样变成牵引力？',
    control:'控制器怎样确认车轮确实在转？'
  };
  function buildSnapshot(result, build) {
    const {part,partName,installed,installedCount,partCount,variant,metrics=[],stack=[],pinned=[],
      activeCourse,concept,blockedBy=[],removalBlockers=[],expanded=[],nextPart}=build;
    result.title=partName?'整车搭建 · '+partName:'整车搭建';
    result.summary='在整车图上装配总成，对照配置预测，用课程知识解释发生的变化。';
    result.data.build={part,partName,installed,installedCount,partCount,variant,metrics,stack,
      activeCourse,concept,blockedBy,removalBlockers,pinned,expanded,nextPart};
    result.facts.push(carNames[build.type] || carNames[result.data.type]);
    if (partName) result.facts.push(partName+' · '+(installed?'已装入':'待装入')+(variant?' · '+variant:''));
    if (Number.isInteger(installedCount)) result.facts.push('装配进度 · '+installedCount+' / '+partCount);
    if (concept) result.facts.push('当前知识点 · 《'+activeCourse+'》 · '+concept);
    if (expanded.length>1) result.facts.push('已展开 · '+expanded.map(row=>row.concept).join('、'));
    if (blockedBy.length && !installed) result.facts.push('先装入 · '+blockedBy.join('、'));
    if (stack.length) result.facts.push('这个总成的课程 · '+stack.map(row=>'《'+row.course+'》'+row.concept).join('，'));
    result.facts.push(...metrics.map(row=>row.label+' · '+row.value));
    if (pinned.length) result.facts.push('已收集的知识点 · '+pinned.map(row=>row.concept).join('、'));
    result.prompts=[buildQuestions[part] || '我应该先装哪一个总成？',
      concept?'这个知识点还和哪些总成相关？':'这块总成的课程和知识点怎样配合？',
      installed?'拆下这个总成会影响哪些连接？':'装入这个总成需要先准备什么？'];
  }
  function experimentSnapshot(result, bench) {
    const map=window.VehicleCourseMap;
    const {selected,car={},sequence=[],runs=[]}=bench;
    const active=bench.activeRun || bench.latest || null;
    const reference=bench.comparison;
    const stepText = step => {
      const values=(step.fields || []).map(field=>{
        const value=step.params?.[field.key] ?? field.initial;
        return field.label+' '+value+(field.unit?' '+field.unit:'');
      });
      return step.name+(values.length?'（'+values.join('、')+'）':'');
    };
    const metricsText = rows => (rows || []).map(row=>row.label+' '+row.value+' '+row.unit).join('，');
    const config = vehicle => vehicle && {label:vehicle.label,mode:vehicle.mode,type:vehicle.type,ratio:vehicle.ratio,
      frame:vehicle.frame,energy:vehicle.energy,installedCount:vehicle.installedCount,signature:vehicle.signature};
    const rowAt = (run,index) => {
      const row=run?.trace[index];
      return row?{position:index+1,name:row.name,message:row.message,ok:row.ok,readings:row.readings}:null;
    };
    const runInfo = run => {
      if (!run) return null;
      const failureIndex=run.trace.findIndex(row=>row.ok===false);
      return {title:run.title,ok:run.ok,vehicle:config(run.vehicle),summary:run.summary,outputs:run.outputs,
        failure:rowAt(run,failureIndex),steps:run.sequence.map(step=>({id:step.id,params:step.params}))};
    };
    const use=map?.getUse(selected?.use);
    const course=map?.courses.find(row=>row.id===(use?.course || selected?.course))?.name;
    const cursor=Number.isInteger(bench.cursor) && bench.cursor>=0 ? bench.cursor : -1;
    const replay=rowAt(active,cursor);
    const lastFailed=runs.find(run=>run.trace.some(row=>!row.ok));
    const latestFailure=lastFailed && {title:lastFailed.title,failure:rowAt(lastFailed,lastFailed.trace.findIndex(row=>!row.ok))};
    const applications=use?map.forCourse(use.course).filter(item=>item.id!==use.id).slice(0,3).map(item=>item.question):[];
    const data={car:config(car),sequence:sequence.map(stepText),selected:selected?{id:selected.id,name:selected.name,
      detail:selected.detail,settings:stepText(selected),course,concept:use?.concept,explanation:use?.explanation,applications}:null,
      active:runInfo(active),reference:reference?.id!==active?.id?runInfo(reference):null,
      changed:Boolean(active && bench.currentSignature && active.signature!==bench.currentSignature),replay,latestFailure};
    result.data.experiment=data;
    result.title='模块试验台'+(selected?' · '+selected.name:'');
    result.summary='拖入动作和采样模块，改变参数，再查看同一辆车的试验记录。';
    result.facts.push(car.label,car.mode,selected && '所选模块 · '+data.selected.settings,
      use && '关联知识 · 《'+course+'》 · '+use.concept);
    if (replay) result.facts.push('回放第 '+replay.position+' 步 · '+replay.name+' · '+replay.message);
    if (active) {
      result.facts.push(active.title+' · '+active.summary);
      if (data.active.failure) result.facts.push('停在第 '+data.active.failure.position+' 步 · '+data.active.failure.message);
      if (active.outputs.length) result.facts.push(metricsText(active.outputs));
      if (data.changed) result.facts.push('当前编排或样车与这份记录的运行条件已有变化。');
    } else result.facts.push('还没有这组试验的运行记录。');
    result.prompts=[
      data.active?.failure?'为什么在这个模块停了，该怎样修正？':'怎样设计一组只改一个条件的对照试验？',
      data.reference?'两份运行记录有哪些差异？':replay?'回放的这一步实际读到了什么？':'这个模块要用到哪门课的什么知识点？'
    ];
    if (data.active && !replay && !data.reference && !data.active.failure) result.prompts.push('这次运行得到了什么读数？');
  }
  function snapshot() {
    const {stage, topic, ...app} = window.VehicleTutorState();
    const data = {type:app.type};
    const result = {stage, topic, title:stage, summary:'', facts:[], prompts:[], data};
    const facts = result.facts;
    if (topic === 'experiment') {
      experimentSnapshot(result,app.experiment || {});
    } else if (topic === 'build') {
      buildSnapshot(result,app.build || {});
    } else if (topic === 'project') {
      projectSnapshot(result,app.project || {});
    } else if (topic === 'atlas') {
      const {type,moduleId,compareType,plateMode,photoTitle,cadTitle,cadGroup} = window.VehicleAtlas.context();
      Object.assign(data,{type,moduleId,compareType,plateMode,cadTitle,cadGroup});
      result.title = read('#atlas-title');
      result.summary = read('#atlas-question');
      facts.push('当前车型 · '+carNames[type]);
      if (compareType) facts.push('对照车型 · '+carNames[compareType]);
      if (cadTitle) {
        facts.push('当前工程模型 · '+cadTitle);
        if (cadGroup) facts.push('当前选择 · '+cadGroup);
      }
      else if (plateMode === 'photo' && !moduleId && !compareType && photoTitle) facts.push('实车资料 · '+photoTitle);
      else if (moduleId) facts.push('总成教学示意 · '+read('.atlas-system-list [aria-pressed="true"]'));
      facts.push(read('#atlas-note'));
      result.prompts = [moduleId?'这个总成把什么传给下一个部件？':compareType?'这两种车的动力路径在哪里汇合？':'我该从哪里开始辨认动力路径？','哪个知识点可以解释这个现象？'];
      if (cadTitle) result.prompts = ['从当前模型能观察到哪些部件？','这套几何模型还缺哪些数据才能验证转弯半径？'];
    } else if (topic === 'path') {
      Object.assign(data, {branch:app.branch, part:app.part, path:app.path});
      result.title = carNames[app.type]+' · 追踪动力';
      result.summary = read('#coach-q');
      facts.push('正在观察 · '+app.part, read('#part-intro'));
      if (app.type==='hev') facts.push('支路 · '+(app.branch==='fuel'?'燃油驱动':'电驱'));
      if (app.path.length) facts.push('我已连接 · '+app.path.join(' → '));
      facts.push(read('#path-feedback'));
      result.prompts = ['这个部件接收和输出什么？','怎样区分控制信号和动力？'];
    } else if (topic === 'gearing-lab') {
      const {ratio,trials,a,b,goal} = app;
      Object.assign(data,{ratio,trials,a,b,goal});
      result.title = '减速比实验台';
      result.summary = read('[data-ex="prompt"]');
      facts.push('当前减速比 '+ratio+'∶1，轮端总转矩 '+read('[data-ex="torque"]')+' N·m，车速 '+read('[data-ex="speed"]')+' km/h',
        '固定工况 · 输入轴 120 N·m、3,000 r/min，传动效率 0.94，轮胎半径 0.30 m',
        '已记录 '+trials.length+' 个方案');
      if (trials.length>=2) facts.push('正在对照 '+a+'∶1 和 '+b+'∶1',read('[data-ex="delta"]'));
      const inquiry = q('[data-ex="inquiry"]')?.value.trim().slice(0,300);
      const reason = trials.length>=2 && q('[data-ex="reason"]')?.value.trim().slice(0,600);
      if (inquiry) facts.push('我想验证 · '+inquiry);
      if (reason) facts.push('我的理由 · '+reason);
      result.prompts = [trials.length>=2?'比较我选中的两条记录，哪个方案更适合目标？':'我该怎样选两个减速比做对照？','增大减速比，为什么转矩和车速会向相反方向变化？'];
      if (inquiry && trials.length>=2) result.prompts.push('这两条记录能支持我的猜想吗？');
    } else if (topic === 'lesson') {
      data.lessonId = q('.ln-lesson')?.dataset.lesson;
      result.title = read('.ln-title');
      result.summary = read('.ln-prompt');
      facts.push('课程 · '+read('.ln-course-home'),read('.ln-intro'),read('.ln-variants [aria-pressed="true"]'));
      const choice = read('.ln-options [aria-pressed="true"]');
      if (choice) facts.push('我的预测 · '+choice,read('.ln-feedback:not([hidden])'));
      result.prompts = ['怎样用这个知识点解释当前工况？','这个知识点可以用到哪些工程任务？'];
    } else if (topic === 'courses') {
      result.title = read('.course-results h2') || read('#courses-title');
      result.summary = read('#courses-lead');
      facts.push(read('.lesson-topic'),...texts('.related-row h3,.course-appcard h3'));
      result.prompts = q('.related-row') ? ['这个任务需要哪些课？','这些课程怎样配合？'] : ['这门课程在哪些任务中用得到？','我可以先试哪个知识点？'];
    } else {
      const sample = pressedAction('sample');
      data.chassis = sample || pressedAction('design') || app.chassis;
      data.bay = pressedAction('bay');
      result.title = read('.va-heading h2');
      result.summary = read('.va-heading p');
      if (sample) facts.push('使用样例底盘 · '+read('.va-switch [data-va-action^="sample-"][aria-pressed="true"]'));
      else facts.push(read('.va-choice[aria-pressed="true"]'));
      for (const metric of document.querySelectorAll('.va-metrics > div,.va-table tbody tr')) {
        facts.push(Array.from(metric.children, item=>item.textContent.trim()).join(' · '));
      }
      if (topic==='validate') {
        result.prompts = ['怎样根据台架读数判断底盘是否达标？','这个转弯半径怎样用于泊车试验？'];
      } else if (topic==='upgrade') {
        for (const field of document.querySelectorAll('.va-field select')) {
          if (field.value) facts.push(field.selectedOptions?.[0]?.textContent || '');
        }
        facts.push(read('[data-va-action^="bay-"][aria-pressed="true"]'));
        result.prompts = ['当前车位有什么约束？','泊车需要哪些感知与执行接口？'];
      } else {
        result.prompts = ['为什么轴距和前轮转角都影响转弯半径？','这组预测要用什么记录来验证？'];
      }
    }
    if (topic!=='build' && topic!=='experiment') addCourseContext(result,app.knowledge);
    result.facts = facts.filter(Boolean).slice(0,14);
    return result;
  }
  window.MotorTutorContext = {snapshot,projectReading};
})();
