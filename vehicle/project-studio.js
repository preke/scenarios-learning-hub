/* An undergraduate design-and-build studio. Project decisions are owned by the shared model. */
(() => {
  'use strict';

  const icons = {requirements:'compass', architecture:'nodes', systems:'layers', manufacture:'cube', assembly:'rotate3d', acceptance:'activity'};
  const stateLabels = {locked:'待交接', ready:'可开展', done:'已交付', rework:'待修订'};
  const carNames = {ice:'燃油', hev:'混动', bev:'纯电'};
  const componentLinks = {
    requirements:['frame','vehicle-mass-budget','查看车架与质量预算'],
    architecture:['drive','vehicle-architecture','查看动力总成与构型'],
    systems:['transmission','compare-drive-ratios','调整传动比并查看轮端输出'],
    manufacture:['frame','part-tolerance','查看车架与接口公差'],
    assembly:['body','assembly-order','查看车身与装配顺序'],
    acceptance:['control','prototype-test','查看整车试验记录']
  };
  const pageConfig = new WeakMap();

  function text(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  }
  const icon = name => '<i aria-hidden="true" data-icon="'+name+'"></i>';
  const stepLink = id => '#project?step='+encodeURIComponent(id);

  function benchUrl(route, step) {
    const [page, query] = route.split('?');
    const params = new URLSearchParams(query);
    params.set('return',step);
    return '#'+page+'?'+params;
  }
  function benchLink(route, step, label) {
    return '<a data-project-bench href="'+text(benchUrl(route,step))+'">'+text(label)+'</a>';
  }
  function benches(id, car) {
    const selected = carNames[car] ? car : 'bev';
    const reference = 'explore?car='+selected+'&plate=photo';
    const split = 'explore?car='+selected+'&peer='+(selected==='ice'?'bev':'ice')+'&plate=diagram';
    const links = {
      requirements:[[reference,'观察实车的空间与布置']],
      architecture:[[split,'并排比较两种动力构型'],['path?car='+selected,'追踪所选构型的动力路径']],
      systems:[['gearing-lab','试验减速比与轮端转矩'],['design','底盘专项 · 比较转弯半径']],
      manufacture:[['explore?car=ice&plate=cad&model=yaris&group=车身骨架','观察 Yaris 的车身骨架']],
      assembly:[['explore?car=ice&plate=cad&model=wikispeed','拆看 WikiSpeed 的车架与总成']],
      acceptance:[['validate','底盘专项 · 全转向半径试验'],['upgrade','功能拓展 · 自动泊车']]
    };
    return (links[id] || []).map(([route,label]) => benchLink(route,id,label)).join('');
  }

  function skeleton(host) {
    host.innerHTML = '<div class="ps-studio">'+
      '<h2 class="ps-work-heading">样车工程进度</h2>'+
      '<nav class="ps-rail" aria-label="整车项目工作包" data-project-rail></nav>'+
      '<div class="ps-layout"><section class="ps-decision" aria-labelledby="ps-question">'+
      '<div data-project-brief></div><div id="project-course-slot"></div>'+
      '<div data-project-decision></div></section>'+
      '<aside class="ps-dossier" aria-labelledby="ps-dossier-title"><div data-project-dossier></div></aside></div></div>';
  }

  function rail(steps, id) {
    return steps.map(s =>
      '<a data-project-step="'+text(s.id)+'" data-status="'+text(s.status)+'" href="'+stepLink(s.id)+'"'+
      (s.id===id?' aria-current="step"':'')+'><span class="ps-rail-icon">'+icon(s.status==='done'?'check':icons[s.id])+
      '</span><span><strong>'+text(s.title)+'</strong><small>'+text(stateLabels[s.status])+'</small></span></a>').join('');
  }

  function pairs(rows) {
    return rows.map(row => '<div><dt>'+text(row.label)+'</dt><dd>'+text(row.value)+'</dd></div>').join('');
  }
  function fields(panel, locked) {
    return panel.inputs.map(input => {
      const compact = input.options.every(o => !o.detail && o.label.length<=14);
      const columns = input.options.length === 3 ? ' ps-three' : '';
      return '<fieldset class="ps-field'+(compact?' ps-compact':'')+'"'+(locked?' disabled':'')+'><legend>'+text(input.label)+'</legend><div class="ps-options'+columns+'">'+
        input.options.map(o => '<button type="button" class="ps-option" data-project-field="'+text(input.key)+
          '" data-project-value="'+text(o.value)+'" aria-pressed="'+(String(input.value)===String(o.value))+'"><strong>'+text(o.label)+
          '</strong>'+(o.detail?'<span>'+text(o.detail)+'</span>':'')+'</button>').join('')+'</div></fieldset>';
    }).join('');
  }
  function table(checks) {
    if (!checks.length) return '';
    const hasResidual = checks.some(r => r.residual);
    const hasObservation = checks.some(r => r.observation);
    const hasPrediction = checks.some(r => r.prediction && r.prediction!=='—');
    return '<div class="ps-table-wrap"><table class="ps-checks"><caption>指标与试验记录</caption><thead><tr>'+
      '<th scope="col">检查项</th><th scope="col">目标 / 公差</th>'+
      (hasPrediction?'<th scope="col">模型预测</th>':'')+(hasObservation?'<th scope="col">模拟记录</th>':'')+
      (hasResidual?'<th scope="col">记录与预测之差</th>':'')+'<th scope="col">判定</th></tr></thead><tbody>'+
      checks.map(c => '<tr><th scope="row">'+text(c.label)+'</th><td>'+text(c.target || '—')+'</td>'+
        (hasPrediction?'<td>'+text(c.prediction || '—')+'</td>':'')+
        (hasObservation?'<td>'+text(c.observation || '—')+'</td>':'')+
        (hasResidual?'<td>'+text(c.residual || '—')+'</td>':'')+'<td>'+
        '<span class="ps-result" data-result="'+(c.pass===true?'pass':c.pass===false?'fail':'wait')+'">'+
        (c.pass===true?'符合':c.pass===false?'需复核':'待检验')+'</span></td></tr>').join('')+'</tbody></table></div>';
  }

  function decision(step, panel, view, next) {
    const locked = step.status==='locked';
    const done = step.status==='done';
    const usesProcessLab = step.id==='manufacture' || step.id==='assembly';
    let html = '';
    if (locked) {
      const required = view.steps.find(s => s.status!=='done');
      if (required) html += '<div class="ps-prereq">'+icon('layers')+'<p>本工作包需要前序交付件。可先查看这里将做的决定，或回到<a href="'+stepLink(required.id)+'">'+text(required.title)+'</a>完成当前工作。</p></div>';
    }
    if (usesProcessLab) {
      if (!locked) html += '<div data-process-lab></div>';
    } else html += fields(panel,locked);
    if (panel.facts.length) html += '<dl class="ps-facts">'+pairs(panel.facts)+'</dl>';
    html += table(panel.checks);
    const suggestions = [...new Set(panel.checks.filter(r=>r.pass===false && r.rework).map(r=>r.rework))];
    if (suggestions.length) html += '<div class="ps-rework"><strong>返工线索</strong><ul>'+suggestions.map(s=>'<li>'+text(s)+'</li>').join('')+'</ul>'+
      (step.id==='acceptance'?'<a href="'+stepLink('systems')+'">返回关键系统修改配置</a>':'')+'</div>';
    if (panel.feedback) html += '<p class="ps-feedback" data-project-feedback role="status" data-ok="'+Boolean(panel.feedback.ok)+'">'+
      icon(panel.feedback.ok?'check':'compass')+text(panel.feedback.text)+'</p>';
    html += '<div class="ps-actionbar">';
    if (panel.action && !locked && !usesProcessLab) html += '<button type="button" class="'+(done?'ps-secondary':'ps-primary')+
      '" data-project-run'+(!panel.action.enabled?' disabled':'')+'>'+text(panel.action.label)+'</button>';
    if (done && next) html += '<a class="ps-primary" data-project-next href="'+stepLink(next.id)+'">进入'+text(next.title)+'</a>';
    if (done && !next) html += '<a class="ps-primary" data-project-bench href="'+text(benchUrl('upgrade',step.id))+'">拓展练习 · 自动泊车</a>';
    return html+'</div>';
  }

  function pastTrials(view, open) {
    if (!view.history?.length) return '';
    return '<details class="ps-history"'+(open?' open':'')+'><summary>历次整车试验（'+view.history.length+'）</summary>'+
      view.history.slice().reverse().map(r=>'<section><h4>'+text(r.prototypeId)+'</h4><p>'+text(r.summary)+'</p>'+
      '<dl>'+r.checks.map(c=>'<div><dt>'+text(c.label)+'</dt><dd>'+text(c.observation)+' · '+text(c.target)+'</dd></div>').join('')+'</dl></section>').join('')+'</details>';
  }
  function dossier(step, panel, view, index, open, historyOpen) {
    const steps = view.steps;
    const prior = steps[index-1];
    const completed = steps.filter(s=>s.status==='done');
    const prototypeId = view.prototypeId || '待定型样车';
    let content = '<div class="ps-file-head">'+icon('layers')+'<h2 id="ps-dossier-title">我的样车档案</h2></div>'+
      '<div class="ps-file-id"><span>'+text(prototypeId)+'</span><strong>'+completed.length+' / '+steps.length+' 项交付</strong></div>';
    if (prior?.status==='done') content += '<div class="ps-transfer"><h3>本步沿用</h3><a href="'+stepLink(prior.id)+'">'+text(prior.output)+'</a>'+
      (prior.summary?'<p>'+text(prior.summary)+'</p>':'')+'</div>';
    content += '<div class="ps-transfer ps-output"><h3>'+ (step.status==='done'?'已交付':'本步交付')+'</h3><strong>'+text(step.output)+'</strong>'+
      (panel.artifact.length?'<dl>'+pairs(panel.artifact)+'</dl>':'')+'</div>';
    content += '<details class="ps-all"'+(open?' open':'')+'><summary>查看六项交付件</summary><ol>'+steps.map(s =>
      '<li><a href="'+stepLink(s.id)+'">'+text(s.output)+'</a><small>'+text(stateLabels[s.status])+'</small></li>').join('')+'</ol></details>';
    content += '<section class="ps-design-evidence" data-project-evidence></section>';
    if (step.id==='acceptance') content+=pastTrials(view,historyOpen);
    const [part,course,label]=componentLinks[step.id];
    return content+'<div class="ps-links"><h3>'+icon('compass')+'关联总成与专项实验</h3>'+
      '<a href="#build?part='+part+'&amp;course='+course+'">'+text(label)+'</a>'+benches(step.id,view.car)+'</div>';
  }

  function refreshEvidence(host,state) {
    const slot=host.querySelector('[data-project-evidence]');
    if (!slot) return;
    const vm=window.MotorExperiment.view(state);
    const last=vm.runs[0];
    if (!last) {
      slot.innerHTML='<h3>方案仿真记录</h3><a href="#experiment">编排工况，记录第一次试验</a>';
      return;
    }
    const sameCar=vm.car.signature===last.vehicle.signature;
    const reading=last.outputs.find(item=>item.key==='forceMargin');
    slot.innerHTML='<h3>方案仿真记录</h3><strong>'+text(last.title)+' · '+(sameCar?'当前配置':'早期配置')+'</strong>'+
      '<p>'+text(last.vehicle.label)+'</p><p>'+text(last.summary)+'</p>'+
      (reading?'<p>'+text(reading.label)+' <b>'+text(reading.value)+' '+text(reading.unit)+'</b></p>':'')+
      '<a href="#experiment">回看逐步运行记录</a>';
  }

  function updated(id) {
    window.dispatchEvent(new CustomEvent('motor-project-updated',{detail:{step:id}}));
  }

  function render(host, stepId, sharedState, commit) {
    const model = window.VehicleProjectModel;
    const vm = model.view(sharedState);
    const step = vm.steps.find(s => s.id===stepId) || vm.steps[0];
    const panel = model.panel(sharedState,step.id);
    const index = vm.steps.indexOf(step);
    if (!pageConfig.has(host)) {
      skeleton(host);
      host.addEventListener('click', e => {
        const btn = e.target.closest('button[data-project-field],button[data-project-run]');
        if (!btn || btn.disabled || !host.contains(btn)) return;
        const page = pageConfig.get(host);
        const {id,state,save} = page;
        if (btn.hasAttribute('data-project-run')) model.run(state,id);
        else if (!model.choose(state,id,btn.dataset.projectField,btn.dataset.projectValue)) return;
        save();
        render(host,id,state,save);
        updated(id);
        const match = btn.hasAttribute('data-project-run')
          ? host.querySelector('[data-project-run]:not([disabled]),[data-project-next]')
          : Array.from(host.querySelectorAll('[data-project-field]')).find(el=>el.dataset.projectField===btn.dataset.projectField && el.dataset.projectValue===btn.dataset.projectValue);
        match?.focus({preventScroll:true});
      });
    }
    const opened = host.querySelector('.ps-all')?.open || false;
    const historyOpen = host.querySelector('.ps-history')?.open || false;
    pageConfig.set(host,{id:step.id,state:sharedState,save:commit});
    host.querySelector('[data-project-rail]').innerHTML = rail(vm.steps,step.id);
    host.querySelector('[data-project-brief]').innerHTML = '<h3 id="ps-question" tabindex="-1">'+text(step.question)+'</h3><p class="ps-lead">'+text(panel.lead)+'</p>';
    host.querySelector('[data-project-decision]').innerHTML = decision(step,panel,vm,vm.steps[index+1]);
    host.querySelector('[data-project-dossier]').innerHTML = dossier(step,panel,vm,index,opened,historyOpen);
    refreshEvidence(host,sharedState);
    const lab=host.querySelector('[data-process-lab]');
    if (lab) window.MotorProcessLab.render(lab,step.id,sharedState,commit,()=>{
      render(host,step.id,sharedState,commit);
      updated(step.id);
    });
    window.fillWorkbenchIcons?.(host);
    window.dispatchEvent(new CustomEvent('motor-project-rendered',{detail:{step:step.id}}));
  }

  window.VehicleProjectStudio = {render,refreshEvidence};
})();
