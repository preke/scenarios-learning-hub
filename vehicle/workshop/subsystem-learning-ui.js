window.SystemLearning=(()=>{
  const D=window.MotorDesign,K=window.SystemKnowledge,accent='#237965',amber='#c27430',steel='#b9cfc5',ink='#274a40';
  const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+c+'"/>';
  const txt=(x,y,s)=>'<text x="'+x+'" y="'+y+'" font-size="12" fill="'+ink+'">'+s+'</text>';
  const line=(x,y,x2,y2,c=steel,w=3)=>'<path d="M'+x+' '+y+' L'+x2+' '+y2+'" stroke="'+c+'" stroke-width="'+w+'"/>';
  const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const marker=(x,y)=>circle(x,y,8,amber)+circle(x,y,3,'#fff');
  function labGraphic(id,i,v,data){
    const {a,b,measurement:q}=data;let g='';
    if(id==='fuel'){
      if(i<=1){
        const slope=i===0?[-.14,0,.18][v]:.18,pos=i===0?.88:[.88,.5,.12][v],x=260*pos,prof=window.FuelTankLesson.profile(slope);
        g='<g transform="translate(70 104) rotate('+(-Math.atan(slope)*180/Math.PI)+' 130 -38)">'+rect(-3,-79,266,82,steel)+rect(0,-76,260,76,'#fafcf9')+'<path d="'+prof.path+'" fill="#68b7a3"/>'+line(x,-52,x,-4,ink)+marker(x,-4)+'</g>'+txt(65,139,'车尾')+txt(305,139,'车头 →');
      }else{
        const demand=i===4?[28,43,52][v]:0,flow=i===4?44:q.value;
        g=rect(27,51,66,44,steel)+circle(60,73,14,accent)+txt(28,118,'燃油泵')+'<path d="M93 71 H155 Q170 71 170 58 V49 H266 V72 H308" fill="none" stroke="'+ink+'" stroke-width="8"/><path d="M93 71 H155 Q170 71 170 58 V49 H266 V72 H308" fill="none" stroke="#78ccac" stroke-width="3" stroke-dasharray="7 5"/>'+rect(307,56,22,34,accent)+txt(277,118,'喷油端')+txt(95,30,'可供 '+flow.toFixed(1)+' L/h')+(demand?txt(260,30,'需求 '+demand+' L/h'):'');
      }
    }else if(id==='spring'){
      if(i===2){
        const pts=a.back.samples.map((p,j)=>(26+j*2.85)+','+(78-p.z*1280)).join(' ');
        g=line(26,78,370,78)+line(26,24,26,115)+'<polyline points="'+pts+'" fill="none" stroke="'+accent+'" stroke-width="3"/>'+txt(29,21,'车身位移')+txt(302,136,'2.4 s');
      }else{
        const sag=(i===0?b.front:b.back).sag,y=i===3?45:Math.min(70,Math.max(22,35+(sag-80)*.34));
        let d='M109 '+y;for(let n=1;n<14;n++)d+=' L'+(109+(n%2?17:-17))+' '+(y+(119-y)*n/14);d+=' L109 119';
        g=rect(50,y-12,120,13,ink)+'<path d="'+d+'" stroke="'+accent+'" stroke-width="4" fill="none"/>'+rect(58,119,106,9,steel)+line(193,y,193,119,amber)+txt(213,72,i===3?'允许行程 '+b.lim+' mm':'静压缩 '+sag.toFixed(1)+' mm')+txt(213,94,i===3?'实际压缩 '+b.stroke.toFixed(0)+' mm':'载荷保持不变');
        if(i===3)g+=rect(133,y,16,v===0?34:18,amber);
      }
    }else if(id==='drive'){
      const r=i===1?23+v*4:28;
      for(const [x,rad] of [[100,22],[121+r,r]]){g+=circle(x,72,rad,steel);for(let n=0;n<12;n++)g+='<g transform="rotate('+n*30+' '+x+' 72)">'+rect(x-3,72-rad-4,6,9,steel)+'</g>';g+=circle(x,72,rad*.46,accent);}
      g=rect(13,54,45,36,ink)+line(58,72,96,72,ink,6)+g+line(180,72,310,72,i===2?amber:ink,i===2?5+v*3:6)+circle(310,72,20,steel)+txt(18,125,'输入 '+a.torque+' N·m')+txt(170,125,'低挡比 '+a.ratio.toFixed(1)+' ∶ 1');
    }else if(id==='brake'){
      const r=i===0?a:b;g=line(32,63,347,63,steel,5)+rect(153,45,73,35,accent)+txt(165,68,'');
      for(const [x,share,j] of [[65,r.share,0],[323,1-r.share,1]]){const rad=19+(i===j?v*3:3);g+=circle(x,63,rad,steel)+circle(x,63,rad*.55,ink)+rect(x+rad*.5,48,11,26,amber)+txt(x-28,112,(j?'后':'前')+'轴 '+Math.round(share*100)+'%');}g+=txt(153,100,'分配阀')+txt(91,140,'车轮状态 · '+(r.lockF?'前轮抱死':r.lockR?'后轮抱死':'前后轮均未抱死'));
    }else if(id==='battery'){
      if(i===0){let w=310/a.series;for(let j=0;j<a.parallel;j++){const y=24+j*23;g+=line(30,y+8,355,y+8);for(let k=0;k<a.series;k++)g+=rect(35+k*w,y,w-4,16,accent);}g+=txt(32,137,a.series+' 串 × '+a.parallel+' 并');}
      if(i===1)g=txt(26,36,'需求 '+a.amps.toFixed(1)+' A')+rect(26,49,300,15,steel)+rect(26,49,Math.min(300,a.amps*1.3),15,accent)+line(26+[100,140,190][v]*1.3,38,26+[100,140,190][v]*1.3,83,amber)+txt(35,110,'橙线 · 控制器电流上限 '+[100,140,190][v]+' A');
      if(i===2){const pts=Array.from({length:41},(_,k)=>{const temp=25+b.heat/b.h*(1-Math.exp(-b.h*(600*k/40)/23000));return (25+k*8.3)+','+(109-(temp-25)*.83);});g=line(25,109,360,109)+line(25,84,360,84,amber,1)+'<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+accent+'" stroke-width="3"/>'+txt(26,25,'电池温度')+txt(275,135,'600 s');}
      if(i===3)g=rect(82,39,93,61,accent)+circle(83,70,33,steel)+circle(83,70,16,ink)+line(174,70,302,70,ink,8)+marker(287,70)+txt(49,129,[1500,3000,4500][v]+' rpm')+txt(218,129,'固定轴功率 20 kW');
    }else{
      const row=i===3?[3.2,4.5,3.4]:a.rows[0];g='<path d="M48 119V61L86 28H169L198 61V119Z" fill="'+steel+'" stroke="'+ink+'" stroke-width="3"/><path d="M59 108V64L90 37H165L187 64V108Z" fill="#80ad98"/>';
      row.forEach((n,j)=>{const y=37+33*j,observed=i===3?(v===2||j===0||j===2&&v===1):i!==0||j===v;const col=observed?(n>4.2||n<2.5?amber:accent):'#a7b0a9';g+=line(202,y,234,y,col)+circle(202,y,4,col)+txt(245,y+4,['上端','中部','下端'][j]+(observed?' '+n.toFixed(2)+' mm':' · 未测'));});
      g+=txt(56,142,i===1?'换批时观察间隙分布':'门边测点');
    }
    return '<svg viewBox="0 0 390 152" role="img" aria-label="'+q.label+' '+q.value.toFixed(q.digits)+' '+q.unit+'">'+g+'</svg>';
  }
  function mount(host,{id,type,rec,persist,onVariant,onContext,onAssembly}){
    const parts=K.lessons[id],def=D.modules[id], local=rec.learning??={};
    let selected=Number.isInteger(local.part)&&parts[local.part]?local.part:0, prior=null;
    local.fixed??={};
    const spread=Number.isFinite(local.spread)?Math.max(0,Math.min(1,local.spread)):.88;
    const $=s=>host.querySelector(s);
    function name(i){if(id==='drive'&&i===0)return {ice:'发动机',hev:'前置发动机与皮带式启动发电机',bev:'驱动电机'}[type];return parts[i].name;}
    const partButtons=parts.map((p,i)=>'<button type="button" data-member="'+i+'">'+name(i)+'</button>').join('');
    host.innerHTML='<section class="su-top"><div class="su-section-title"><h3>'+window.VehicleSystemLayout.layouts[id].title+'</h3><small>教学结构示意</small></div><p class="su-intro">'+window.VehicleSystemLayout.layouts[id].description+'</p><div class="su-overview"><div class="su-figure"></div><aside><h4>组成部件</h4><div class="su-members">'+partButtons+'</div><div class="su-selection"></div><button data-to="principle">操作这个部件 →</button></aside></div></section>'+
    '<section class="su-principles" tabindex="-1"><div class="su-section-title"><h3>部件原理与实验</h3></div><div class="su-member-tabs">'+partButtons+'</div><div class="su-lab"><div class="su-graph"></div><div class="su-control"></div></div><button class="su-forward" data-to="assembly">用当前组合进行装配测试 ↑</button></section>';
    const task=window.HubCurriculum.vehicle.find(t=>t.key==='systems?unit='+id);
    const atlas=window.VehicleSystemLayout.mount($('.su-figure'),id,type,spread,name,i=>select(i,false),v=>{local.spread=v;persist();},local.branch||0,v=>{local.branch=v;persist();});
    function value(){const p=parts[selected];return p.slot===null?(Number.isInteger(local.fixed[selected])?local.fixed[selected]:0):rec.kit[p.slot];}
    function options(){const p=parts[selected];return p.labels||def.slots[p.slot].choices;}
    function measurements(){return K.lab(id,selected,type,rec.kit,value());}
    function paint(){
      const p=parts[selected],v=value(),data=measurements(),q=data.measurement,choices=options();
      host.querySelectorAll('[data-member]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.member===selected)));
      $('.su-selection').innerHTML='<b>'+name(selected)+'</b><p>'+p.principle+'</p>';
      const gr=$('.su-graph'),direct=(id==='fuel'&&selected<=1)||(id==='door'&&selected===0);
      gr.innerHTML=labGraphic(id,selected,v,data)+(direct?'<small>'+(id==='door'?'点选门边的上、中、下测点':selected===0?'上下拖动剖面，改变道路坡度':'横向拖动取油口，改变安装位置')+'</small>':'<small>在图上左右拖动，切换'+name(selected)+'的实验设置。</small>');
      gr.dataset.direct='true';
      $('.su-control').innerHTML='<small>'+p.topic+'</small><h4>'+p.question+'</h4><p>'+p.measure+'</p><div class="su-options">'+choices.map((l,j)=>'<button data-v="'+j+'" aria-pressed="'+(v===j)+'">'+l+'</button>').join('')+'</div><div class="su-readout" aria-live="polite">'+(prior?'<small>上次 '+prior.label+' · '+prior.value+'</small>':'')+'<span>'+q.label+' <b>'+q.value.toFixed(q.digits)+' '+q.unit+'</b></span></div>';
      atlas.select(selected);
    }
    function select(i,scroll){selected=i;prior=null;local.part=i;persist();paint();onContext('principle');if(scroll)$('.su-principles').scrollIntoView({block:'start'});}
    function applyChoice(v,focus=false){
      const curr=value();if(curr===v)return;const q=measurements().measurement;
      prior={label:options()[curr],value:q.value.toFixed(q.digits)+' '+q.unit};
      const p=parts[selected];if(p.slot===null)local.fixed[selected]=v;else onVariant(p.slot,v);
      persist();paint();if(focus)$('.su-options [aria-pressed=true]').focus({preventScroll:true});onContext('principle');
    }
    const graph=$('.su-graph');let gesture=null;
    function localPoint(e){const svg=graph.querySelector('svg');return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());}
    graph.onpointerdown=e=>{
      if(graph.dataset.direct!=='true')return;const pt=localPoint(e);
      gesture={v:value(),x:pt.x,y:pt.y};graph.setPointerCapture(e.pointerId);e.preventDefault();
      if(id==='door'&&selected===0)applyChoice(Math.max(0,Math.min(2,Math.round((pt.y-37)/33))));
    };
    graph.onpointermove=e=>{
      if(!gesture)return;const p=localPoint(e);
      if(!(id==='fuel'&&selected<=1||id==='door'&&selected===0))applyChoice(Math.max(0,Math.min(options().length-1,gesture.v+Math.round((p.x-gesture.x)/55))));
      if(id==='fuel'&&selected===0)applyChoice(Math.max(0,Math.min(2,gesture.v+Math.round((gesture.y-p.y)/20))));
      if(id==='fuel'&&selected===1)applyChoice(p.x<155?2:p.x<245?1:0);
      if(id==='door'&&selected===0)applyChoice(Math.max(0,Math.min(2,Math.round((p.y-37)/33))));
    };
    graph.onlostpointercapture=()=>{gesture=null;};
    host.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.member!==undefined){select(+d.member,false);}
      if(d.topic!==undefined){select(+d.topic,true);$('.su-options button[aria-pressed=true]').focus({preventScroll:true});}
      if(d.v!==undefined)applyChoice(+d.v,true);

      if(d.to==='principle'){onContext('principle');$('.su-principles').scrollIntoView({block:'start'});$('.su-options [aria-pressed=true]').focus({preventScroll:true});}
      if(d.to==='assembly')onAssembly();
    };

    paint();
    return {dispose(){atlas.dispose();},refresh(){prior=null;paint();},context(){const p=parts[selected],q=measurements().measurement;return {title:name(selected)+' · 部件原理',question:p.question,course:window.vehicleTaskCourseNames(task.key),criterion:'改变一个条件，用读数解释变化。',metrics:[q.label+' '+q.value.toFixed(q.digits)+' '+q.unit],controls:[options()[value()]],previous:prior?[prior.label+' · '+prior.value]:[],feedback:p.principle};}};
  }
  return {mount};
})();
