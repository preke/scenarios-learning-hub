/* Low-speed gradeability exercise for the Motor Lab teaching prototype. */
(() => {
  'use strict';
  const partNames = {frame:'车架',drive:'动力总成',energy:'储能总成',transmission:'传动总成',wheels:'轮端与悬架',control:'电控与线束',body:'车身覆盖件'};
  const carNames = {hev:'48 V 轻混',ice:'燃油',bev:'纯电'};
  const surfaces = {dry:['干燥路面',0.75], wet:['湿滑路面',0.35], snow:['低附着路面',0.15]};
  const decimal = (n,places=0) => Number(n).toLocaleString('zh-CN',{maximumFractionDigits:places});
  const force = n => decimal(n)+' N';
  const signed = n => (n>0?'+':'')+decimal(n);
  const instances = new WeakMap();
  function figure() {
    return `<svg class="gm-ramp" viewBox="0 0 300 128" role="img" aria-label="坡道上的车辆沿坡面向右上方行驶">
      <path d="M14 112H286" stroke="#afc4bc" stroke-dasharray="4 4"/>
      <path data-gm-hill fill="#deebe3" stroke="#9bb7a9"/>
      <g data-gm-car><path fill="#1d6860" d="M-33 -10l5 -10 12 -2 8 -11h21l11 12 11 5v8h-68z"/><path fill="#dbece3" d="M-8 -23l6 -8h13l7 8z"/>
      <g fill="#304742" stroke="#f8fcf8" stroke-width="1.6"><circle cx="-20" cy="-6" r="6"/><circle cx="21" cy="-6" r="6"/></g>
      <path d="M37 -12h28m-6 -5 6 5-6 5" fill="none" stroke="#14786b" stroke-width="2.8"/><path d="M-36 -12h-28m6 -5-6 5 6 5" fill="none" stroke="#a36238" stroke-width="2.8"/></g>
      <text x="282" y="124" text-anchor="end" fill="#4c655b" font-size="11" data-gm-svg-slope></text></svg>`;
  }
  function limits(car) {
    const needed=['curb','payloadCapacity','torqueLimit','wheelRadius','efficiency','rolling','ratio'];
    return car && Object.hasOwn(carNames,car.type) && needed.every(key=>Number.isFinite(Number(car[key]))) && car.curb>0 && car.wheelRadius>0 && car.ratio>0 && car.efficiency>0 && car.payloadCapacity>=0;
  }
  function setup(car) {return {payload:Number(car.payloadCapacity),grade:22,grip:'dry',power:100};}
  function runModel(car,inputs,mode) {
    const theta=Math.atan(inputs.grade/100), mass=Number(car.curb)+inputs.payload;
    const normal=mass*9.81*Math.cos(theta), gradeForce=mass*9.81*Math.sin(theta), rollingForce=normal*Number(car.rolling);
    const wheelForce=Number(car.torqueLimit)*inputs.power/100*car.ratio*car.efficiency/car.wheelRadius;
    // The teaching load share is fixed for the single driven axle.
    const drivenShare=.55;
    const adhesionLimit=surfaces[inputs.grip][1]*normal*drivenShare;
    const availableForce=Math.min(wheelForce,adhesionLimit), requiredForce=gradeForce+rollingForce;
    const margin=availableForce-requiredForce;
    const overload=inputs.payload>car.payloadCapacity;
    const limit=overload?'payload':margin<0?(wheelForce<=adhesionLimit?'torque':'grip'):'pass';
    const diagnosis={payload:'载荷超过本车预算 '+decimal(inputs.payload-car.payloadCapacity)+' kg。先回到允许载荷，再判断坡度和传动比。',
      torque:'轮端转矩不足。保持载荷、坡度与路面不变，提高总传动比或转矩请求后复测。',
      grip:'驱动轮先达到附着上限。检查路面附着或降低坡度；继续增大总传动比无法提高这一上限。',
      pass:'有效牵引力覆盖坡向重力和滚动阻力。保持样车配置，逐步增加坡度，观察余量何时变为负值。'}[limit];
    const vehicle={type:car.type,frame:car.frame,ratio:Number(car.ratio),capacity:car.capacity,energy:car.energy,curb:Number(car.curb),payloadCapacity:Number(car.payloadCapacity),installed:[...new Set(car.installed||[])],torqueLimit:Number(car.torqueLimit),wheelRadius:Number(car.wheelRadius),efficiency:Number(car.efficiency),rolling:Number(car.rolling)};
    return {kind:'grade',id:globalThis.crypto?.randomUUID?.()||('grade-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),timestamp:new Date().toISOString(),type:car.type,mode,ok:limit==='pass',limit,diagnosis,vehicle,inputs:{...inputs},metrics:{mass,wheelForce,adhesionLimit,availableForce,gradeForce,rollingForce,requiredForce,margin,drivenShare}};
  }
  function corresponds(record,car,draft){
    if(!record||!record.vehicle||!record.inputs)return false;
    const v=record.vehicle;
    return Object.keys(draft).every(k=>draft[k]===record.inputs[k]) &&
      ['type','frame','energy','capacity'].every(k=>v[k]===car[k]) &&
      ['ratio','curb','payloadCapacity','torqueLimit','wheelRadius','efficiency','rolling'].every(k=>Number(v[k])===Number(car[k])) &&
      [...(v.installed||[])].sort().join('|')===[...new Set(car.installed||[])].sort().join('|');
  }
  function mount(root,options) {
    if(!root||typeof options?.getVehicle!=='function')throw Error('坡道任务需要样车配置。');
    instances.get(root)?.dispose();
    const {getVehicle,patchVehicle,getHistory,commitRun,onAsk}=options;
    const box=document.createElement('section');box.className='grade-mission';
    box.innerHTML=`<header class="gm-head"><h2>满载样车能爬上这段坡吗？</h2><span data-gm-spec></span></header>
    <div class="gm-grid"><div class="gm-controls">
      <dl class="gm-condition"><div><dt data-gm-load-type>额定满载</dt><dd data-gm-payload-display></dd></div><div><dt>坡度</dt><dd data-gm-slope-display></dd></div><div><dt>样车总传动比</dt><dd><span data-gm-ratio-display></span><span data-gm-ratio-row hidden><select data-grade-ratio aria-label="样车总传动比"><option value="7">7∶1</option><option value="10.5">10.5∶1</option></select></span></dd></div></dl>
      <div class="gm-action"><button type="button" data-grade-run="prediction">运行爬坡预测</button></div>
      <p class="gm-notice" role="status" data-gm-notice></p>
      <details class="gm-more" data-grade-more><summary>调整路况与载荷 · 装配校核</summary>
        <div class="gm-input-grid"><label>有效载荷（kg）<input type="number" min="0" step="1" data-grade-payload></label><div class="gm-shortcut"><button type="button" data-grade-full>取额定满载</button><small data-gm-cap></small></div>
        <label>坡度（%）<input type="number" min="0" max="35" step="0.5" data-grade-slope></label><label>路面附着<select data-grade-grip><option value="dry">干燥 · μ = 0.75</option><option value="wet">湿滑 · μ = 0.35</option><option value="snow">低附着 · μ = 0.15</option></select></label><label>输入转矩请求（%）<input type="number" min="0" max="100" step="1" data-grade-power></label></div>
        <div class="gm-assembled"><button type="button" data-grade-run="assembled">校核装配样车</button><span data-gm-ready></span></div>
      </details>
    </div><div class="gm-observe">
      <div class="gm-route">${figure()}<div class="gm-caption"><span>轮端牵引力</span><span>坡道阻力</span></div></div>
      <div class="gm-live" aria-live="polite"><strong data-gm-status></strong><p data-gm-summary></p></div>
      <div class="gm-bars" data-gm-bars hidden><div><span>有效牵引力</span><i><b data-gm-bar-drive></b></i><output data-gm-force></output></div><div><span>坡道总阻力</span><i><b data-gm-bar-load></b></i><output data-gm-load></output></div></div>
      <p class="gm-comparison" data-gm-compare hidden></p><button type="button" data-grade-ask hidden>请导师分析这次试验</button>
    </div></div>
      <details class="gm-results" data-gm-results hidden><summary>试验记录与受力明细 <span data-gm-count></span></summary><div class="gm-result-list" data-grade-history></div>
      <dl data-gm-readings></dl></details>
      <details class="gm-method"><summary>模型、单位与课程</summary><p data-gm-assumption></p><p>理论力学用于把重力分解到坡面，汽车理论用于把轴上转矩换算成轮端牵引力，并用轮胎附着限制实际输出。这里求低速匀速上坡的力平衡，忽略风阻、瞬态载荷转移和打滑过程。</p></details>`;
    root.replaceChildren(box);
    const q=selector=>box.querySelector(selector);
    const inputs=new Map(), previousCapacity=new Map(), selected=new Map(), transient=new Map(), attempted=new Map();
    let shownType=null,notice='',disposed=false;
    function current(car){
      const capacity=Number(car.payloadCapacity);
      if(!inputs.has(car.type))inputs.set(car.type,setup(car));
      const draft=inputs.get(car.type);
      if(draft.payload===previousCapacity.get(car.type))draft.payload=capacity;
      previousCapacity.set(car.type,capacity);
      return draft;
    }
    function setNotice(text){notice=text;q('[data-gm-notice]').textContent=text;}
    function log(type){
      const saved=(typeof getHistory==='function'?getHistory():[])||[];
      const combined=[...(transient.get(type)||[]),...saved.filter(r=>r?.kind==='grade'&&r.type===type&&r.metrics&&r.inputs&&r.vehicle)];
      const unique=new Map();for(const record of combined)if(!unique.has(record.id))unique.set(record.id,record);
      return [...unique.values()].sort((a,b)=>String(b.timestamp).localeCompare(String(a.timestamp)));
    }
    function recordInfo(record){
      const m=record.metrics,i=record.inputs;
      return [(record.mode==='assembled'?'装配校核':'设计预测')+'：'+carNames[record.type]+'，载荷 '+i.payload+' kg、坡度 '+i.grade+'%、转矩请求 '+i.power+'%、'+surfaces[i.grip][0]+'、传动比 '+record.vehicle.ratio+'∶1，'+(record.ok?'通过':'未通过'),
        '轮端理论力 '+force(m.wheelForce)+'，附着上限 '+force(m.adhesionLimit)+'，坡道阻力 '+force(m.requiredForce)+'，余量 '+signed(m.margin)+' N'];
    }
    function context(){
      const car=getVehicle(),title='满载样车能爬上这段坡吗？',question='这辆样车在指定工况下能否保持低速匀速上坡？';
      const criterion='载荷不超预算，且有效轮端牵引力不小于坡道总阻力。装配校核另要求七个总成齐套。';
      if(!limits(car))return {title,question,criterion,controls:[],metrics:[],checks:[],feedback:'样车参数尚未就绪。',passed:null,previous:[]};
      const draft=current(car),history=log(car.type),last=history[0],mode=attempted.get(car.type)||last?.mode;
      const missing=Object.keys(partNames).filter(k=>!(car.installed||[]).includes(k));
      const match=corresponds(last,car,draft)&&last.mode===mode;
      const controls=[spec(car),'样车总传动比 '+car.ratio+'∶1','载荷 '+draft.payload+' kg（本车满载 '+car.payloadCapacity+' kg）','坡度 '+draft.grade+'%','路面 '+surfaces[draft.grip][0],'输入转矩请求 '+draft.power+'%'];
      const metrics=match?['可用牵引力 '+force(last.metrics.availableForce),'坡道总阻力 '+force(last.metrics.requiredForce),'牵引力余量 '+signed(last.metrics.margin)+' N']:[];
      const checks=[missing.length?'装配尚缺'+missing.map(k=>partNames[k]).join('、'):'七个总成已装齐',draft.payload>car.payloadCapacity?'当前载荷超出预算':'当前载荷在预算内'];
      const feedback=match?last.diagnosis:mode==='assembled'&&missing.length?'装配校核缺件，当前设置还没有校核读数。':'当前设置还没有对应的新试验读数。';
      const previous=history.slice(match?1:0,match?3:2).map(r=>(r.mode==='assembled'?'此前装配校核':'此前设计预测')+'：'+r.inputs.payload+' kg、'+r.inputs.grade+'% 坡、'+r.vehicle.ratio+'∶1，余量 '+signed(r.metrics.margin)+' N，'+(r.ok?'通过':'未通过'));
      const review=history.find(r=>r.id===selected.get(car.type));
      if(review&&(review.id!==last.id||!match)){
        const [conditions,readings]=recordInfo(review);
        previous.unshift('当前选中回看的记录为'+conditions, '所选记录当时的读数为'+readings);
      }
      return {title,question,criterion,mode:mode==='assembled'?'装配校核':'设计预测',controls,metrics,checks,feedback,passed:match?last.ok:null,previous};
    }
    function spec(car){
      const cap=Number(car.capacity);const storage=Number.isFinite(cap)&&car.capacity!=null?' · 储能 '+decimal(cap,1)+(car.type==='bev'?' kWh':' L'):'';
      return carNames[car.type]+' · '+(car.frame==='heavy'?'加强车架':'轻型车架')+' · 整备质量 '+decimal(car.curb)+' kg'+storage;
    }
    function ramp(slope){const pct=Number.isFinite(slope)?slope:0,k=pct/100; q('[data-gm-hill]').setAttribute('d',`M14 112 L286 ${112-272*k} V112 Z`);
      q('[data-gm-car]').setAttribute('transform',`translate(146 ${112-132*k}) rotate(${-Math.atan(k)*180/Math.PI})`);q('[data-gm-svg-slope]').textContent=decimal(pct,1)+'% 坡道';}
    function entries(node,items){node.replaceChildren();for(const [name,value] of items){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value;node.append(dt,dd);}}
    function changeList(a,b){
      const changes=[];
      for(const [key,label,unit] of [['payload','载荷',' kg'],['grade','坡度','%'],['power','转矩请求','%'],['grip','路面','']])if(a.inputs[key]!==b.inputs[key]){
        const val=v=>key==='grip'?surfaces[v]?.[0]||v:v+unit;changes.push(label+' '+val(a.inputs[key])+' → '+val(b.inputs[key]));}
      if(a.vehicle.ratio!==b.vehicle.ratio)changes.push('传动比 '+a.vehicle.ratio+' → '+b.vehicle.ratio);
      if(a.vehicle.frame!==b.vehicle.frame)changes.push('车架更换');if(a.vehicle.capacity!==b.vehicle.capacity||a.vehicle.energy!==b.vehicle.energy)changes.push('储能配置更换');
      return changes;
    }
    function renderResults(car){
      const history=log(car.type), active=history.find(r=>r.id===selected.get(car.type))||history[0];
      const draft=current(car),advanced=q('[data-grade-more]').open;
      const showRatio=Boolean(active)||advanced;
      q('[data-gm-ratio-row]').hidden=!showRatio;q('[data-gm-ratio-display]').hidden=showRatio;
      q('[data-gm-load-type]').textContent=draft.payload===Number(car.payloadCapacity)?'额定满载':'当前载荷';
      q('[data-gm-payload-display]').textContent=draft.payload===''?'待填写':decimal(draft.payload)+' kg';
      q('[data-gm-slope-display]').textContent=draft.grade===''?'待填写':decimal(draft.grade,1)+'%';
      q('[data-gm-ratio-display]').textContent=car.ratio+'∶1';
      q('[data-grade-run=prediction]').textContent=active?'用当前配置复测':'运行爬坡预测';
      q('[data-gm-results]').hidden=!active;q('[data-gm-bars]').hidden=!active;
      const output=q('[data-gm-status]'),summary=q('[data-gm-summary]'),compareText=q('[data-gm-compare]');
      compareText.hidden=true;q('[data-grade-ask]').hidden=!active||typeof onAsk!=='function';
      if(!active){output.textContent='';output.dataset.state='';summary.textContent='运行预测，对照车轮能提供的牵引力和沿坡阻力。';return;}
      const mode=active.mode==='assembled'?'装配校核':'设计预测',m=active.metrics;
      const matches=corresponds(active,car,draft);
      const verdict=active.limit==='payload'?'超过载荷预算':m.margin<0?'牵引力还差 '+force(Math.abs(m.margin)):'牵引力余量 '+force(m.margin);
      output.textContent=(matches?'':'历史记录 · ')+mode+' · '+(active.ok?'通过':'未通过')+'　'+verdict;output.dataset.state=active.ok?'ok':'fail';
      const guidance={payload:'把载荷调回额定范围，再复测爬坡能力。',torque:'增大总传动比，保持这段坡和载荷不变，再测一次。',grip:'驱动轮受路面附着限制。展开路况设置，换一组附着条件复测。',pass:'有效牵引力足以抵住坡道阻力，可维持低速匀速上坡。'}[active.limit];
      const currentTest=active.inputs.payload+' kg、'+active.inputs.grade+'% 坡、'+active.vehicle.ratio+'∶1';
      summary.textContent=(matches?'':'这次记录的工况为 '+currentTest+'。')+guidance;
      const max=Math.max(1,m.availableForce,m.requiredForce);q('[data-gm-bar-drive]').style.width=100*m.availableForce/max+'%';q('[data-gm-bar-load]').style.width=100*m.requiredForce/max+'%';q('[data-gm-force]').textContent=force(m.availableForce);q('[data-gm-load]').textContent=force(m.requiredForce);
      const list=q('[data-grade-history]');list.replaceChildren();q('[data-gm-count]').textContent=history.length+' 次';for(const [i,r] of history.entries()){const btn=document.createElement('button');btn.type='button';btn.dataset.gradeRecord=r.id;btn.setAttribute('aria-pressed',String(r.id===active.id));btn.textContent=(i===0?'最近一次':'前 '+i+' 次')+' · '+(r.mode==='assembled'?'校核':'预测')+' · '+(r.ok?'通过':'未通过');list.append(btn);}
      const compare=history.slice(history.findIndex(r=>r.id===active.id)+1).find(r=>r.mode===active.mode);
      if(compare){const delta=m.margin-compare.metrics.margin,changes=changeList(compare,active);compareText.hidden=false;compareText.textContent='对比上次'+mode+'，牵引力余量'+(delta>0?'增加 '+force(delta):delta<0?'减少 '+force(-delta):'相同')+'。'+(changes.length?'改动为'+changes.join('、')+'。':'配置和路况相同。')+(changes.length>1?'多项条件同时变化，可仅改一项复测。':'');}
      else compareText.textContent='';
      entries(q('[data-gm-readings]'),[['整车与工况',carNames[car.type]+' · '+active.inputs.power+'% 转矩请求 · '+surfaces[active.inputs.grip][0]],['试验总质量',decimal(m.mass)+' kg'],['轮端理论牵引力',force(m.wheelForce)],['驱动轮附着上限',force(m.adhesionLimit)],['可用牵引力',force(m.availableForce)],['坡向重力分量',force(m.gradeForce)],['滚动阻力',force(m.rollingForce)],['总阻力',force(m.requiredForce)],['牵引力余量',signed(m.margin)+' N']]);
      q('[data-grade-ask]').hidden=typeof onAsk!=='function';
    }
    function refresh(){
      if(disposed)return;const car=getVehicle();if(!limits(car)){setNotice('样车的质量或动力参数尚未就绪。');for(const btn of box.querySelectorAll('[data-grade-run]'))btn.disabled=true;return;}
      for(const btn of box.querySelectorAll('[data-grade-run]'))btn.disabled=false;
      if(shownType!==car.type){shownType=car.type;setNotice('');q('[data-grade-more]').open=false;q('[data-gm-results]').open=false;}
      const draft=current(car);q('[data-grade-payload]').max=String(Math.max(650,car.payloadCapacity+100));q('[data-grade-payload]').value=draft.payload;q('[data-grade-slope]').value=draft.grade;q('[data-grade-power]').value=draft.power;q('[data-grade-grip]').value=draft.grip;
      const ratio=q('[data-grade-ratio]');if(![...ratio.options].some(o=>Number(o.value)===Number(car.ratio)))ratio.add(new Option(car.ratio+'∶1',car.ratio));ratio.value=String(car.ratio);ratio.disabled=typeof patchVehicle!=='function';
      const missing=Object.keys(partNames).filter(k=>!(car.installed||[]).includes(k));q('[data-gm-ready]').textContent=(missing.length?'已装 '+(7-missing.length)+' / 7 个总成，装齐后可校核。':'七个总成已装齐，可校核。');q('[data-gm-spec]').textContent=spec(car);q('[data-gm-cap]').textContent='额定载荷 '+decimal(car.payloadCapacity)+' kg';
      q('[data-gm-assumption]').textContent='坡度等于升高量除以水平距离。取 θ = arctan(坡度 / 100)。轮端力 = 输入转矩 × 请求比例 × 总传动比 × 效率 / 轮半径；有效牵引力取轮端力与附着上限中较小者。阻力 = mg·sinθ + '+car.rolling+'·mg·cosθ。本车输入转矩上限 '+car.torqueLimit+' N·m，效率 '+car.efficiency+'，轮半径 '+car.wheelRadius+' m。'+'单驱动轴承担法向载荷的 55%，附着上限取 0.55μmg·cosθ。'+' 两个模式使用同一组教学参数，装配校核同时检查七个总成是否齐套。';
      ramp(draft.grade);renderResults(car);
    }
    const fields={gradePayload:'payload',gradeSlope:'grade',gradePower:'power',gradeGrip:'grip'};
    function edit(event){const car=getVehicle();if(!limits(car))return;const target=event.target,draft=current(car);
      for(const [data,key] of Object.entries(fields))if(data in target.dataset){draft[key]=key==='grip'?target.value:target.value===''?'':Number(target.value);if(key==='grade'&&target.validity.valid)ramp(draft.grade);renderResults(car);setNotice('');return;}}
    function change(event){const car=getVehicle();if(!limits(car)||!event.target.matches('[data-grade-ratio]'))return;
      const ratio=Number(event.target.value),result=patchVehicle?.({ratio});const actual=getVehicle();setNotice(result?.ok===false?result.message||'未能修改样车传动比。':Number(actual.ratio)===ratio?'已换用 '+ratio+'∶1，同一工况可直接复测。':'样车配置尚未更新，请重试。');refresh();}
    function run(mode){const car=getVehicle();if(!limits(car))return;attempted.set(car.type,mode);
      for(const input of box.querySelectorAll('input')){if(input.value===''||!input.validity.valid){q('[data-grade-more]').open=true;setNotice('请填写范围内的载荷、坡度和转矩请求。');input.focus();return;}}
      const missing=Object.keys(partNames).filter(k=>!(car.installed||[]).includes(k));if(mode==='assembled'&&missing.length){setNotice('装配校核尚未开始。缺少'+missing.map(k=>partNames[k]).join('、')+'。可先运行设计预测。');return;}
      const record=runModel(car,current(car),mode);try{const saved=commitRun?.(record);if(saved?.ok===false){setNotice(saved.message||'这条试验记录未能保存。');return;}}catch{setNotice('这条试验记录未能保存，请重试。');return;}
      const mem=transient.get(car.type)||[];mem.unshift(record);transient.set(car.type,mem.slice(0,20));selected.set(car.type,record.id);setNotice('');renderResults(car);
    }
    function click(event){const button=event.target.closest('button');if(!button||!box.contains(button))return;const car=getVehicle();if(!limits(car))return;
      if(button.dataset.gradeRun)run(button.dataset.gradeRun);
      else if(button.hasAttribute('data-grade-full')){current(car).payload=Number(car.payloadCapacity);refresh();setNotice('已将载荷设为本车额定满载。');}
      else if(button.dataset.gradeRecord){selectRecord(button.dataset.gradeRecord);}
      else if(button.hasAttribute('data-grade-ask')){const records=log(car.type),r=records.find(r=>r.id===selected.get(car.type))||records[0];if(r){
        const [conditions,readings]=recordInfo(r);
        const review=r.id!==records[0].id||!corresponds(r,car,current(car));
        const prompt=(review?'请比较我选中回看的历史记录和当前设置。':'请解释这条记录。')+'所选'+conditions+'。'+readings+'。哪些量限制上坡？下一次只改哪一项？';
        onAsk?.(prompt,r,button);
      }}}
    q('[data-grade-more]').addEventListener('toggle',()=>{const car=getVehicle();if(!disposed && limits(car))renderResults(car);});
    box.addEventListener('click',click);box.addEventListener('input',edit);box.addEventListener('change',change);
    function dispose(){if(disposed)return;disposed=true;box.removeEventListener('click',click);box.removeEventListener('input',edit);box.removeEventListener('change',change);box.remove();instances.delete(root);}
    function selectRecord(id){
      const car=getVehicle();
      if(!log(car.type).some(r=>r.id===id))return false;
      selected.set(car.type,id);renderResults(car);return true;
    }
    const api={refresh,dispose,context,selectRecord};instances.set(root,api);refresh();return api;
  }
  window.MotorGradeMission={mount,runModel,corresponds};
})();
