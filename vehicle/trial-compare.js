/* Compare the measured outputs of two frozen trial records on one shared scale. */
(() => {
  'use strict';
  const metrics = {
    distance: {name:'累计行程', unit:'m'},
    forceMargin: {name:'牵引力余量', unit:'N', signed:true, description:'最近一次尝试的路段'},
    referenceSpeed: {name:'参考车速', unit:'km/h', description:'最近一次完成的路段'}
  };
  const chartStates = new WeakMap();
  const format = value => value.toLocaleString('zh-CN', {maximumFractionDigits:2});

  function measurement(record, key) {
    const row = record.outputs?.find(item => item.key === key && item.unit === metrics[key].unit);
    return Number.isFinite(row?.value) ? row.value : null;
  }

  function structure(host) {
    host.innerHTML = '<section class="tv-compare" aria-label="两次试验对照">'+
      '<header><h4>两次试验对照</h4><label>比较指标 <select data-compare-metric></select></label></header>'+
      '<p class="tv-compare-scope"></p><div class="tv-compare-rows"></div></section>';
    const select = host.querySelector('select');
    for (const [key, metric] of Object.entries(metrics)) {
      const option = host.ownerDocument.createElement('option');
      option.value = key;
      option.textContent = metric.name;
      select.appendChild(option);
    }
    const state = {select, key:'distance', stamp:null, run:null, reference:null};
    select.addEventListener('change', () => {
      if (!Object.hasOwn(metrics, select.value)) return;
      state.key = select.value;
      update(host,state);
    });
    chartStates.set(host,state);
    return state;
  }

  function ceiling(max) {
    const unit = Math.pow(10, Math.floor(Math.log10(max))-1);
    return Math.ceil(max/unit)*unit;
  }

  function update(host,state) {
    const key = state.key;
    const metric = metrics[key];
    const runs = [state.run,state.reference];
    const values = runs.map(record => measurement(record,key));
    const labels = runs.map((record,index) => (index ? '参照' : '本次') + ' · ' + (record.title || ('试验 ' + record.id)));
    const stamp = JSON.stringify([key,labels,values]);
    if (stamp === state.stamp) return;
    state.stamp = stamp;
    host.querySelector('.tv-compare-scope').textContent = metric.description || '';
    const rows = host.querySelector('.tv-compare-rows');
    const available = values.filter(value => value !== null);
    const maximum = Math.max(0,...available.map(Math.abs));
    const end = maximum > 0 ? ceiling(maximum) : 0;
    const zero = metric.signed ? 50 : 0;
    const fraction = end ? (100-zero)/end : 0;
    rows.style.setProperty('--tc-zero', zero+'%');
    rows.innerHTML = '';
    function text(tag, className, value, parent) {
      const node = host.ownerDocument.createElement(tag);
      node.className = className;
      node.textContent = value;
      parent.appendChild(node);
      return node;
    }
    for (let i=0; i<runs.length; i++) {
      const value = values[i];
      const row = text('div','tv-compare-row','',rows);
      text('span','tv-compare-label',labels[i],row);
      const lane = text('span','tv-compare-lane','',row);
      lane.setAttribute('aria-hidden','true');
      if (value !== null) {
        const bar = text('i','tv-compare-bar','',lane);
        bar.dataset.reference = String(i === 1);
        bar.dataset.negative = String(value < 0);
        bar.dataset.zero = String(value === 0);
        const delta = value*fraction;
        bar.style.left = (zero+Math.min(0,delta))+'%';
        bar.style.width = Math.abs(delta)+'%';
      }
      text('strong','tv-compare-value',value===null?'无读数':(metric.signed && value>0?'+':'')+format(value)+' '+metric.unit,row);
    }
    if (!available.length) return;
    const ticks = text('div','tv-compare-axis','',rows);
    ticks.setAttribute('aria-hidden','true');
    if (metric.signed && end) text('span','tc-start','−'+format(end),ticks);
    text('span',metric.signed?'tc-center':'tc-start','0',ticks);
    if (end) text('span','tc-end',(metric.signed?'+':'')+format(end)+' '+metric.unit,ticks);
  }

  function render(host,run,reference) {
    if (!host) return;
    host.hidden = !run || !reference || (run.id != null && run.id===reference.id);
    if (host.hidden) return;
    const state = chartStates.get(host) || structure(host);
    state.run = run;
    state.reference = reference;
    update(host,state);
  }
  window.MotorTrialCompare = {render};
})();
