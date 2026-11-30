(() => {
  'use strict';

  const stageNames = {
    explore:'整车拆解', design:'底盘选型专题', validate:'转弯半径验收', upgrade:'自动泊车专题'
  };
  const panels = new WeakMap();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function control(label, className, action, key, value = '') {
    const button = element('button', className, label);
    button.type = 'button';
    button.setAttribute('data-cw-' + key, value);
    button.dataset.cwFocus = key + '/' + value;
    button.addEventListener('click', action);
    return button;
  }

  function courseName(id) {
    return window.VehicleCourseMap.courses.find(course => course.id === id)?.name || '';
  }

  function toolbar(model) {
    const {uses, selected, course, findOpen, onSelect, onDismiss, onFind} = model;
    const bar = element('div', 'cw-toolbar');
    const label = element('strong', 'cw-label');
    const icon = element('i');
    icon.dataset.icon = 'book';
    icon.setAttribute('aria-hidden','true');
    label.append(icon, '这一步用到');
    const chips = element('div', 'cw-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', '当前工程问题用到的知识');
    for (const use of uses) {
      const active = selected?.id === use.id;
      const button = control('', 'cw-chip', () => active ? onDismiss() : onSelect(use), 'select', use.id);
      button.setAttribute('aria-expanded', String(active));
      if (active) button.setAttribute('aria-controls', 'cw-knowledge');
      button.append(element('span', 'cw-chip-topic', use.concept), element('small', '', courseName(use.course)));
      chips.append(button);
    }
    const find = control('按课程找任务', 'cw-find-toggle', () => {
      onFind(findOpen ? null : course || selected?.course || uses[0]?.course || window.VehicleCourseMap.courses[0].id);
    }, 'find');
    find.setAttribute('aria-expanded', String(findOpen));
    if (findOpen) find.setAttribute('aria-controls', 'cw-finder');
    bar.append(label, chips, find);
    return bar;
  }

  function finder(model) {
    const map = window.VehicleCourseMap;
    const current = model.course || model.selected?.course || model.uses[0]?.course || map.courses[0].id;
    const panel = element('section', 'cw-finder');
    panel.id = 'cw-finder';
    panel.setAttribute('aria-label', '按课程找工程任务');

    const picker = element('div', 'cw-picker');
    picker.setAttribute('role', 'group');
    picker.setAttribute('aria-label', '选择课程');
    for (const course of map.courses) {
      const button = control(course.name, 'cw-course-option', () => model.onFind(course.id), 'course', course.id);
      button.setAttribute('aria-pressed', String(current === course.id));
      picker.append(button);
    }
    const applications = element('div', 'cw-applications');
    applications.setAttribute('aria-label', courseName(current) + '用到的工程任务');
    for (const use of map.forCourse(current)) {
      const link = control('', 'cw-application', () => model.onApply(use), 'apply', use.id);
      const taskName = use.step ? map.projectNames[use.step] : stageNames[use.stage];
      link.append(element('span', 'cw-stage-name', taskName),
        element('span', 'cw-app-question', use.question), element('small', 'cw-app-concept', use.concept));
      applications.append(link);
    }
    const related = element('div','cw-build-links');
    const modules = window.MotorBuildState.view(model.state).modules;
    for (const module of modules) {
      const use=module.stack.find(entry=>entry.course===current);
      if (!use) continue;
      const link=element('a','cw-build-part',module.name);
      link.href='#build?'+new URLSearchParams({part:module.id,course:use.id});
      related.append(link);
    }
    if (related.childElementCount) {
      related.prepend(element('strong','','在整车搭建台上查看'));
      applications.prepend(related);
    }
    panel.append(picker, applications);
    return panel;
  }

  function targetName(model) {
    const mode = model.context?.mode;
    if (model.stage === 'project') return '回到'+(window.VehicleCourseMap.projectNames[model.context?.step] || '整车项目');
    if (model.stage === 'explore') {
      if (mode === 'gearing-lab') return '回到减速比实验';
      if (mode === 'path') return '回到动力路径';
      return '回到整车观察';
    }
    return {design:'回到底盘选型', validate:'回到转向验证', upgrade:'回到泊车实验'}[model.stage] || '继续实验';
  }

  function knowledge(model) {
    const {selected:use, deepOpen, onDeep, onResume, onDismiss} = model;
    const panel = element('section', 'cw-knowledge');
    panel.id = 'cw-knowledge';
    panel.setAttribute('aria-label', courseName(use.course) + '在当前任务中的用法');

    const head = element('header', 'cw-knowledge-head');
    const titles = element('div');
    titles.append(element('p', 'cw-course-name', courseName(use.course)), element('h3', 'cw-question', use.question));
    const dismiss = control('收起知识点', 'cw-dismiss', onDismiss, 'dismiss');
    head.append(titles, dismiss);
    const work = element('div', 'cw-work');
    const why = element('div', 'cw-why');
    why.append(element('h4', '', use.concept), element('p', '', use.explanation));
    const deep = use.lesson && control(deepOpen ? '收起练习' : '用例题练一练', 'cw-deep-toggle', () => onDeep(use), 'deep');
    if (deep) {
      deep.setAttribute('aria-expanded', String(deepOpen));
      if (deepOpen) deep.setAttribute('aria-controls', 'cw-lesson');
      why.append(deep);
    }
    const apply = element('div', 'cw-apply-here');
    const reading = element('div', 'cw-reading');
    reading.setAttribute('data-cw-reading', '');
    apply.append(element('h4', '', model.stage==='project'?'用在当前样车上':'在车上试一试'), reading, element('p', '', use.action));
    const actions = element('div', 'cw-actions');
    if (model.context?.applicationLabel) {
      actions.append(control(model.context.applicationLabel, 'cw-resume', () => model.onApply(use), 'apply-current'));
    }
    actions.append(control(targetName(model), model.context?.applicationLabel ? 'cw-secondary' : 'cw-resume', () => onResume(use), 'resume'));
    apply.append(actions);
    work.append(why, apply);
    panel.append(head, work);
    if (deep && deepOpen) {
      const practice = element('div', 'cw-lesson');
      practice.id = 'cw-lesson';
      practice.setAttribute('data-cw-lesson', '');
      window.VehicleLearning.mount(practice, use.lesson, {
        state:model.state, commit:model.commit, onReturn:() => onResume(use), returnLabel:targetName(model)
      });
      panel.append(practice);
    }
    const handoff = window.VehicleCourseMap.handoffs?.[model.stage];
    if (handoff) panel.append(element('p', 'cw-handoff', handoff));
    return panel;
  }

  function updateReading(host, text) {
    const reading = host.querySelector('[data-cw-reading]');
    if (!reading) return;
    const value = text || '';
    if (reading.textContent !== value) reading.textContent = value;
    reading.hidden = !value;
  }

  function render(host, model) {
    const {uses, selected, course, stage, deepOpen, findOpen, context} = model;
    const buildType=findOpen?window.MotorBuildState.view(model.state).type:null;
    const signature = JSON.stringify([stage, context?.mode, context?.step, context?.applicationLabel, uses.map(use => use.id), selected?.id, course, !!deepOpen, !!findOpen,buildType]);
    const previous = panels.get(host);
    if (previous?.signature === signature) {
      updateReading(host, context?.reading);
      return;
    }
    const focused = document.activeElement;
    const hadFocus = host.contains(focused);
    const focusKey = hadFocus && focused.dataset.cwFocus;
    const rows = [toolbar(model)];
    if (findOpen) rows.push(finder(model));
    if (selected) rows.push(knowledge(model));
    host.replaceChildren(...rows);
    updateReading(host, context?.reading);
    window.fillWorkbenchIcons?.(host);
    if (hadFocus) {
      const matches = [...host.querySelectorAll('[data-cw-focus]')];
      const replacement = matches.find(node => node.dataset.cwFocus === focusKey)
        || matches.find(node => node.dataset.cwSelect === (selected?.id || previous?.selection))
        || host.querySelector('[data-cw-find]');
      replacement?.focus({preventScroll:true});
    }
    panels.set(host, {signature, selection:selected?.id});
  }
  window.VehicleCourseWorkbench = {render, updateReading};
})();
