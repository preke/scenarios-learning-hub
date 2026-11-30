(() => {
  const catalog = window.HubCurriculum;
  const courses = window.PolyUCourses;
  function selectedCourse() {
    const code=location.protocol==='file:' && history.state?.localCourse!==undefined
      ? history.state.localCourse : new URLSearchParams(location.search).get('course');
    return Object.hasOwn(courses,code)?code:'';
  }
  function withCourse(href,code) {
    const url=new URL(href,location.href);
    if(code)url.searchParams.set('course',code);
    else url.searchParams.delete('course');
    return url;
  }
  function rememberCourse(code) {
    if(location.protocol==='file:') {
      history.replaceState({...history.state,localCourse:code},'');
      return;
    }
    const url=withCourse(location.href,code);
    if(url.href!==location.href)history.replaceState(history.state,'',url);
  }
  const initialCourse=selectedCourse();
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function button(text, action) {
    const node = el('button',text);
    node.type = 'button';
    node.onclick = action;
    return node;
  }
  function referenceLink(label, href, className) {
    const link = el('a',label,className);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }
  function courseLink(code) {
    const course = courses[code];
    const link = referenceLink(window.polyuCourseLabel(code),course.synopsis,'cc-course-link');
    link.title = code + ' · Subject Synopsis';
    return link;
  }
  window.HubCourseLink = courseLink;
  function topicRow([code,topic]) {
    const course = courses[code];
    const url = new URL(course.topicSource || course.synopsis);
    const page = course.topics[topic];
    const search = 'search=' + encodeURIComponent('"' + topic + '"');
    url.hash = page ? page + '&' + search : search;
    const link = referenceLink(topic,url,'cc-topic-link');
    link.title = code + ' · ' + topic;
    const line = el('div',null,'cc-topic-name');
    line.append('Key Module · ',link);
    const row = el('div',null,'cc-topic');
    row.append(courseLink(code),line);
    return row;
  }
  window.HubTopicRow = topicRow;
  window.HubModuleTopicId = ([code,topic]) =>
    'module-topic-'+code+'-'+Object.keys(courses[code].topics).indexOf(topic);
  let sceneCourse=initialCourse;
  function topicRows(task,selected) {
    const rows = el('div',null,'cc-topics');
    if (!task?.uses.length) {
      rows.hidden = true;
      return rows;
    }
    const others = el('details');
    others.append(el('summary','本实验还用到的课程'));
    const prioritize = selected && task.uses.some(([code])=>code===selected);
    for (const use of task.uses) {
      (prioritize && use[0]!==selected ? others : rows).append(topicRow(use));
    }
    if (others.children.length>1) rows.append(others);
    return rows;
  }
  window.HubTopicRows = task=>{
    const rows=topicRows(task,sceneCourse);
    if (task) rows.dataset.moduleTopics=task.key;
    rows.dataset.course=sceneCourse;
    return rows;
  };
  function indexPage(host) {
    const grid = host.querySelector('.cc-grid');
    const cards = [...document.querySelectorAll('[data-scenario-card]')];
    const buttons = new Map();
    function select(code) {
      rememberCourse(code);
      for (const [id,b] of buttons) b.setAttribute('aria-pressed',String(id===code));
      let count = 0;
      for (const card of cards) {
        const tasks = catalog[card.dataset.scenarioCard];
        const matches = tasks.filter(t=>t.uses.some(([id])=>id===code));
        card.hidden = Boolean(code && !matches.length);
        if (!card.hidden) count++;
        const launch = card.querySelector('.launch');
        launch.href=withCourse(launch.dataset.base,code).href;
      }
      host.querySelector('output').textContent = code ? count+' 个相关场景' : Object.keys(courses).length+' 门课程 · '+count+' 个场景';
    }
    for (const card of cards) {
      const link=card.querySelector('.launch');
      link.dataset.base=link.getAttribute('href');
    }
    const all=host.querySelector('.cc-all');
    all.onclick=()=>select('');
    buttons.set('',all);
    for (const [code, course] of Object.entries(courses)) {
      const b=button(null,()=>select(code));
      b.setAttribute('aria-label',window.polyuCourseLabel(code));
      const name=el('span',null,'cc-name');
      const lastWord=course.title.lastIndexOf(' ')+1;
      name.append(course.title.slice(0,lastWord),el('span',course.title.slice(lastWord)+' ('+course.department+')','cc-name-end'));
      b.append(el('span',code,'cc-code'),name);
      buttons.set(code,b);
      grid.append(b);
    }
    select(initialCourse);
  }
  function scenePage(host) {
    const scene=host.dataset.curriculum, tasks=catalog[scene], vehicle=scene==='vehicle';
    const nav=document.querySelector(scene==='robot-arm'?'.journey-steps':'.steps');
    const intro=el('details',null,'cc-panel cc-intro');
    const summary=el('summary');
    intro.append(summary);
    intro.open=true;
    const choices=el('div',null,'cc-choices'), matches=el('div',null,'cc-tasks');
    intro.append(choices,matches);
    const home=host.dataset.hub && document.querySelector('.hub-home');
    const courseButtons=new Map();
    for(const code of new Set(tasks.flatMap(task=>task.uses.map(use=>use[0])))) {
      const item=button(window.polyuCourseLabel(code),()=>{
        sceneCourse=sceneCourse===code?'':code;
        rememberCourse(sceneCourse);
        show();
      });
      courseButtons.set(code,item);
      choices.append(item);
    }
    if (vehicle) document.querySelector('.lesson-head').after(intro);
    else host.append(intro);
    const panel=el('section',null,'cc-panel cc-current');
    function start(task,focus=true) {
      if (vehicle) {
        host.dispatchEvent(new CustomEvent('open-vehicle-task',{detail:task.key}));
      } else {
        nav?.querySelector('[data-stage="'+task.key+'"]')?.click();
        const target=document.querySelector(task.target);
        if (!target) return;
        if (focus) {
          if (!target.hasAttribute('tabindex')) target.tabIndex=-1;
          target.focus({preventScroll:true});
        }
        target.scrollIntoView({block:'start'});
      }
    }
    let active, workbench, moduleSlot;
    const marker='[data-module-topics]';
    const ownsTopics=node=>node.nodeType===1 && (node.matches(marker) || node.querySelector(marker));
    const inlineObserver=vehicle && new MutationObserver(records=>{
      if (records.some(record=>record.type==='attributes'
        ? record.attributeName==='data-module-topics' || ownsTopics(record.target)
        : [...record.addedNodes,...record.removedNodes].some(ownsTopics))) {
        showPanel();
      }
    });
    function showPanel() {
      panel.hidden=!active?.uses.length;
      if (panel.hidden) {
        panel.remove();
        return;
      }
      if (moduleSlot) {
        if (panel.parentElement===moduleSlot && panel.dataset.experiment===active.key) return;
        const rows=el('div',null,'cc-topics cc-module-topics');
        for (const use of active.uses) {
          const row=topicRow(use);
          row.id=window.HubModuleTopicId(use);
          rows.append(row);
        }
        panel.dataset.experiment=active.key;
        panel.replaceChildren(el('h3','本实验关联课程'),rows);
        moduleSlot.append(panel);
        return;
      }
      delete panel.dataset.experiment;
      if (workbench) {
        const inline=Array.from(workbench.querySelectorAll(marker)).filter(node=>
          node.dataset.moduleTopics===active.key && !node.closest('[hidden]'));
        if (inline.length) {
          panel.remove();
          for (const group of inline) {
            if (group.matches('.cc-topics') && group.dataset.course!==sceneCourse) {
              group.replaceWith(window.HubTopicRows(active));
            }
          }
          return;
        }
      }
      panel.replaceChildren(el('strong','课程与主题'),topicRows(active,sceneCourse));
      if (vehicle) host.append(panel);
      else document.querySelector(active.target)?.after(panel);
    }
    function show() {
      const available=tasks.filter(t=>!vehicle || !t.cars || t.cars.includes(host.dataset.car));
      const codes=new Set(available.flatMap(t=>t.uses.map(row=>row[0])));
      if(sceneCourse && !codes.has(sceneCourse) && (!vehicle||host.dataset.car)) {
        sceneCourse='';
        rememberCourse('');
      }
      summary.textContent='这个场景用到哪些课程？（'+codes.size+' 门）';
      for(const [code,item] of courseButtons) {
        item.hidden=!codes.has(code);
        item.setAttribute('aria-pressed',String(code===sceneCourse));
      }
      if(home)home.href=withCourse(host.dataset.hub,sceneCourse).href;
      const selection=[sceneCourse,host.dataset.car||''].join('/');
      if(matches.dataset.selection!==selection) {
        matches.dataset.selection=selection;
        matches.replaceChildren();
        if(sceneCourse) {
          const hits=available.filter(t=>t.uses.some(([c])=>c===sceneCourse));
          matches.append(el('strong','这门课用于'));
          for(const t of hits)matches.append(button(t.title+' →',()=>start(t)));
        }
      }
      const key=vehicle?host.dataset.task:nav?.querySelector('[aria-current="step"]')?.dataset.stage;
      active=available.find(task=>task.key===key);
      if (vehicle) {
        const area=key?.split('?')[0];
        moduleSlot=area==='parts'||area==='systems'?document.getElementById('module-curriculum'):
          area==='road'?document.getElementById('road-curriculum'):
          area==='project'?document.getElementById('project-curriculum'):null;
        const next=!moduleSlot&&area?document.getElementById(area):null;
        if (next!==workbench) {
          inlineObserver.disconnect();
          workbench=next;
          if (workbench) inlineObserver.observe(workbench,{subtree:true,childList:true,
            attributes:true,attributeFilter:['data-module-topics','hidden']});
        }
      }
      showPanel();
    }
    const selectedStage=()=>nav?.querySelector('[aria-current="step"]')?.dataset.stage;
    let lastStage=selectedStage();
    const useActivityQuery=!vehicle && scene!=='cubesat' && nav;
    const observer=new MutationObserver(()=>{
      if (useActivityQuery) {
        const stage=selectedStage();
        if (stage && stage!==lastStage) {
          lastStage=stage;
          const url=new URL(location.href);
          if (url.protocol!=='file:') url.searchParams.set('activity',stage);
          history.pushState({...history.state,hubActivity:stage},'',url);
        }
      }
      show();
    });
    window.addEventListener('popstate',()=>{
      const code=selectedCourse();
      if(code!==sceneCourse) {
        sceneCourse=code;
        show();
      }
    });
    if (vehicle) observer.observe(host,{attributes:true,attributeFilter:['data-task','data-car']});
    else if (nav) observer.observe(nav,{attributes:true,subtree:true,attributeFilter:['aria-current']});
    show();
    if (useActivityQuery) {
      function restoreActivity() {
        const requested=new URL(location.href).searchParams.get('activity');
        const key=location.protocol==='file:' ? history.state?.hubActivity || requested : requested || history.state?.hubActivity;
        const task=tasks.find(t=>t.key===key);
        if (!task) return;
        lastStage=task.key;
        if (selectedStage()!==task.key || document.querySelector(task.target)?.closest('[hidden]')) start(task,false);
      }
      restoreActivity();
      if (lastStage && history.state?.hubActivity!==lastStage) {
        history.replaceState({...history.state,hubActivity:lastStage},'');
      }
      window.addEventListener('popstate',restoreActivity);
    }
  }
  function init() {
    const filter=document.querySelector('.cc-filter'),host=document.querySelector('[data-curriculum]');
    if (filter) indexPage(filter);
    if (host) scenePage(host);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
