(() => {
  'use strict';
  const shortNames = {frame:'车架',drive:'动力',energy:'储能',transmission:'传动',wheels:'轮组',control:'电控',body:'车身'};
  const paths = {
    frame:'m3 7 11-4 7 4-11 4Zm0 0v9l7 4 11-4V7M10 11v9m-4-9 12-4',
    drive:'M4 9h3l2-3h7l2 3h2v9H7l-2-3H3V9Zm5-5h6m5 7h2v5h-2',
    energy:'M3 7h16v11H3zM19 10h2v5h-2m-8-7-3 5h4l-2 4',
    transmission:'M4 8h14m-12 8h14m-12-11v6m7 2v6m2-14v6M7 13v6',
    wheels:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Zm0 6a3 3 0 1 0 0 6 3 3 0 1 0 0-6Zm0-5v5m7 8-5-3m-10 3 5-3',
    control:'M7 7h10v10H7zM9 3v4m5-4v4M9 17v4m5-4v4M3 9h4m-4 5h4m10-5h4m-4 5h4',
    body:'M2 13l2-4 4-1 3-3h5l4 5 2 2v4h-3m-11 0h6m-11 0H2v-3Zm3-1a2 2 0 1 0 0 4 2 2 0 1 0 0-4Zm11 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z'
  };
  const typeNames = {hev:'48 V P0 轻混',bev:'纯电',ice:'燃油'};
  const typeSpecs = {
    hev:{drive:'发动机驱动前轮，48 V 启动发电机经皮带向曲轴助力。',energy:'燃油箱供给发动机，0.50 kWh 电池向启动发电机供电。',transmission:'曲轴经离合器、六速变速器和半轴驱动前轮。',control:'助力与回收请求、SOC 限制与轮速反馈。源模型以功能接口表示电控，没有独立 ECU 网格。'},
    ice:{drive:'发动机输出转矩，经前轴传动机构送到车轮。',control:'核对控制器与线束的安装依赖。源模型未单列 ECU 网格。'},
    bev:{drive:'后部驱动电机把电能转化为机械能。'}
  };
  const ids=Object.keys(shortNames);
  const typeId=value=>value==='hybrid'?'hev':value;
  const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
  const mounts=new WeakMap();

  function mount(host,{type='hev',onSelect,onLocate,onActivity,onAskTutor,onVerify,states={}}={}) {
    mounts.get(host)?.dispose();
    let disposed=false;
    let active=typeNames[typeId(type)]?typeId(type):'hev';
    function draft() {
      if (!states[active] || typeof states[active]!=='object') states[active]={};
      const state=states[active];
      if (!state.projectBuild) {
        window.VehicleProjectModel.view(state);
        state.projectBuild.drafts.architecture.car=active;
      }
      if (!state.motorBuild) {
        window.MotorBuildState.choose(state,'type',active);
        window.MotorBuildState.setSpread(state,.54);
      }
      state.type=active;
      return state;
    }
    const root=document.createElement('div');
    root.className='la-bench';
    root.innerHTML='<div class="la-header"><div class="la-titles"><h2>整车装配台</h2><p></p></div><div class="la-progress" aria-live="polite"><span></span><div aria-hidden="true">'+ids.map(()=>'<i></i>').join('')+'</div></div></div>'+
      '<div class="la-main"><div class="la-figure"><div class="la-model" aria-label="装配示意图，拖入总成以安装"></div><div class="la-figure-foot"><span class="la-model-label"></span><label>合拢 <input type="range" min="0" max="100" value="54" aria-label="装配示意图展开程度"> 展开</label></div></div>'+
      '<div class="la-work"><div class="la-detail"><div class="la-part-head"><h3></h3><span class="la-state"></span></div>'+
      '<p class="la-desc"></p><div class="la-conditions"></div>'+
      '<div class="la-actions"><button class="la-forward" type="button" data-next-step hidden></button><button class="la-action" type="button" data-toggle></button></div>'+
      '<div class="la-message"><output class="la-feedback" aria-live="polite"></output><button type="button" class="context-tutor la-ask" data-ask-error hidden>请导师诊断 ↗</button></div>'+
      '<details class="la-more"><summary>查看参数与安装位置</summary><div class="la-params"><label class="la-variant"><span></span><select></select></label><button class="la-locate" type="button" data-locate>在整车图中定位 ↑</button></div></details></div>'+
      '<div class="la-parts"><div class="la-tray-head">选择总成<span>也可拖入样车</span></div><div class="la-tray" role="group" aria-label="可装配总成">'+ids.map(id=>'<button class="la-module" type="button" data-part="'+id+'" draggable="true" aria-pressed="false">'+icon(id)+'<span>'+shortNames[id]+'</span><i aria-hidden="true">✓</i></button>').join('')+'</div></div></div></div>';
    host.replaceChildren(root);
    const get=selector=>root.querySelector(selector);
    const all=selector=>[...root.querySelectorAll(selector)];
    const stage=get('.la-model');
    let view=window.MotorPowertrainAtlas.mountAssembly(stage,{onSelect:id=>select(id,true)});
    const chips=all('.la-module'), progress=all('.la-progress i');
    const config=get('.la-variant select'), conditions=get('.la-conditions');
    const action=get('.la-action'), feedback=get('.la-feedback'), forward=get('[data-next-step]');
    const spread=get('.la-figure-foot input');
    get('[data-locate]').hidden=typeof onLocate!=='function';
    function message(text,tone='') {
      feedback.dataset.tone=tone;
      feedback.textContent=text;
      get('[data-ask-error]').hidden=!(text && tone==='error' && onAskTutor);
    }
    function render() {
      if (disposed) return;
      const vm=window.MotorBuildState.view(draft());
      const part=vm.modules.find(item=>item.id===vm.selected);
      const count=vm.installed.length;
      const ready=vm.modules.find(item=>!item.installed && !item.blockedBy.length);
      get('.la-titles p').textContent=count===0?'先装入车架，再逐件装上其他总成。':count===ids.length?'七个总成已装齐。':'选一个可装的总成，继续搭建样车。';
      forward.hidden=!part.installed || (!ready && !onVerify);
      forward.dataset.nextPart=ready?.id||'';
      forward.textContent=ready?'选择'+ready.name+' →':'验证满载爬坡 →';
      get('.la-progress span').textContent='已装入 '+count+' / '+ids.length+' 个总成';
      progress.forEach((el,i)=>el.classList.toggle('la-filled',i<count));
      get('.la-model-label').textContent=typeNames[active]+' · 装配示意';
      spread.value=Math.round(vm.spread*100);
      for (const chip of chips) {
        const id=chip.dataset.part, installed=vm.installed.includes(id);
        chip.setAttribute('aria-pressed',String(id===part.id));
        chip.dataset.installed=String(installed);
        const available=!installed && vm.modules.find(item=>item.id===id).blockedBy.length===0;
        chip.dataset.ready=String(available);
        chip.setAttribute('aria-label',shortNames[id]+'，'+(installed?'已装入':available?'可装入':'等待前置总成'));
      }
      get('.la-part-head h3').textContent=part.name;
      const status=get('.la-state');
      status.textContent=part.installed?'已装入':part.blockedBy.length?'需先装其他总成':'可装入';
      status.dataset.installed=String(part.installed);
      get('.la-desc').textContent=typeSpecs[active]?.[part.id]||part.summary;
      conditions.replaceChildren();
      const blocked=part.installed?part.removalBlockers:part.blockedBy;
      const hint=document.createElement('span');
      conditions.hidden=!blocked.length;
      hint.textContent=part.installed?'拆卸前先移出':'需要先装入';
      conditions.append(hint);
      for (const id of blocked) {
        const b=document.createElement('button');
        b.type='button';b.dataset.prereq=id;b.textContent=shortNames[id];conditions.append(b);
      }
      const v=part.variant;
      const hasVariant=Boolean(v&&v.key!=='type');
      get('.la-more').hidden=!hasVariant && !onLocate;
      get('.la-more summary').textContent=hasVariant?(onLocate?'查看参数与安装位置':'查看参数'):'查看安装位置';
      get('.la-variant').hidden=!hasVariant;
      if (v && v.key!=='type') {
        get('.la-variant span').textContent=v.label;
        config.replaceChildren(...v.options.map(o=>new Option(o.label,o.value)));
        config.value=v.value;
        config.dataset.key=v.key;
      }
      action.textContent=part.installed?'拆下'+shortNames[part.id]:'装入'+shortNames[part.id];
      action.dataset.installed=String(part.installed);
      action.dataset.blocked=String(!part.installed && part.blockedBy.length>0);
      view.update(vm);
    }
    function select(id,notify=false) {
      if (disposed||!window.MotorBuildState.select(draft(),id)) return false;
      message('');render();
      if (notify) onSelect?.(id);
      return true;
    }
    function toggle(id,drop=false) {
      const state=draft();
      if (drop&&state.motorBuild.installed.includes(id)) {
        message(shortNames[id]+'已在装配台上。','ok');onActivity?.();
        return;
      }
      const result=window.MotorBuildState.toggle(state,id);
      render();
      const complete=result.ok && state.motorBuild.installed.length===ids.length;
      message(complete?'七个总成已全部装入。':result.message,result.ok?'ok':'error');
      onActivity?.();
    }
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');if (!b) return;
      if (b.dataset.part || b.dataset.prereq) select(b.dataset.part||b.dataset.prereq,true);
      else if (b.hasAttribute('data-next-step')) {
        if (b.dataset.nextPart) {
          select(b.dataset.nextPart,true);action.focus({preventScroll:true});
        } else onVerify?.(b);
      }
      else if (b.hasAttribute('data-ask-error')) onAskTutor?.(b);
      else if (b.hasAttribute('data-toggle')) toggle(draft().motorBuild.selected);
      else if (b.hasAttribute('data-locate')) onLocate?.(draft().motorBuild.selected);
    });
    config.addEventListener('change',()=>{
      const result=window.MotorBuildState.choose(draft(),config.dataset.key,config.value);
      render();message(result.message,result.ok?'ok':'error');onActivity?.();
    });
    spread.addEventListener('input',()=>{
      const value=Number(spread.value)/100;
      window.MotorBuildState.setSpread(draft(),value);view.setSpread(value);
    });
    let dragging=null;
    root.addEventListener('dragstart',e=>{
      const b=e.target.closest('.la-module');
      if (!b||!e.dataTransfer) return;
      dragging=b.dataset.part;e.dataTransfer.effectAllowed='copy';
      e.dataTransfer.setData('text/plain',dragging);
    });
    root.addEventListener('dragend',()=>{dragging=null;stage.classList.remove('la-drop');});
    stage.addEventListener('dragover',e=>{
      if (!dragging) return;
      e.preventDefault();e.dataTransfer.dropEffect='copy';stage.classList.add('la-drop');
    });
    stage.addEventListener('dragleave',e=>{if (!stage.contains(e.relatedTarget)) stage.classList.remove('la-drop');});
    stage.addEventListener('drop',e=>{
      const id=dragging;
      if (!ids.includes(id)) return;
      e.preventDefault();dragging=null;stage.classList.remove('la-drop');
      select(id,true);toggle(id,true);
    });
    function snapshot() {
      const vm=window.MotorBuildState.view(draft());
      const part=vm.modules.find(item=>item.id===vm.selected);
      const nameById=Object.fromEntries(vm.modules.map(item=>[item.id,item.name]));
      const list=ids=>ids.map(id=>nameById[id]);
      const v=part.variant && part.variant.key!=='type' ? part.variant : null;
      const choice=v?.options.find(item=>item.value===v.value);
      return {
        id:part.id, name:part.name, summary:typeSpecs[active]?.[part.id]||part.summary,
        installed:part.installed, installedNames:list(vm.installed), count:vm.installed.length, total:vm.modules.length,
        blockedBy:list(part.blockedBy), removalBlockers:list(part.removalBlockers), prerequisites:list(part.prerequisites),
        readyNames:vm.modules.filter(item=>!item.installed&&!item.blockedBy.length).map(item=>item.name),
        feedback:feedback.textContent,feedbackTone:feedback.dataset.tone||'',
        variant:v?{label:v.label,value:choice?.label||v.value,options:v.options.map(item=>item.label)}:null
      };
    }
    function start() {
      const vm=window.MotorBuildState.view(draft());
      const selected=vm.modules.find(part=>part.id===vm.selected);
      if (selected && !selected.installed && !selected.blockedBy.length) return;
      const ready=vm.modules.find(part=>!part.installed && !part.blockedBy.length);
      if (ready) select(ready.id,true);
    }
    const api={start,select,snapshot,getState:draft,refresh:render,setType(value) {
      const next=typeId(value);
      if (disposed||!typeNames[next]) return false;
      if (next===active) return true;
      active=next;message('');render();return true;
    },dispose(){
      if (disposed) return;
      disposed=true;view.dispose();root.remove();mounts.delete(host);
    }};
    mounts.set(host,api);render();return api;
  }
  window.LayoutAssembly={mount};
})();
