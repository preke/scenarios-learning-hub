(() => {
  'use strict';
  const typeNames = {bev:'纯电', hev:'混动', ice:'燃油'};
  const partIcons = {body:'cube', frame:'layers', drive:'bolt', energy:'power', transmission:'route', wheels:'adcs', control:'computer'};
  const esc = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const icon = name => '<i aria-hidden="true" data-icon="'+esc(name)+'"></i>';
  const store = () => window.MotorBuildState;
  const disclosures = new WeakMap();
  let page = null;

  function names(vm,ids) {
    return ids.map(id=>vm.modules.find(m=>m.id===id)?.name).filter(Boolean);
  }
  function related(vm,course) {
    return vm.modules.filter(m=>m.stack.some(point=>point.course===course));
  }
  function activePart(vm) {
    return vm.modules.find(m=>m.id===vm.selected) || vm.modules[0];
  }
  function selectedCourse(part) {
    return part.stack.find(p=>p.id===page.activePoint && page.expanded.has(part.id+'/'+p.id));
  }
  function studioRoute(route,part,course) {
    const [base,query] = route.split('?');
    const params = new URLSearchParams(query);
    params.set('fromBuild',part);
    if (course) params.set('fromCourse',course);
    return '#'+base+'?'+params;
  }
  function updateUrl(vm) {
    const part = activePart(vm);
    const params = new URLSearchParams({part:part.id});
    const selected = selectedCourse(part);
    if (selected) params.set('course',selected.id);
    const hash = '#build?'+params;
    if (location.hash!==hash) window.history.replaceState(null,'',hash);
  }
  function restoreControl(host,marker) {
    if (!marker) return;
    const controls=host.querySelectorAll('button[data-b-focus],a[data-b-focus]');
    Array.from(controls).find(el=>el.dataset.bFocus===marker)?.focus({preventScroll:true});
  }
  function skeleton(host) {
    host.innerHTML = '<div class="bs-studio"><header class="bs-title"><div><h1>从零设计并制造一辆车</h1>'+
      '<p>将总成从托盘拖入爆炸图，编排工况检验设计，再把这辆车送去试制与验收。</p></div>'+
      '<a class="bs-trial-jump" href="#experiment">'+icon('activity')+'编排试验'+icon('down')+'</a></header>'+
      '<div class="bs-layout"><section class="bs-stage" aria-labelledby="bs-stage-title"><header class="bs-stage-head">'+
      '<h2 id="bs-stage-title">'+icon('cube')+'整车装配台</h2><div class="bs-stage-tools">'+
      '<button type="button" class="bs-atlas-trigger" data-b-atlas aria-haspopup="dialog" aria-controls="bs-atlas-dialog">'+icon('layers')+'整车爆炸图</button>'+
      '<div class="bs-power" role="group" aria-label="动力构型" data-b-types></div></div></header>'+
      '<div class="bs-model-area"><div class="bs-canvas" id="bs-vehicle-model" data-build-view></div>'+
      '<div class="bs-view-presets" role="group" aria-label="模型视图">'+
      '<button type="button" data-b-fold="100" aria-controls="bs-vehicle-model" title="展开整车的各个总成">'+icon('layers')+'拆开</button>'+
      '<button type="button" data-b-fold="0" aria-controls="bs-vehicle-model" title="查看各总成合在一起的整车">'+icon('cube')+'合成整车</button></div></div>'+
      '<div class="bs-spread"><label for="bs-spread">展开程度</label>'+
      '<input type="range" min="0" max="100" id="bs-spread" aria-controls="bs-vehicle-model" data-build-spread>'+
      '<output for="bs-spread" aria-live="off"></output></div>'+
      '<div class="bs-tray"><div class="bs-tray-head"><h3>总成托盘</h3><span data-b-count></span></div>'+
      '<div class="bs-tray-items" data-b-tray role="group" aria-label="选择总成，或拖入图中安装"></div></div>'+
      '<section class="bs-estimates"><div class="bs-tray-head"><h3>装配与性能预测</h3><span>性能按七个总成装齐估算</span></div><dl data-b-metrics></dl></section>'+
      '</section><aside class="bs-side" aria-label="所选总成与关联课程"><section class="bs-operation" data-b-part></section>'+
      '<section class="bs-curriculum" data-b-courses></section></aside></div>'+
      '<section id="vehicle-experiment" aria-label="车辆工况试验" tabindex="-1"></section>'+
      '<details class="bs-notebook"><summary id="bs-notebook-title">'+icon('book')+'我的学习栈 <span data-b-saved-count></span>'+icon('down')+'</summary><div data-b-notebook></div></details>'+
      '<section class="bs-transfer" aria-label="冻结样车配置" data-b-transfer></section>'+
      '<dialog id="bs-atlas-dialog" class="bs-atlas-dialog" aria-labelledby="bs-atlas-title"><header>'+
      '<h2 id="bs-atlas-title">整车爆炸图</h2><button type="button" data-b-atlas-return autofocus>'+icon('back')+'返回装配台</button>'+
      '</header><p class="bs-atlas-status" role="alert" hidden></p><div class="bs-atlas-mount"></div></dialog></div>';
  }

  function bindAtlas(host) {
    const trigger=host.querySelector('[data-b-atlas]');
    const dialog=host.querySelector('#bs-atlas-dialog');
    const mount=dialog.querySelector('.bs-atlas-mount');
    const status=dialog.querySelector('.bs-atlas-status');
    let viewer=null;
    dialog.querySelector('[data-b-atlas-return]').addEventListener('click',()=>dialog.close());
    trigger.addEventListener('click',()=>{
      if (dialog.open) return;
      const type=store().view(page.state).type;
      dialog.showModal();
      status.hidden=true;
      try {
        if (!viewer) {
          viewer=window.MotorPowertrainAtlas.mount(mount,{type,onClose:()=>dialog.close()});
        } else {
          viewer.setType(type);
        }
      } catch (error) {
        viewer?.dispose();
        viewer=null;
        status.hidden=false;
        status.textContent='模型未能显示。返回装配台后，可重新打开爆炸图。';
        console.warn('整车爆炸图加载失败',error);
      }
    });
    dialog.addEventListener('close',()=>{
      if (dialog.open) return;
      if (host.isConnected && page?.host.contains(host)) trigger.focus({preventScroll:true});
    });
    return ()=>{
      if (dialog.open) dialog.close();
      viewer?.dispose();
    };
  }
  function typeOptions(vm) {
    return Object.entries(typeNames).map(([key,label])=>'<button type="button" data-build-type="'+key+'" data-b-focus="type-'+key+'" aria-pressed="'+(key===vm.type)+'">'+label+'</button>').join('');
  }
  function tray(vm) {
    return vm.modules.map(m=>'<button type="button" draggable="true" class="bs-tray-part" data-build-part="'+esc(m.id)+
      '" data-b-focus="tray-'+esc(m.id)+'" aria-pressed="'+(m.id===vm.selected)+'" data-installed="'+m.installed+
      '" aria-label="'+esc(m.name+(m.installed?'，已装入':'，未装入'))+'">'+icon(partIcons[m.id])+
      '<span>'+esc(m.name)+'</span>'+(m.installed?'<small aria-hidden="true">'+icon('check')+'</small>':'')+'</button>').join('');
  }
  function metrics(vm) {
    return vm.stats.map(s=>'<div><dt>'+esc(s.label)+'</dt><dd>'+esc(s.value)+' <small>'+esc(s.unit)+'</small></dd></div>').join('');
  }
  function partLinks(vm,ids) {
    return ids.map(id=>vm.modules.find(m=>m.id===id)).filter(Boolean).map(m=>
      '<button data-build-related="'+esc(m.id)+'" type="button" class="bs-inline">'+esc(m.name)+'</button>').join('、');
  }
  function variant(part) {
    const v=part.variant;
    if (!v || v.key==='type') return '';
    return '<fieldset class="bs-options"><legend>'+esc(v.label)+'</legend><div>'+v.options.map(opt=>
      '<button type="button" data-build-choice="'+esc(v.key)+'" data-value="'+esc(opt.value)+'" data-b-focus="choice-'+esc(v.key+'-'+opt.value)+
      '" aria-pressed="'+(String(v.value)===String(opt.value))+'" title="'+esc(opt.detail)+'">'+esc(opt.label)+'</button>').join('')+
      '</div></fieldset>';
  }
  function operation(vm,part) {
    const blockers=part.installed?part.removalBlockers:part.blockedBy;
    const blocked=blockers.length>0;
    const next=vm.modules.find(m=>!m.installed && !m.blockedBy.length);
    const msg=page.feedback && page.feedback.part===part.id ? page.feedback : null;
    return '<header class="bs-component-head"><span class="bs-component-icon">'+icon(partIcons[part.id])+'</span><div><span class="bs-muted">当前总成</span>'+
      '<h2 id="bs-part-title">'+esc(part.name)+'</h2></div><span class="bs-status" data-installed="'+part.installed+'">'+
      (part.installed?'已装入':'未装入')+'</span></header><p class="bs-summary">'+esc(part.summary)+'</p>'+variant(part)+
      '<p class="bs-spec">'+esc(part.spec)+' <span>· '+esc(part.mass)+' kg</span></p>'+
      (blocked?'<p class="bs-dependency">'+(part.installed?'拆回前先移除':'安装前先装入')+' '+partLinks(vm,blockers)+'。</p>':'')+
      '<div class="bs-actions"><button type="button" class="'+(part.installed?'bs-secondary':'bs-primary')+'" data-build-toggle="'+esc(part.id)+
      '" data-b-focus="toggle"'+(blocked?' disabled':'')+'>'+icon(part.installed?'minus':'plus')+(part.installed?'从样车拆回':'装入样车')+'</button>'+
      (part.installed && next?'<button type="button" class="bs-next" data-build-related="'+esc(next.id)+'">接着装'+esc(next.name)+'</button>':'')+'</div>'+
      '<div class="bs-message" data-build-feedback role="status" data-ok="'+(msg?.ok!==false)+'">'+esc(msg?.message || '')+'</div>';
  }

  function pointCard(vm,part,point) {
    const open=page.expanded.has(part.id+'/'+point.id);
    const partRefs=related(vm,point.course).filter(m=>m.id!==part.id);
    const key=esc(point.id);
    return '<article class="bs-point" data-open="'+open+'"><div class="bs-point-head"><button data-build-course="'+key+
      '" id="bs-point-'+key+'" data-b-focus="point-'+key+'" type="button" aria-expanded="'+open+'" aria-controls="bs-note-'+key+'"><span>'+
      '<strong>'+esc(point.courseName)+' <em>'+esc(point.purpose)+'</em></strong><small>'+esc(point.concept)+'</small></span>'+icon('down')+'</button>'+
      '<button type="button" class="bs-pin" data-build-pin="'+key+'" data-b-focus="pin-'+key+'" aria-pressed="'+point.pinned+'" title="'+
      esc((point.pinned?'移出学习栈':'加入学习栈')+' · '+point.concept)+'" aria-label="'+esc((point.pinned?'移出学习栈':'加入学习栈')+' · '+point.concept)+'">'+
      icon(point.pinned?'check':'plus')+'</button></div>'+
      '<div class="bs-note" id="bs-note-'+key+'" aria-labelledby="bs-point-'+key+'"'+(open?'':' hidden')+'>'+
      '<strong>'+esc(point.question)+'</strong><p>'+esc(point.explanation)+'</p>'+
      '<p class="bs-task">'+esc(point.action)+'</p><a class="bs-lesson" data-build-lesson="'+key+'" href="'+esc(studioRoute(point.route,part.id,point.id))+'">'+
      icon('book')+'打开对应任务</a>'+
      (partRefs.length?'<div class="bs-related"><small>这门课也用于</small>'+partRefs.map(m=>'<button type="button" data-build-related="'+esc(m.id)+
        '" data-b-course-id="'+esc(point.course)+'">'+esc(m.name)+'</button>').join('')+'</div>':'')+'</div></article>';
  }
  function courseStack(vm,part) {
    return '<header class="bs-tray-head"><h3>'+icon('layers')+'部件课程栈</h3><span>'+part.stack.length+' 个知识点</span></header>'+
      '<div class="bs-cards">'+part.stack.map(point=>pointCard(vm,part,point)).join('')+'</div>';
  }
  function notebook(vm) {
    return !vm.pinned.length?
      '<p class="bs-save-help">用课程卡片上的「＋」收集知识点，组装下一件时可以继续叠加。</p>':
      '<div class="bs-saved">'+vm.pinned.map(point=>'<article><span>'+esc(point.courseName)+'</span><strong>'+esc(point.concept)+'</strong>'+
        '<div>'+point.parts.map(id=>{
          const match=vm.modules.find(m=>m.id===id);
          const current=match?.stack.some(unit=>unit.id===point.id);
          return '<span class="bs-saved-source">'+(current?'<button type="button" data-build-related="'+esc(id)+'" data-b-point="'+esc(point.id)+'" data-b-course-id="'+esc(point.course)+'">'+
            esc(match.name)+'</button>':'<small>'+esc(match?.name)+' · 其他构型</small>')+
            '<button type="button" class="bs-unpin" data-b-unpin="'+esc(point.id)+'" data-b-source="'+esc(id)+'" aria-label="移除'+esc(match?.name)+'的'+esc(point.concept)+'">'+icon('close')+'</button></span>';
        }).join('')+'</div></article>').join('')+'</div>';
  }
  function transfer(vm,part) {
    const confirmed=page.confirmApply && vm.apply.needsConfirmation;
    const selected=selectedCourse(part);
    const route=studioRoute('project?step=manufacture',part.id,selected?.id);
    return '<div><h2>'+icon('nodes')+'冻结样车配置</h2><p>'+esc(vm.apply.message)+'</p>'+
      '<div class="bs-handoff-links"><a data-b-req href="'+esc(studioRoute('project?step=requirements',part.id,selected?.id))+'">查看整车指标</a>'+
      (!page.handed || !vm.ready?'<a href="'+esc(route)+'">查看试制与验收</a>':'')+'</div></div>'+
      '<div class="bs-handoff-actions">'+(confirmed?'<button type="button" class="bs-secondary" data-b-cancel>保留原方案</button>'+
      '<button type="button" class="bs-primary" data-build-confirm>确认更新并重新验证</button>':
      '<button type="button" class="bs-primary" data-build-apply data-b-focus="handover"'+(!vm.apply.enabled?' disabled':'')+'>冻结当前配置</button>')+
      (page.handed && vm.ready?'<a class="bs-handoff-link" data-build-next href="'+esc(route)+'">进入零件试制</a>':'')+
      '</div><p class="bs-handoff-feedback" role="status">'+esc(page.handoffText)+'</p>';
  }
  function markers(vm) {
    return {type:vm.type,selected:vm.selected,installed:vm.installed,spread:vm.spread,frame:vm.frame,ratio:vm.ratio,energy:vm.energy};
  }
  function spreadValue(spread) {
    page.visibleSpread=spread;
    const percent=Math.round(spread*100);
    const {range,output,presets}=page.spreadControls;
    range.value=String(percent);
    const label=percent+'%';
    if (output.textContent!==label) output.textContent=label;
    range.setAttribute('aria-valuetext',spread===0?'整车已合成，展开程度 0%':spread===1?'整车已拆开，展开程度 100%':label);
    for (const button of presets) {
      const pressed=Number(button.dataset.bFold)/100===(page.motion?.target ?? spread);
      button.setAttribute('aria-pressed',String(pressed));
    }
  }
  function notify() {
    window.dispatchEvent(new CustomEvent('motor-tutor-context'));
  }
  function paint(writeUrl=false,focus='',announce=true) {
    const vm=store().view(page.state), p=activePart(vm);
    const host=page.host;
    host.querySelector('[data-b-types]').innerHTML=typeOptions(vm);
    host.querySelector('[data-b-tray]').innerHTML=tray(vm);
    host.querySelector('[data-b-count]').textContent='已装入 '+vm.installed.length+' / '+vm.modules.length;
    host.querySelector('[data-b-metrics]').innerHTML=metrics(vm);
    host.querySelector('[data-b-part]').innerHTML=operation(vm,p);
    host.querySelector('[data-b-courses]').innerHTML=courseStack(vm,p);
    host.querySelector('[data-b-notebook]').innerHTML=notebook(vm);
    host.querySelector('[data-b-saved-count]').textContent=vm.pinned.length+' 个知识点';
    host.querySelector('[data-b-transfer]').innerHTML=transfer(vm,p);
    const spread=page.motion?page.visibleSpread:vm.spread;
    spreadValue(spread);
    page.viewer.update({...markers(vm),spread});
    window.fillWorkbenchIcons?.(host);
    if (writeUrl) updateUrl(vm);
    restoreControl(host,focus);
    if (announce) notify();
  }
  function openPoint(part,course,pointId) {
    if (!course) {page.activePoint=null;return;}
    const point=part.stack.find(p=>p.course===course && p.id===pointId) || part.stack.find(p=>p.course===course || p.id===course);
    if (point) {page.expanded.add(part.id+'/'+point.id);page.activePoint=point.id;}
    else page.activePoint=null;
  }
  function selectPart(id,course='',point='',focus='') {
    if (!page) return;
    store().select(page.state,id);
    const part=activePart(store().view(page.state));
    openPoint(part,course,point);
    if (!course) page.activePoint=part.stack.find(p=>page.expanded.has(part.id+'/'+p.id))?.id || null;
    page.feedback=null;
    page.commit();
    paint(true,focus);
  }
  function focusPart(id,{scroll=false,useId=''}={}) {
    if (!page) return;
    const vm=store().view(page.state);
    const part=vm.modules.find(m=>m.id===id);
    if (!part) return;
    if (id!==vm.selected || (useId && selectedCourse(part)?.id!==useId)) {
      store().select(page.state,id);
      openPoint(part,useId);
      page.feedback=null;
      page.commit();
      paint(false,'',false);
    }
    if (scroll) page.host.querySelector('.bs-operation').scrollIntoView({block:'center'});
  }
  function changed(kind) {
    window.dispatchEvent(new CustomEvent('motor-builder-updated',{detail:{kind}}));
  }
  function apply(confirmed) {
    const result=store().apply(page.state,{confirm:confirmed});
    page.confirmApply=Boolean(result.needsConfirmation);
    page.handed=Boolean(result.ok);
    page.handoffText=result.message || '';
    page.commit();
    paint(false,page.confirmApply?'':'handover');
    if (page.confirmApply) page.host.querySelector('[data-build-confirm]')?.focus({preventScroll:true});
    else if (page.handed) page.host.querySelector('[data-build-next]')?.focus({preventScroll:true});
    if (result.ok) changed('handoff');
  }
  function editDraft(result,partId,focus,kind='configuration') {
    page.confirmApply=false;page.handed=false;page.handoffText='';
    page.feedback={part:partId,ok:result?.ok!==false,message:result?.message || ''};
    const current=activePart(store().view(page.state));
    const pointRemoved=Boolean(page.activePoint && !current.stack.some(point=>point.id===page.activePoint));
    if (pointRemoved) page.activePoint=current.stack.find(point=>page.expanded.has(current.id+'/'+point.id))?.id || null;
    page.commit();
    paint(pointRemoved,focus);
    if (result?.ok!==false) changed(kind);
  }
  function togglePart(id,focus='toggle') {
    const outcome=store().toggle(page.state,id);
    editDraft(outcome,id,focus,'assembly');
  }
  function onClick(e) {
    const b=e.target.closest('button');
    if (!b || b.disabled || !page.host.contains(b) || b.closest('#vehicle-experiment')) return;
    const d=b.dataset, vm=store().view(page.state), part=activePart(vm);
    if (('buildType' in d || 'buildChoice' in d) && b.getAttribute('aria-pressed')==='true') return;
    if ('buildPart' in d) selectPart(d.buildPart,'','',d.bFocus);
    else if ('buildRelated' in d) selectPart(d.buildRelated,d.bCourseId,d.bPoint,'tray-'+d.buildRelated);
    else if ('buildType' in d) editDraft(store().choose(page.state,'type',d.buildType),part.id,d.bFocus);
    else if ('buildChoice' in d) editDraft(store().choose(page.state,d.buildChoice,d.value),part.id,d.bFocus);
    else if ('buildToggle' in d) togglePart(d.buildToggle);
    else if ('buildCourse' in d) {
      const key=part.id+'/'+d.buildCourse;
      if (page.expanded.has(key)) {
        page.expanded.delete(key);
        page.activePoint=part.stack.find(p=>page.expanded.has(part.id+'/'+p.id))?.id || null;
      } else {page.expanded.add(key);page.activePoint=d.buildCourse;}
      paint(true,d.bFocus);
    } else if ('buildPin' in d) {
      store().toggleCourse(page.state,part.id,d.buildPin);
      page.commit();
      paint(false,d.bFocus);
    } else if ('bUnpin' in d) {
      store().toggleCourse(page.state,d.bSource,d.bUnpin);
      page.commit();
      paint(false);
      page.host.querySelector('#bs-notebook-title')?.focus({preventScroll:true});
    } else if ('bFold' in d) animateSpread(Number(d.bFold)/100);
    else if ('buildApply' in d || 'buildConfirm' in d) apply('buildConfirm' in d);
    else if ('bCancel' in d) {page.confirmApply=false;page.handoffText='';paint(false,'handover');}
  }
  function stopSpread() {
    if (!page?.motion) return;
    window.cancelAnimationFrame(page.motion.request);
    page.motion=null;
  }
  function displaySpread(value) {
    spreadValue(value);
    page.viewer.setSpread(value);
  }
  function moveSpread(value,finish) {
    stopSpread();
    store().setSpread(page.state,value);
    displaySpread(value);
    if (finish) {page.commit();notify();}
  }
  function animateSpread(target) {
    if (page.motion?.target===target) return;
    const start=page.visibleSpread;
    stopSpread();
    store().setSpread(page.state,target);
    page.commit();
    if (start===target || !window.requestAnimationFrame || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      displaySpread(target);notify();return;
    }
    const motion={target,request:0};
    page.motion=motion;
    spreadValue(start);
    let began;
    const duration=240+Math.abs(target-start)*440;
    function advance(timestamp) {
      if (page?.motion!==motion) return;
      began??=timestamp;
      const t=Math.min(1,(timestamp-began)/duration);
      if (t===1) {
        page.motion=null;displaySpread(target);notify();return;
      }
      const eased=t*t*(3-2*t);
      displaySpread(start+(target-start)*eased);
      motion.request=window.requestAnimationFrame(advance);
    }
    motion.request=window.requestAnimationFrame(advance);
  }
  function bind(host) {
    page.releaseAtlas=bindAtlas(host);
    const range=host.querySelector('[data-build-spread]');
    page.spreadControls={range,output:host.querySelector('.bs-spread output'),presets:host.querySelectorAll('[data-b-fold]')};
    range.addEventListener('pointerdown',()=>{if(page.motion)moveSpread(page.visibleSpread,true);});
    host.addEventListener('click',onClick);
    host.addEventListener('input',e=>{if(e.target.matches('[data-build-spread]'))moveSpread(Number(e.target.value)/100,false);});
    host.addEventListener('change',e=>{if(e.target.matches('[data-build-spread]'))moveSpread(Number(e.target.value)/100,true);});
    const shelf=host.querySelector('[data-b-tray]'),view=host.querySelector('[data-build-view]');
    let nativeDrag=null;
    function installFromTray(id) {
      if (!page?.host.contains(view)) return;
      selectPart(id);
      if (!store().view(page.state).installed.includes(id)) togglePart(id);
    }
    function highlight(source,slot) {
      source.classList.add('bs-dragging');
      view.classList.toggle('bs-drop',Boolean(slot));
    }
    function clearDrag() {
      view.classList.remove('bs-drop');
      shelf.querySelector('.bs-dragging')?.classList.remove('bs-dragging');
    }
    page.releaseDrag=window.MotorPointerDrag.bind(host.querySelector('.bs-stage'),{
      source:target=>target.closest?.('[data-build-part]'),
      hit(x,y,target) {
        if (view.contains(target)) return view;
        if (typeof host.ownerDocument.elementFromPoint==='function') return null;
        const rect=view.getBoundingClientRect();
        return x>=rect.left && x<rect.right && y>=rect.top && y<rect.bottom?view:null;
      },
      highlight,
      drop:source=>installFromTray(source.dataset.buildPart),
      clear:clearDrag
    });
    shelf.addEventListener('dragstart',e=>{
      const source=e.target.closest('[data-build-part]');
      if (!source || !e.dataTransfer) return;
      nativeDrag=source.dataset.buildPart;
      source.classList.add('bs-dragging');
      e.dataTransfer.setData('text/plain',nativeDrag);
      e.dataTransfer.effectAllowed='copy';
    });
    shelf.addEventListener('dragend',()=>{nativeDrag=null;clearDrag();});
    view.addEventListener('dragover',e=>{if(nativeDrag){e.preventDefault();view.classList.add('bs-drop');}});
    view.addEventListener('dragleave',e=>{if(!view.contains(e.relatedTarget)) view.classList.remove('bs-drop');});
    view.addEventListener('drop',e=>{
      if (!nativeDrag) return;
      e.preventDefault();
      const id=nativeDrag;
      nativeDrag=null;clearDrag();
      installFromTray(id);
    });
  }
  function render(host,state,commit,options={}) {
    if (!page || page.host!==host) {
      if (page) leave();
      skeleton(host);
      if (!disclosures.has(state)) disclosures.set(state,new Set());
      page={host,state,commit,expanded:disclosures.get(state),activePoint:null,feedback:null,confirmApply:false,handed:false,handoffText:''};
      bind(host.querySelector('.bs-studio'));
      page.viewer=window.MotorBuildView.mount(host.querySelector('[data-build-view]'),{onSelect:id=>selectPart(id)});
    }
    page.state=state;page.commit=commit;
    if (options.part) store().select(state,options.part);
    if (options.course) openPoint(activePart(store().view(state)),options.course);
    paint(false,'',false);
  }
  function leave() {
    if (!page) return;
    stopSpread();
    page.releaseAtlas();
    page.releaseDrag();
    page.viewer?.dispose();
    page=null;
  }
  function context() {
    if (!page) return {};
    const vm=store().view(page.state), part=activePart(vm), active=selectedCourse(part);
    const cards=part.stack.map(p=>({id:p.id,course:p.courseName,courseId:p.course,concept:p.concept,
      purpose:p.purpose,explanation:p.explanation,action:p.action,relatedParts:related(vm,p.course).map(m=>m.name)}));
    const variant=part.variant?.options.find(v=>String(v.value)===String(part.variant.value))?.label || '';
    const blockers=part.installed?part.removalBlockers:part.blockedBy;
    const nextAction=blockers.length?(part.installed?'拆回前先移除':'先装入')+' '+names(vm,blockers).join('、'):part.installed?'可查看部件课程，或从样车拆回':'可装入样车';
    return {part:part.id,partName:part.name,type:vm.type,installed:part.installed,installedCount:vm.installed.length,partCount:vm.modules.length,
      variant,metrics:vm.stats.map(s=>({label:s.label,value:String(s.value)+' '+s.unit})),stack:cards,
      activeCourse:active?.courseName || '',course:active?.courseName || '',concept:active?.concept || '',nextAction,action:nextAction,
      nextPart:vm.modules.find(m=>!m.installed && !m.blockedBy.length)?.name || '',
      blockedBy:names(vm,part.blockedBy),removalBlockers:names(vm,part.removalBlockers),
      expanded:cards.filter(p=>page.expanded.has(part.id+'/'+p.id)),pinned:vm.pinned.map(p=>({part:names(vm,p.parts).join('、'),course:p.courseName,concept:p.concept}))};
  }
  window.MotorBuildStudio={render,context,leave,focusPart};
})();
