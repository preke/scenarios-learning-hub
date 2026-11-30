window.SubsystemStudio=(()=>{
  const D=window.MotorDesign,mods=D.modules,K=window.SystemKnowledge;
  const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number=(v,min,max,defaultValue=0)=>Number.isInteger(v)&&v>=min&&v<=max?v:defaultValue;
  const partMap={engine:'drive',edrive:'drive',powertrain:'drive',frontaxle:'spring',front2:'spring',rearaxle:'brake',reararms:'spring',tank:'fuel',traction:'battery',inverter:'battery',controller:'battery',battery:'battery',skin:'door',cas:'door'};
  for(const id of ['frontwheelL','frontwheelR','rearwheelL','rearwheelR'])partMap[id]='brake';
  function mount(host,{getState,persist,go,update,onGuide}){
    let type,id,db,rec,step=0,mode=0,selected=0,probe=0,sample=0,anim=0,progress=1,drag=null,playing=false;
    let fixture=null,learning=null,learningFocus=true;
    const $=s=>host.querySelector(s);
    const available=()=>D.ids(type);
    const slotLabels=(key,values)=>mods[key].slots.map((s,i)=>s.choices[values[i]]);
    function record(key){
      const def=mods[key];
      const r=db.drafts[key]??={};
      if(key==='can'&&!r.kit){
        const ppr=getState().wheelTelemetry?.ppr??24;
        r.kit=[1,1,3,Math.max(0,[24,48,52,60,96].indexOf(ppr)),0,1];
      }
      r.kit=def.slots.map((s,i)=>number(r.kit?.[i],0,s.choices.length-1));r.cargo=number(r.cargo,0,2,1);
      r.log=Array.isArray(r.log)?r.log.slice(-4):[];
      if(key!=='aero'&&key!=='can')r.attempts=Array.isArray(r.attempts)?r.attempts:[];
      return r;
    }
    function opts(){return {cargo:rec.cargo,type,probe,sample};}
    function result(m=mode){return D.run(id,rec.kit,m,type,opts());}
    function stop(){cancelAnimationFrame(anim);playing=false;fixture?.stop();}
    function open(vehicle,key,part,stage){
      stop();fixture=null;learning?.dispose();learning=null;learningFocus=stage==='principle';type=vehicle;
      const state=getState();db=state.subsystemStudio??={drafts:{},fitted:{}};db.drafts??={};db.fitted??={};
      id=key==='vehicle'?'vehicle':available().includes(key)?key:'drive';probe=0;sample=0;selected=0;
      if(id!=='vehicle'){rec=record(id);
        if(rec.last?.both&&rec.last.key===window.ModulePlans.key(id,rec.kit,rec.cargo)&&!db.plans?.[id]?.[rec.last.key]){
          window.ModulePlans.save(db,type,id,rec);persist();
        }
        step=number(rec.step,0,2,2);mode=step<2?step:number(rec.mode,0,1);}
      if(id!=='vehicle'&&partMap[part]===id){
        const local=rec.learning??={};
        if(local.atlasPart!==part){
          local.atlasPart=part;
          local.branch=part==='edrive'||part.startsWith('rear')?1:0;
          local.part=id==='spring'||id==='brake'?local.branch:['inverter','controller'].includes(part)?1:0;
        }
      }
      render();update();
    }
    function header(){
      return '<div class="ds-head"><div><span class="ds-eyebrow">子系统设计</span><h2>'+(id==='vehicle'?'样车联合验收':mods[id].title)+'</h2></div><label class="ds-switch">工作台 <select aria-label="切换子系统工作台">'+available().map(k=>'<option value="'+k+'" '+(id===k?'selected':'')+'>'+mods[k].name+'</option>').join('')+'<option value="vehicle" '+(id==='vehicle'?'selected':'')+'>样车联合验收</option></select></label></div>';
    }
    const actions={drive:['坡道起步','直道巡航'],spring:['驶过接缝','满载过坎'],brake:['踩下制动踏板','湿地制动'],fuel:['倾斜油箱并送油','切入高负荷'],battery:['接通加速负载','运行长坡负载'],door:['合门并测量','试装整批样件']};
    function render(){
      learning?.dispose();learning=null;
      if(id==='vehicle'){vehicle();return;}
      if(id==='aero'||id==='can'){
        host.innerHTML='<article class="ds">'+header()+'<div class="fixture-bench"></div></article>';
        fixture=window.NetworkAeroUI.mount($('.fixture-bench'),{id,type,rec,db,getState,persist,update,onGuide});return;
      }
      const def=mods[id],final=step===2;
      host.innerHTML='<article class="ds">'+header()+
        '<div class="ds-start su-assembly" tabindex="-1"><button type="button" class="ds-guide" data-guide="start">给我一个起点</button></div>'+
        '<div class="ds-steps">'+[...def.cases,'组合设计'].map((s,i)=>'<button data-step="'+i+'" aria-current="'+(step===i?'step':'false')+'">'+(i===2?'双工况验收':s)+'</button>').join('')+'</div>'+
        '<div class="ds-brief"><b>'+(final?'双工况任务':'本次问题')+'</b><span>'+(final?def.goal:def.questions[mode])+'</span></div>'+
        '<div class="ds-work"><section class="ds-rig"><div class="ds-caption"><b>'+def.scene+'</b><span>'+(final?'<select aria-label="预览工况" class="ds-mode">'+def.cases.map((s,i)=>'<option value="'+i+'" '+(mode===i?'selected':'')+'>'+s+'</option>').join('')+'</select>':def.cases[mode])+'</span></div><svg class="ds-diagram" viewBox="0 0 510 254" aria-label="'+def.scene+'交互示意"></svg><div class="ds-instrument"></div></section>'+
        '<section class="ds-bench"><div class="ds-caption"><b>当前组合</b><span>点击部件座选型</span></div><div class="ds-slots"></div><div class="ds-library"></div><details class="ds-why"><summary></summary><p class="ds-relation"></p><p class="ds-explanation"></p><p class="ds-example"></p></details></section></div>'+
        '<div class="ds-test"><div class="ds-criteria"></div><div><button class="ds-primary" data-action="run">'+(final?'验收两种工况':actions[id][mode])+'</button> <span class="ds-result-state" role="status"></span></div><div class="ds-evidence"></div><div class="ds-reflection"></div><div class="ds-next"></div></div>'+
        (id==='brake'?'<div class="tm-link"><a href="#telemetry?car='+type+'">追踪轮速信号到仪表 →</a></div>':'')+
        (id==='drive'?'<details class="ds-notes"><summary>查看传动计算</summary><div class="drive-prediction"></div></details>':'')+
        '<details class="ds-notes"><summary>模型与试验记录</summary><p>'+notes[id]+'</p><div class="ds-history"></div></details><div class="su-learning"></div></article>';
      renderKit();scene(1);instruments();showEvidence();
      learning=window.SystemLearning.mount($('.su-learning'),{id,type,rec,persist,
        onVariant:(s,v)=>edit(s,v,true),onContext:()=>{learningFocus=true;update();},
        onAssembly:()=>{setStep(2);const h=$('.su-assembly');h.scrollIntoView({block:'start'});h.focus({preventScroll:true});}
      });
    }
    const notes={
      drive:'以固定转矩估算坡起牵引力，以最高转速估算巡航速度上限；忽略高速风阻和功率曲线。',
      spring:'前后轴分别采用单自由度基座激励模型。试验比较静压缩、动态行程和车身加速度，忽略俯仰耦合。',
      brake:'教学模型从 50 km/h 制动。按准静态轴荷转移、附着及制动器容量估算停车距离，轮速条为抱死状态示意。',
      fuel:'固定 6 L 油量，忽略液面晃动与油轨余压；剖面使用模型刻度。流量按泵额定值与管路折减计算。',
      battery:'24 个等效模块，采用直流内阻与集中热容模型。分别检验 8 秒加速与 600 秒爬坡。',
      door:'共用教学门体检具。六件样本的制造偏差固定，卸载重试时可直接对照。检具在选中的测点进行检验。'};
    function renderKit(){
      const def=mods[id];
      if(id==='drive'){
        const low=result(0),high=result(1),fitted=db.fitted[id];
        const readings=[['坡道所需牵引力',Math.round(low.signal.resist)+' N'],['低挡可用牵引力',Math.round(low.signal.force)+' N'],
          ['轴端转矩 / 额定上限',low.checks[1].value+' / '+low.checks[1].limit],['高挡车速上限',high.checks[0].value]];
        $('.drive-prediction').innerHTML='<strong>候选组合的模型预测</strong><dl>'+readings.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><small>本车已装组合 · '+(fitted?slotLabels(id,fitted.kit).join(' / '):'待验收装车')+'</small>';
      }
      $('.ds-slots').innerHTML=def.slots.map((s,i)=>'<button class="ds-slot" data-seat="'+i+'" aria-pressed="'+(i===selected)+'"><small>'+s.name+'</small><b>'+s.choices[rec.kit[i]]+'</b></button>').join('');
      $('.ds-library').innerHTML='<small>'+def.slots[selected].name+'备选 · 拖入同名部件座或点击安装</small><div>'+def.slots[selected].choices.map((v,j)=>'<button draggable="true" data-pick="'+j+'" data-owner="'+selected+'" aria-pressed="'+(rec.kit[selected]===j)+'">'+v+'</button>').join('')+'</div>';
      const [question,relation,explanation]=K.relationship(id,selected);
      $('.ds-why summary').textContent=question;
      $('.ds-relation').textContent=relation;
      $('.ds-explanation').textContent=explanation;
      explainReading();
      $('.ds-criteria').innerHTML=(step===2?[0,1]:[mode]).map(m=>'<p><b>'+def.cases[m]+'</b> '+result(m).checks.map(c=>c.name+' '+c.limit).join(' · ')+'</p>').join('');
    }
    function scene(t){progress=t;const out=result();$('.ds-diagram').innerHTML=D.scenes[id](rec.kit,mode,out.signal,t,opts());}
    function instruments(){
      let html='';
      if(id==='spring'&&!mode)html='点击弹簧或减振器更换样件，驶过接缝后比较车身振动。';
      else if(id==='spring')html='配重位置 '+['靠前','居中','靠后'].map((s,i)=>'<button data-cargo="'+i+'" aria-pressed="'+(rec.cargo===i)+'">'+s+'</button>').join('');
      else if(id==='door')html='测量 '+['上端','中部','下端'].map((s,i)=>'<button data-probe="'+i+'" aria-pressed="'+(probe===i)+'">'+s+'</button>').join('')+(mode?' <label>样件 <select class="ds-sample">'+Array.from({length:6},(_,i)=>'<option '+(sample===i?'selected':'')+' value="'+i+'">'+(i+1)+'</option>').join('')+'</select></label>':'');
      else html={drive:'点击齿轮换挡组，观察轴端与轮端读数。',brake:'点击分配阀切换前后轴制动力比例。',battery:'点击电芯矩阵重接母线，点击控制器或冷却回路更换部件。',fuel:'拖动橙色取油口，或点击泵与管路更换部件。'}[id];
      $('.ds-instrument').innerHTML=html;
    }
    function key(){return window.ModulePlans.key(id,rec.kit,rec.cargo);}
    const validLast=()=>rec.last&&rec.last.key===key()&&(step===2?rec.last.both:rec.last.both||rec.last.mode===mode);
    function currentAttempt(){
      const last=rec.attempts.at(-1);
      return validLast()&&last?.type===type&&last.id===id&&last.sequence===rec.last.sequence&&last.key===key()?last:null;
    }
    const visibleCases=attempt=>attempt.cases.filter(row=>step===2||row.mode===mode);
    const checkBySeat={drive:[0,0,1],spring:[0,1,0,0],brake:[0,0,1],fuel:[0,1,1],battery:[0,1,2],door:[0,0,1]};
    function explainReading(){
      const attempt=!playing&&currentAttempt(),box=$('.ds-example');
      box.hidden=!attempt;
      if(!attempt)return;
      const lines=visibleCases(attempt).map(row=>{
        const c=row.checks[checkBySeat[id][selected]]||row.checks[0];
        return mods[id].cases[row.mode]+'的'+c.name+'为 '+c.value;
      });
      box.textContent='第 '+attempt.sequence+' 次 · '+K.carNames[type]+'，'+lines.join('，')+'。';
    }
    function curve(row,previous){
      const lines=[row.displacement,previous?.displacement].filter(Boolean);
      const scale=31/Math.max(1,...lines.flat().map(Math.abs));
      const points=values=>values.map((mm,i)=>(i*360/(values.length-1)).toFixed(1)+','+(37-mm*scale).toFixed(1)).join(' ');
      return '<figure class="ds-trace"><figcaption>后轴车身位移 · 0–2.4 s · 本次实线'+(lines.length>1?' / 对照虚线':'')+'</figcaption><svg viewBox="0 0 372 74" role="img" aria-label="空载接缝后的后轴位移曲线"><path d="M0 37H360" stroke="#b9cbbc"/>'+
        (lines.length>1?'<polyline points="'+points(lines[1])+'" stroke="#975c30" stroke-width="3" stroke-dasharray="6 5" fill="none"/>':'')+
        '<polyline points="'+points(lines[0])+'" stroke="#237e69" stroke-width="2" fill="none"/></svg></figure>';
    }
    function doorGaps(attempt,row){
      const indices=row.missed?.length?row.missed:row.mode?[]:[0];
      if(!indices.length)return '';
      return '<p>检具 · '+safe(mods.door.slots[2].choices[attempt.kit[2]])+'</p><table class="ds-values"><thead><tr><th>样件</th>'+K.probeNames.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+
        indices.map(n=>'<tr><th>'+(n+1)+(row.missed.includes(n)?' · 漏检':'')+'</th>'+row.gaps[n].map(mm=>'<td class="'+(mm<2.5||mm>4.2?'ds-outside':'')+'">'+mm.toFixed(2)+' mm</td>').join('')+'</tr>').join('')+'</tbody></table>';
    }
    function reading(attempt,row){
      const paired=K.compare(rec.attempts,attempt,row),before=paired?.before;
      return '<section class="ds-reading '+(row.pass?'good':'bad')+'"><h4>'+K.carNames[type]+' · '+mods[id].cases[row.mode]+'</h4>'+
        (paired?'<p>对照第 '+paired.sequence+' 次 · '+safe(paired.change)+'，其余条件相同。</p>':'')+'<table class="ds-values"><thead><tr><th>观察量</th>'+(before?'<th>上次可比</th>':'')+'<th>本次</th><th>验收条件</th></tr></thead><tbody>'+
        row.checks.map(c=>'<tr class="'+(c.pass?'':'ds-outside')+'"><th>'+safe(c.name)+'</th>'+(before?'<td>'+safe(before.checks.find(v=>v.name===c.name).value)+'</td>':'')+'<td>'+safe(c.value)+'</td><td>'+(c.pass?'✓':'×')+' '+safe(c.limit)+'</td></tr>').join('')+'</tbody></table>'+
        (row.displacement?curve(row,before):'')+(row.gaps?doorGaps(attempt,row):'')+'</section>';
    }
    function history(){
      const container=$('.ds-history');
      if(!rec.attempts.length){container.textContent=rec.log.length?rec.log.join(' ｜ '):'尚无试验记录。';return;}
      container.innerHTML=rec.attempts.slice().reverse().map(a=>{
        const settings=slotLabels(id,a.kit).join(' / ')+(id==='spring'?' · 配重'+K.positions[a.cargo]:'');
        return '<details><summary>第 '+a.sequence+' 次 · '+safe(K.carNames[a.type])+' · '+a.cases.map(r=>mods[id].cases[r.mode]).join(' / ')+' · '+(a.cases.every(r=>r.pass)?'通过':'需调整')+'</summary>'+
          '<p>'+safe(settings)+'</p>'+a.cases.map(r=>'<p><b>'+mods[id].cases[r.mode]+'</b> '+r.checks.map(c=>safe(c.name)+' '+safe(c.value)+'（'+safe(c.limit)+'）').join(' · ')+'</p>').join('')+
          (a.conclusion?'<p>我的判断 · '+safe(a.conclusion)+'</p>':'')+'</details>';
      }).join('')+(rec.earlierLog?.length?'<p>早期试验记录 · '+safe(rec.earlierLog.join(' ｜ '))+'</p>':'');
    }
    function showEvidence(){
      const attempt=currentAttempt(),rows=attempt?visibleCases(attempt):[];
      const priorAccepted=validLast()&&rec.last.both&&db.plans?.[id]?.[rec.last.key];
      const pass=rows.length?rows.every(r=>r.pass):Boolean(priorAccepted);
      $('.ds-result-state').textContent=playing?'试验运行中…':attempt?(pass?'通过':'需要调整'):
        validLast()?'已有早期试验记录，复测可保存本次读数。':rec.last?'组合或工况已改变，请复测。':'待试验';
      $('.ds-evidence').innerHTML=playing?'':rows.map(row=>reading(attempt,row)).join('');
      $('.ds-reflection').innerHTML=!playing&&attempt?'<button type="button" class="ds-guide" data-guide="analysis">帮我分析这次结果</button><details class="ds-student-note"><summary>写下支持判断的读数</summary><label>第 '+attempt.sequence+' 次试验 · 哪个读数支持你的判断？<textarea data-conclusion maxlength="400" rows="2"></textarea></label></details>':'';
      if(!playing&&attempt)$('[data-conclusion]').value=attempt.conclusion||'';
      $('.ds-next').innerHTML=playing?'':step<2&&validLast()?'<button data-step="'+(step+1)+'">'+(step===0?'进入第二项追问':'进入组合设计')+' →</button>':step===2&&pass?'<span>已通过 · 方案已保存至本车型</span>':'';
      if($('.ds-next span'))$('.ds-next').append(window.ModulePlans.continueLink(getState(),type));
      explainReading();history();
    }
    function edit(slot,choice,fromLearning=false){
      if(!mods[id].slots[slot]?.choices[choice])return;
      stop();learningFocus=fromLearning;rec.kit[slot]=choice;selected=slot;persist();renderKit();scene(1);instruments();showEvidence();if(!fromLearning)learning?.refresh();update();
    }
    function setStep(n){stop();learningFocus=false;step=rec.step=n;mode=rec.mode=n<2?n:mode;sample=0;persist();render();update();}
    function test(){
      learningFocus=false;stop();playing=true;showEvidence();const started=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?100:1400;
      function tick(now){
        if(!playing)return;
        const elapsed=(now-started)/duration,bothCases=step===2;
        const nextMode=elapsed<1?0:1;
        if(bothCases&&mode!==nextMode){mode=rec.mode=nextMode;sample=0;$('.ds-mode').value=String(mode);instruments();}
        const finished=elapsed>=(bothCases?2:1);
        const t=finished?1:Math.min(1,bothCases?elapsed-nextMode:elapsed);
        if(id==='door'&&mode===1){const i=Math.min(5,Math.floor(t*6));if(i!==sample){sample=i;instruments();}}
        scene(Math.max(0,t));
        if(!finished){anim=requestAnimationFrame(tick);return;}
        playing=false;const both=step===2;
        const tests=both?[0,1]:[mode],cases=tests.map(m=>K.capture(id,rec.kit,m,result(m)));
        const pass=cases.every(row=>row.pass),sequence=(rec.attempts.at(-1)?.sequence||0)+1;
        rec.last={key:key(),mode,both,sequence};
        const attempt={id,type,kit:[...rec.kit],cargo:rec.cargo,key:key(),sequence,cases};
        if(!rec.attempts.length&&rec.log.length)rec.earlierLog=[...rec.log];
        rec.attempts.push(attempt);
        rec.log.push((both?'双工况':mods[id].cases[mode])+' · '+slotLabels(id,rec.kit).join(' / ')+' · '+(pass?'通过':'需调整'));rec.log=rec.log.slice(-4);
        if(both&&pass)window.ModulePlans.save(db,type,id,rec);
        persist();showEvidence();update();
      }
      anim=requestAnimationFrame(tick);
    }
    function changeCargo(i){stop();rec.cargo=i;persist();scene(1);instruments();showEvidence();update();}
    function inspection(i){probe=i;scene(1);instruments();}
    host.addEventListener('focusin',e=>{
      if(!learning||id==='vehicle')return;
      if(e.target.closest('.su-learning'))learningFocus=true;
      else if(e.target.closest('.ds-work,.ds-steps,.ds-test,.su-assembly,.ds-notes'))learningFocus=false;
      update();
    });
    host.addEventListener('click',e=>{
      const target=e.target.closest('button,[data-slot],[data-probe]');
      if(!target||!host.contains(target))return;
      const d=target.dataset;
      if(d.guide&&id!=='aero'&&id!=='can'){
        learningFocus=false;
        const attempt=currentAttempt();
        const hint=d.guide==='start'?K.starts[id]:attempt&&K.analysis(rec.attempts,attempt,visibleCases(attempt));
        if(hint){update();onGuide?.(d.guide,hint,target);}
        return;
      }
      if(d.work){go(d.work);return;}
      if(d.action==='integrate'){integrate();return;}
      if(d.step!==undefined)setStep(Number(d.step));
      if(d.action==='run')test();
      if(d.seat!==undefined){selected=+d.seat;renderKit();}
      if(d.pick!==undefined)edit(+d.owner,+d.pick);
      if(d.slot!==undefined){const s=+d.slot;edit(s,(rec.kit[s]+1)%mods[id].slots[s].choices.length);}
      if(d.probe!==undefined)inspection(+d.probe);
      if(d.cargo!==undefined)changeCargo(+d.cargo);
    });
    host.addEventListener('input',e=>{
      if(!e.target.matches('[data-conclusion]'))return;
      const attempt=currentAttempt();if(!attempt)return;
      attempt.conclusion=e.target.value.slice(0,400);persist();history();
    });
    host.addEventListener('change',e=>{
      if(e.target.matches('.ds-switch select'))go(e.target.value);
      if(e.target.matches('.ds-mode')){stop();mode=rec.mode=+e.target.value;persist();render();update();}
      if(e.target.matches('.ds-sample')){sample=+e.target.value;scene(1);}
      if(e.target.matches('.ds-load')){db.load=+e.target.value;db.integration=null;persist();vehicle();update();}
    });
    host.addEventListener('dragstart',e=>{const b=e.target.closest('[data-pick]');if(b)e.dataTransfer.setData('text/plain','motor-kit/'+id+'/'+b.dataset.owner+'/'+b.dataset.pick);});
    host.addEventListener('dragover',e=>{if(e.target.closest('[data-seat]'))e.preventDefault();});
    host.addEventListener('drop',e=>{
      const seat=e.target.closest('[data-seat]');if(!seat)return;e.preventDefault();
      const [tag,mod,s,j]=e.dataTransfer.getData('text/plain').split('/');
      if(tag!=='motor-kit'||mod!==id)return;
      if(+s!==+seat.dataset.seat){$('.ds-result-state').textContent='接口不匹配，请放入同名部件座。';return;}edit(+s,+j);
    });
    host.addEventListener('pointerdown',e=>{
      const hit=e.target.closest('[data-drag]');if(!hit)return;
      stop();drag=hit.dataset.drag;const svg=$('.ds-diagram');svg.setPointerCapture(e.pointerId);e.preventDefault();
    });
    function handleDrag(e){
      if(!drag)return;const svg=$('.ds-diagram'),pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if(drag==='shim'){edit(1,pt.x<141?0:pt.x>178?2:1);return;}
      if(drag==='cargo')changeCargo(pt.x>269?0:pt.x<184?2:1);else edit(0,pt.x>220?0:pt.x<130?2:1);
    }
    host.addEventListener('pointermove',handleDrag);
    host.addEventListener('pointerup',e=>{handleDrag(e);drag=null;});
    host.addEventListener('pointercancel',()=>{drag=null;});
    host.addEventListener('keydown',e=>{
      const d=e.target.dataset;
      if(d.drag&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const n=e.key==='ArrowLeft'?1:-1;if(d.drag==='shim')edit(1,Math.max(0,Math.min(2,rec.kit[1]-n)));else if(d.drag==='cargo')changeCargo(Math.max(0,Math.min(2,rec.cargo+n)));else edit(0,Math.max(0,Math.min(2,rec.kit[0]+n)));$('.ds-diagram [data-drag]')?.focus();}
      if((d.slot!==undefined||d.probe!==undefined)&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));$('.ds-diagram [data-'+(d.slot!==undefined?'slot="'+d.slot:'probe="'+d.probe)+'"]')?.focus();}
    });
    function vehicle(){
      const items=available(),count=items.filter(k=>db.fitted[k]).length;
      const prior=db.integration?.rows||[];
      const outcomes=items.every(k=>prior.some(row=>row.id===k))?prior:[];
      host.innerHTML='<article class="ds">'+header()+'<div class="ds-car-summary"><b>'+count+' / '+items.length+' 个子系统已装车</b><span>联试读取本车已验收的组合</span></div><div class="ds-installed">'+items.map(k=>{
        const f=db.fitted[k];return '<button data-work="'+k+'"><small>'+mods[k].name+'</small><strong>'+(f?slotLabels(k,f.kit).join(' · '):'进入工作台 →')+'</strong></button>';
      }).join('')+'</div><div class="ds-test"><label>整车载荷 <select class="ds-load"><option value="0">标准满载 · 320 kg</option><option value="1" '+(db.load?'selected':'')+'>加严载荷 · 440 kg</option></select></label> <button class="ds-primary" data-action="integrate" '+(count<items.length?'disabled':'')+'>运行整车联试</button><div class="ds-evidence">'+outcomes.map(r=>'<section class="ds-reading '+(r.pass?'good':'bad')+'"><h4>'+mods[r.id].name+' · '+(r.pass?'通过':'需复核')+'</h4><p>'+r.text+'</p></section>').join('')+'</div></div><div class="tm-link"><a href="#telemetry?car='+type+'">查看轮速脉冲与 CAN 报文 →</a></div></article>';
    }
    function integrate(){
      if(!window.ModulePlans.configured(getState(),type))return;
      const mass=({ice:1180,hev:1300,bev:1240})[type]+(db.load?440:320);
      const sizes=available(),rows=[];
      let derate=1;
      if(type!=='bev'){
        const f=D.run('fuel',db.fitted.fuel.kit,1,type).signal;
        derate=Math.min(1,f.flow/(db.load?54:43));
      }
      if(type==='bev'){
        const kit=db.fitted.battery.kit,b=D.run('battery',kit,1,type).signal;
        const e=Math.min(1,b.volts*[100,140,190][kit[1]]/(db.load?34000:22000));
        derate=e;
      }
      sizes.forEach(k=>{
        const f=db.fitted[k],outs=[0,1].map(m=>D.run(k,f.kit,m,type,{mass,derate,cargo:f.cargo}));
        const failed=outs.flatMap(o=>o.checks.filter(c=>!c.pass));
        const metric=failed[0]||outs[k==='drive'?0:1].checks[0];
        rows.push({id:k,pass:failed.length===0,text:metric.name+' '+metric.value+'（'+metric.limit+'）'+(k==='drive'?' · 供能侧可用转矩 '+Math.round(derate*100)+'%':'')});
      });db.integration={rows};persist();vehicle();update();
    }
    function context(){
      if(!id)return null;
      if(fixture)return fixture.context();
      if(id==='vehicle')return {title:'样车联合验收',question:'各子系统装到同一辆样车后，能通过同一组载荷检验吗？',criterion:'所有适用子系统通过联合验收',metrics:(db.integration?.rows||[]).map(r=>mods[r.id].name+' '+r.text),controls:[],checks:[],previous:[]};
      if(learningFocus&&learning)return learning.context();
      const attempt=currentAttempt(),rows=!playing&&attempt?visibleCases(attempt):[],def=mods[id];
      const condition=m=>K.carNames[type]+' · '+def.cases[m];
      const current=rows.flatMap(r=>r.checks.map(c=>condition(r.mode)+' · '+c.name+' '+c.value));
      const checks=(step===2?[0,1]:[mode]).flatMap(m=>result(m).checks.map(c=>condition(m)+' · '+c.name+' '+c.limit));
      const previous=rows.flatMap(row=>{
        const paired=K.compare(rec.attempts,attempt,row);
        return paired?[condition(row.mode)+' · '+paired.change+'；对照读数 '+paired.before.checks.map(c=>c.name+' '+c.value).join('、')]:[];
      });
      return {title:def.name+'设计',question:step===2?def.title:def.questions[mode],criterion:checks.join('；'),
        controls:def.slots.map((s,i)=>s.name+' · '+s.choices[rec.kit[i]]),metrics:current,checks,previous,
        feedback:rows.length?K.analysis(rec.attempts,attempt,rows):'',course:def.course,passed:rows.length?rows.every(r=>r.pass):null};
    }
    return {open,context,stop};
  }
  return {mount,partMap};
})();
