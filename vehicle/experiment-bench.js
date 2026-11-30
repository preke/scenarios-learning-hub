/* Students assemble and run their own vehicle test sequence. */
(() => {
  'use strict';
  let page;
  const engine = () => window.MotorExperiment;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, letter => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[letter]));
  const glyphs = {load:'layers',slope:'route',power:'power',drive:'bolt',calibrate:'adcs',read:'activity'};
  function icon(name) {
    if(name==='play' || name==='pause') {
      const path=name==='play'?'M5 3l14 9-14 9z':'M5 3h5v18H5zM14 3h5v18h-5z';
      return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="'+path+'"/></svg>';
    }
    return '<i aria-hidden="true" data-icon="'+esc(name)+'"></i>';
  }
  const closest = (selector,root=page.host) => root.querySelector(selector);
  const model = () => engine().view(page.state);
  const activeRun = vm => vm.runs.find(r=>String(r.id)===String(page.runId)) || vm.runs[0];
  const catalogOf = (vm,id) => vm.catalog.find(c=>c.id===id);
  const selected = vm => vm.sequence.find(n=>String(n.uid)===String(page.uid));
  const marker = (action,id='') => 'data-xp-'+action+'="'+esc(id)+'"';
  const partNames = {body:'车身覆盖件',frame:'承载车架',drive:'动力总成',energy:'储能总成',transmission:'传动总成',wheels:'轮端与悬架',control:'电控与线束'};
  const vehicleTitle = car => car?.label || '当前样车方案';


  function number(n) {
    return typeof n==='number' && Number.isFinite(n)?n.toLocaleString('zh-CN',{maximumFractionDigits:4}):String(n ?? '—');
  }
  function shortParams(c,node) {
    return c.fields.map(f=>f.label+' '+number(node.params[f.key])+' '+f.unit).join(' · ');
  }
  function skeleton(host) {
    host.innerHTML='<section class="xp-bench" aria-labelledby="xp-title">'+
      '<header class="xp-heading"><div><h2 id="xp-title">'+icon('activity')+'模块组合试验台</h2>'+
      '<p>拖入动作并调节工况，运行后在试验道路上回放样车表现。</p></div>'+
      '<button type="button" class="xp-run" data-xp-run>'+icon('play')+'运行试验</button></header>'+
      '<div class="xp-source"><span data-xp-source></span><details><summary>模型与工况假设</summary><p data-xp-assumptions></p></details></div><div class="xp-columns">'+
      '<section class="xp-library" aria-label="试验模块库"><h3>模块库</h3><div data-xp-palette></div></section>'+
      '<section class="xp-program" aria-label="可执行的试验序列"><div class="xp-section-head"><h3>试验序列</h3><small data-xp-count></small></div>'+
      '<div class="xp-sequence" data-xp-sequence></div><div class="xp-tools"><button type="button" data-xp-example>载入示例</button>'+
      '<button type="button" data-xp-clear>清空序列</button></div></section>'+
      '<section class="xp-inspector" aria-label="当前模块参数和知识" data-xp-inspector></section></div>'+
      '<div class="xp-notice" aria-live="polite" data-xp-notice></div><section class="xp-results" aria-label="试验记录与对照" tabindex="-1" data-xp-results>'+
      '<div class="xp-result-head"><h3>道路试验回放</h3><div class="xp-history-controls" data-xp-history-controls></div></div>'+
      '<div class="xp-conclusion" role="status" data-xp-conclusion></div>'+
      '<div data-xp-visual></div><div data-xp-feedback></div>'+
      '<div class="xp-player" data-xp-player hidden><div class="xp-transport"><div class="xp-replay-controls">'+
      '<button type="button" data-xp-play></button><button type="button" data-xp-prev>上一步</button><button type="button" data-xp-next>下一步</button>'+
      '<button type="button" data-xp-edit-step>编辑这一步</button></div>'+
      '<label class="xp-scrub"><span>回放进度</span><input type="range" data-xp-scrub min="0" max="100" step="1" value="0"></label>'+
      '<output data-xp-current></output></div><div class="xp-trace" aria-label="逐步回放" data-xp-trace-list></div></div>'+
      '<div data-trial-compare></div><details class="xp-records" data-xp-records hidden><summary>逐步读数与试验记录</summary>'+
      '<div class="xp-output-grid"><div data-xp-readings></div><div data-xp-output></div></div></details></section></section>';
  }
  function palette(vm) {
    return vm.catalog.map(c=>'<button type="button" draggable="true" class="xp-block" '+marker('add',c.id)+' data-kind="'+esc(c.id)+
      '" aria-label="添加'+esc(c.name)+'" title="'+esc(c.detail)+'"><span class="xp-grip" aria-hidden="true">⠿</span>'+
      icon(glyphs[c.id] || 'layers')+'<span>'+esc(c.name)+'</span><span class="xp-plus" aria-hidden="true">＋</span></button>').join('');
  }
  function drop(index) {return '<div class="xp-drop" '+marker('drop',index)+' aria-hidden="true"><span>插入到这里</span></div>';}
  function sequence(vm) {
    if(!vm.sequence.length) return '<div class="xp-empty-drop" '+marker('drop',0)+'>从模块库拖入或点击一个动作</div>';
    return vm.sequence.map((n,i)=>{
      const c=catalogOf(vm,n.id), uid=esc(n.uid), sel=String(page.uid)===String(n.uid);
      const label=esc(c.name), short=shortParams(c,n);
      return drop(i)+'<div class="xp-row" '+marker('row',n.uid)+' data-kind="'+esc(n.id)+'" draggable="true">'+
        '<button type="button" class="xp-select" data-xp-pick="'+uid+'" aria-pressed="'+sel+'"><span class="xp-index">'+(i+1)+'</span>'+
        '<span><strong>'+label+'</strong>'+(short?'<small '+marker('preview',n.uid)+'>'+esc(short)+'</small>':'')+'</span><small class="xp-stage-mark" data-xp-stage-mark></small></button>'+
        '<div class="xp-row-actions"><button type="button" '+marker('up',n.uid)+' aria-label="上移'+label+'" title="上移"'+(!i?' disabled':'')+'>↑</button>'+
        '<button type="button" '+marker('down',n.uid)+' aria-label="下移'+label+'" title="下移"'+(i===vm.sequence.length-1?' disabled':'')+'>↓</button>'+
        '<button type="button" '+marker('remove',n.uid)+' aria-label="移除'+label+'" title="移除">×</button></div></div>';
    }).join('')+drop(vm.sequence.length);
  }
  function inspector(vm) {
    const item=selected(vm);
    if(!item)return '<h3>模块参数</h3><p class="xp-hint">点选序列里的模块，可以改动它的参数。</p>';
    const c=catalogOf(vm,item.id), use=window.VehicleCourseMap?.getUse(c.use), course=window.VehicleCourseMap?.courses.find(x=>x.id===c.course);
    let fields='';
    for(const f of c.fields) {
      fields+='<label class="xp-field"><span>'+esc(f.label)+'</span><span class="xp-input-wrap"><input type="number" '+marker('field',f.key)+
       ' value="'+esc(item.params[f.key])+'" min="'+esc(f.min)+'" max="'+esc(f.max)+'" step="'+esc(f.step)+'" required aria-describedby="xp-range-'+esc(f.key)+'"><small>'+esc(f.unit)+'</small></span>'+
       '<small class="xp-range" id="xp-range-'+esc(f.key)+'" '+marker('range',f.key)+' aria-live="polite">'+esc(f.min)+' – '+esc(f.max)+' '+esc(f.unit)+'</small></label>';
    }
    const courses=use && course?'<details class="xp-knowledge" '+(page.notes.has(c.id)?'open':'')+'><summary>'+icon('book')+'<span>'+esc(course.name)+'<small>'+esc(use.concept)+'</small></span></summary><p>'+esc(use.explanation)+'</p></details>':'';
    return '<div class="xp-inspector-title"><span class="xp-block-icon" data-kind="'+esc(c.id)+'">'+icon(glyphs[c.id]||'layers')+'</span><h3>'+esc(c.name)+'</h3></div>'+
      '<p class="xp-description">'+esc(c.detail)+'</p>'+fields+courses+
      (c.part?'<button type="button" class="xp-part-link" data-xp-part>'+icon('cube')+'在车上看'+esc(partNames[c.part] || '总成')+'</button>':'');
  }
  function runLabel(vm,r) {
    const index=vm.runs.indexOf(r);
    return (r.title || ('试验 '+(vm.runs.length-index)))+' · '+(r.ok?'完成':r.trace.some(t=>!t.ok)?'中止':'未运行路段');
  }
  function runOptions(vm,choice,skip) {
    return vm.runs.filter(r=>r!==skip).map(r=>'<option value="'+esc(r.id)+'"'+(r===choice?' selected':'')+'>'+esc(runLabel(vm,r))+'</option>').join('');
  }
  function comparison(vm,run) {
    if(page.refId==='')return null;
    return vm.runs.find(r=>r!==run && String(r.id)===String(page.refId)) || vm.runs.find(r=>r!==run);
  }
  function readouts(rows) {
    return (rows || []).map(r=>'<span><small>'+esc(r.label)+'</small> <b>'+esc(number(r.value))+'</b> '+esc(r.unit)+'</span>').join('');
  }
  function editableStep(vm,run) {
    const step=run.trace[page.cursor];
    if(!step)return null;
    if(run.signature===vm.signature)return vm.sequence[page.cursor];
    return vm.sequence.find(n=>n.uid===step.uid && n.id===step.id);
  }
  function replayPanel(vm,run) {
    const here=run.trace[page.cursor];
    if(!here) return '';
    const readings=readouts(here.readings);
    return '<div class="xp-replay"><div class="xp-section-head"><h4>'+esc(here.name)+'</h4><span>第 '+(page.cursor+1)+' / '+run.trace.length+' 步</span></div>'+
     '<p>'+esc(here.message)+'</p>'+(readings?'<div class="xp-readings">'+readings+'</div>':'')+'</div>';
  }
  function trace(run) {
    return run.sequence.map((node,i)=>{
      const step=run.trace[i], name=step?.name || catalogOf(page.vm,node.id)?.name || node.id;
      if(!step)return '<span class="xp-skipped-chip"><b>'+String(i+1)+'</b> '+esc(name)+' · 未执行</span>';
      return '<button type="button" '+marker('trace',i)+' aria-pressed="'+(page.cursor===i)+'" class="'+(step.ok?'':'xp-error')+'"><span>'+String(i+1)+'</span>'+esc(name)+(step.ok?'':' · 中止')+'</button>';
    }).join('');
  }
  function outputs(run,ref) {
    const rows=new Map([...run.outputs,...(ref?.outputs || [])].map(row=>[row.key,row]));
    const measurement=row=>row?esc(number(row.value))+' '+esc(row.unit):'—';
    return '<div class="xp-table-wrap"><table><thead><tr><th>记录量</th><th>本次试验</th>'+(ref?'<th>参照试验</th><th>本次 − 参照</th>':'')+'</tr></thead><tbody>'+
      Array.from(rows.values()).map(r=>{
        const own=run.outputs.find(v=>v.key===r.key),base=ref?.outputs.find(v=>v.key===r.key);
        const delta=own && base && own.unit===base.unit?own.value-base.value:undefined;
        return '<tr><th>'+esc(r.label)+'</th><td>'+measurement(own)+'</td>'+
          (ref?'<td>'+measurement(base)+'</td><td>'+(delta===undefined?'—':(delta>0?'+':'')+esc(number(delta))+' '+esc(r.unit))+'</td>':'')+'</tr>';
      }).join('')+'</tbody></table></div>';
  }
  function changes(vm,run,ref) {
    const changes=[];
    if(run.vehicle.signature!==ref.vehicle.signature) {
      const config=vehicle=>vehicleTitle(vehicle)+'，已装 '+vehicle.installedCount+' 件';
      changes.push(config(ref.vehicle)===config(run.vehicle)?'已装入的总成组合有变化，两次均装入 '+run.vehicle.installedCount+' 件':'样车从「'+config(ref.vehicle)+'」改为「'+config(run.vehicle)+'」');
    }
    const sameOrder=run.sequence.length===ref.sequence.length && run.sequence.every((n,i)=>n.id===ref.sequence[i].id);
    if(!sameOrder) {
      const names=s=>s.map(n=>catalogOf(vm,n.id).name).join(' → ') || '空序列';
      changes.push('模块顺序从「'+names(ref.sequence)+'」改为「'+names(run.sequence)+'」');
    }
    for(let i=0;i<run.sequence.length;i++) {
      const block=run.sequence[i], prior=sameOrder?ref.sequence[i]:ref.sequence.find(n=>n.uid===block.uid && n.id===block.id);
      if(!prior)continue;
      for(const f of catalogOf(vm,block.id).fields) {
        if(block.params[f.key]!==prior.params[f.key])changes.push('第 '+(i+1)+' 步的'+f.label+'由 '+number(prior.params[f.key])+' 改为 '+number(block.params[f.key])+' '+f.unit);
      }
    }
    return changes.length?changes.join('。')+'。':'两次使用相同的样车、模块顺序和参数。';
  }
  function restorePosition(run) {
    if (page.timelineRun===run?.id) return;
    page.timelineRun=run?.id;
    page.clock=[];
    let start=0;
    for (const [i,step] of (run?.trace || []).entries()) {
      const seconds=run.sequence[i]?.params?.seconds || 0;
      // The slider follows the recorded modules; long driving segments are shown in accelerated time.
      const duration=step.id==='drive' && step.ok?Math.min(5200,1300+seconds*42):600;
      page.clock.push({start,duration,end:start+duration});
      start+=duration;
    }
    page.cursor=Math.max(0,page.clock.length-1);
    page.phase=1;
  }
  function historyControls(vm,run,ref) {
    if (!run) return '';
    return (vm.signature!==run.signature && vm.sequence.length?'<button class="xp-rerun" type="button" data-xp-rerun>按当前方案重跑</button>':'')+
      '<label>查看<select data-xp-history>'+runOptions(vm,run)+'</select></label>'+
      (vm.runs.length>1?'<label>对照<select data-xp-compare><option value=""'+(!ref?' selected':'')+'>无</option>'+runOptions(vm,ref,run)+'</select></label>':'');
  }
  function showTraceRow(vm,run) {
    const same=run && run.signature===vm.signature;
    const stopped=same?run.trace.findIndex(t=>!t.ok):-1;
    page.host.querySelectorAll('[data-xp-row]').forEach((row,i)=>{
      const current=same && i===page.cursor && Boolean(run.trace[i]);
      const status=i===stopped?'failed':stopped>=0 && i>stopped?'skipped':'';
      row.classList.toggle('xp-at-step',Boolean(current));
      row.classList.toggle('xp-failed-step',status==='failed');
      if(status) row.dataset.stageStatus=status;
      else row.removeAttribute('data-stage-status');
      row.querySelector('[data-xp-stage-mark]').textContent=status==='failed'?'中止':status==='skipped'?'未执行':'';
    });
  }
  function paintStep(vm,run,updateDetails=true) {
    const frame=run?window.MotorTrialTimeline.frame(run,page.cursor,page.phase):window.MotorTrialTimeline.preview(vm);
    window.MotorTrialVisual.render(closest('[data-xp-visual]'),frame);
    if(updateDetails) {
      window.MotorTrialFeedback.render(closest('[data-xp-feedback]'),vm,run,frame,run?comparison(vm,run):null);
      closest('[data-xp-readings]').innerHTML=run?replayPanel(vm,run):'';
      showTraceRow(vm,run);
      page.host.querySelectorAll('[data-xp-trace]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.xpTrace)===page.cursor)));
    }
    const clock=page.clock[page.cursor];
    if(!run || !clock) return;
    const scrub=closest('[data-xp-scrub]');
    scrub.value=String(Math.round(clock.start+page.phase*clock.duration));
    const text='第 '+(page.cursor+1)+' / '+run.sequence.length+' 步 · '+run.trace[page.cursor].name;
    scrub.setAttribute('aria-valuetext',text+'，模拟时间 '+number(Math.round(frame.elapsed*10)/10)+' 秒');
    if(!updateDetails) return;
    closest('[data-xp-current]').textContent=text;
    closest('[data-xp-prev]').disabled=page.cursor===0;
    closest('[data-xp-next]').disabled=page.cursor>=run.trace.length-1;
    closest('[data-xp-edit-step]').hidden=!editableStep(vm,run);
    const play=closest('[data-xp-play]');
    play.innerHTML=icon(page.timer?'pause':'play')+(page.timer?'暂停':'回放');
    play.setAttribute('aria-pressed',String(Boolean(page.timer)));
  }
  function results(vm) {
    const run=activeRun(vm), ref=run?comparison(vm,run):null;
    restorePosition(run);
    const history=closest('[data-xp-history-controls]');
    history.innerHTML=historyControls(vm,run,ref);
    const conclusion=closest('[data-xp-conclusion]');
    conclusion.hidden=!run;
    if(run) {
      conclusion.dataset.ok=String(run.ok);
      const failure=run.trace.findIndex(t=>!t.ok);
      const title=run.ok?'试验完成':failure<0?'缺少运行路段':'试验在第 '+(failure+1)+' 步中止';
      const note=vm.signature!==run.signature?' · 记录来自此前的配置或序列':'';
      conclusion.innerHTML='<strong>'+esc(title)+'</strong> <span>'+esc(vehicleTitle(run.vehicle))+esc(note)+'</span>';
    }
    closest('[data-xp-player]').hidden=!run?.trace.length;
    closest('[data-xp-records]').hidden=!run;
    if(run) {
      closest('[data-xp-scrub]').max=String(page.clock.at(-1)?.end || 1);
      closest('[data-xp-trace-list]').innerHTML=trace(run);
      closest('[data-xp-output]').innerHTML='<p class="xp-report-summary">'+esc(run.summary)+'</p>'+outputs(run,ref)+
        (ref?'<p class="xp-base-label">'+esc(changes(vm,run,ref))+'</p>':'');
    }
    window.MotorTrialCompare.render(closest('[data-trial-compare]'),run,ref);
    paintStep(vm,run);
  }
  function focusKey(selector) {if(selector)closest(selector)?.focus({preventScroll:true});}
  function viewKey(vm) {
    return JSON.stringify([vm.signature,vm.sequence.map(n=>n.uid),vm.runs.map(r=>r.id)]);
  }
  function paint(vm=model(),focus='',parts=true) {
    if(!vm.sequence.some(n=>String(n.uid)===String(page.uid))) page.uid=(vm.sequence.find(n=>n.id==='drive') || vm.sequence[0])?.uid;
    const source=closest('[data-xp-source]');
    source.textContent=vehicleTitle(vm.car)+' · 已装 '+vm.car.installedCount+'/7 · '+vm.car.mode;
    closest('[data-xp-assumptions]').textContent=vm.assumptions;
    if(parts) {
      closest('[data-xp-palette]').innerHTML=palette(vm);
      closest('[data-xp-sequence]').innerHTML=sequence(vm);
      closest('[data-xp-inspector]').innerHTML=inspector(vm);
    }
    closest('[data-xp-count]').textContent=vm.sequence.length+' / '+vm.limit+' 个动作';
    closest('[data-xp-clear]').disabled=!vm.sequence.length;
    closest('[data-xp-run]').disabled=!vm.sequence.length;
    page.vm=vm;
    results(vm);
    window.fillWorkbenchIcons?.(page.host);
    focusKey(focus);
    page.paintKey=viewKey(vm);
  }
  function notify() {
    window.dispatchEvent(new CustomEvent('motor-bench-context'));
  }
  function notice(message='') {closest('[data-xp-notice]').textContent=message;}
  function stop() {
    if(page?.timer!=null) {clearInterval(page.timer);page.timer=null;}
  }
  function seekTime(vm,run,value,force=false) {
    const total=page.clock.at(-1)?.end;
    if(!total)return;
    const position=Math.max(0,Math.min(total,value));
    const index=position===total?page.clock.length-1:page.clock.findIndex(c=>position<c.end);
    const clock=page.clock[index];
    const changed=index!==page.cursor;
    page.cursor=index;
    page.phase=(position-clock.start)/clock.duration;
    paintStep(vm,run,changed || force);
    if(changed || force)notify();
  }
  function play(vm,run,fromStart=false) {
    stop();
    if(!run?.trace.length)return;
    const total=page.clock.at(-1).end, owner=page;
    let start=page.clock[page.cursor].start+page.clock[page.cursor].duration*page.phase;
    if(fromStart || start>=total)start=0;
    const started=Date.now();
    page.timer=setInterval(()=>{
      if(page!==owner)return;
      const now=start+(Date.now()-started), end=now>=total;
      if(end)stop();
      seekTime(vm,run,now,end);
    },32);
    seekTime(vm,run,start,true);
  }
  function replay() {
    const vm=page.vm,run=activeRun(vm);
    if(!run?.trace.length)return;
    if(page.timer){stop();paintStep(vm,run);notify();return;}
    play(vm,run);
  }
  function chooseItem(uid, sync=true) {
    const vm=model(), n=vm.sequence.find(n=>String(n.uid)===String(uid));
    if(!n)return;
    const c=catalogOf(vm,n.id);
    page.uid=n.uid;
    if(sync && c.part)page.options.onPart?.(c.part,c.use);
  }
  function afterEdit(focus,message='') {
    stop();page.commit();paint(model(),focus);notice(message);notify();
  }
  function add(id,slot) {
    const vm=model(), at=slot??vm.sequence.length;
    if(vm.sequence.length>=vm.limit){notice('试验序列最多容纳 '+vm.limit+' 个动作。');return;}
    if(!engine().add(page.state,id,at))return;
    const next=model().sequence[at]; chooseItem(next.uid);
    afterEdit('[data-xp-pick="'+next.uid+'"]','已加入'+catalogOf(vm,id).name+'。');
  }
  function editHere(uid,field) {
    stop();chooseItem(uid);paint();
    const target=(field?closest('[data-xp-field="'+field+'"]'):null) || closest('[data-xp-field]') || closest('[data-xp-pick="'+uid+'"]');
    target?.focus({preventScroll:true});target?.scrollIntoView?.({block:'center'});notify();
  }
  function navigate(el) {
    const b=el.closest('button');
    if(!b || !page.host.contains(b) || b.disabled)return;
    const vm=model(), run=activeRun(vm),d=b.dataset;
    if('xpAdd' in d){add(d.xpAdd);return;}
    if(b.hasAttribute('data-trial-action')){
      const action=window.MotorTrialFeedback.act(b,vm,run);
      if (!action) return;
      if (action.type==='edit') editHere(action.uid,action.field);
      else if (action.type==='part') {stop();paintStep(vm,run);page.options.onPart?.(action.part,action.use,{scroll:true});notify();}
      else if (action.type==='insert') add(action.id,action.at);
      else if (action.type==='move' && engine().move(page.state,action.uid,action.at)) {
        chooseItem(action.uid);afterEdit('[data-xp-pick="'+action.uid+'"]','已调整模块顺序，可按当前方案重跑。');
      }
      return;
    }
    if('xpPick' in d){
      stop();chooseItem(d.xpPick);
      const index=run?.signature===vm.signature?vm.sequence.findIndex(node=>String(node.uid)===d.xpPick):-1;
      if(index>=0 && run.trace[index]){page.cursor=index;page.phase=1;}
      paint(model(),'[data-xp-pick="'+d.xpPick+'"]');notify();return;
    }
    if('xpPart' in d){const c=catalogOf(vm,selected(vm)?.id);if(c?.part)page.options.onPart?.(c.part,c.use,{scroll:true});notify();return;}
    if('xpRun' in d || 'xpRerun' in d) {
      const bad=Array.from(page.host.querySelectorAll('[data-xp-field]')).find(el=>!validField(el));
      if(bad){validateInput(bad);notice('请修正标出的参数后再运行。');bad.reportValidity?.();bad.focus();return;}
      stop();const fresh=engine().run(page.state);
      if(!fresh)return;
      page.runId=fresh.id;page.refId=undefined;
      page.commit();page.options.onRun?.(fresh);paint();notice('');notify();
      if(fresh.ok && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)play(page.vm,activeRun(page.vm),true);
      const section=closest('[data-xp-results]');
      section.focus({preventScroll:true});section.scrollIntoView?.({block:'start'});return;
    }
    if('xpEditStep' in d && run) {
      const node=editableStep(vm,run);
      if(node) editHere(node.uid);
      return;
    }
    if('xpPlay' in d){replay();return;}
    if('xpPrev' in d || 'xpNext' in d || 'xpTrace' in d){
      stop();page.cursor='xpTrace' in d?Number(d.xpTrace):Math.max(0,Math.min((run?.trace.length||1)-1,page.cursor+('xpNext' in d?1:-1)));
      page.phase=1;
      const key='xpTrace' in d?'[data-xp-trace="'+d.xpTrace+'"]':'xpPrev' in d?'[data-xp-prev]':'[data-xp-next]';
      paintStep(vm,run);focusKey(key);notify();return;
    }
    if('xpRemove' in d || 'xpUp' in d || 'xpDown' in d) {
      const uid=d.xpRemove||d.xpUp||d.xpDown, idx=vm.sequence.findIndex(n=>String(n.uid)===uid);
      if(idx<0)return;
      if('xpRemove' in d)engine().remove(page.state,vm.sequence[idx].uid);
      else engine().move(page.state,vm.sequence[idx].uid,idx+('xpUp' in d?-1:1));
      const next=model().sequence;
      page.uid=('xpRemove' in d?next[Math.min(idx,next.length-1)]:next.find(n=>String(n.uid)===uid))?.uid;
      afterEdit(page.uid?'[data-xp-pick="'+page.uid+'"]':'[data-xp-add]');return;
    }
    if('xpExample' in d || 'xpClear' in d) {
      if('xpExample' in d)engine().example(page.state);else engine().clear(page.state);
      afterEdit('[data-xp-'+('xpExample' in d?'example':'clear')+']');return;
    }
  }
  function validField(el) {
    const value=Number(el.value),min=Number(el.min || el.getAttribute('min')),max=Number(el.max || el.getAttribute('max'));
    const step=Number(el.step || el.getAttribute('step')), ticks=(value-min)/step;
    return String(el.value??'').trim()!=='' && Number.isFinite(value) && value>=min && value<=max && Math.abs(ticks-Math.round(ticks))<1e-8;
  }
  function validateInput(el) {
    const f=catalogOf(page.vm,selected(page.vm)?.id)?.fields.find(field=>field.key===el.dataset.xpField);
    if (!f)return false;
    const valid=validField(el), range=closest('[data-xp-range="'+f.key+'"]');
    el.setAttribute('aria-invalid',String(!valid));
    const text=valid?f.min+' – '+f.max+' '+f.unit:'请输入 '+f.min+' 至 '+f.max+' '+f.unit+'，步长 '+f.step+' '+f.unit+'。';
    if(range.textContent!==text)range.textContent=text;
    return valid;
  }
  function fieldInput(el) {
    const key=el.dataset.xpField;if(!key)return;
    if(!validateInput(el))return;
    const vm=model(), n=selected(vm);
    if(!n || Number(n.params[key])===Number(el.value) || !engine().set(page.state,n.uid,key,Number(el.value)))return;
    stop();page.commit();
    const updated=model(), fresh=selected(updated),preview=closest('[data-xp-preview="'+fresh.uid+'"]');
    if(preview)preview.textContent=shortParams(catalogOf(updated,fresh.id),fresh);
    paint(updated,'',false);notice('');notify();
  }
  function clearDrag() {
    if(!page)return;
    page.drag=null;closest('.xp-bench').classList.remove('xp-dragging');
    page.host.querySelectorAll('.xp-drop-active,.xp-drag-source').forEach(x=>x.classList.remove('xp-drop-active','xp-drag-source'));
  }
  function insertion(x,y,target) {
    const list=closest('[data-xp-sequence]'),zone=target?.closest?.('[data-xp-drop]');
    if(zone && list.contains(zone))return Number(zone.dataset.xpDrop);
    const row=target?.closest?.('[data-xp-row]'),rows=Array.from(list.querySelectorAll('[data-xp-row]'));
    if(row && list.contains(row)){
      const rect=row.getBoundingClientRect();
      return rows.indexOf(row)+(y>rect.top+rect.height/2?1:0);
    }
    const rect=list.getBoundingClientRect();
    if(rect.width<=0 || x<rect.left || x>rect.right || y<rect.top-5 || y>rect.bottom+5)return null;
    const index=rows.findIndex(el=>{const b=el.getBoundingClientRect();return y<b.top+b.height/2;});
    return index<0?rows.length:index;
  }
  function highlight(source,slot) {
    closest('.xp-bench').classList.add('xp-dragging');
    source.classList.add('xp-drag-source');
    const previous=closest('.xp-drop-active');
    const next=slot==null?null:closest('[data-xp-drop="'+slot+'"]');
    if(previous!==next){previous?.classList.remove('xp-drop-active');next?.classList.add('xp-drop-active');}
  }
  function placeBlock(source,at) {
    if(source.hasAttribute('data-xp-add')){add(source.dataset.xpAdd,at);return;}
    const vm=model(),uid=source.dataset.xpRow,from=vm.sequence.findIndex(n=>String(n.uid)===uid);
    if(from<0)return;
    const dest=at>from?at-1:at;
    if(dest!==from && engine().move(page.state,vm.sequence[from].uid,dest)){
      chooseItem(uid);afterEdit('[data-xp-pick="'+uid+'"]');
    }
  }
  function bind(root) {
    page.unbindPointer=window.MotorPointerDrag.bind(root,{
      source:target=>target.closest('.xp-row-actions')?null:target.closest('[data-xp-add],[data-xp-row]'),
      hit:insertion,highlight,drop:placeBlock,clear:clearDrag
    });
    root.addEventListener('click',e=>navigate(e.target));
    root.addEventListener('input',e=>{
      if(e.target.hasAttribute('data-xp-scrub')) {
        stop();seekTime(page.vm,activeRun(page.vm),Number(e.target.value),true);return;
      }
      fieldInput(e.target);
    });
    root.addEventListener('change',e=>{
      const el=e.target;
      if(el.hasAttribute('data-xp-field')) {fieldInput(el);return;}
      if(!el.hasAttribute('data-xp-history') && !el.hasAttribute('data-xp-compare'))return;
      stop();
      if(el.hasAttribute('data-xp-history')){page.runId=el.value;page.refId=undefined;page.cursor=0;}
      else page.refId=el.value;
      const key=el.hasAttribute('data-xp-history')?'[data-xp-history]':'[data-xp-compare]';
      paint(model(),key,false);notify();
    });
    root.addEventListener('toggle',e=>{if(e.target.matches('.xp-knowledge')) {const id=selected(model())?.id;if(e.target.open)page.notes.add(id);else page.notes.delete(id);}},true);
    root.addEventListener('dragstart',e=>{
      const el=e.target.closest('[data-xp-add],[data-xp-row]');
      if(!el || !e.dataTransfer)return;
      page.drag=el;
      e.dataTransfer.setData('text/plain',el.dataset.xpAdd||el.dataset.xpRow);
      e.dataTransfer.effectAllowed=el.hasAttribute('data-xp-add')?'copy':'move';highlight(el,null);
    });
    root.addEventListener('dragend',clearDrag);
    root.addEventListener('dragover',e=>{
      if(!page.drag)return;const at=insertion(e.clientX,e.clientY,e.target);highlight(page.drag,at);if(at===null)return;
      e.preventDefault();
      if(e.dataTransfer)e.dataTransfer.dropEffect=page.drag.hasAttribute('data-xp-add')?'copy':'move';
    });
    root.addEventListener('drop',e=>{
      if(!page.drag)return;const at=insertion(e.clientX,e.clientY,e.target);if(at===null)return;
      e.preventDefault();const drag=page.drag;clearDrag();
      placeBlock(drag,at);
    });
  }
  function render(host,state,commit,options={}) {
    if(!host)return;
    if(!page || page.host!==host || page.state!==state) {
      leave();skeleton(host);
      page={host,state,commit,options,uid:null,runId:null,refId:undefined,cursor:0,phase:1,clock:[],timer:null,notes:new Set(),drag:null};
      bind(closest('.xp-bench'));
    }
    page.commit=commit;page.options=options;
    const vm=model();
    if(page.paintKey!==viewKey(vm)){stop();paint(vm);}
  }
  function context() {
    if(!page)return null;
    const vm=model(),n=selected(vm),r=activeRun(vm), blocks=vm.sequence.map(node=>({...catalogOf(vm,node.id),...node}));
    return {car:vm.car,sequence:blocks,selected:blocks.find(b=>String(b.uid)===String(n?.uid)),selectedUid:n?.uid,selectedId:n?.id,
      runs:vm.runs,latest:vm.runs[0],previous:vm.runs[1],activeRun:r,comparison:r?comparison(vm,r):null,cursor:page.cursor,phase:page.phase,
      frame:r?window.MotorTrialTimeline.frame(r,page.cursor,page.phase):window.MotorTrialTimeline.preview(vm),playing:Boolean(page.timer),currentSignature:vm.signature};
  }
  function leave(){stop();page?.unbindPointer?.();page=null;}
  window.MotorExperimentBench={render,context,leave};
})();
