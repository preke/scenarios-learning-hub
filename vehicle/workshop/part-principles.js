// Section views for the part benches. The handles edit the same fixture inputs as the test.
window.PartPrinciples=(()=>{
  const ink='#35564e',metal='#adc4bb',light='#dce9e2',green='#277e6b',amber='#c56c35',paper='#fafcf8';
  const line=(x,y,u,v,color=ink,width=2,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
  const box=(x,y,w,h,fill=light,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
  const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const path=(d,fill='none',stroke=ink,w=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
  const label=(x,y,str,align='start')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+str+'</text>';
  const rotate=(art,x,y,deg)=>'<g transform="rotate('+deg+' '+x+' '+y+')">'+art+'</g>';
  const repeat=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
  const wheel=(x,y,r)=>dot(x,y,r,ink)+dot(x,y,r*.74,metal)+repeat(6,i=>rotate(line(x,y,x,y-r*.65,paper,4),x,y,i*60))+dot(x,y,r*.21,green);
  const gear=(x,y,r)=>repeat(12,i=>rotate(box(x-3,y-r-3,6,9,ink,1),x,y,i*30))+dot(x,y,r,ink)+dot(x,y,r*.73,metal)+dot(x,y,r*.23,green);
  const spring=(x,y,bottom)=>path('M'+x+' '+y+repeat(11,i=>' L'+(x+(i%2?14:-14))+' '+(y+(bottom-y)*(i+1)/12))+' L'+x+' '+bottom,'none',green,4);
  const arrow=(x,y,u,v,color=green)=>{const deg=Math.atan2(v-y,u-x)*180/Math.PI;return line(x,y,u,v,color,3)+rotate(path('M'+(u-7)+' '+(v-4)+'L'+u+' '+v+'L'+(u-7)+' '+(v+4),'none',color,3),u,v,deg)};
  const handle=(id,x,y,axis,span)=>({id,x,y,axis,span});
  const horizontal=(id,x,y,span)=>handle(id,x,y,'x',span);
  const vertical=(id,x,y,span)=>handle(id,x,y,'y',span);
  function exhaust(v,m){
    const floor=42,k=1.75,cy=floor+k*v.center,r=k*v.diameter/2,outer=r+1.5*k;
    const gap=m[2].value;
    let art=box(50,26,444,16,ink,1)+repeat(28,i=>line(55+i*15,38,63+i*15,29,'#789389',1))+label(50,19,'车身底板');
    art+=box(48,cy-outer,340,outer*2,metal,5)+box(48,cy-r,340,r*2,'#e4f0e9',2);
    art+=repeat(3,i=>'<g class="rig-flow" style="--flow-time:'+Math.max(.28,17/m[0].value)+'s">'+line(53,cy+(i-1)*r*.52,381,cy+(i-1)*r*.52,green,2,'11 12')+'</g>');
    art+=line(390,cy,494,cy,ink,1,'4 4')+line(392,cy-outer,437,cy-outer,amber,1)+line(424,floor,424,cy-outer,gap>=20?green:amber,2);
    art+=line(418,floor,430,floor,ink)+line(418,cy-outer,430,cy-outer,ink)+label(438,(floor+cy-outer)/2+6,gap.toFixed(1)+' mm');
    art+=label(63,cy+outer+21,'管内径 '+v.diameter+' mm')+label(493,cy+22,'管中心','end');
    art+=label(54,269,'局部压降 '+Math.round(m[1].value)+' Pa')+label(260,269,gap<20?'距 20 mm 要求还差 '+(20-gap).toFixed(1)+' mm':'地板净距 '+gap.toFixed(1)+' mm');
    if(gap<20)art+=line(392,floor+20*k,433,floor+20*k,amber,2,'4 3');
    return {art,handles:[vertical('diameter',238,cy+r,k*16),vertical('center',487,cy,k*36)],hint:'拖动管壁改变内径，拖动管中心改变安装高度。',title:'排气管纵剖面'};
  }
  function cooling(v){
    const x=190,w=182,h=100,open=w*v.open/100;
    let art=box(x,58,w,h,ink)+repeat(21,i=>line(x+6+i*8,62,x+6+i*8,154,metal,3))+repeat(5,i=>line(x,69+i*19,x+w,69+i*19,light,1));
    art+=box(x+open,53,w-open,110,'#788e87',1)+box(x-6,53,7,110,green,1);
    const tip=53+v.speed*16;
    art+=repeat(3,i=>arrow(42,80+26*i,tip,80+26*i))+label(44,180,'迎面气流')+label(x,188,'散热器迎风面')+label(382,111,'挡板');
    return {art,handles:[horizontal('open',x+open,56,w*.65),horizontal('speed',tip,106,96)],title:'散热器风道',hint:'拖动挡板边缘调开口，拖动进风箭头调风速。'};
  }
  function frame(v,m){
    const a=70,b=a+v.span*.19,x=a+v.loadPos*.19;
    const support=u=>path('M'+u+' 115l-12 21h24z',metal)+line(u-18,140,u+18,140);
    const total=m[0].value+m[1].value;
    const reaction=(u,idx)=>{const value=m[idx].value,over=value>total*.60+1e-8;
      return arrow(u,137+value/total*55,u,140,over?amber:green)+label(u,207,(idx===0?'A ':'B ')+value.toFixed(2)+' kN'+(over?' · 超限':''),'middle');};
    const scale=line(a,78,x,78,green,1)+line(a,73,a,83,green)+line(x,73,x,83,green)+label((a+x)/2,69,v.loadPos+' mm','middle');
    return {art:box(47,99,455,16,ink)+support(a)+support(b)+reaction(a,0)+reaction(b,1)+scale+arrow(x,36,x,97,amber)+label(x,23,'集中载荷','middle'),handles:[horizontal('span',b,133,950*.19),horizontal('loadPos',x,45,900*.19)],title:'车架支承试验',hint:'移动载荷或右支座，比较两端支座反力。'};
  }
  function door(v,m){
    const x=144+v.offset*14,tilt=v.tilt*4;
    const art=path('M82 173V72l50-34h178l42 37v98z',metal)+
      rotate(path('M'+x+' 159V78l30-26h99l28 30v77z',green,paper,3),x,106,tilt)+
      label(368,68,'上端 '+m[0].value.toFixed(1)+' mm')+label(368,151,'下端 '+m[1].value.toFixed(1)+' mm');
    return {art,handles:[horizontal('offset',x+65,121,56),vertical('tilt',x+146,75+tilt*2,48)],title:'车门双点量规',hint:'横移门体、调整倾斜角，比较上端与下端门缝。'};
  }
  function cover(v){
    const cx=239+v.side*2.4,roof=83-v.lift*1.8;
    return {art:wheel(239,138,51)+path('M'+(cx-105)+' 160v-43Q'+(cx-103)+' '+roof+' '+cx+' '+roof+'Q'+(cx+103)+' '+roof+' '+(cx+105)+' 117v43','none',green,12)+line(105,84,375,84,metal,1,'5 6')+label(364,75,'车轮上跳位置')+label(120,196,'轮拱与车轮截面'),handles:[horizontal('side',cx+104,128,76.8),vertical('lift',cx,roof,-36)],title:'轮拱运动包络',hint:'横移覆盖件或上提轮拱，检查两个方向的剩余空间。'};
  }
  function transmission(v,m){
    const rpm='rpm' in v,ratio=v.ratio,r=24+ratio*2,x=181+r;
    const amount=rpm?(v.rpm-900)/2400:(v.torque-40)/90,tip=56+amount*80;
    return {art:box(38,84,88,51,ink)+line(116,110,333,110,ink,8)+gear(158,110,23)+gear(x,110,r)+line(x+r,110,421,110,ink,7)+wheel(432,110,35)+arrow(46,57,tip+20,57)+label(45,162,rpm?'发动机输入':'电机输入')+label(x,190,'齿组 '+v.ratio+'∶1','middle')+label(432,172,'轮端','middle'),handles:[horizontal('ratio',x+r,110,rpm?32:40),horizontal(rpm?'rpm':'torque',tip+20,57,80)],title:'动力与轮端传动',hint:'拖动输入箭头和齿轮外缘，比较输入、速比与轮端输出。'};
  }
  function tank(v,m){
    const x=76,y=58,w=v.length*.46,h=v.height*.62,ground=y+(v.height+m[1].value)*.62;
    return {art:box(42,42,435,10,ink)+box(x,y,w,h,metal,8)+box(x+5,y+5,w-10,h-10,'#b0d9c4',5)+repeat(3,i=>line(x+w*(i+1)/4,y+10,x+w*(i+1)/4,y+h-10,'#83aa99',2))+line(48,ground,473,ground,ink)+label(54,204,'底盘安装空间'),handles:[horizontal('length',x+w,y+h/2,138),vertical('height',x+w/2,y+h,55.8)],title:'燃油箱安装包络',hint:'拖动箱体侧壁与底面，比较储油量和底部余隙。'};
  }
  function suspension(v,m){
    const bottom=172,top=64+Math.min(67,m[0].value*.52),stop=bottom-v.travel*.82;
    return {art:box(93,top-12,211,14,ink)+spring(181,top,bottom)+box(128,bottom,107,9,metal)+line(264,49,264,181,metal,4)+box(249,stop,30,11,amber)+label(310,top,'受载后的车身')+label(310,stop-17,'压缩限位')+label(104,200,'弹簧与限位块'),handles:[vertical('rate',181,(top+bottom)/2,-50),vertical('travel',264,stop,-57.4)],title:'轮端压缩行程',hint:'调整弹簧刚度与限位块位置，查看受载后的压缩量。'};
  }
  function brake(v,m){
    const tip=86+(v.torque-140)*.27;
    return {art:wheel(300,105,68)+dot(300,105,42,metal)+repeat(8,i=>rotate(dot(300,72,3,paper),300,105,i*45))+box(332,78,28,55,amber)+line(87,172,410,172,ink,3)+arrow(86,143,tip,143)+label(67,197,'滚筒制动加载')+label(366,85,'制动钳'),handles:[horizontal('torque',tip,143,145.8)],title:'后轮制动力矩',hint:'拖动加载箭头增加制动转矩，观察制动力与附着余量。'};
  }
  function steering(v,m){
    const ax=205,bx=353,y=81;
    const tire=(x,a)=>rotate(box(x-12,y-33,24,66,ink,5)+line(x,y-69,x,y+64,green,2,'5 3'),x,y,-a);
    return {art:box(207,67,145,27,metal)+line(ax,157,bx,157,ink,4)+tire(ax,v.inner)+tire(bx,v.outer)+label(101,184,'前内轮 '+v.inner+'°')+label(326,184,'前外轮 '+v.outer+'°'),handles:[horizontal('inner',ax-40*Math.sin(v.inner*Math.PI/180),y-30,-70),horizontal('outer',bx-40*Math.sin(v.outer*Math.PI/180),y-30,-70)],title:'内外轮转向几何',hint:'拖动两个前轮改变转角，让两条轨迹指向同一瞬心。'};
  }
  function battery(v){
    const x=63,y=44,w=3.5,h=14;
    const art=box(48,30,425,160,metal,9)+box(55,36,411,148,paper,6)+repeat(v.parallel,row=>box(x,y+row*h,v.series*w-1,10,green,2)+repeat(v.series,col=>line(x+col*w,y+row*h,x+col*w,y+row*h+10,paper,.6)))+label(61,209,v.series+' 串 × '+v.parallel+' 并');
    return {art,handles:[horizontal('series',x+v.series*w,y+5,44*w),vertical('parallel',x-6,y+v.parallel*h,8*h)],title:'电池包接线阵列',hint:'向右延长一串电芯，向下增加并联支路，观察电压与能量。'};
  }
  function controller(v,m){
    const y=n=>167-(n+12)*1.18;
    return {art:line(83,25,83,174)+line(83,174,448,174)+line(83,y(0),389,y(70),metal,3,'6 4')+line(83,y(v.bias),389,y(m[1].value),green,4)+dot(389,y(70),4,ink)+label(95,27,'转矩（N·m）')+label(84,197,'0 A')+label(370,197,'50 A')+label(315,28,'虚线 · 参考'),handles:[vertical('gain',389,y(m[1].value),-82.6),vertical('bias',83,y(v.bias),-28.32)],title:'控制器转矩响应',hint:'移动零电流和负载点，让转矩响应接近参考线。'};
  }
  function rolling(v,m){
    const r=v.radius*.225;
    return {art:wheel(173,173-r,r)+line(51,174,464,174,ink,3)+repeat(18,i=>line(54+22*i,176,54+22*i,183,ink,1))+arrow(279,108,417,108)+label(272,77,'滚动十圈')+label(272,143,m[0].value.toFixed(2)+' m'),handles:[horizontal('radius',173+r,173-r,23.625)],title:'车轮量距台',hint:'拖动车轮外缘改变有效半径，比较十圈里程与量距基准。'};
  }
  function pulses(v,m){
    const n=v.pulses,r=59,x=138,y=108;
    return {art:wheel(x,y,r)+repeat(16,i=>rotate(line(x,y-r-6,x,y-r,amber,2),x,y,i*22.5))+line(239,141,472,141,metal)+label(235,68,'仪表换算车速')+label(239,118,m[0].value.toFixed(1)+' km/h')+label(76,199,'轮速脉冲输入')+label(239,177,'仪表设置 '+n+' 脉冲/转'),handles:[horizontal('pulses',272+(n-24)*3,140,144)],title:'轮速脉冲换算',hint:'拖动换算刻度，改变仪表每转脉冲设置，观察车速读数。'};
  }
  function grip(v){
    const tip=155+(v.demand-750)*.20,y=28+(v.normal-1850)*.033;
    return {art:wheel(167,116,54)+box(55,171,400,10,metal,2)+arrow(167,10,167,y,amber)+arrow(155,168,tip,168)+label(181,21,'法向加载')+label(300,195,'纵向加载'),handles:[horizontal('demand',tip,168,210),vertical('normal',167,y,44.55)],title:'轮胎接地加载',hint:'拖动两个力箭头，比较法向载荷、纵向需求与附着裕量。'};
  }
  function balance(v,m,task){
    const x=201,y=111,r=62,a=v.angle*Math.PI/180,ref=({ice:20,hev:30,bev:50}[task.type])*Math.PI/180;
    const hx=x+r*Math.cos(a),hy=y-r*Math.sin(a);
    return {art:wheel(x,y,77)+dot(x+66*Math.cos(ref),y-66*Math.sin(ref),8,amber)+dot(hx,hy,5+v.mass*.25,green)+label(311,76,'原有偏心块')+dot(297,72,5,amber)+box(297,131,130,8,light)+box(297,131,v.mass*3.4,8,green)+label(298,164,'校正质量 '+v.mass+' g'),handles:[horizontal('mass',297+v.mass*3.4,135,129.2),{id:'angle',x:hx,y:hy,axis:'angle',cx:x,cy:y}],title:'车轮动平衡台',hint:'绕轮缘移动校正块，再调整质量，观察剩余周期力。'};
  }
  function lowVoltage(v,m){
    const left=53,base=172,width=v.time*14,height=v.power*19,right=left+width,top=base-height;
    const art=box(left,top,width,height,'#a3d4bf',0)+line(left,base,left,41)+line(left,base,356,base)+line(left,top,right,top,green,3)+
      label(28,29,'功率 (kW)')+label(42,190,'0')+label(left-9,top+4,String(v.power),'end')+label(right,193,v.time+' s','middle')+
      label(352,213,'助力时长','end')+label(372,89,'放电能量')+label(372,112,(v.power*v.time/3.6).toFixed(2)+' Wh')+
      label(372,148,'结束 SOC')+label(372,171,m[1].value.toFixed(2)+'%');
    return {art,handles:[vertical('power',left+width/2,top,-4*19),horizontal('time',right,base-height/2,15*14)],title:'48 V 电池放电功率与时长',hint:'上下拖动顶边改变功率，左右拖动右边改变时长，观察阴影面积。'};
  }
  function isg(v,m){
    const tip=95+(v.power-2)*28;
    return {art:arrow(50,66,tip,66)+box(71,90,95,49,metal,8)+dot(171,114,29,ink)+dot(309,114,42,ink)+path('M171 84L309 71A43 43 0 0 1 309 157L171 144A30 30 0 0 1 171 84Z','none',green,5)+dot(171,114,11,metal)+dot(309,114,16,metal)+label(70,182,'启动发电机')+label(286,182,'曲轴')+label(366,118,m[0].value.toFixed(2)+' kW'),handles:[horizontal('power',tip,66,112)],title:'皮带式助力传动',hint:'拖动箭头改变输入功率；沿下方路径选择测点。',stations:[
      ['电池','电池端提供 '+v.power+' kW 电功率。'],['母线','48 V 母线电流为 '+m[1].value.toFixed(1)+' A。'],
      ['电机','电机将输入电功率转换为轴上的机械功率。'],['皮带','皮带将轴功率传给曲轴。台架把控制器、电机和皮带的损耗合并计算。'],
      ['曲轴','曲轴收到 '+m[0].value.toFixed(2)+' kW。此处验收助力是否达到 5.0 kW。']
    ]};
  }
  const scenes={exhaust,cooling,frame,engine:transmission,powertrain:transmission,skin:door,cas:cover,tank,frontaxle:suspension,front2:suspension,rearaxle:brake,reararms:brake,steering,battery,controller,frontwheelL:rolling,frontwheelR:pulses,rearwheelL:grip,rearwheelR:balance,battery48:lowVoltage,isg};
  function mount(host,change){
    host.innerHTML='<div class="rig-caption"><strong></strong><span>教学示意</span></div><svg viewBox="0 0 536 225" aria-label="可操作的部件原理图" role="group"><g class="rig-drawing" aria-hidden="true"></g><g class="rig-handles"></g></svg><p class="rig-hint"></p><div class="rig-stations" hidden><div role="group" aria-label="助力传递路径"></div><output aria-live="polite"></output></div>';
    const svg=host.querySelector('svg'),drawing=svg.querySelector('.rig-drawing'),layer=svg.querySelector('.rig-handles');
    const stations=host.querySelector('.rig-stations'),pathButtons=stations.querySelector('[role=group]');
    let task,values,handles=[],drag=null,sensors=[],sensor=0;
    function showStation(){
      stations.querySelector('output').textContent=sensors[sensor][1];
      Array.from(pathButtons.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(sensor===i)));
    }
    pathButtons.onclick=e=>{
      const btn=e.target.closest('[data-station]');if(!btn)return;
      sensor=Number(btn.dataset.station);showStation();
    };
    function update(next,data,metrics){
      const reset=task!==next;task=next;values=data;
      const scene=scenes[task.partId](values,metrics,task);handles=scene.handles;
      drawing.innerHTML=scene.art;
      sensors=scene.stations||[];
      if(reset){
        drag=null;svg.setAttribute('viewBox',task.partId==='exhaust'?'0 0 536 280':'0 0 536 225');host.querySelector('strong').textContent=scene.title;svg.setAttribute('aria-label',scene.title);
        host.querySelector('.rig-hint').textContent=scene.hint;
        sensor=0;stations.hidden=!sensors.length;
        pathButtons.replaceChildren(...sensors.map(([name],i)=>{const b=document.createElement('button');
          b.type='button';b.dataset.station=i;b.textContent=name;return b;}));
        layer.innerHTML=handles.map(h=>'<g class="rig-handle" role="slider" tabindex="0" data-handle="'+h.id+'"><title></title><circle r="15" fill="transparent"/><circle r="8" fill="#fff" stroke="#bd6134" stroke-width="2.5"/><circle r="3" fill="#bd6134"/></g>').join('');
      }
      if(sensors.length)showStation();
      handles.forEach((h,i)=>{
        const el=layer.children[i],c=task.controls.find(c=>c.id===h.id);
        el.setAttribute('transform','translate('+h.x+' '+h.y+')');el.dataset.axis=h.axis;
        el.setAttribute('aria-label',c.label);el.setAttribute('aria-valuemin',c.min);el.setAttribute('aria-valuemax',c.max);
        el.setAttribute('aria-valuenow',values[c.id]);el.setAttribute('aria-valuetext',values[c.id]+' '+c.unit);
        el.setAttribute('aria-orientation',h.axis==='y'?'vertical':'horizontal');
        el.querySelector('title').textContent=c.label+' · '+values[c.id]+' '+c.unit;
      });
    }
    function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
    function set(c,v){change(c.id,Math.max(c.min,Math.min(c.max,c.min+Math.round((v-c.min)/c.step)*c.step)))}
    svg.onpointerdown=e=>{
      const hit=e.target.closest('[data-handle]');if(!hit||drag||e.button!==0)return;
      const h=handles.find(h=>h.id===hit.dataset.handle);
      drag={pointer:e.pointerId,h,c:task.controls.find(c=>c.id===h.id),from:point(e),initial:values[h.id]};
      hit.focus({preventScroll:true});svg.setPointerCapture(e.pointerId);e.preventDefault();
    };
    function move(e){
      if(!drag||e.pointerId!==drag.pointer)return;
      const {h,c,from,initial}=drag,p=point(e);
      if(h.axis==='angle')set(c,(Math.atan2(h.cy-p.y,p.x-h.cx)*180/Math.PI+360)%360);
      else set(c,initial+(p[h.axis]-from[h.axis])*(c.max-c.min)/h.span);
    }
    svg.onpointermove=move;
    svg.onpointerup=e=>{if(e.pointerId===drag?.pointer){move(e);drag=null}};
    svg.onlostpointercapture=svg.onpointercancel=()=>{drag=null};
    svg.onkeydown=e=>{
      const hit=e.target.closest('[data-handle]');if(!hit)return;
      const c=task.controls.find(c=>c.id===hit.dataset.handle);
      const next={ArrowRight:values[c.id]+c.step,ArrowUp:values[c.id]+c.step,ArrowDown:values[c.id]-c.step,ArrowLeft:values[c.id]-c.step,Home:c.min,End:c.max}[e.key];
      if(next!==undefined){e.preventDefault();set(c,next)}
    };
    return {update};
  }
  function exhaustRecord(values,metrics){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 536 280');svg.setAttribute('role','img');
    svg.setAttribute('aria-label','保留的排气管截面，局部压降 '+Math.round(metrics[1].value)+' Pa，地板净距 '+metrics[2].value.toFixed(1)+' mm');
    svg.classList.add('rig-drawing','pts-section-record');
    svg.innerHTML=exhaust(values,metrics).art;return svg;
  }
  return {mount,exhaustRecord};
})();
