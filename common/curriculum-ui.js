(() => {
  const catalog = window.HubCurriculum;
  const courses = window.PolyUCourses;
  const marksDirectory = new URL('../assets/departments/',document.currentScript?.src || document.baseURI);
  const departments = {
    PM: 'Department of Physics and Materials',
    ME: 'Department of Mechanical Engineering',
    EEE: 'Department of Electrical and Electronic Engineering',
    ISE: 'Department of Industrial and Systems Engineering',
    AAE: 'Department of Aeronautical and Aviation Engineering',
    COMP: 'Department of Computing'
  };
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
  function subjectCard(code,onSelect) {
    const course = courses[code];
    const card = el('div',null,'cc-course-card');
    card.lang = 'en';
    const body = onSelect ? button(null,onSelect) : el('div');
    body.className = 'cc-subject-body';
    const heading = el('span',null,'cc-course-heading');
    if (Object.hasOwn(departments,course.department)) {
      const mark = el('img',null,'cc-department-mark');
      mark.src = window.HubDepartmentMarks?.[course.department] ||
        new URL(course.department.toLowerCase() + '.png',marksDirectory).href;
      mark.alt = departments[course.department];
      heading.append(mark);
    }
    heading.append(el('span',code,'cc-code'));
    body.append(heading,el('span',course.title,'cc-name'));
    const introduction = referenceLink('Subject introduction',course.syllabusPdf || course.synopsis,'cc-introduction-link');
    introduction.setAttribute('aria-label','Subject introduction for ' + code + ' (PDF, opens in a new tab)');
    card.append(body,introduction);
    return card;
  }
  window.HubSubjectCard = code=>subjectCard(code);
  window.HubModuleTopicId = ([code,topic]) =>
    'module-topic-'+code+'-'+Object.keys(courses[code].topics).indexOf(topic);
  function topicLink([code,topic]) {
    const course = courses[code];
    const url = new URL(course.syllabusPdf || course.synopsis);
    const page = course.topics[topic];
    const search = 'search=' + encodeURIComponent('"' + topic + '"');
    url.hash = page ? page + '&' + search : search;
    const link = referenceLink(topic,url,'cc-topic-link');
    link.title = code + ' · ' + topic;
    return link;
  }
  function subjectWithTopics(uses,withIds) {
    const card = subjectCard(uses[0][0]);
    card.classList.add('cc-topic');
    const list = el('ul',null,'cc-topic-list');
    for (const use of uses) {
      const item = el('li');
      if (withIds) item.id = window.HubModuleTopicId(use);
      item.append(topicLink(use));
      list.append(item);
    }
    const body = card.querySelector('.cc-subject-body');
    body.append(el('span',uses.length === 1 ? 'Topic' : 'Topics','cc-topic-label'),list);
    return card;
  }
  window.HubTopicRow = use=>subjectWithTopics([use]);
  function topicGrid(uses,withIds=false) {
    const bySubject = new Map();
    for (const use of uses) {
      if (!bySubject.has(use[0])) bySubject.set(use[0],[]);
      bySubject.get(use[0]).push(use);
    }
    const grid = el('div',null,'cc-topic-grid');
    for (const group of bySubject.values()) grid.append(subjectWithTopics(group,withIds));
    return grid;
  }
  let sceneCourse=initialCourse;
  function topicRows(task,selected) {
    const rows = el('div',null,'cc-topics');
    if (!task?.uses.length) {
      rows.hidden = true;
      return rows;
    }
    rows.lang = 'en';
    const matched = task.uses.filter(([code])=>code===selected);
    rows.append(topicGrid(matched.length ? matched : task.uses));
    if (matched.length && matched.length < task.uses.length) {
      const others = el('details');
      others.append(el('summary','Other subjects used in this activity'),
        topicGrid(task.uses.filter(([code])=>code!==selected)));
      rows.append(others);
    }
    return rows;
  }
  window.HubTopicRows = task=>{
    const rows=topicRows(task,sceneCourse);
    if (task) rows.dataset.moduleTopics=task.key;
    rows.dataset.course=sceneCourse;
    return rows;
  };
  function revealSubject(grid,card) {
    if (!card) return;
    const bounds = grid.getBoundingClientRect();
    const item = card.getBoundingClientRect();
    if (item.right > bounds.right) grid.scrollLeft += item.right - bounds.right;
    else if (item.left < bounds.left) grid.scrollLeft += item.left - bounds.left;
  }
  function indexPage(host) {
    const grid = host.querySelector('.cc-grid');
    const countLabel = host.querySelector('output');
    const cards = [...document.querySelectorAll('[data-scenario-card]')];
    const buttons = new Map();
    let openNote = null;

    function positionNote() {
      if (!openNote) return;
      const {card, panel, toggle} = openNote;
      const bounds = card.getBoundingClientRect();
      const viewport = document.documentElement;
      const margin = 12;
      const width = panel.offsetWidth, height = panel.offsetHeight;
      const center = bounds.left + bounds.width / 2;
      const left = Math.max(margin, Math.min(center - width / 2, viewport.clientWidth - width - margin));
      const above = !toggle.offsetHeight && bounds.top >= height + margin;
      let top = bounds.top - height;
      if (!above) {
        const anchor = toggle.offsetHeight ? toggle.getBoundingClientRect().bottom : bounds.top;
        top = Math.max(margin, Math.min(anchor + 6, viewport.clientHeight - height - margin));
      }
      // Keep an off-screen card's note with the card as the page scrolls.
      if (bounds.bottom <= 0 || bounds.top >= viewport.clientHeight) top = bounds.top;
      panel.style.left = (left - bounds.left - card.clientLeft) + 'px';
      panel.style.top = (top - bounds.top - card.clientTop) + 'px';
      panel.style.setProperty('--note-tip-x', (center - left) + 'px');
      panel.classList.toggle('cc-note-above',above);
    }

    function showNote(next) {
      if (next?.toggle.hidden) next = null;
      if (openNote === next) return;
      if (openNote) {
        openNote.panel.hidden = true;
        openNote.toggle.setAttribute('aria-expanded','false');
      }
      openNote = next;
      if (next) {
        next.panel.hidden = false;
        next.toggle.setAttribute('aria-expanded','true');
        positionNote();
      }
    }
    window.addEventListener('resize',positionNote);
    window.addEventListener('scroll',positionNote,{passive:true});

    const notes = cards.map(card => {
      const launch = card.querySelector('.launch');
      launch.dataset.base = launch.getAttribute('href');
      const panel = el('div',null,'cc-scenario-note');
      panel.id = 'subject-note-' + card.dataset.scenarioCard;
      panel.setAttribute('role','tooltip');
      panel.hidden = true;
      const toggle = button('Subject notes',() => showNote(openNote === note ? null : note));
      toggle.className = 'cc-note-toggle';
      toggle.setAttribute('aria-controls',panel.id);
      toggle.setAttribute('aria-expanded','false');
      card.append(toggle,panel);
      const note = {card, launch, panel, toggle};
      card.addEventListener('pointerenter',event => {
        if (event.pointerType !== 'touch') showNote(note);
      });
      card.addEventListener('pointerleave',event => {
        if (event.pointerType !== 'touch' && openNote === note && !launch.matches(':focus-visible')) showNote(null);
      });
      launch.addEventListener('focus',() => {
        if (launch.matches(':focus-visible')) showNote(note);
      });
      card.addEventListener('focusout',event => {
        if (openNote === note && !card.contains(event.relatedTarget)) showNote(null);
      });
      return note;
    });
    document.addEventListener('keydown',event => {
      if (event.key === 'Escape') showNote(null);
    });
    document.addEventListener('pointerdown',event => {
      if (openNote && !openNote.card.contains(event.target)) showNote(null);
    });

    function select(code) {
      showNote(null);
      rememberCourse(code);
      for (const [id,b] of buttons) b.setAttribute('aria-pressed',String(id===code));
      let count = 0;
      for (const {card, launch, panel, toggle} of notes) {
        const scene = card.dataset.scenarioCard;
        card.hidden = Boolean(code && !catalog[scene].some(task=>task.uses.some(([id])=>id===code)));
        if (!card.hidden) count++;
        launch.href=withCourse(launch.dataset.base,code).href;
        const note = courses[code]?.scenarioNotes?.[scene];
        toggle.hidden = !note || card.hidden;
        panel.replaceChildren();
        if (toggle.hidden) {
          launch.removeAttribute('aria-describedby');
          continue;
        }
        const title = card.querySelector('h2').textContent;
        const [concept, activity] = note;
        for (const [lead, name, detail] of [
          ['In ', code, `, you will learn ${concept}.`],
          ['You will apply this in ', title, ` by ${activity}.`]
        ]) {
          const line = el('p');
          line.append(lead, el('b',name), ...detail.split('**').map((part, index) => index % 2 ? el('strong',part) : part));
          panel.append(line);
        }
        launch.setAttribute('aria-describedby',panel.id);
        toggle.setAttribute('aria-label','Subject notes for ' + code + ' in ' + title);
      }
      const scenarioCount = count + (count === 1 ? ' scenario' : ' scenarios');
      countLabel.textContent = code
        ? scenarioCount + ' for ' + code
        : Object.keys(courses).length + ' subjects · ' + scenarioCount;
    }
    const all=host.querySelector('.cc-all');
    all.onclick=()=>select('');
    buttons.set('',all);
    for (const code of Object.keys(courses)) {
      const card = subjectCard(code,()=>select(code));
      buttons.set(code,card.querySelector('button'));
      grid.append(card);
    }
    const linkedCourse = new URLSearchParams(location.search).get('course');
    select(Object.hasOwn(courses,linkedCourse) ? linkedCourse : '');
    if (linkedCourse) revealSubject(grid,buttons.get(linkedCourse));
  }
  function scenePage(host) {
    const scene=host.dataset.curriculum, tasks=catalog[scene], vehicle=scene==='vehicle';
    const nav=document.querySelector(scene==='robot-arm'?'.journey-steps':'.steps');
    const intro=el('details',null,'cc-panel cc-intro');
    intro.lang='en';
    const summary=el('summary');
    intro.append(summary);
    intro.open=true;
    const choices=el('div',null,'cc-grid cc-choices'), matches=el('div',null,'cc-tasks');
    intro.append(choices,matches);
    const home=host.dataset.hub && document.querySelector('.hub-home');
    const courseButtons=new Map();
    for(const code of new Set(tasks.flatMap(task=>task.uses.map(use=>use[0])))) {
      const card=subjectCard(code,()=>{
        sceneCourse=sceneCourse===code?'':code;
        rememberCourse(sceneCourse);
        show();
      });
      courseButtons.set(code,card);
      choices.append(card);
    }
    if (vehicle) document.querySelector('.lesson-head').after(intro);
    else host.append(intro);
    const panel=el('section',null,'cc-panel cc-current');
    panel.lang='en';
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
        const rows=topicGrid(active.uses,true);
        panel.dataset.experiment=active.key;
        panel.replaceChildren(el('h3','Related subjects and topics'),rows);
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
      panel.replaceChildren(el('h3','Related subjects and topics'),topicRows(active,sceneCourse));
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
      summary.textContent='Related subjects in this scenario ('+codes.size+')';
      for(const [code,card] of courseButtons) {
        card.hidden=!codes.has(code);
        card.querySelector('button').setAttribute('aria-pressed',String(code===sceneCourse));
      }
      if(home)home.href=withCourse(host.dataset.hub,sceneCourse).href;
      const selection=[sceneCourse,host.dataset.car||''].join('/');
      if(matches.dataset.selection!==selection) {
        matches.dataset.selection=selection;
        matches.replaceChildren();
        if(sceneCourse) {
          revealSubject(choices,courseButtons.get(sceneCourse));
          const hits=available.filter(t=>t.uses.some(([c])=>c===sceneCourse));
          matches.append(el('strong','Activities using this subject'));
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
