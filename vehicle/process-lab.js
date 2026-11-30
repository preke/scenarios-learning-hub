(() => {
  'use strict';
  const project = () => window.VehicleProjectModel;
  const stages = ['manufacture','assembly'];
  const pointerBindings=new WeakMap();
  const operations = [
    {id:'fixture',name:'定位车架',needs:[]},
    {id:'mount',name:'装入动力模块',needs:['fixture']},
    {id:'wheels',name:'安装轮端',needs:['fixture']},
    {id:'wire',name:'连接控制线束',needs:['mount','wheels']},
    {id:'close',name:'合上检修盖',needs:[]},
    {id:'pulse',name:'转动轮端并采样',needs:['wire','wheels']}
  ];
  const op = id => operations.find(item=>item.id===id);
  const range = (value,min,max) => Number.isFinite(value) && value>=min && value<=max;
  const format = value => Number(value).toFixed(2);
  const row = (label,value) => ({label,value});
  function view(state,step) {
    if (!stages.includes(step)) return null;
    const spec=project().processContext(state,step);
    const book=state.projectBuild;
    book.processDrafts ||= {};
    let draft=book.processDrafts[step];
    if (draft?.key!==spec.key) {
      const prior=book.drafts[step];
      draft=step==='manufacture' ?
        {key:spec.key,supply:prior.supply==='buy'?'buy':'make',spacing:spec.nominal-1} :
        {key:spec.key,order:['fixture'],calibration:spec.pulses*2,turns:1};
      book.processDrafts[step]=draft;
    }
    return {spec,draft,history:book.processTrials?.[step] || [],result:book.attempts[step] || null};
  }
  function set(state,step,key,value) {
    const model=view(state,step);
    if (!model?.spec.permitted) return false;
    const {draft,spec}=model;
    if (step==='manufacture' && key==='supply' && ['make','buy'].includes(value)) {
      draft.supply=value;
      return true;
    }
    if (value==='' || value==null) return false;
    const v=Number(value);
    if ((step==='manufacture' && key==='spacing' && range(v,spec.nominal-5,spec.nominal+5))
      || (step==='assembly' && key==='calibration' && Number.isInteger(v) && range(v,1,128))
      || (step==='assembly' && key==='turns' && Number.isInteger(v) && range(v,1,5))) {
      draft[key]=Math.round(v*100)/100;
      return true;
    }
    return false;
  }
  function orderOf(state) {
    const {draft,spec}=view(state,'assembly');
    return spec.permitted?draft.order:null;
  }
  function add(state,id,at) {
    const order=orderOf(state);
    if (!op(id) || !order || order.includes(id)) return false;
    const position=at===undefined?order.length:at;
    if (!Number.isInteger(position) || !range(position,0,order.length)) return false;
    order.splice(position,0,id);return true;
  }
  function sequence(state,from,to) {
    const order=orderOf(state);
    if (!order || ![from,to].every(i=>Number.isInteger(i) && range(i,0,order.length-1)) || from===to) return false;
    order.splice(to,0,order.splice(from,1)[0]);return true;
  }
  function remove(state,index) {
    const order=orderOf(state);
    if (!order || !Number.isInteger(index) || !range(index,0,order.length-1)) return false;
    order.splice(index,1);return true;
  }
  const check=(label,target,observation,pass)=>({label,target,observation,pass,prediction:'',residual:'',rework:''});
  function inspect(d,s) {
    const make=d.supply==='make', method=make?'自制首件':'定制来料';
    const measured=Math.round((d.spacing+(make?.18:-.25))*100)/100;
    const milli=Math.round((measured-s.nominal)*100);
    const ok=Math.abs(milli)<=Math.round(s.tolerance*100);
    const inspectionReading=format(measured)+' mm';
    const residual=(milli>0?'+':'')+format(milli/100)+' mm';
    const summary=inspectionReading+(ok?' · 孔距合格':' · 孔距超差');
    const setup=method+' · 设定 '+format(d.spacing)+' mm';
    return {ok,summary,setup,inspectionReading,part:s.part,
      text:ok?'模拟孔距落在图样公差内，这张检验记录已随安装板进入总装。':
        '模拟孔距比图样'+(milli>0?'大 ':'小 ')+format(Math.abs(milli/100))+' mm。反向调整设定量，再试制一个首件对照。',
      checks:[{...check('两孔中心距',s.nominal+' ± '+format(s.tolerance)+' mm',inspectionReading,ok),residual}],
      artifact:ok?[row('零件',s.part),row('工艺设定',setup),row('检验单',summary)]:[]};
  }
  function commission(d,s) {
    const done=new Set(), checks=[];
    const count=d.turns*s.pulses, sensed=count/d.calibration;
    let failure='',signalReading='';
    for (const [i,id] of d.order.entries()) {
      const item=op(id);
      const missing=item.needs.filter(x=>!done.has(x));
      let result='';
      if (missing.length) failure='先完成'+missing.map(x=>op(x).name).join('、')+'，'+item.name+'才能取得所需输入。';
      else if (['mount','wire'].includes(id) && done.has('close')) failure='检修盖已合上，操作口被遮挡。将合盖移至动力模块和线束就位之后。';
      else if (id==='pulse') {
        signalReading=format(sensed)+' 圈';
        result=count+' 个脉冲，控制器回读 '+signalReading;
        if (Math.abs(sensed-d.turns)>.005) failure='模拟轮端转 '+d.turns+' 圈，采到 '+count+' 个脉冲，控制器回读 '+signalReading+'。用脉冲数除以模拟圈数，修正每转脉冲设置。';
      }
      checks.push(check('第 '+(i+1)+' 步 · '+item.name,id==='pulse'?'回读 '+format(d.turns)+' 圈':'可执行',result || failure || '已执行',!failure));
      if (failure) break;
      done.add(id);
    }
    if (!failure && done.size<operations.length) {
      failure='尚有工序未执行：'+operations.filter(x=>!done.has(x.id)).map(x=>x.name).join('、')+'。';
      checks.push(check('工序完整性','六项工序均完成',failure,false));
    }
    const ok=!failure;
    const summary=ok?'六项工序完成 · 轮端回读 '+signalReading:signalReading?'轮端回读 '+signalReading+' · 待校准':'装配暂未完成';
    const setup=d.order.map(id=>op(id).name).join(' → ')+' · '+d.calibration+' 脉冲/转，模拟 '+d.turns+' 圈';
    return {ok,text:failure || '装配和轮速回读均通过。试验记录已绑定这辆样车，可以进行整车验收。',summary,checks,setup,signalReading,
      artifact:ok?[row('装配顺序',d.order.map(id=>op(id).name).join(' → ')),row('控制器标定',d.calibration+' 脉冲/转'),row('模拟回读',count+' 个脉冲 · '+signalReading)]:[]};
  }
  function run(state,step) {
    const m=view(state,step);
    if (!m?.spec.permitted) return null;
    const record=step==='manufacture'?inspect(m.draft,m.spec):commission(m.draft,m.spec);
    record.processKey=JSON.stringify(m.draft);
    record.method=step==='manufacture'?m.draft.supply:null;
    return project().recordProcess(state,step,record);
  }
  window.MotorProcessModel={view,set,add,sequence,remove,run};

  const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function fixture({spec:s,draft:d}) {
    const min=s.nominal-5,max=s.nominal+5;
    return '<section class="pr-work"><header><h3>安装板试制台</h3><span>'+esc(s.part)+'</span></header>'+
      '<p>拖动右侧定位孔或直接输入中心距。运行后按测得的偏差补偿下一件。图中仅放大显示孔距调整量。</p>'+
      '<div class="pr-supply" aria-label="零件来源">'+[['make','按图自制'],['buy','按图定制采购']].map(([id,text])=>
        '<button type="button" data-process-supply="'+id+'" aria-pressed="'+(d.supply===id)+'">'+text+'</button>').join('')+'</div>'+
      '<div class="pr-plate"><span class="pr-datum">基准孔 A</span><div class="pr-hole" aria-hidden="true"></div>'+
      '<div class="pr-dimension" aria-hidden="true"></div><span class="pr-adjust">可调孔 B</span>'+
      '<input type="range" aria-label="拖动定位孔 B，调整中心距" min="'+min+'" max="'+max+'" step="0.01" value="'+d.spacing+'" data-process-slider></div>'+
      '<div class="pr-settings"><label>设定中心距 <span><input type="number" required data-process-spacing step="0.01" min="'+min+'" max="'+max+'" value="'+format(d.spacing)+'"> mm</span></label>'+
      '<div>图样中心距 <strong>'+s.nominal+' ± '+format(s.tolerance)+' mm</strong></div></div>'+
      '<button class="pr-run" type="button" data-process-run>试制并测量此件</button></section>';
  }
  function slot(i) {
    return '<div class="pr-drop" data-process-drop="'+i+'" aria-hidden="true"></div>';
  }
  function assembly({draft:d}) {
    return '<section class="pr-work"><header><h3>装配与轮速联调台</h3></header>'+
      '<p>从左侧拖入工序，或点击工序加入。把已排好的工序拖到另一处即可换序。检修盖会遮挡动力模块与线束的安装口。</p>'+
      '<div class="pr-flow"><section><h4>可用工序</h4><div class="pr-palette">'+operations.map(o=>
        '<button type="button" draggable="'+!d.order.includes(o.id)+'" data-process-add="'+o.id+'"'+(d.order.includes(o.id)?' disabled':'')+'>'+esc(o.name)+'</button>').join('')+'</div></section>'+
      '<section><h4>我的装配顺序</h4><ol class="pr-order">'+d.order.map((id,i)=>
        '<li draggable="true" data-process-index="'+i+'">'+slot(i)+'<div class="pr-item"><span class="pr-i">'+(i+1)+'</span><b>'+esc(op(id).name)+'</b><div>'+
        '<button type="button" data-process-up="'+i+'" aria-label="前移'+esc(op(id).name)+'"'+(i===0?' disabled':'')+'>↑</button>'+
        '<button type="button" data-process-down="'+i+'" aria-label="后移'+esc(op(id).name)+'"'+(i===d.order.length-1?' disabled':'')+'>↓</button>'+
        '<button type="button" data-process-remove="'+i+'" aria-label="移除'+esc(op(id).name)+'">×</button></div></div></li>').join('')+'</ol>'+
        '<div class="pr-end" data-process-drop="'+d.order.length+'">'+(d.order.length?'拖到末尾':'将第一道工序拖到这里')+'</div></section></div>'+
      '<div class="pr-settings"><label>控制器标定值 <span><input type="number" required data-process-calibration min="1" max="128" step="1" value="'+d.calibration+'"> 脉冲/转</span></label>'+
      '<label>模拟轮端转数 <span><input type="number" required data-process-turns min="1" max="5" step="1" value="'+d.turns+'"> 圈</span></label></div>'+
      '<button class="pr-run" type="button" data-process-run>执行工序并读取轮速</button></section>';
  }
  function log(rows) {
    if (!rows.length) return '';
    return '<details class="pr-history"><summary>本工序的试验记录（'+rows.length+'）</summary><ol>'+rows.slice().reverse().map(r=>
      '<li><strong>试验 '+r.number+' · '+esc(r.summary)+'</strong><span>'+esc(r.prototype)+' · '+esc(r.setup)+'</span></li>').join('')+'</ol></details>';
  }
  function render(host,step,state,commit,refresh) {
    if (!host || !stages.includes(step)) return;
    const m=view(state,step);
    const binding=pointerBindings.get(host);
    if (binding && (step!=='assembly' || !m.spec.permitted)) {
      binding.dispose();
      pointerBindings.delete(host);
    }
    if (!m.spec.permitted) {host.replaceChildren();return;}
    const redraw=()=>render(host,step,state,commit,refresh);
    const focusAfter=selector=>{redraw();if(selector) host.querySelector(selector)?.focus({preventScroll:true});};
    host.innerHTML=(step==='manufacture'?fixture(m):assembly(m))+log(m.history);
    const spacing=host.querySelector('[data-process-spacing]'), slider=host.querySelector('[data-process-slider]');
    function persist(el,strict) {
      const key=el===spacing || el===slider?'spacing':el.matches('[data-process-turns]')?'turns':'calibration';
      if ((el.validity && !el.validity.valid) || !set(state,step,key,el.value)) {
        if (strict) el.reportValidity?.();
        return false;
      }
      if (el===slider) spacing.value=format(view(state,step).draft.spacing);
      if (el===spacing) slider.value=String(view(state,step).draft.spacing);
      commit();return true;
    }
    host.oninput=e=>{if(e.target.matches('input')) persist(e.target,false);};
    host.onchange=e=>{if(e.target.matches('input'))persist(e.target,true);};
    host.onclick=e=>{
      const b=e.target.closest('button');
      if (!b || b.disabled || !host.contains(b)) return;
      const d=b.dataset;
      if ('processRun' in d) {
        for(const el of host.querySelectorAll('input[type=number]')) {
          if (el.value==='') {el.setCustomValidity?.('请输入试验值。');el.reportValidity?.();el.setCustomValidity?.('');return;}
          if (!persist(el,true)) return;
        }
        run(state,step);commit();if(refresh)refresh();else redraw();
      } else if ('processSupply' in d) {
        set(state,step,'supply',d.processSupply);commit();focusAfter('[data-process-supply="'+d.processSupply+'"]');
      } else {
        let index=0;
        if ('processAdd' in d) {add(state,d.processAdd);index=view(state,step).draft.order.length-1;}
        else if ('processUp' in d) {index=Number(d.processUp)-1;sequence(state,index+1,index);}
        else if ('processDown' in d) {index=Number(d.processDown)+1;sequence(state,index-1,index);}
        else if ('processRemove' in d) {index=Number(d.processRemove);remove(state,index);}
        else return;
        commit();focusAfter('[data-process-remove="'+index+'"]');
      }
    };
    if (step!=='assembly') return;
    function dragSource(target) {
      const source=target?.closest('[draggable="true"]');
      const button=target?.closest('button');
      return source && host.contains(source) && (!button || button===source) ? source : null;
    }
    function insertion(target,y) {
      if (!target || !host.contains(target)) return null;
      const gap=target.closest('[data-process-drop]');
      if (gap) return Number(gap.dataset.processDrop);
      const item=target.closest('[data-process-index]');
      if (!item) return null;
      const box=item.getBoundingClientRect();
      return Number(item.dataset.processIndex)+(y>box.top+box.height/2?1:0);
    }
    function highlight(source,at) {
      host.querySelector('.pr-active-drop')?.classList.remove('pr-active-drop');
      if (at!=null) host.querySelector('[data-process-drop="'+at+'"]')?.classList.add('pr-active-drop');
    }
    function drop(source,at) {
      if (!host.contains(source)) return;
      const from=Number(source.dataset.processIndex);
      const changed=source.hasAttribute('data-process-add') ? add(state,source.dataset.processAdd,at) :
        sequence(state,from,from<at?at-1:at);
      if (changed) {commit();redraw();}
    }
    function clear(){highlight(null,null);}
    let dragged=null;
    host.ondragstart=e=>{
      dragged=dragSource(e.target);
      if (!dragged || !e.dataTransfer) return;
      e.dataTransfer.setData('text/plain',dragged.textContent.trim());
      e.dataTransfer.effectAllowed=dragged.hasAttribute('data-process-add')?'copy':'move';
    };
    host.ondragover=e=>{
      if(!dragged) return;
      const at=insertion(e.target,e.clientY);
      highlight(dragged,at);
      if(at!==null) e.preventDefault();
    };
    host.ondragend=()=>{dragged=null;clear();};
    host.ondrop=e=>{
      const at=insertion(e.target,e.clientY);if (!dragged || at===null) return;
      e.preventDefault();
      const source=dragged;
      dragged=null;clear();drop(source,at);
    };
    if (binding) binding.drop=drop;
    else if (window.MotorPointerDrag) {
      // Keep the root listener through redraw so it also consumes the click following a drag.
      const entry={drop};
      entry.dispose=window.MotorPointerDrag.bind(host,{
        source:dragSource,hit:(x,y,target)=>insertion(target,y),highlight,
        drop:(source,slot)=>entry.drop(source,slot),clear
      });
      pointerBindings.set(host,entry);
    }
  }
  function context(state,step) {
    if (!stages.includes(step) || !project().processContext(state,step).permitted) return null;
    const {draft,spec,result}=view(state,step);
    const settings=step==='manufacture' ?
      [draft.supply==='make'?'按图自制':'按图定制采购','设定中心距 '+format(draft.spacing)+' mm',
        '图样 '+spec.nominal+' ± '+format(spec.tolerance)+' mm'] :
      ['工序顺序 '+(draft.order.map(id=>op(id).name).join(' → ') || '待安排'),
        '控制器 '+draft.calibration+' 脉冲/转','模拟轮端 '+draft.turns+' 圈'];
    return {settings,latest:result?{setup:result.setup || '',summary:result.summary,text:result.text}:null,
      changed:Boolean(result && result.processKey!==JSON.stringify(draft)),checks:result?.checks || []};
  }
  window.MotorProcessLab={render,context};
})();
