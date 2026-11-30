(() => {
  'use strict';

  const designs = {
    standard: { name: '标准底盘', length: 2.55, angle: 32 },
    compact: { name: '短轴转向底盘', length: 2.40, angle: 38 }
  };
  const turnLimit = 3.50;
  const bayLimits = { open: 3.60, tight: 3.05 };
  const radius = (length, degrees) => length / Math.tan(degrees * Math.PI / 180);
  const fixed = number => number.toFixed(2);
  // Predefined teaching bench records. Neither row is captured from a physical car.
  const records = {
    standard: { check: 4.42 },
    compact: { check: 3.30 }
  };

  function button(action, label, secondary = false) {
    return `<button type="button" class="va-btn${secondary ? ' va-btn-secondary' : ''}" data-va-action="${action}">${label}</button>`;
  }

  function note(title, details, tone = '') {
    return `<div class="va-note ${tone && 'va-note-' + tone}" role="status"><strong>${title}</strong><p>${details}</p></div>`;
  }

  function heading(title, description) {
    return `<header class="va-heading"><h2>${title}</h2><p>${description}</p></header>`;
  }

  function metric(label, value, unit = '') {
    return `<div><dt>${label}</dt><dd>${value}<small>${unit}</small></dd></div>`;
  }

  function selectField(id, label, options, selected) {
    return `<label class="va-field" for="va-${id}"><span>${label}</span><select id="va-${id}" data-va-field="${id}">${options.map(([value, text]) =>
      `<option value="${value}"${selected === value ? ' selected' : ''}>${text}</option>`).join('')}</select></label>`;
  }

  function go(stage, label) {
    return button('go-' + stage, label);
  }

  function sampleChooser(stage, choice) {
    const label = stage === 2 ? '任选一套教学底盘，比较全转向下的转弯半径。' : '任选一套教学底盘的转向记录，比较两个入口。';
    return `<section class="va-panel"><h3>用样例自由试验</h3><p>${label} 这一轮可随时换样，结果仅供比较。</p>
      <div class="va-switch" role="group" aria-label="选择样例底盘">${Object.entries(designs).map(([id, car]) =>
        `<button type="button" data-va-action="sample-${id}" aria-pressed="${id === choice}">${car.name}</button>`).join('')}</div>
      ${go(stage - 1, stage === 2 ? '去比较两套教学底盘' : '去验证所选底盘的转向半径')}</section>`;
  }

  // All three arcs share the same origin, heading and scale. They trace the
  // rear axle midpoint, with x forward and y pointing to the left of the car.
  function turningPlot(design) {
    const scale = 36, startX = 52, startY = 210;
    function drawArc(r, stroke, dashed) {
      const d = r * scale;
      return `<path d="M ${startX},${startY} A ${d},${d} 0 0 0 ${startX + d},${startY - d}" fill="none" stroke="${stroke}" stroke-width="${dashed ? 2 : 4}" ${dashed ? 'stroke-dasharray="5 6"' : ''}/>`;
    }
    const chosen = radius(design.length, design.angle);
    const endX = startX + scale * chosen;
    const endY = startY - scale * chosen;
    return `<figure class="va-figure"><div class="va-figure-head"><h3>狭弯试验区</h3><span>俯视 · 后轴中心轨迹</span></div>
      <svg viewBox="0 0 350 250" role="img" aria-label="车辆在各自最大转角时的四分之一圆轨迹，对照三点五米限值">
        <defs><pattern id="va-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M 18 0 L 0 0 0 18" fill="none" stroke="#cadad9" stroke-width="0.8"/></pattern></defs>
        <rect width="350" height="250" fill="#edf4f2"/><rect width="350" height="250" fill="url(#va-grid)"/>
        <path d="M18 210H52" stroke="#647b7a" stroke-width="3"/><circle cx="52" cy="210" r="4" fill="#354e50"/>
        ${drawArc(radius(designs.standard.length, designs.standard.angle), '#80918e', true)}
        ${drawArc(radius(designs.compact.length, designs.compact.angle), '#80918e', true)}
        ${drawArc(turnLimit, '#bf7833', true)}${drawArc(chosen, '#12756e', false)}
        <circle cx="${endX}" cy="${endY}" r="4.5" fill="#12756e"/><path d="M${endX + 8},${endY}h15" stroke="#12756e"/>
        <text x="${endX + 28}" y="${endY + 4}" fill="#174c49" font-size="13" font-weight="700">${fixed(chosen)} m</text>
        <text x="22" y="232" fill="#526a68" font-size="12">起点</text>
      </svg><figcaption><span class="va-key">所选方案</span><span class="va-key va-key-limit">验收限值</span><span class="va-key va-key-other">另一方案</span></figcaption></figure>`;
  }

  function buildDesign(state, d, feedback) {
    const car = designs[d.choice];
    const choices = Object.entries(designs).map(([id, design]) =>
      `<button type="button" class="va-choice" data-va-action="design-${id}" aria-pressed="${d.choice === id}"><strong>${design.name}</strong><span>轴距 ${fixed(design.length)} m · 最大前轮转角 ${design.angle}°</span></button>`).join('');
    return heading('怎样给底盘选一组合适的轴距和转角？', '在底盘转向专题里，两套教学底盘都容得下同一件货物。试验场有一处窄弯，要求后轴中心半径不超过 3.50 m。选一套底盘，预测它能否达标。') +
      `<div class="va-layout"><div>${turningPlot(car)}<p class="va-caption">本台架使用独立的底盘尺寸。在低速、平面、无侧滑条件下，只比较后轴中点的轨迹，场地另行保证车身净空。</p></div><section class="va-panel"><h3>对照两种方案</h3>
      <div class="va-choices">${choices}</div><dl class="va-metrics">${metric('预测最小半径', fixed(radius(car.length, car.angle)), 'm')}${metric('允许上限', '3.50', 'm')}</dl>
      ${selectField('reason', '你选用这套底盘的依据', [['', '选择依据'], ['geometry', '轴距和最大转角使最小半径达标'], ['cargo', '只有这套底盘放得下器材'], ['power', '动力类型决定最小转弯半径']], d.reason)}
      ${button('save-design', '保存底盘试验方案')}</section></div>` + feedback +
      (state.completed[1] ? note('已保存底盘试验方案', `台架采用${car.name}，轴距 ${fixed(car.length)} m，最大转角 ${car.angle}°。带着这组参数，用另一工况的记录检查预测。`, 'ok') + go(2, '在台架上检验转弯半径') : '');
  }

  function resultTable(items) {
    return `<table class="va-table"><thead><tr><th scope="col">对照项</th><th scope="col">后轴转弯半径</th></tr></thead><tbody>${items.map(([name, value]) => `<tr><th scope="row">${name}</th><td>${fixed(value)} m</td></tr>`).join('')}</tbody></table>`;
  }

  function buildValidation(state,d,feedback,sample){
    const car=designs[d.choice],v=d.validation,reading=records[d.choice].check;
    const result=v.turnTest||state.completed[2];
    const controls=button('measure-turn','运行全转向试验')+
      (result?resultTable([['全转向台架记录',reading],['试验区允许上限',turnLimit]])+
        selectField('verdict','底盘验收结论',[['','选择结论'],['pass','可以通过本试验区'],['fail','需要进一步缩小半径']],v.verdict||'')+
        button('accept-test','提交验收结果'):'');
    return heading('全转向时，这套底盘能通过试验弯道吗？','将前轮转到最大角度，读取教学台架的后轴中心转弯半径，与 3.50 m 的场地上限比较。')+
      (sample?sampleChooser(2,d.choice):'')+'<div class="va-layout">'+turningPlot(car)+'<section class="va-panel"><h3>'+car.name+'</h3>'+controls+'</section></div>'+
      feedback+(state.completed[2]?go(3,'用这套底盘试验自动泊车'):'');
  }

  function parkingPlot(bay, r) {
    const scale = 34, x = 52, y = 180, limit = bayLimits[bay];
    const edge = x + scale * limit;
    const d = r * scale;
    return `<figure class="va-figure"><div class="va-figure-head"><h3>车位入口试验区</h3><span>俯视 · 后轴轨迹</span></div>
      <svg viewBox="0 0 350 223" role="img" aria-label="倒车九十度时后轴中点轨迹与当前车位可接受半径比较">
      <rect width="350" height="223" fill="#edf3f1"/><rect x="${edge}" width="${350-edge}" height="199" fill="#e5d9c7"/>
      <line x1="${edge}" x2="${edge}" y1="0" y2="199" stroke="#b57a3a" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M 18 ${y} H ${x} A ${d} ${d} 0 0 0 ${x+d} ${y-d} v-28" fill="none" stroke="#14776c" stroke-width="4"/>
      <path d="M ${x+d-4} ${y-d-21} l4 -8 4 8" fill="none" stroke="#14776c" stroke-width="2"/>
      <text x="${edge+12}" y="185" fill="#765527" font-size="12">后轴轨迹界限</text>
      <circle cx="${x}" cy="${y}" r="4" fill="#2f4341"/><text x="18" y="210" fill="#485d5a" font-size="12">开始倒车</text>
      </svg><figcaption><span class="va-key">单段倒车轨迹</span><span class="va-key va-key-limit">当前场地界限</span></figcaption></figure>`;
  }

  function buildParking(state, d, feedback, sample) {
    const p = d.parking, r = records[d.choice].check, limit = bayLimits[p.bay];
    const source = sample ? '样例台架记录' : '经验证的半径';
    return heading('加上自动泊车接口，哪些入口能执行这条轨迹？', sample ? '在选修的泊车试验中，用教学底盘的样例记录配置感知与控制接口，再分别检验两处入口。' :
      `在选修的泊车试验中，沿用转向台架上的${designs[d.choice].name}。为它选择感知与控制接口，再用已经验证的转弯半径判断两处入口能否执行同一条单段倒车轨迹。`) +
      (sample ? sampleChooser(3, d.choice) : '') +
      `<div class="va-layout"><div>${parkingPlot(p.bay, r)}<div class="va-switch" aria-label="选择车位">${Object.entries({open: '常规入口', tight: '紧凑入口'}).map(([id, name]) => `<button type="button" data-va-action="bay-${id}" aria-pressed="${id === p.bay}">${name}${p.passed[id] ? ' ✓' : ''}</button>`).join('')}</div>
      <dl class="va-metrics">${metric(source, fixed(r), 'm')}${metric('入口允许上限', fixed(limit), 'm')}</dl><p class="va-caption">两个入口均无临时障碍，车身净空已单独核对。本次只判断同一条单段轨迹，多次前后调整可另行规划。</p></div>
      <section class="va-panel"><h3>配置泊车接口</h3>${selectField('sensor', '感知与反馈', [['', '选择感知方案'], ['front', '仅看前向道路摄像头'], ['rear', '后向近距测距 + 轮速及转角反馈']], p.sensor)}
      ${selectField('control', '车辆控制接口', [['', '选择控制方案'], ['alert', '蜂鸣提示，由驾驶员操纵'], ['actuate', '可控转向、倒车驱动与制动']], p.control)}
      ${selectField('decision', '本次轨迹的放行决定', [['', '选择决定'], ['go', '允许执行本次低速轨迹'], ['hold', '保持停车，重新规划轨迹']], p.decision)}
      ${button('test-parking', '检验我的泊车方案')}<p class="va-caption">切换车位，观察同一套硬件在不同入口会得到什么结论。</p></section></div>` +
      feedback + (state.completed[3] ? note('已完成两组泊车专项试验', '用同一套台架记录，常规入口可执行单段轨迹，紧凑入口需要重新规划。若把泊车功能装到项目样车上，还要按样车的尺寸、转向能力和实际接口重新验证。', 'ok') : '');
  }

  function freshParking() {
    return { bay: 'open', sensor: '', control: '', decision: '', passed: {} };
  }

  function render(mount, stage, project, persist, brief) {
    const sample = (stage === 2 && !project.completed[1]) || (stage === 3 && !project.completed[2]);
    // Preview work has its own records. Switching chassis or checking an answer
    // in this space must never overwrite the student's design or award project credit.
    const state = sample ? {type: project.type, completed: [], vehicleActivities: {
      choice: project.completed[1] ? project.vehicleActivities?.choice : 'compact',
      validation: {}, parking: freshParking()
    }} : project;
    const commit = sample ? () => {} : persist;
    const d = state.vehicleActivities || (state.vehicleActivities = {
      choice: 'standard', reason: '', validation: {}, parking: freshParking()
    });
    if (!designs[d.choice]) d.choice = 'standard';
    if (!d.validation) d.validation = {};
    if (!d.parking || !bayLimits[d.parking.bay]) d.parking = freshParking();
    if (!d.parking.passed) d.parking.passed = {};
    let feedback = '';
    function paint(focusKey) {
      const build = {1: buildDesign, 2: buildValidation, 3: buildParking}[stage];
      if (!build) return;
      mount.innerHTML = `<div class="va">${build(state, d, feedback, sample)}</div>`;
      const root = mount.firstElementChild;
      if (brief) brief.replaceChildren(root.querySelector('.va-heading'));
      if (focusKey) {
        const focusTarget = root.querySelector('[data-va-field="' + focusKey + '"]') || root.querySelector('[data-va-action="' + focusKey + '"]');
        if (focusTarget) focusTarget.focus({preventScroll: true});
      }
      root.addEventListener('click', event => {
        const trigger = event.target.closest('button[data-va-action]');
        if (trigger) handle(trigger.dataset.vaAction, root);
      });
      root.addEventListener('change', event => {
        const key = event.target.dataset.vaField;
        const value = event.target.value;
        if (key === 'reason') {
          d.reason = value;
          if (state.completed[1] && value !== 'geometry') {
            state.completed[1] = state.completed[2] = state.completed[3] = false;
            d.validation = {};
            d.parking = freshParking();
            feedback = '';
            commit();
            paint(key);
            return;
          }
        }
        else if (key === 'sensor' || key === 'control') {
          if (d.parking[key] !== value) {
            d.parking[key] = value;
            d.parking.passed = {};
            state.completed[3] = false;
            feedback = '';
            commit();
            paint(key);
            return;
          }
        } else if (key === 'decision') {
          d.parking.decision = value;
          const p = d.parking;
          const fits = records[d.choice].check <= bayLimits[p.bay];
          if (p.passed[p.bay] && value !== (fits ? 'go' : 'hold')) {
            delete p.passed[p.bay];
            state.completed[3] = false;
            feedback = '';
            commit();
            paint(key);
            return;
          }
        } else if (key === 'verdict') {
          d.validation.verdict = value;
          if (state.completed[2] && value !== 'pass') {
            state.completed[2] = state.completed[3] = false;
            d.parking = freshParking();
            feedback = '';
            commit();
            paint(key);
            return;
          }
        }
        else return;
        commit();
      });
    }

    function handle(action, root) {
      if (action.startsWith('go-')) {
        mount.dispatchEvent(new CustomEvent('vehicle-stage', {bubbles: true, detail: Number(action.slice(3))}));
        return;
      }
      function input(key) { return root.querySelector('[data-va-field="' + key + '"]'); }
      function value(key) { const field = input(key); return field ? field.value : ''; }
      function invalid(title, message) { feedback = note(title, message, 'warn'); }
      feedback = '';
      const car = designs[d.choice], rec = records[d.choice], v = d.validation, p = d.parking;
      if (sample && action.startsWith('sample-')) {
        const id = action.slice(7);
        if (!designs[id] || id === d.choice) return;
        d.choice = id;
        d.validation = {};
        d.parking = freshParking();
      } else if (action.startsWith('design-')) {
        const id = action.slice(7);
        if (!designs[id] || id === d.choice) return;
        d.choice = id;
        d.reason = '';
        d.validation = {};
        d.parking = freshParking();
        state.completed[1] = state.completed[2] = state.completed[3] = false;
      } else if (action === 'save-design') {
        d.reason = value('reason');
        if (radius(car.length, car.angle) > turnLimit) {
          invalid('这套底盘的转弯半径超过上限', `当前预测为 ${fixed(radius(car.length, car.angle))} m。比较另一套底盘的轴距与转角，然后再次选型。`);
        } else if (d.reason !== 'geometry') {
          invalid('再检查选型依据', '两种方案都能载物。请比较它们的后轴转弯半径和入口给出的 3.50 m 上限。');
        } else {
          state.completed[1] = true;
        }
      } else if(action==='measure-turn'){
        v.turnTest=true;
      } else if (action === 'accept-test') {
        v.verdict = value('verdict');
        if (v.verdict !== (rec.check <= turnLimit ? 'pass' : 'fail')) {
          invalid('重新对照试验区上限', `台架记录为 ${fixed(rec.check)} m，允许上限为 3.50 m。半径越小，车越能绕过紧弯。`);
        } else if (sample) {
          feedback = note('样例结论与记录相符', `${car.name}的记录为 ${fixed(rec.check)} m，${rec.check <= turnLimit ? '可以通过本次狭弯' : '超过 3.50 m 上限'}。可以换一套底盘再次比较。`, 'ok');
        } else {
          state.completed[2] = true;
        }
      } else if (action.startsWith('bay-')) {
        const bay = action.slice(4);
        if (!bayLimits[bay] || p.bay === bay) return;
        p.bay = bay;
        p.decision = p.passed[bay] ? (rec.check <= bayLimits[bay] ? 'go' : 'hold') : '';
      } else if (action === 'test-parking') {
        p.sensor = value('sensor'); p.control = value('control'); p.decision = value('decision');
        const limit = bayLimits[p.bay], fits = rec.check <= limit;
        if (p.sensor !== 'rear') invalid('倒车观察范围或状态反馈不足', '后方近距测距用于观察倒车空间，轮速和转角反馈用于检查车辆是否按预期运动。');
        else if (p.control !== 'actuate') invalid('车辆缺少自动执行能力', '要让车辆自行泊入，需要控制转向、倒车驱动与制动。蜂鸣器只能提供提示。');
        else if (p.decision !== (fits ? 'go' : 'hold')) invalid('再看几何条件', `车的最小半径 ${fixed(rec.check)} m ${fits ? '小于' : '大于'}本入口允许的 ${fixed(limit)} m。${fits ? '接口齐备，场地也满足本次轨迹。' : '当前轨迹会超出试验区给出的界限。'}`);
        else {
          p.passed[p.bay] = true;
          const bothChecked = Boolean(p.passed.open && p.passed.tight);
          if (!sample) state.completed[3] = bothChecked;
          if (sample || !bothChecked) feedback = note(sample ? '样例判断与条件相符' : '本入口判断正确', `${fixed(rec.check)} m ${fits ? '小于' : '大于'} ${fixed(limit)} m。${fits ? '本次可执行单段轨迹。' : '本次应停车并重新规划。'} ${bothChecked ? '两个入口都已比较，可以换一套底盘。' : '可切换到另一处入口对照。'}`, 'ok');
        }
      } else return;
      commit();
      paint(action);
      if (feedback) {
        const message = mount.querySelector('.va-note[role="status"]:last-of-type');
        if (message && typeof message.scrollIntoView === 'function') message.scrollIntoView({block: 'nearest'});
      }
    }
    paint();
  }
  window.VehicleActivities = {render};
})();
