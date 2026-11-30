/* Standalone part tasks. Progress belongs to this reference, separate from the assembly desk. */
(() => {
  'use strict';
  const STORE='motorlab.vehicle-part-tasks.48v.v2', LIMIT=5;
  const names={hev:'48 V 轻混',ice:'燃油',bev:'纯电'};
  const initial={hev:'isg',ice:'engine',bev:'powertrain'};
  const instances=new WeakMap();
  const typeId=value=>value==='hybrid'?'hev':value;
  const arr=value=>Array.isArray(value)?value:[];
  const metricsOf=result=>arr(result?.metrics);
  const fmt=(value,digits=1)=>Number.isFinite(Number(value))?Number(value).toLocaleString('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits}):'—';
  const valueText=(m)=>fmt(m.value,Math.min(5,Math.max(0,Number(m.digits)||0)))+(m.unit?' '+m.unit:'');
  const number=(value,otherwise)=>value==null||value===''||!Number.isFinite(Number(value))?otherwise:Number(value);
  function bounded(control,value) {
    const n=number(value,control.initial);
    const v=control.min+Math.round((Math.min(control.max,Math.max(control.min,n))-control.min)/control.step)*control.step;
    return Number(Math.max(control.min,Math.min(control.max,v)).toFixed(8));
  }
  function inputs(task,raw={}) {
    return Object.fromEntries(task.controls.map(c=>[c.id,bounded(c,raw?.[c.id])]));
  }
  const equal=(a,b)=>Object.keys(a).every(k=>a[k]===b[k]);
  const validRun=r=>r&&r.values&&typeof r.values==='object'&&Number.isFinite(r.no)&&Number.isFinite(r.at);
  function status(entry) {
    if(entry?.passed)return 'passed';
    if (entry?.runs?.length)return 'tried';
    return 'new';
  }
  function load() {
    try {
      const raw=JSON.parse(localStorage.getItem(STORE)||'null');
      if(!raw){const prior=JSON.parse(localStorage.getItem('motorlab.vehicle-part-tasks.v1'))?.cars||{};
        return {cars:Object.fromEntries(Object.entries(prior).filter(([id])=>id==='ice'||id==='bev')),storage:true};}
      return {cars:raw?.version===1&&raw.cars&&typeof raw.cars==='object'?raw.cars:{},storage:true};
    } catch{return {cars:{},storage:false};}
  }
  function remember(state) {
    if (!state.storage)return;
    try {localStorage.setItem(STORE,JSON.stringify({version:1,cars:state.cars}));}
    catch{state.storage=false;}
  }
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=String(text);
    return el;
  };
  const button=(cls,text)=>{const b=node('button',cls,text);b.type='button';return b;};
  const svgNS='http://www.w3.org/2000/svg';
  function svgShape(svg,tag,attrs,content) {
    const el=document.createElementNS(svgNS,tag);
    for (const [key,val] of Object.entries(attrs)) el.setAttribute(key,String(val));
    if (content!=null)el.textContent=content;svg.append(el);return el;
  }

  function mount(host,{type='hev',partId,onSelect,onLocate,onChange,onAsk}={}) {
    instances.get(host)?.dispose();
    const catalog=window.TaskCatalog;
    if(!catalog)throw new Error('未载入部件任务目录。');
    const state=load();
    let active=Object.hasOwn(names,typeId(type))?typeId(type):'hev';
    let list=[],subjects=[],subject='',task,car,entry,focusMetric=0,focusControl=0,disposed=false;
    const root=node('div','pts');
    root.innerHTML=`
      <details class="pts-nav">
        <summary class="pts-header"><h2>部件原理与试验</h2><span class="pts-nav-toggle">更换部件</span></summary>
        <div class="pts-nav-body">
          <div class="pts-nav-top"><label class="pts-filter" lang="en">Filter by subject<select class="pts-course-filter"></select></label><div class="pts-progress"><b></b><progress aria-label="当前车型部件任务进度"></progress><span class="pts-persistence"></span></div></div>
          <div class="pts-parts" aria-label="部件任务"></div><span class="pts-total" aria-live="polite"></span>
        </div>
      </details>
      <div class="pts-work">
        <div class="pts-task-head"><div><p class="pts-breadcrumb"></p><h3 class="pts-title" tabindex="-1"></h3></div><button class="pts-locate" type="button">在整车图中定位 ↑</button></div>
        <p class="pts-question"></p>
        <section class="pts-principle" tabindex="-1" aria-label="原理实验">
          <div class="pts-grid">
            <div class="pts-rig"></div>
            <div class="pts-operate"><h4>实验参数</h4><div class="pts-controls"></div>
              <div class="pts-control-actions"><button type="button" class="pts-reset">恢复初始参数</button><button type="button" class="pts-ask pts-start" hidden>给我一个起点</button></div>
              <details class="pts-knowledge" data-part-knowledge hidden><summary></summary><p class="pts-law"></p><p class="pts-example" hidden></p></details>
            </div>
          </div>
          <div class="pts-live" aria-label="当前参数的实时读数"></div>
        </section>
        <section class="pts-test" tabindex="-1" aria-label="台架测试">
          <div class="pts-run-row"><h3>台架测试</h3><button type="button" class="pts-run">测试当前配置</button></div>
          <div class="pts-result"><div class="pts-result-head"><h4>通过条件</h4><span class="pts-result-state" role="status"></span></div><div class="pts-readout"></div></div>
          <section class="pts-evidence" hidden><h4>对照与证据</h4><div class="pts-comparisons"></div><div class="pts-keep"></div>
            <div class="pts-kept"></div><label class="pts-conclusion">用所选读数说明你的判断（选填）<textarea rows="2" maxlength="600"></textarea></label></section>
        </section>
        <div class="pts-lower">
          <details class="pts-model"><summary>试验方法与模型</summary><p class="pts-procedure"></p><p class="pts-model-text"></p><p class="pts-model-criterion"></p></details>
          <details class="pts-history"><summary>试验记录 <span></span></summary><div class="pts-records"></div></details>
        </div>
      </div>`;
    host.append(root);
    const $=sel=>root.querySelector(sel);
    const historyBox=$('.pts-history'), readout=$('.pts-readout'), controlArea=$('.pts-controls');
    const nav=$('.pts-parts'), progress=$('.pts-progress progress'), filter=$('.pts-course-filter');
    $('.pts-locate').hidden=typeof onLocate!=='function';
    const rig=window.PartPrinciples.mount($('.pts-rig'),(key,value)=>{
      const field=controlArea.querySelector('input[type="range"][data-input="'+key+'"]');
      field.value=value;adjust(field,true);
    });
    const fuelLesson=node('div','fuel-lesson');
    $('.pts-principle').before(fuelLesson);
    let fuelContext=null,fuelActive=false;
    for(const event of ['focusin','pointerdown'])root.addEventListener(event,e=>{
      fuelActive=fuelLesson.contains(e.target);
    });
    function initCar(prefer) {
      list=catalog.list(active);
      if(!Array.isArray(list)||!list.length)throw new Error('该车型缺少部件任务。');
      subjects=[...new Set(list.flatMap(t=>t.courses.map(c=>c.name)))];
      subject='';
      filter.replaceChildren(new Option('All subjects',''),...subjects.map(s=>new Option(s,s)));
      car=state.cars[active];
      if(!car||typeof car!=='object'||!car.parts||typeof car.parts!=='object')car=state.cars[active]={parts:{}};
      const match=id=>list.find(t=>t.partId===id);
      pick(match(prefer)||match(car.selected)||match(initial[active])||list[0]);
    }
    function pick(selected) {
      task=selected;const saved=car.parts[task.partId];
      const runs=arr(saved?.runs).filter(validRun).slice(-LIMIT);
      entry=car.parts[task.partId]={values:inputs(task,saved?.values),runs,
        passed:Boolean(saved?.passed||runs.some(r=>r.passed)),serial:Math.max(0,number(saved?.serial,0),...runs.map(r=>r.no))};
      if(task.lesson){
        entry.kept=Object.fromEntries(task.lesson.slots.filter(([id])=>validRun(saved?.kept?.[id])).map(([id])=>[id,saved.kept[id]]));
        entry.conclusion=typeof saved?.conclusion==='string'?saved.conclusion.slice(0,600):'';
      }
      car.selected=task.partId;focusMetric=0;focusControl=0;
    }
    const inCourse=(t,name)=>!name||t.courses.some(c=>c.name===name);
    const completed=()=>list.filter(t=>status(car.parts[t.partId])==='passed').length;
    function recent() {return entry.runs.at(-1)||null;}
    function resultFor(r) {return r?task.evaluate(inputs(task,r.values)):null;}
    function valuesText(run){return task.controls.map(c=>c.label+' '+run.values[c.id]+' '+c.unit).join('，');}
    function readingsText(result){return result.metrics.map(m=>m.label+' '+valueText(m)).join('，');}
    function changes(a,b){return task.controls.filter(c=>a.values[c.id]!==b.values[c.id]);}
    function runTitle(run){return names[active]+' · '+task.partName+'台架 · 第 '+run.no+' 次';}
    function snapshot() {
      const last=recent(),result=resultFor(last);
      return {type:active,partId:task.partId,partName:task.partName,title:task.title,question:task.question,courseFilter:subject,
        procedure:task.procedure,model:task.model,criteria:task.criterion,criterion:task.criterion,
        courses:task.courses.map(c=>({...c})),controls:task.controls.map(c=>({...c})),values:{...entry.values},guidedPart:Boolean(task.lesson),
        metrics:metricsOf(result).map(m=>({...m})),checks:arr(result?.checks).map(c=>({...c})),feedback:result?.feedback||'',
        passed:result?result.passed:null,everPassed:entry.passed,dirty:Boolean(last&&!equal(entry.values,inputs(task,last.values))),
        lastRun:last?{no:last.no,at:last.at,values:{...last.values},passed:Boolean(result?.passed)}:null,
        records:entry.runs.map(r=>({no:r.no,at:r.at,values:{...r.values},passed:r.passed})),
        retained:task.lesson?task.lesson.slots.flatMap(([key,label])=>{const r=entry.kept[key];return r?[{label,no:r.no,values:{...r.values},metrics:metricsOf(resultFor(r))}]:[]}):[],
        conclusion:entry.conclusion||'',completed:completed(),total:list.length};
    }
    function notify(reason) {onChange?.(snapshot(),{reason});}
    function write() {remember(state);$('.pts-persistence').textContent=state.storage?'进度保存在此浏览器':'进度仅在本页保留';}
    function paintNav() {
      const visible=list.filter(t=>inCourse(t,subject));
      if(nav.dataset.type!==active||nav.dataset.course!==subject) {
        nav.dataset.type=active;nav.dataset.course=subject;filter.value=subject;
        nav.replaceChildren(...visible.map(t=>{
          const b=button('pts-part');b.dataset.part=t.partId;
          b.append(node('i','pts-mark'),node('span','pts-part-name',t.partName),node('small','pts-part-result'));
          return b;
        }));
      }
      for(const b of nav.children) {
        const st=status(car.parts[b.dataset.part]);
        const caption={new:'待试',tried:'待调整',passed:'合格'}[st];
        b.dataset.status=st;b.setAttribute('aria-pressed',String(b.dataset.part===task.partId));
        b.querySelector('.pts-mark').textContent=st==='passed'?'✓':(st==='tried'?'·':'');
        b.querySelector('small').textContent=caption;
      }
      const n=completed();
      $('.pts-progress b').textContent=names[active]+' · 已合格 '+n+' / '+list.length;
      progress.value=n;progress.max=list.length;
      $('.pts-total').textContent=subject?visible.length+' / '+list.length+' 件':list.length+' 件';
      $('.pts-persistence').textContent=state.storage?'进度保存在此浏览器':'进度仅在本页保留';
    }
    function paintControls() {
      controlArea.replaceChildren();
      for(const c of task.controls) {
        const row=node('div','pts-param');
        const head=node('div','pts-param-head');const label=node('label','',c.label);
        const id='pts-'+active+'-'+task.partId+'-'+c.id;
        label.htmlFor=id;const wrap=node('div','pts-value');
        const n=node('input','pts-number');n.type='number';n.setAttribute('aria-label',c.label+'数值'+(c.unit?'，'+c.unit:''));
        const r=node('input','pts-range');r.type='range';r.id=id;
        for(const field of [r,n]){field.dataset.input=c.id;field.min=c.min;field.max=c.max;field.step=c.step;field.value=entry.values[c.id];}
        wrap.append(n,node('span','',c.unit));head.append(label,wrap);
        const limits=node('div','pts-limits');limits.append(node('span','',String(c.min)),node('span','',String(c.max)));
        row.append(head,r,limits);controlArea.append(row);
      }
    }
    function plot(mountPoint,record,result,index) {
      const c=task.controls[focusControl],metric=metricsOf(result)[index];
      if(!c||!metric||!(c.max>c.min))return;
      const steps=Math.max(1,Math.round((c.max-c.min)/c.step));
      const count=Math.min(24,steps);
      const samples=new Set([record.values[c.id]]);
      for(let i=0;i<=count;i++)samples.add(bounded(c,c.min+(c.max-c.min)*i/count));
      const xs=[...samples].sort((a,b)=>a-b),ys=[];
      for(const v of xs) {
        const measure=task.evaluate({...record.values,[c.id]:v}).metrics[index];
        if(!Number.isFinite(Number(measure?.value)))return;ys.push(Number(measure.value));
      }
      const observed=Number(metric.value);if(!Number.isFinite(observed))return;
      let low=Math.min(...ys,observed),high=Math.max(...ys,observed);
      const flat=high===low;
      if(flat){const pad=Math.max(Math.abs(low)*.06,1);low-=pad;high+=pad;}
      const digits=Math.min(3,Math.max(0,metric.digits||0));
      const label=node('p','pts-chart-label',metric.label+(metric.unit?'（'+metric.unit+'）':''));
      const chart=document.createElementNS(svgNS,'svg');chart.setAttribute('viewBox','0 0 300 90');chart.setAttribute('preserveAspectRatio','none');
      chart.setAttribute('aria-label','其余参数保持本次取值时，'+metric.label+'随'+c.label+'的模型曲线。');chart.setAttribute('role','img');chart.classList.add('pts-plot');
      const left=54,right=292,top=9,bottom=69;
      const x=i=>left+i*(right-left),y=v=>bottom-(v-low)/(high-low)*(bottom-top);
      for(const v of [low,high]){svgShape(chart,'line',{x1:left,x2:right,y1:y(v),y2:y(v),class:'pts-gridline'});svgShape(chart,'text',{x:left-5,y:y(v)+3,'text-anchor':'end'},fmt(v,digits));}
      const d=ys.map((v,i)=>(i?'L':'M')+x((xs[i]-c.min)/(c.max-c.min)).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
      svgShape(chart,'path',{d,class:'pts-curve'});
      const cx=x((record.values[c.id]-c.min)/(c.max-c.min)),cy=y(observed);
      svgShape(chart,'line',{x1:cx,x2:cx,y1:cy,y2:bottom,class:'pts-cursor'});
      svgShape(chart,'circle',{cx,cy,r:3.5,class:'pts-dot'});
      svgShape(chart,'text',{x:left,y:84,'text-anchor':'start'},String(c.min));svgShape(chart,'text',{x:right,y:84,'text-anchor':'end'},String(c.max));
      const caption=node('div','pts-chart-axis');
      if(task.controls.length>1){
        const selector=node('select','pts-axis-select');selector.setAttribute('aria-label','曲线横轴参数');
        task.controls.forEach((field,i)=>selector.add(new Option(field.label+(field.unit?'（'+field.unit+'）':''),String(i))));
        selector.value=String(focusControl);caption.append(document.createTextNode('横轴 '),selector);
      }else caption.append(document.createTextNode(c.label+(c.unit?'（'+c.unit+'）':'')));
      caption.append(document.createTextNode(' · 圆点为本次读数'));
      mountPoint.append(label,chart,caption);
    }
    function paintResult(analysisOpen=Boolean(readout.querySelector('.pts-analysis')?.open)) {
      const live=metricsOf(task.evaluate(entry.values));
      rig.update(task,entry.values,live);
      $('.pts-live').replaceChildren(...live.map(m=>{
        const row=node('div','pts-live-value');
        row.append(node('span','',m.label),node('strong','',valueText(m)));return row;
      }));
      const run=recent(),result=resultFor(run),modified=Boolean(run&&!equal(entry.values,inputs(task,run.values)));
      const badge=$('.pts-result-state');
      $('.pts-result-head h4').textContent=run?'试验结果':'通过条件';
      badge.hidden=!run;
      badge.textContent=!run?'尚未运行':modified?'待复测':result.passed?'已通过':'需要调整';
      $('.pts-run').textContent=!run?'测试当前配置':modified?'测试新配置':'再次测试';
      badge.dataset.state=!run?'idle':modified?'changed':result.passed?'passed':'failed';
      readout.replaceChildren();
      if(!run) {
        const empty=node('div','pts-empty');
        empty.append(node('p','',task.criterion),node('small','','先运行一次，查看这组参数能否达标。'));
        readout.append(empty);return;
      }
      const latest=node('p','pts-run-id','第 '+run.no+' 次试验'+(modified?' · 以下为上次运行读数':''));
      const ms=metricsOf(result);
      const measures=node('div','pts-metrics');
      for(const m of ms) {
        const item=node('div','pts-key-value');
        item.append(node('span','',m.label),node('strong','',valueText(m)));
        measures.append(item);
      }
      const analysis=node('details','pts-analysis');
      analysis.open=analysisOpen;
      analysis.append(node('summary','','查看曲线与全部读数'));
      const choices=node('div','pts-metric-options');

      if(focusMetric>=ms.length)focusMetric=0;
      ms.forEach((m,i)=>{
        const b=button('pts-metric');b.dataset.metric=String(i);b.setAttribute('aria-pressed',String(i===focusMetric));b.title='查看'+m.label+'的模型曲线';
        b.append(node('span','',m.label),node('strong','',valueText(m)));choices.append(b);
      });
      readout.append(latest,measures);
      analysis.append(choices);
      if(ms.length)plot(analysis,run,result,focusMetric);
      const checks=node('ul','pts-checks');
      for(const hit of arr(result.checks)) {
        const li=node('li');li.dataset.passed=String(hit.passed);
        const mark=node('span','pts-check-icon',hit.passed?'✓':'×');mark.setAttribute('aria-label',hit.passed?'达到':'未达到');
        li.append(mark,document.createTextNode(hit.label));checks.append(li);
      }
      const hint=node('div','pts-hint');
      if(!task.lesson)hint.append(node('p','',result.feedback));
      if(onAsk){const ask=button('pts-ask',task.lesson?'帮我分析这次结果':result.passed?'请导师解读读数':'请导师帮我诊断');ask.dataset.ask='true';hint.append(ask);}
      readout.append(checks,hint,analysis);
    }
    function paintRecords() {
      paintEvidence();
      const body=$('.pts-records');body.replaceChildren();
      historyBox.hidden=Boolean(task.lesson);
      if(task.lesson)return;
      $('.pts-history summary span').textContent='（'+entry.runs.length+'）';
      if(!entry.runs.length){body.append(node('p','','运行后可在这里比较最近五次参数与读数。'));return;}
      for(const r of [...entry.runs].reverse()) {
        const res=resultFor(r);
        const card=node('div','pts-record');
        const head=node('div','pts-record-head');head.append(node('b','','第 '+r.no+' 次 · '+(res.passed?'合格':'待调整')));
        const restore=button('pts-restore','取用参数');restore.dataset.restore=String(r.no);head.append(restore);
        const vars=task.controls.map(c=>c.label+' '+r.values[c.id]+(c.unit?' '+c.unit:'')).join(' / ');
        const measures=metricsOf(res).map(m=>m.label+' '+valueText(m)).join(' / ');
        card.append(head,node('p','',vars),node('p','pts-hist-values',measures));body.append(card);
      }
    }
    function keptOptions(){
      const records=new Map();
      for(const r of [...Object.values(entry.kept),...entry.runs])records.set(r.no,r);
      return [...records.values()].sort((a,b)=>b.no-a.no);
    }
    function eligible(record,rule){
      if(rule==='pass'||rule==='fail')return resultFor(record).passed===(rule==='pass');
      if(rule==='distinct'||rule==='single'){
        const base=entry.kept.baseline;
        if(!base)return false;
        const n=changes(base,record).length;
        return rule==='single'?n===1:n>0;
      }
      return true;
    }
    function paintEvidence(){
      const section=$('.pts-evidence'),lesson=task.lesson;
      section.hidden=!lesson||!entry.runs.length;
      if(section.hidden)return;
      const comparison=$('.pts-comparisons');comparison.replaceChildren();
      const table=node('table'),head=node('tr'),thead=node('thead'),tbody=node('tbody');
      const metrics=resultFor(recent()).metrics;
      table.append(node('caption','',names[active]+' · '+task.partName+'台架 · 最近 '+entry.runs.length+' 次'));
      for(const s of ['试验',...task.controls.map(c=>c.label+' ('+c.unit+')'),...metrics.map(m=>m.label+' ('+m.unit+')'),'判定']){
        const cell=node('th','',s);cell.scope='col';head.append(cell);
      }
      for(const run of entry.runs){
        const row=node('tr'),res=resultFor(run),id=node('th'),restore=button('pts-restore','#'+run.no);
        restore.dataset.restore=run.no;restore.title='取用第 '+run.no+' 次参数';restore.setAttribute('aria-label',restore.title);
        id.scope='row';id.append(restore);row.append(id);
        for(const v of [...task.controls.map(c=>run.values[c.id]),...res.metrics.map(m=>fmt(m.value,m.digits)),res.passed?'通过':'待调整'])row.append(node('td','',v));
        tbody.append(row);
      }
      thead.append(head);table.append(thead,tbody);comparison.append(table);
      const keep=$('.pts-keep'),retained=$('.pts-kept'),choices=keptOptions(),examples=[];
      keep.replaceChildren();retained.replaceChildren();
      for(const [key,label,rule] of lesson.slots){
        const row=node('label','',label),select=node('select');select.dataset.keep=key;
        const candidates=choices.filter(r=>eligible(r,rule));
        const emptyText={pass:'待有达标记录后选择',fail:'待有过载记录后选择',single:'先选起点，再做单因素对照',distinct:'先选第一组，再改参数测试'};
        select.add(new Option(candidates.length?'选择要保留的记录':(emptyText[rule]||'选择记录'),''));
        for(const r of candidates)select.add(new Option('第 '+r.no+' 次 · '+valuesText(r),String(r.no)));
        select.disabled=!candidates.length;
        const kept=entry.kept[key];
        if(kept){
          select.value=String(kept.no);
          const line=label+' #'+kept.no+' · '+valuesText(kept)+'，'+readingsText(resultFor(kept));
          examples.push(line);retained.append(node('p','',line));
          if(task.partId==='exhaust')retained.append(window.PartPrinciples.exhaustRecord(kept.values,resultFor(kept).metrics));
        }
        row.append(select);keep.append(row);
      }
      const example=$('.pts-example');example.hidden=!examples.length;example.textContent=examples.join('。');
    }
    $('.pts-keep').addEventListener('change',event=>{
      const select=event.target.closest('[data-keep]');if(!select)return;
      const key=select.dataset.keep,row=keptOptions().find(r=>r.no===Number(select.value));
      if(row)entry.kept[key]={...row,values:{...row.values}};
      else delete entry.kept[key];
      const comparison=task.lesson.slots.find(([slot])=>slot==='comparison');
      if(key==='baseline'&&entry.kept.comparison&&comparison&&!eligible(entry.kept.comparison,comparison[2]))delete entry.kept.comparison;
      write();paintEvidence();$('.pts-keep [data-keep="'+key+'"]').focus({preventScroll:true});notify('evidence');
    });
    $('.pts-conclusion textarea').addEventListener('input',event=>{entry.conclusion=event.target.value;write();});
    $('.pts-conclusion textarea').addEventListener('change',()=>notify('evidence'));
    function fullPaint() {
      paintNav();$('.pts-breadcrumb').textContent=names[active]+' / '+task.partName;
      const fuel=task.partId==='tank';
      fuelLesson.hidden=!fuel;fuelActive=false;
      fuelContext?.dispose();
      fuelLesson.replaceChildren();
      fuelContext=fuel?window.FuelTankLesson.mount(fuelLesson,active,()=>notify('lesson')):null;

      $('.pts-title').textContent=task.title;
      $('.pts-question').textContent=task.question;
      $('.pts-procedure').textContent=task.procedure;
      $('.pts-model-text').textContent=task.model;$('.pts-model-criterion').textContent=task.criterion;
      const knowledge=$('.pts-knowledge'),lesson=task.lesson;
      knowledge.open=false;knowledge.hidden=!lesson;
      $('.pts-start').hidden=!lesson||!onAsk;
      $('.pts-example').hidden=true;$('.pts-conclusion textarea').value=entry.conclusion||'';
      if(lesson){
        knowledge.querySelector('summary').textContent=lesson.why;
        $('.pts-law').textContent=lesson.principle;
      }
      root.querySelectorAll('.pts-lower details').forEach(d=>{d.open=false;});
      paintControls();paintResult(false);paintRecords();
    }
    function select(id,manual=false) {
      if(disposed)return false;
      const next=list.find(t=>t.partId===id);if(!next)return false;
      const clear=!inCourse(next,subject);
      if(clear)subject='';
      if(next!==task){pick(next);write();fullPaint();}
      else if(clear)paintNav();
      if(manual)onSelect?.(active,id);
      notify('select');return true;
    }
    function filterCourse(name='') {
      if(disposed)return false;
      const next=name==null?'':String(name).trim();
      if(next&&!subjects.includes(next))return false;
      subject=next;
      if(subject) $('.pts-nav').open=true;
      if(!inCourse(task,subject)) {
        const first=list.find(t=>inCourse(t,subject));
        pick(first);write();fullPaint();onSelect?.(active,first.partId);
      } else paintNav();
      notify('filter');return true;
    }
    filter.addEventListener('change',()=>filterCourse(filter.value));
    function adjust(field,commit=false) {
      const c=task.controls.find(item=>item.id===field.dataset.input);
      if(!c)return;
      if(field.type==='number'&&!commit&&(field.value===''||!field.validity.valid))return;
      const v=bounded(c,field.value===''?entry.values[c.id]:field.value);
      for(const peer of controlArea.querySelectorAll('[data-input]')) if(peer.dataset.input===c.id && (peer!==field||commit))peer.value=v;
      if(entry.values[c.id]===v)return;
      entry.values[c.id]=v;write();paintResult();notify('edit');
    }
    controlArea.addEventListener('input',e=>adjust(e.target));
    controlArea.addEventListener('change',e=>adjust(e.target,true));
    nav.addEventListener('click',e=>{
      const b=e.target.closest('[data-part]');if(!b)return;
      select(b.dataset.part,true);$('.pts-nav').open=false;
      $('.pts-title').focus({preventScroll:true});
    });
    $('.pts-run').addEventListener('click',()=>{
      const result=task.evaluate(entry.values);
      const record={at:Date.now(),no:++entry.serial,values:{...entry.values},passed:result.passed};
      entry.runs=[...entry.runs,record].slice(-LIMIT);entry.passed=entry.passed||result.passed;
      write();paintNav();paintResult();paintRecords();notify('run');
    });
    $('.pts-reset').addEventListener('click',()=>{entry.values=inputs(task);write();paintControls();paintResult();notify('reset');});
    $('.pts-start').addEventListener('click',event=>{
      const shot=snapshot();
      onAsk?.(shot,'我在'+names[active]+'的'+task.partName+'台架上，给我一个起点。',event.currentTarget,{kind:'start',hint:task.lesson.start(shot.values)});
    });
    readout.addEventListener('change',e=>{
      if(!e.target.matches('.pts-axis-select'))return;
      focusControl=Number(e.target.value);paintResult();readout.querySelector('.pts-axis-select')?.focus({preventScroll:true});
    });
    readout.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-metric')){focusMetric=Number(b.dataset.metric);paintResult();readout.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});}
      if(b.hasAttribute('data-ask')){
        const shot=snapshot();
        if(task.lesson){
          const run=recent(),res=resultFor(run);
          const question='帮我分析'+runTitle(run)+'的结果。'+valuesText(run)+'，'+readingsText(res)+'。';
          const previous=entry.runs.slice(0,-1).reverse().find(p=>changes(p,run).length===1);
          let contrast='';
          if(previous){
            const field=changes(previous,run)[0];
            contrast='与本台架第 '+previous.no+' 次相比，只改了'+field.label+'（'+previous.values[field.id]+' → '+run.values[field.id]+' '+field.unit+'）。当时'+readingsText(resultFor(previous))+'。';
          }
          const hint=runTitle(run)+'，'+valuesText(run)+'。'+readingsText(res)+'。验收要求为'+task.criterion+contrast+task.lesson.analyze(run.values,res.metrics,res);
          onAsk?.({...shot,values:{...run.values},dirty:false},question,b,{kind:'analysis',hint});
        }else onAsk?.(shot,'请结合「'+shot.title+'」这次测到的读数，'+(shot.passed?'解释方案为什么合格。':'帮我判断下一次应调整哪个参数。'),b);
      }
    });
    root.addEventListener('click',e=>{
      const b=e.target.closest('[data-restore]');if(!b)return;
      const row=entry.runs.find(r=>r.no===Number(b.dataset.restore));if(!row)return;
      entry.values=inputs(task,row.values);write();paintControls();paintResult();notify('history');
    });
    $('.pts-locate').addEventListener('click',()=>onLocate?.(active,task.partId));
    function setType(value) {
      const next=typeId(value);if(disposed||!Object.hasOwn(names,next))return false;
      if(next!==active){active=next;initCar();$('.pts-nav').open=false;fullPaint();}
      notify('type');return true;
    }
    function dispose(){if(!disposed){fuelContext?.dispose();disposed=true;root.remove();instances.delete(host);}}
    initCar(partId);write();fullPaint();
    const api={select,setType,filterCourse,getSnapshot:snapshot,getLessonContext:()=>fuelContext&&fuelActive?fuelContext():null,dispose};instances.set(host,api);return api;
  }
  window.PartTaskStudio={mount};
})();
