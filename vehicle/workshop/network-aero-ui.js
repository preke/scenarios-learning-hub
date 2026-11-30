window.NetworkAeroUI=(()=>{
  const F=window.VehicleFixtures,D=window.MotorDesign;
  function aeroGraphic(kit,type,speed,overlay){
    const [roof,tail,floor]=kit,s=F.aero(kit,type,speed);
    const height=[0,12,-8][roof],end=[378,343,316][tail],back=78+height+[0,6,16][tail];
    const body=(h,e,b)=>'M62 151 Q70 134 122 127 L167 '+(86+h)+' Q187 '+(66+h)+' 226 '+(67+h)+' L293 '+(68+h)+' Q321 '+(68+h)+' '+e+' '+b+' L398 117 Q429 120 450 136 L452 158 L420 167 H84 Q59 165 62 151Z';
    const curves=[0,1,2].map(i=>'<path class="airline" d="M17 '+(83-i*16)+' Q92 '+(85-i*16)+' 155 '+(57+height-i*12)+' T287 '+(50+height-i*12)+' Q350 '+(48+height-i*12)+' 386 '+(back-12-i*12)+' T493 '+(back-8-i*14)+'"/>').join('');
    const handle=(i,x,y)=>'<g class="fixture-hit" data-select-slot="'+i+'" tabindex="0" role="button" aria-label="'+D.modules.aero.slots[i].name+'"><circle cx="'+x+'" cy="'+y+'" r="11"/><circle cx="'+x+'" cy="'+y+'" r="3"/></g>';
    return '<svg viewBox="0 0 510 210" role="group" aria-label="风洞中的车身侧面、乘员与原车轮廓" style="--air-time:'+(3-speed/45)+'s">'+curves+
      '<path d="'+body(height,end,back)+'" fill="#bedbd0" stroke="#216250" stroke-width="3"/>'+
      '<path d="M134 124L178 '+(90+height)+'Q191 '+(77+height)+' 220 '+(77+height)+'H285Q317 '+(76+height)+' '+(end-7)+' '+(back+10)+'L376 118Z" fill="#eaf3ea"/>'+
      [134,378].map(x=>'<circle cx="'+x+'" cy="159" r="23" fill="#34564c"/><circle cx="'+x+'" cy="159" r="12" fill="#cbded4"/>').join('')+
      '<path d="M267 129v-12q0-13 10-13q10 0 10 13v12" fill="#69887c"/><circle cx="277" cy="97" r="8" fill="#68867b"/>'+
      '<path d="M266 '+(89-s.headroom*.18)+'h28 M282 '+(89-s.headroom*.18)+'V89" fill="none" stroke="#986534" stroke-width="1.2"/>'+
      '<path d="M244 84h70" stroke="'+(s.headroom>=75?'#68887a':'#bb562a')+'" stroke-width="2" stroke-dasharray="4 4"/>'+
      '<path d="M165 165 '+(floor?'H351':'l23 3 18-4 24 4 31-3 24 3 27-4 39 1')+'" stroke="'+(floor?'#177665':'#ad8254')+'" fill="none" stroke-width="4"/>'+
      (overlay?'<path d="'+body(0,378,78)+'" fill="none" stroke="#725c85" stroke-dasharray="5 5" stroke-width="2"/>':'')+
      handle(0,227,67+height)+handle(1,end,back)+handle(2,254,166)+
      '<text x="20" y="197">来流 '+speed+' km/h →</text><text x="270" y="197">后排头部余量 '+s.headroom+' mm</text></svg>';
  }
  function wireGraphic(kit,type){
    const c=F.canSettings(kit,type),stroke=on=>on?'#207665':'#bb875d';
    const pad=(x,y,txt,slot)=>'<g role="button" tabindex="0" class="wire-pad" data-select-slot="'+slot+'" aria-label="'+txt+'"><rect x="'+x+'" y="'+y+'" width="91" height="39" rx="6"/><text x="'+(x+45)+'" y="'+(y+24)+'" text-anchor="middle">'+txt+'</text></g>';
    const term=(x,on)=>'<path d="M'+x+' 91v9l-4 4 8 5-8 5 8 5-4 4v9" fill="none" stroke="'+stroke(on)+'" stroke-width="3"/>';
    return '<svg viewBox="0 0 510 172" role="group" aria-label="车轮到仪表的 CAN 教学接线图">'+
      '<path d="M65 75v34h84V74" fill="none" stroke="'+stroke(c.sensor)+'" stroke-dasharray="'+(c.sensor?'0':'5 4')+'" stroke-width="3"/>'+
      '<g fill="none" stroke-width="3" stroke="'+stroke(c.bus)+'" stroke-dasharray="'+(kit[1]?'0':'6 5')+'"><path d="M184 75v16h103l75 '+(kit[1]===2?'40':'0')+'h65v-16"/><path d="M197 75v56h90l75 '+(kit[1]===2?'-40':'0')+'h79V75"/></g>'+
      term(231,kit[2]===1||kit[2]===3)+term(399,kit[2]>=2)+pad(16,36,'轮速传感器',0)+pad(121,36,'制动 ECU',3)+pad(247,22,'报文监视器',4)+pad(377,36,'组合仪表',5)+
      '<text x="22" y="146">脉冲信号</text><text x="258" y="82">CAN H</text><text x="258" y="151">CAN L</text></svg>';
  }
  function mount(host,{id,type,rec,db,getState,persist,update,onGuide}){
    const can=id==='can',def=D.modules[id],taskKey='systems?unit='+id;
    const course=window.HubCurriculum.vehicle.find(t=>t.key===taskKey),$=s=>host.querySelector(s);
    let drag=null,selected=0,speed=80,overlay=true,rpm=150,send=true,timer=null,receiver=F.newReceiver();
    const key=()=>window.ModulePlans.key(id,rec.kit);
    const carName={ice:'燃油样车',hev:'48 V 轻混样车',bev:'纯电样车'}[type];
    const criterion=can?'匀速时仪表误差 ≤ 1 km/h。停车后显示有效零速，持续发报时过期误报 0 次，停发后 ≤ 400 ms 提示过期。':'后排头部余量 ≥ 75 mm。在 80 km/h 下，改型的风阻功率须比原车低至少 10%。';
    const startHint=can?'保持接线和换算设置不动，启动滚筒。依次点轮速传感器、制动 ECU、报文监视器和组合仪表。数据从哪一站开始变化？':'保持车顶、护板和来流速度不动，只换车尾。后排头部余量和同速风阻各往哪边变？';
    const why=(code,question,explanation)=>'<details class="fx-trace"><summary>'+question+'</summary><p>'+explanation+'</p><button type="button" class="fx-course-jump" lang="en" data-course-jump="'+code+'">View the '+code+' topic ↑</button></details>';
    const sensorWhy=why('ISE204','为什么要沿信号链逐站读数？','轮端先产生脉冲。ECU 用脉冲数、每转脉冲数和轮周长换算速度。保留滚筒基准，逐站比较可以找到读数最先偏离的位置。');
    const frameWhy=why('EIE3333','为什么车速是零和报文过期要分开看？','帧龄 = 当前时刻 − 最近收到一帧的时刻。有效帧可以报告零速，停发后帧龄会继续增长，超过超时窗口才提示过期。');
    const flowWhy=why('ME34004','为什么同速下两种外形的风阻不同？','风阻 = ½ ρ Cd A v²。来流速度相同时，可用迎风面积 A 和预设阻力系数 Cd 解释风阻差异。尾流线为定性示意。');
    const testWhy=why('ISE204','为什么要固定风速比较两种车身？','风阻功率 = 风阻 × 车速。保持车型与来流速度相同，分别记录原车和改型的功率，用差值除以原车功率求降幅。');
    const range=(label,min,max,value,id)=>'<label>'+label+' <input type="range" min="'+min+'" max="'+max+'" value="'+value+'" data-range="'+id+'"><output></output></label>';
    host.innerHTML='<section class="fx-layout su-top"><h3>'+(can?'仪表怎样分清停车和停发？':'哪一处外形同时影响空间和风阻？')+'</h3><p>'+criterion+'</p><div class="fx-actions"><button type="button" class="ds-guide" data-fx-guide="start">给我一个起点</button></div><div class="fx-grid"><div class="fx-drawing"></div><div class="fx-controls"><div class="fx-parts"></div><div class="fx-choices"></div></div></div>'+(can?sensorWhy:'')+'</section>'+
      '<section tabindex="-1" class="fx-layout su-principles"><h3>'+(can?'滚筒上的车速到了哪一站？':'同一套车身，风速翻倍会怎样？')+'</h3><div class="fx-actions">'+(can?
      '<button data-fx="run">启动滚筒</button><button data-fx="step">单步 100 ms</button><button data-fx="tx">暂停发报</button><label>滚筒转速 <select data-rpm><option>0</option><option>75</option><option selected>150</option><option>300</option></select> rpm</label>':
      range('来流速度',40,100,speed,'speed')+'<label><input type="checkbox" checked data-overlay> 叠加原车轮廓</label>')+'</div><div class="fx-live" aria-live="off"></div><div class="fx-records"></div>'+(can?frameWhy:flowWhy)+'</section>'+
      '<section tabindex="-1" class="fx-layout su-assembly"><h3>组合与台架测试</h3><p>'+(can?'台架使用相同的滚筒加速过程，分别模拟正常停车和行驶中停发。':'台架记录后排空间，并把原车和改型都设为 80 km/h 比较功率。')+'</p><div class="fx-actions"><button class="ds-primary" data-fx="test">测试当前组合</button><span class="fx-status" role="status"></span></div><div class="ds-evidence"></div><div class="fx-actions" data-fx-analysis hidden><button type="button" class="ds-guide" data-fx-guide="analysis">帮我分析这次结果</button></div><div class="fx-history"></div>'+(can?'':testWhy)+'</section>';
    if(can){
      $('.fx-records').insertAdjacentHTML('afterend','<details class="fx-trace"><summary>轮速脉冲与最近六帧</summary><svg viewBox="0 0 260 32" aria-label="近 40 ms 的轮速脉冲"></svg><table><thead><tr><th>时间</th><th>报文 ID</th><th>数据字节（十六进制）</th><th>解码车速</th></tr></thead><tbody></tbody></table><small>停发后可继续单步推进，比较最近一帧的时间戳和当前帧龄。</small></details>');
    }
    const parts=$('.fx-parts');
    parts.innerHTML=def.slots.map((s,i)=>'<button data-fx-slot="'+i+'">'+s.name+'</button>').join('');
    function choose(i){
      selected=i;
      parts.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      const s=def.slots[i];
      $('.fx-choices').innerHTML='<b>'+s.name+'</b><div>'+s.choices.map((v,j)=>'<button data-choice="'+j+'" aria-pressed="'+(j===rec.kit[i])+'">'+v+'</button>').join('')+'</div>';
      if(can)live();
    }
    function drawing(){
      $('.fx-drawing').innerHTML=can?wireGraphic(rec.kit,type):aeroGraphic(rec.kit,type,speed,overlay);
      if(!can)$('[data-range=speed]').nextElementSibling.textContent=speed+' km/h';
    }
    const metrics=rows=>rows.map(([title,val])=>'<div><small>'+title+'</small><strong>'+val+'</strong></div>').join('');
    function live(){
      if(can){
        const c=F.canSettings(rec.kit,type),s=F.read(receiver,c);
        $('.fx-live').innerHTML=metrics([['轮端 · '+c.teeth+' 齿',receiver.count+' 脉冲'],['ECU 本地车速',receiver.local.toFixed(1)+' km/h'],['最新帧年龄',s.age===null?'—':s.age+' ms'],['仪表 · '+s.status,s.value===null?'—':s.value.toFixed(1)+' km/h']]);
        const frame=receiver.latest;
        const stamp=frame?frame.id+' · '+frame.time+' ms · '+frame.data.map(v=>v.toString(16).padStart(2,'0').toUpperCase()).join(' '):'等待首帧';
        const reading=['传感器 '+receiver.count+' 脉冲','CAN 双线','总线终接','制动 ECU '+receiver.local.toFixed(1)+' km/h','报文周期 '+c.period+' ms','组合仪表 '+s.status+' · '+(s.value===null?'—':s.value.toFixed(1)+' km/h')][selected];
        $('.fx-records').textContent='滚筒基准 '+(rpm*2*Math.PI*c.radius*.06).toFixed(1)+' km/h · '+reading+' · 监视器 '+stamp;
        const hz=c.sensor?rpm*c.teeth/60:0;
        const points=Array.from({length:201},(_,x)=>{
          const phase=receiver.rotation*c.teeth-(200-x)*.04/200*hz;
          return x*1.3+','+(hz&&Math.floor(2*phase)%2===0?5:24);
        });
        $('.fx-trace svg').innerHTML='<polyline points="'+points.join(' ')+'" fill="none" stroke="#28705e" stroke-width="1.6"/>';
        $('.fx-trace tbody').innerHTML=receiver.frames.map(f=>'<tr><td>'+f.time+' ms</td><td>'+f.id+'</td><td>'+f.data.map(v=>v.toString(16).padStart(2,'0').toUpperCase()).join(' ')+'</td><td>'+F.decode(f).v.toFixed(1)+' km/h</td></tr>').join('');
        $('[data-fx=run]').textContent=timer?'暂停滚筒':'启动滚筒';$('[data-fx=tx]').textContent=send?'暂停发报':'恢复发报';
      }else{
        const a=F.aero(rec.kit,type,speed),base=F.aero([0,0,0],type,speed);
        $('.fx-live').innerHTML=metrics([['迎风面积',a.area.toFixed(2)+' m²'],['阻力系数',a.cd.toFixed(3)],['风阻 · 原车 / 当前',base.force.toFixed(0)+' / '+a.force.toFixed(0)+' N'],['克服风阻所需功率',a.power.toFixed(2)+' kW']]);
        $('.fx-records').textContent=speed+' km/h · 原车 / 改型功率 '+base.power.toFixed(2)+' / '+a.power.toFixed(2)+' kW · 后排头部余量 '+a.headroom+' mm。模型空气密度为 1.20 kg/m³。';
      }
    }
    function runTrial(kit){
      const cases=[0,1].map(mode=>{
        const {checks,pass,signal}=D.run(id,kit,mode,type);
        return {checks,pass,signal};
      });
      return {type,key:window.ModulePlans.key(id,kit),kit:[...kit],cases,pass:cases.every(r=>r.pass)};
    }
    function validKit(kit){
      return Array.isArray(kit)&&kit.length===def.slots.length&&kit.every((v,i)=>Number.isInteger(v)&&v>=0&&v<def.slots[i].choices.length);
    }
    let trials=(Array.isArray(rec.fixtureTrials)?rec.fixtureTrials:[]).filter(t=>t?.type===type&&validKit(t.kit)&&t.key===window.ModulePlans.key(id,t.kit)&&
      t.cases?.length===2&&t.cases.every(r=>Array.isArray(r?.checks)&&(can?r.signal?.rollingSample:r.signal?.referencePower!=null))).slice(-2);
    // Older drafts have the exact tested settings in the acceptance key.
    if(!trials.length&&rec.last?.both&&typeof rec.last.key==='string'){
      const oldKit=rec.last.key.split('/')[0].split('.').map(Number);
      if(validKit(oldKit)&&window.ModulePlans.key(id,oldKit)===rec.last.key)trials=[runTrial(oldKit)];
    }
    const scope=carName+' · '+def.cases.join(' / ');
    const fixed=(v,unit,digits=1)=>v.toFixed(digits)+' '+unit;
    function readings(t){
      const [first,second]=t.cases;
      if(!can){
        const s=second.signal;
        return [['后排头部余量',first.checks[0].value],['80 km/h 原车 / 改型功率',s.referencePower.toFixed(2)+' / '+fixed(s.power,'kW',2)],['功率降幅',s.saving.toFixed(1)+'%']];
      }
      const r=first.signal.rollingSample;
      return [['匀速累计脉冲',r.count+' 脉冲'],['ECU / 滚筒速度',r.local.toFixed(1)+' / '+fixed(r.reference,'km/h')],['匀速时仪表 / 滚筒',first.checks[0].value],
        ['匀速时最近帧时间戳',r.latestTime===null?'未收到':r.latestTime+' ms'],['停车后仪表',first.checks[1].value],['正常发报误报过期',second.checks[0].value],['停发后首次过期',second.checks[1].value]];
    }
    function followUp(t){
      const [first,second]=t.cases;
      if(!can){
        const room=first.signal.headroom,s=second.signal;
        if(!first.pass){
          const shortfall='后排头部余量为 '+room+' mm，距 75 mm 还差 '+(75-room)+' mm。';
          return [0,shortfall+(second.pass?'80 km/h 的功率降幅已达 '+s.saving.toFixed(1)+'%。保住座舱空间后，还能从哪处外形寻找减阻空间？':'先固定车尾与护板，只改变车顶。后排空间线能移动多少？')];
        }
        const power='80 km/h 下，原车和改型的功率分别是 '+s.referencePower.toFixed(2)+'、'+fixed(s.power,'kW',2)+'，降幅 '+s.saving.toFixed(1)+'%。';
        if(!second.pass)return [2,power+'后排有 '+room+' mm 余量。保持风速，哪项外形改动值得单独比较，以达到 10% 的降幅？'];
        return [2,power+'后排余量 '+room+' mm。用哪两项读数可以说明减阻与空间同时达标？'];
      }
      const s=first.signal.rollingSample,net=second.signal,c=F.canSettings(t.kit,type);
      const speeds='匀速时滚筒 '+fixed(s.reference,'km/h')+'，ECU '+fixed(s.local,'km/h')+'。';
      if(!s.count)return [0,speeds+'轮端累计脉冲为 0。保持滚筒在转，沿传感器到 ECU 的信号线，哪一站应先出现脉冲？'];
      if(Math.abs(s.local-s.reference)>1)return [1,speeds+'已累计 '+s.count+' 个脉冲。保持接线，怎样用齿圈每转的脉冲数检查 ECU 的速度换算？'];
      if(s.latestTime===null)return [3,speeds+'仪表仍在等待首帧。沿 ECU 到仪表检查总线连接与终接，监视器从哪里能看到第一帧？'];
      if(net.premature)return [5,'连续发报时出现 '+net.premature+' 次过期提示。发报周期 '+c.period+' ms，超时窗口 '+c.timeout+' ms。下一帧到达前，帧龄何时会越过这个窗口？'];
      if(!second.pass)return [6,'停发后首次提示过期为「'+second.checks[1].value+'」，要求 ≤ 400 ms。保持发报周期，怎样用最近帧的时间戳判断提示是否及时？'];
      return [6,'停车后仪表为「'+first.checks[1].value+'」，停发后 '+net.firstStale+' ms 首次提示过期。这两种情况下，最近一帧的时间戳有什么不同？'];
    }
    const labels=t=>t.kit.map((v,i)=>def.slots[i].name+' · '+def.slots[i].choices[v]);
    function comparison(t,metric){
      if(trials.length<2)return '';
      const before=trials[0],[name,value]=readings(before)[metric];
      const changed=def.slots.filter((_,i)=>before.kit[i]!==t.kit[i]).map(s=>s.name);
      return '同车型、同工况的前后两次记录中，'+name+'由「'+value+'」到「'+readings(t)[metric][1]+'」。'+
        (changed.length?'改动项为'+changed.join('、')+'。':'两次采用相同组合。');
    }
    function analysis(t){
      const [metric,hint]=followUp(t);
      return scope+'。'+hint+comparison(t,metric);
    }
    function element(tag,content){
      const el=document.createElement(tag);
      el.textContent=content;
      return el;
    }
    function history(){
      const host=$('.fx-history');host.replaceChildren();
      if(!trials.length)return;
      const details=document.createElement('details');details.className='fx-trace';
      details.append(element('summary',trials.length===2?'比较最近两次台架记录':'查看本次台架记录'),element('p',scope));
      const table=document.createElement('table');
      const heading=table.createTHead().insertRow();
      const columns=trials.length===2?['同工况对照','上一次','最近一次']:['记录项','最近一次'];
      columns.forEach(name=>heading.append(element('th',name)));
      const body=table.createTBody();
      const measurements=trials.map(t=>[['测试组合',labels(t).join(' / ')],...readings(t),['验收结果',t.pass?'通过':'需调整']]);
      measurements[0].forEach(([name],i)=>{
        const row=body.insertRow(),th=element('th',name);th.scope='row';row.append(th);
        measurements.forEach(set=>row.append(element('td',set[i][1])));
      });
      details.append(table);host.append(details);
    }
    function evidence(){
      const t=trials.at(-1),current=t&&t.key===key(),container=$('.ds-evidence');
      $('.fx-status').textContent=current?(t.pass?'已通过 · 方案已保存':'需要调整'):t?'方案已改变，重新测试当前组合。':'待测试';
      $('[data-fx-analysis]').hidden=!current;
      $('[data-fx-guide=analysis]').hidden=!current;
      container.replaceChildren();history();
      if(!current)return;
      if(t.pass)$('.fx-status').append(window.ModulePlans.continueLink(getState(),type));
      const rows=readings(t);
      t.cases.forEach((r,i)=>{
        const card=document.createElement('section');card.className='ds-reading '+(r.pass?'good':'bad');
        card.append(element('h4',carName+' · '+def.cases[i]));
        r.checks.forEach(c=>{
          const row=document.createElement('div');
          row.append(element('span',c.name),element('b',c.value),element('small',(c.pass?'✓ ':'× ')+c.limit));card.append(row);
        });
        if(can&&!i){
          const s=r.signal.rollingSample;
          card.append(element('p','匀速采样 '+s.time+' ms · '+rows.slice(0,2).concat([rows[3]]).map(([k,v])=>k+' '+v).join(' · ')));
        }
        if(can&&i&&r.signal.rolling.status!=='有效'){
          card.append(element('p','停发前的匀速采样状态为「'+r.signal.rolling.status+'」。行驶中停发检验要求此时已收到有效非零车速。'));
        }
        if(!can&&i)card.append(element('p',rows.slice(1).map(([k,v])=>k+' '+v).join(' · ')));
        container.append(card);
      });
    }
    function test(){
      const t=runTrial(rec.kit);
      trials=[...trials,t].slice(-2);rec.fixtureTrials=trials;
      rec.last={key:t.key,both:true,mode:1};
      rec.log.push(scope+' · '+(t.pass?'通过':'需调整'));rec.log=rec.log.slice(-4);
      if(t.pass)window.ModulePlans.save(db,type,id,rec);persist();evidence();update();
    }
    function tick(){
      const c=F.canSettings(rec.kit,type);
      F.advance(receiver,c,rpm*2*Math.PI*c.radius*.06,send);live();
    }
    function stop(){clearInterval(timer);timer=null;}
    function setChoice(index){
      if(rec.kit[selected]===index)return;
      rec.kit[selected]=index;receiver=F.newReceiver();persist();
      choose(selected);drawing();live();evidence();update();
    }
    if(!can){
      const pad=$('.fx-drawing');
      $('.fx-controls').insertAdjacentHTML('beforeend','<small class="fx-gesture">上下拖动车顶，左右拖动车尾；也可点选方案。</small>');
      pad.onpointerdown=e=>{
        const hit=e.target.closest('[data-select-slot]');if(!hit||e.button!==0)return;
        choose(+hit.dataset.selectSlot);if(selected===2)return;
        const scale=510/pad.querySelector('svg').getBoundingClientRect().width;
        drag={x:e.clientX,y:e.clientY,start:rec.kit[selected],scale};
        pad.setPointerCapture(e.pointerId);e.preventDefault();
      };
      pad.onpointermove=e=>{
        if(!drag)return;
        const clamp=x=>Math.max(0,Math.min(2,x));
        if(selected===0){
          const heights=[1,0,2],step=Math.round((drag.y-e.clientY)*drag.scale/18);
          setChoice(heights[clamp(heights.indexOf(drag.start)+step)]);
        }else if(selected===1)setChoice(clamp(drag.start+Math.round((drag.x-e.clientX)*drag.scale/22)));
      };
      pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=()=>{drag=null;};
    }
    host.onclick=e=>{
      const b=e.target.closest('button,[data-select-slot]');if(!b)return;
      const d=b.dataset;
      if(d.courseJump){
        const topic=course.uses.find(([code])=>code===d.courseJump);
        const row=document.getElementById(window.HubModuleTopicId(topic));
        const details=row?.closest('details');
        if(details)details.open=true;
        row?.querySelector('.cc-topic-link')?.focus();
        return;
      }
      if(d.fxGuide==='start'){onGuide?.('start',carName+' · '+def.name+'。'+startHint,b);return;}
      if(d.fxGuide==='analysis'){
        const t=trials.at(-1);
        if(t?.key===key())onGuide?.('analysis',analysis(t),b);
        return;
      }
      if(d.fxSlot!==undefined||d.selectSlot!==undefined){choose(Number(d.fxSlot??d.selectSlot));return;}
      if(d.choice!==undefined){
        setChoice(+d.choice);$('.fx-choices [aria-pressed=true]').focus({preventScroll:true});
      }
      if(d.fx==='run'){if(timer)stop();else{tick();timer=setInterval(tick,100);}live();}
      if(d.fx==='step'){stop();tick();}
      if(d.fx==='tx'){send=!send;live();}
      if(d.fx==='test')test();
    };
    host.onkeydown=e=>{
      const b=e.target.closest('[data-select-slot]');if(b&&['Enter',' '].includes(e.key)){e.preventDefault();choose(+b.dataset.selectSlot);$('.fx-choices button').focus();}
    };
    host.oninput=e=>{if(e.target.matches('[data-range=speed]')){speed=+e.target.value;drawing();live();}};
    host.onchange=e=>{if(e.target.matches('[data-overlay]')){overlay=e.target.checked;drawing();}
      if(e.target.matches('[data-rpm]')){rpm=+e.target.value;live();}};
    choose(0);drawing();live();evidence();
    return {stop,context(){
      const t=trials.at(-1),current=t?.key===key(),previous=trials.map(r=>scope+' · '+labels(r).join(' / ')+' · '+readings(r).map(([k,v])=>k+' '+v).join('，'));
      return {title:def.name,question:def.title,criterion,mode:scope,controls:labels(rec),
        metrics:current?readings(t).map(([k,v])=>k+' '+v):[],previous,
        checks:current?t.cases.flatMap((r,i)=>r.checks.map(c=>def.cases[i]+' · '+c.name+' '+c.limit+'（'+(c.pass?'达标':'需调整')+'）')):[],
        passed:current?t.pass:null,dirty:Boolean(t&&!current),feedback:current?analysis(t):'',course:window.vehicleTaskCourseNames(taskKey)};
    }};
  }
  return {mount};
})();
