/* Compare final drives at one operating point on a virtual motor test bench. */
(() => {
  'use strict';

  const torque = 120;
  const rpm = 3000;
  const radius = 0.30;
  const efficiency = 0.94;
  const goals = {
    free: {name:'自由探索', prompt:'可以从任意传动比开始。你更看重轮端转矩、这个工况下的车速，还是两者的折中？'},
    load: {name:'重载牵引', minTorque:1000, prompt:'货运配置的台架要求是轮端总转矩至少 1,000 N·m。哪些方案能达到？'},
    speed: {name:'快速行驶', minSpeed:52, prompt:'在规定的电机转速下，车辆需要达到 52 km/h。哪些方案能达到？'},
    both: {name:'兼顾两者', minTorque:850, minSpeed:40, prompt:'在同一工况下，同时达到 850 N·m 和 40 km/h。能找到两项都达标的传动比吗？'}
  };

  function measure(ratio) {
    return {
      torque:torque * ratio * efficiency,
      speed:rpm / ratio * 2 * Math.PI * radius * 60 / 1000
    };
  }
  function validRatio(value) {
    return typeof value === 'number' && value >= 4 && value <= 12 && Number.isInteger(value * 2);
  }
  function fmt(value) {
    return value.toFixed(1);
  }
  function goalMet(ratio, goal) {
    const result = measure(ratio);
    return result.torque >= (goal.minTorque || 0) && result.speed >= (goal.minSpeed || 0);
  }

  // Both axes stay fixed as the learner changes ratio, goal, or recorded trials.
  const plotX = speed => 48 + speed * 4.6;
  const plotY = torqueValue => 147 - torqueValue * .0725;
  function plotFrame() {
    const xTicks = [0,20,40,60,80].map(n => `<path stroke="#d5dce3" d="M${plotX(n)} 31V147"/><text x="${plotX(n)}" y="163" text-anchor="middle">${n}</text>`).join('');
    const yTicks = [0,400,800,1200,1600].map(n => `<path stroke="#d5dce3" d="M48 ${plotY(n)}H462"/><text x="40" y="${plotY(n)+4}" text-anchor="end">${n}</text>`).join('');
    return `<svg class="ex-chart" viewBox="0 0 480 186" width="100%" role="img" aria-labelledby="ex-chart-desc" style="display:block;height:auto">
      <title id="ex-chart-desc"></title>
      <g fill="#364659" font-size="12" font-family="system-ui,sans-serif">
        <text x="6" y="18">轮端总转矩 (N·m)</text><text x="462" y="181" text-anchor="end">工况车速 (km/h)</text>
        <path d="m183 8 5 5-5 5-5-5z" fill="none" stroke="#6a419c" stroke-width="2"/><text x="194" y="17">当前</text>
        <circle cx="246" cy="13" r="3.8" fill="#1e7774"/><text x="257" y="17">已记录</text>
        <g data-ex="target-key"><rect x="320" y="8" width="15" height="10" fill="#dff1e9" stroke="#4b806c" stroke-dasharray="3 2"/><text x="341" y="17">达到目标</text></g>
      </g><g data-ex="target-area"></g>
      <g fill="#536171" font-size="11" font-family="system-ui,sans-serif">${xTicks}${yTicks}</g>
      <path d="M48 31V147H462" fill="none" stroke="#697889" stroke-width="1.3"/>
      <g data-ex="goal-lines"></g><g data-ex="dots"></g></svg>`;
  }

  function getNotebook(state) {
    const old = state.gearingLab && typeof state.gearingLab === 'object' ? state.gearingLab : {};
    const trials = Array.isArray(old.trials) ? [...new Set(old.trials.filter(validRatio))] : [];
    const a = trials.includes(old.a) ? old.a : trials[0];
    const b = trials.includes(old.b) && old.b !== a ? old.b : trials.filter(r => r !== a).slice(-1)[0];
    const records = (Array.isArray(old.records) ? old.records : [old.record]).filter(row => row && typeof row === 'object'
      && validRatio(row.a) && validRatio(row.b) && row.a !== row.b && Object.hasOwn(goals, row.goal)
      && ['a','b','neither'].includes(row.choice) && typeof row.reason === 'string');
    const record = records[records.length - 1] || null;
    return {
      ratio:validRatio(old.ratio) ? old.ratio : 8, goal:Object.hasOwn(goals,old.goal) ? old.goal : 'free',
      trials, a, b, choice:['a','b','neither'].includes(old.choice) ? old.choice : '',
      reason:typeof old.reason === 'string' ? old.reason : '', inquiry:typeof old.inquiry === 'string' ? old.inquiry : '', records, record
    };
  }

  function mount(container, options = {}) {
    const state = options.state || {};
    const book = getNotebook(state);
    state.gearingLab = book;
    const commit = () => options.commit?.();
    const q = selector => container.querySelector(selector);
    const label = ratio => '方案 ' + (book.trials.indexOf(ratio) + 1);
    const choiceText = (choice, a, b) => choice === 'neither' ? '两个方案都不选' : label(choice === 'a' ? a : b);

    container.innerHTML = `
      <section class="ex-lab" aria-label="减速比实验台">
        <header class="ex-head"><div><h3>传动系统该选多大的减速比？</h3>
          <p>在独立的电机教学台架上固定输入转速和转矩，改变减速比，比较轮端转矩与车速。回到整车选型时，按项目的动力源和车轮参数重新核算。</p></div>
          <button type="button" class="text-btn" data-ex="learn">学一学传动比与轮端 →</button></header>
        <div class="ex-goals" role="group" aria-label="选择试验目标"></div><p class="ex-prompt" data-ex="prompt"></p>
        <label class="ex-inquiry">我想验证什么？<small>选填</small><input data-ex="inquiry" type="text" maxlength="300" placeholder="例如，要让车速更高，需要牺牲多少轮端转矩？"></label>
        <div class="ex-panel">
          <div class="ex-controls"><label for="ex-ratio">总减速比 <output data-ex="ratio-value" for="ex-ratio"></output></label>
            <input type="range" id="ex-ratio" min="4" max="12" step="0.5">
            <div class="ex-scale"><small>4∶1</small><small>12∶1</small></div>
            <p class="ex-conditions">电机 3,000 r/min、120 N·m。车轮半径 0.30 m，传动效率 94%，假设轮胎纯滚动。</p></div>
          <div class="ex-readings" aria-label="当前试验结果">
            <div class="ex-reading"><span>轮端总转矩</span><div><strong data-ex="torque"></strong> <small>N·m</small></div></div>
            <div class="ex-reading"><span>该工况下的车速</span><div><strong data-ex="speed"></strong> <small>km/h</small></div></div>
          </div>
          <button type="button" class="outline-btn" data-ex="save">记录此方案</button>
        </div>
        <figure class="ex-plot"><figcaption>方案比较</figcaption>${plotFrame()}</figure>
        <div class="ex-history" hidden><h4>试验记录</h4><div class="ex-table-wrap">
          <table><thead><tr><th scope="col">方案</th><th scope="col">总减速比</th><th scope="col">轮端总转矩 (N·m)</th><th scope="col">工况车速 (km/h)</th></tr></thead><tbody></tbody></table></div>
          <p class="ex-conditions" data-ex="one-trial">再试一个不同的传动比，就能把两条记录放在一起比较。</p>
        </div>
        <div class="ex-comparison" hidden><h4>用哪两条记录做比较？</h4>
          <div class="ex-selects"><label>对照方案 <select data-ex="a"></select></label><label>比较方案 <select data-ex="b"></select></label></div>
          <p class="ex-delta" data-ex="delta"></p>
          <div class="ex-verdict"><label>我的选择 <select data-ex="choice"></select></label>
            <label>我的理由 <textarea data-ex="reason" rows="2" maxlength="600" placeholder="结合你的目标和测到的转矩或车速，说说为什么。"></textarea></label>
            <button type="button" class="action-btn" data-ex="conclude">保存判断</button></div>
        </div>
        <p class="ex-feedback" data-ex="feedback" role="status"></p>
        <details class="ex-record" data-ex="record" hidden><summary>已保存的判断</summary><div data-ex="record-content"></div></details>
      </section>`;

    const at = key => q('[data-ex="' + key + '"]');
    const ratioInput = q('#ex-ratio');
    ratioInput.value = book.ratio;
    at('inquiry').value = book.inquiry;
    for (const [key,goal] of Object.entries(goals)) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.goal = key; button.textContent = goal.name;
      q('.ex-goals').append(button);
    }

    function setFeedback(message) { at('feedback').textContent = message; }
    function showPlot() {
      const current = measure(book.ratio), goal = goals[book.goal];
      const minX = plotX(goal.minSpeed || 0), maxY = plotY(goal.minTorque || 0);
      at('target-key').setAttribute('visibility', book.goal === 'free' ? 'hidden' : 'visible');
      at('target-area').innerHTML = book.goal === 'free' ? '' :
        `<rect x="${minX}" y="31" width="${462-minX}" height="${maxY-31}" fill="#e3f2e9"/>`;
      const vertical = goal.minSpeed ? `M${minX} 31V147` : '';
      const horizontal = goal.minTorque ? `M48 ${maxY}H462` : '';
      at('goal-lines').innerHTML = vertical || horizontal ?
        `<path d="${vertical} ${horizontal}" stroke="#568674" stroke-width="1.3" stroke-dasharray="4 3" fill="none"/>` : '';
      const recorded = book.trials.map(ratio => {
        const m = measure(ratio);
        return `<circle cx="${plotX(m.speed)}" cy="${plotY(m.torque)}" r="4.2" fill="#1e7774" stroke="white"><title>${label(ratio)}，${fmt(ratio)}∶1，${fmt(m.speed)} km/h，${fmt(m.torque)} N·m</title></circle>`;
      }).join('');
      at('dots').innerHTML = recorded + `<path transform="translate(${plotX(current.speed)} ${plotY(current.torque)})"
        d="M0 -7 7 0 0 7 -7 0Z" fill="none" stroke="#6a419c" stroke-width="2.2"><title>当前方案，减速比 ${fmt(book.ratio)}∶1</title></path>`;
      q('#ex-chart-desc').textContent = '当前读数为 ' + fmt(current.speed) + ' km/h、' + fmt(current.torque) + ' N·m，已记录 ' +
        book.trials.length + ' 个方案。' + (book.goal !== 'free' ? '阴影表示达到当前目标的区域。' : '');
    }
    function showResult() {
      const result = measure(book.ratio);
      at('ratio-value').textContent = fmt(book.ratio) + '∶1';
      at('torque').textContent = fmt(result.torque);
      at('speed').textContent = fmt(result.speed);
      const saved = book.trials.includes(book.ratio);
      at('save').disabled = saved;
      at('save').textContent = saved ? '已记录为' + label(book.ratio) : '记录此方案';
      showPlot();
    }
    function fillSelect(select, values, selected) {
      select.replaceChildren();
      let active;
      for (const [value,text] of values) {
        const option = document.createElement('option');
        option.value = value; option.textContent = text;
        select.append(option);
        if (String(value) === String(selected)) active = option;
      }
      if (active) active.selected = true;
    }
    function showPair() {
      const values = book.trials.map(r => [r,label(r) + ' · ' + fmt(r) + '∶1']);
      fillSelect(at('a'), values, book.a);
      fillSelect(at('b'), values, book.b);
      const first = measure(book.a), second = measure(book.b);
      const difference = (v, unit) => (v > 0 ? '增加 ' : '减少 ') + fmt(Math.abs(v)) + ' ' + unit;
      at('delta').textContent = '与' + label(book.a) + '相比，' + label(book.b) + '的轮端总转矩' +
        difference(second.torque-first.torque,'N·m') + '，工况车速' + difference(second.speed-first.speed,'km/h') + '。';
      fillSelect(at('choice'), [['','选择判断'],['a',label(book.a)],['b',label(book.b)],['neither','两个方案都不选']], book.choice);
      at('reason').value = book.reason;
    }
    function showHistory() {
      q('.ex-history').hidden = !book.trials.length;
      q('.ex-comparison').hidden = book.trials.length < 2;
      at('one-trial').hidden = book.trials.length !== 1;
      const body = q('tbody');
      body.replaceChildren();
      for (const ratio of book.trials) {
        const row = document.createElement('tr'), result = measure(ratio);
        for (const value of [label(ratio),fmt(ratio) + '∶1',fmt(result.torque),fmt(result.speed)]) {
          const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
        }
        body.append(row);
      }
      if (book.trials.length >= 2) showPair();
    }
    function showGoal() {
      at('prompt').textContent = goals[book.goal].prompt;
      q('.ex-goals').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.goal === book.goal)));
    }
    function showRecord() {
      at('record').hidden = !book.records.length;
      const list = at('record-content');
      list.replaceChildren();
      for (const record of book.records.slice().reverse()) {
        const chosen = record.choice === 'neither' ? '两个方案都不选' : '采用 ' + fmt(record[record.choice]) + '∶1';
        const inquiry = typeof record.inquiry === 'string' && record.inquiry.trim() ? '我想验证「' + record.inquiry + '」。' : '';
        const p = document.createElement('p');
        p.textContent = inquiry + goals[record.goal].name + '，比较 ' + fmt(record.a) + '∶1 和 ' + fmt(record.b) + '∶1。' +
          chosen + '。我的理由是「' + record.reason + '」。';
        list.append(p);
      }
    }

    function conclude() {
      const {a,b,reason,choice,goal} = book;
      if (!choice || !reason.trim()) {
        setFeedback(!choice ? '先选出你对这组记录的判断。' : '写下自己的理由，可以引用上方两组读数。'); return;
      }
      const feasible = [a,b].filter(r => goalMet(r,goals[goal]));
      if (goal !== 'free') {
        const chosen = choice === 'a' ? a : choice === 'b' ? b : null;
        if (chosen === null && feasible.length) {
          setFeedback(feasible.map(label).join('、') + '达到当前试验目标。对照记录，再判断是否要同时放弃这两个方案。'); return;
        }
        if (chosen !== null && !feasible.includes(chosen)) {
          const result = measure(chosen), misses = [];
          if (result.torque < (goals[goal].minTorque || 0)) misses.push('转矩 ' + fmt(result.torque) + ' N·m，低于 ' + goals[goal].minTorque + ' N·m');
          if (result.speed < (goals[goal].minSpeed || 0)) misses.push('车速 ' + fmt(result.speed) + ' km/h，低于 ' + goals[goal].minSpeed + ' km/h');
          setFeedback(label(chosen) + '的' + misses.join('，') + '。可以换选对照方案、调整传动比，或判断两者都不合适。'); return;
        }
      }
      const first = !book.record;
      book.record = {a,b,goal,choice,reason:reason.trim(),inquiry:book.inquiry.trim()};
      book.records = book.records.filter(row => row.a !== a || row.b !== b || row.goal !== goal || row.inquiry !== book.record.inquiry);
      book.records.push(book.record);
      showRecord(); commit();
      if (first) options.onEvidence?.();
      setFeedback('已记录你的判断「' + choiceText(choice,a,b) + '」，试验目标为「' + goals[goal].name + '」。');
    }

    ratioInput.addEventListener('input', () => {
      const value = Number(ratioInput.value);
      if (validRatio(value)) { book.ratio = value; showResult(); }
    });
    ratioInput.addEventListener('change', commit);
    at('inquiry').addEventListener('input', event => { book.inquiry = event.target.value; });
    at('inquiry').addEventListener('change', commit);
    q('.ex-goals').addEventListener('click', event => {
      const key = event.target.closest('button')?.dataset.goal;
      if (!Object.hasOwn(goals,key) || key === book.goal) return;
      book.goal = key; book.choice = '';
      showGoal(); showPlot(); if (book.trials.length >= 2) showPair(); setFeedback(''); commit();
    });
    at('save').addEventListener('click', () => {
      if (book.trials.includes(book.ratio)) return;
      book.trials.push(book.ratio);
      if (book.trials.length === 1) book.a = book.ratio;
      else { book.b = book.ratio; book.choice = ''; }
      showResult(); showHistory(); setFeedback('已记录' + label(book.ratio) + '。'); commit();
    });
    for (const id of ['a','b']) {
      at(id).addEventListener('change', event => {
        const value = Number(event.target.value), other = id === 'a' ? 'b' : 'a';
        if (!book.trials.includes(value)) return;
        if (value === book[other]) book[other] = book[id];
        book[id] = value; book.choice = '';
        showPair(); setFeedback(''); commit();
      });
    }
    at('choice').addEventListener('change', event => { book.choice = event.target.value; setFeedback(''); commit(); });
    at('reason').addEventListener('input', event => { book.reason = event.target.value; });
    at('reason').addEventListener('change', commit);
    at('conclude').addEventListener('click', conclude);
    at('learn').addEventListener('click', () => { commit(); options.onLearn?.('gearing'); });
    showGoal(); showResult(); showHistory(); showRecord();
  }
  window.VehicleExploration = {mount};
})();
