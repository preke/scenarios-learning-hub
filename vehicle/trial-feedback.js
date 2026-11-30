/* Keep recovery actions anchored to the recipe that produced the diagnostic. */
(() => {
  'use strict';
  const bindings = new WeakMap();
  const textNode = (tag, text, className) => {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  };

  function resolve(action, vm, run) {
    if (!run?.signature || vm.signature !== run.signature) return null;
    if (action.kind === 'part') {
      return {type:'part',part:action.part,use:action.use};
    }
    if (action.kind === 'insert') {
      if (vm.sequence.length >= vm.limit || !vm.catalog.some(block => block.id === action.id)) return null;
      if (!Number.isInteger(action.at) || action.at < 0 || action.at > vm.sequence.length) return null;
      return {type:'insert',id:action.id,at:action.at};
    }
    // Reloading the same recipe can produce new UIDs while its signature stays identical.
    const index = run.sequence.findIndex(block => block.uid === action.uid && block.id === action.id);
    const current = vm.sequence[index];
    if (!current || current.id !== action.id) return null;
    if (action.kind === 'edit') return {type:'edit',uid:current.uid,field:action.field};
    if (action.kind === 'move' && Number.isInteger(action.at) && action.at >= 0 && action.at < vm.sequence.length) {
      return {type:'move',uid:current.uid,at:action.at};
    }
    return null;
  }

  function render(host, vm, run, frame) {
    if (!host) return;
    const issue = frame?.diagnostic;
    host.hidden = !issue;
    host.replaceChildren();
    if (!issue) return;
    const box = document.createElement('aside');
    box.className = 'trial-diagnostic';
    box.dataset.severity = issue.level;
    box.setAttribute('aria-label','试验诊断');
    const marker = textNode('span','!','trial-diag-mark');
    marker.setAttribute('aria-hidden','true');
    const body = document.createElement('div');
    body.append(textNode('h4',issue.title),textNode('p',issue.message));
    const buttons = document.createElement('div');
    buttons.className = 'trial-diag-actions';
    for (const action of issue.actions || []) {
      if (!resolve(action,vm,run)) continue;
      const button = textNode('button',action.label);
      button.type = 'button';
      button.dataset.trialAction = action.kind;
      bindings.set(button,{action,runId:run.id});
      buttons.append(button);
    }
    if (buttons.childElementCount) body.append(buttons);
    else if (run && run.signature !== vm.signature) {
      body.append(textNode('p','这份诊断来自所选记录。运行当前方案即可检验你的改动。','trial-diag-history'));
    }
    box.append(marker,body);
    host.append(box);
  }
  function act(button, vm, run) {
    const binding = bindings.get(button);
    return binding && binding.runId === run?.id ? resolve(binding.action,vm,run) : null;
  }
  window.MotorTrialFeedback = {render,act};
})();
