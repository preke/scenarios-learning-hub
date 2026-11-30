/* Quasi-static bench: 6 L in a 40 L rectangular tank, no baffles or surge pot. */
window.FuelTankLesson = (() => {
  const title='低油量坡道试车';
  const guide='油箱里剩 6 L 汽油。让样车通过上坡和下坡，全程保持供油。';
  const distance=360, tankWidth=260, tankHeight=76, meanDepth=tankHeight*6/40;
  const wheels='<circle cx="-13" cy="-4" r="4.8" fill="#213e43"/><circle cx="15" cy="-4" r="4.8" fill="#213e43"/><circle cx="-13" cy="-4" r="2" fill="#cadae0"/><circle cx="15" cy="-4" r="2" fill="#cadae0"/>';
  function gradeAt(m){return m<60?0:m<165?.18:m<202?0:m<337?-.14:0;}
  function altitude(m){return Math.max(0,Math.min(m-60,105))*.18-Math.max(0,Math.min(m-202,135))*.14;}
  function profile(slope){
    // The area integral of the linear depth (clipped at zero) equals width × mean depth.
    const tilt=Math.abs(slope);
    const high=tilt*tankWidth<=2*meanDepth?meanDepth+tilt*tankWidth/2:Math.sqrt(2*tankWidth*meanDepth*tilt);
    const depth=x=>Math.max(0,high-tilt*(slope>=0?x:tankWidth-x));
    const wet=tilt?Math.min(tankWidth,high/tilt):tankWidth;
    const left=slope>=0?0:tankWidth-wet,right=slope>=0?wet:tankWidth;
    return {depth,path:'M'+left+' 0 L'+left+' '+(-depth(left))+' L'+right+' '+(-depth(right))+' L'+right+' 0 Z'};
  }
  function mount(host,type,report){
    const $=s=>host.querySelector(s);
    const key='motorlab.fuel-road.v1.'+type;
    let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
    let position=Number.isInteger(saved.position)?Math.max(5,Math.min(95,saved.position)):88;
    let records=Array.isArray(saved.records)?saved.records.filter(r=>r&&Number.isInteger(r.m)&&r.m>=0&&r.m<=distance&&Number.isInteger(r.position)&&typeof r.pump==='boolean').slice(-3):[];
    let m=0,pump=true,phase='ready',frame=0,lastTime=0,credit=0,dragId=null;
    const persist=()=>{try{localStorage.setItem(key,JSON.stringify({position,records}));}catch{}};
    host.innerHTML=`
      <section class="fuel-rig">
        <div class="fuel-track"><div class="fuel-caption"><b>试车路线</b><span>封闭试验场 · 360 m</span></div>
          <svg viewBox="0 0 428 104" role="img" aria-label="样车沿平路、上坡和下坡行驶">
            <defs><pattern id="fuel-map-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 16V0H16" fill="none" stroke="#d2e4df" stroke-width=".7"/></pattern></defs>
            <rect width="428" height="104" fill="url(#fuel-map-grid)"/>
            <path d="M0 79H94L199 60.1H236L371 79H428V104H0Z" fill="#dce9df"/>
            <path d="M0 79H94L199 60.1H236L371 79H428" stroke="#859b90" stroke-width="3" fill="none"/>
            <path class="fuel-trail" fill="none" stroke="#167766" stroke-width="3.5"/>
            <g class="fuel-car"><path d="M-24 -7L-23 -14L-14 -16L-6 -24H7L15 -16L23 -13L25 -7Z" fill="#1d6458" stroke="#234944"/><path d="M-11 -16L-5 -22H1V-16ZM3 -22H6L12 -16H3Z" fill="#b4e9dd"/>${wheels}</g>
            <path d="M394 77V47h13l-4 4 4 4h-13" fill="#3b6458" stroke="#3b6458"/>
            <g fill="#547468" font-size="10"><text x="19" y="98">起点</text><text x="138" y="42">上坡 18%</text><text x="268" y="46">下坡 14%</text><text x="379" y="98">终点</text></g>
          </svg>
          <div class="fuel-telemetry"><span>已行驶 <b class="fuel-m"></b></span><span>当前坡度 <b class="fuel-grade"></b></span></div>
        </div>
        <div class="fuel-cut"><div class="fuel-caption"><b>油箱纵剖面</b><span>6 L / 40 L</span></div>
          <svg class="fuel-section" viewBox="0 0 352 154" aria-label="油箱纵剖面，拖动橙色取油口调整安装位置">
            <defs><pattern id="fuel-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#77938d" stroke-width="1"/></pattern></defs>
            <g class="fuel-vessel"><rect x="-4" y="-80" width="268" height="84" rx="7" fill="url(#fuel-hatch)" stroke="#637d75"/><rect y="-76" width="260" height="76" rx="2" fill="#f9fcf9"/>
            <path class="fuel-liquid" fill="#67bdac"/><path class="fuel-line" fill="none" stroke-linecap="round" stroke-width="3"/>
            <g class="fuel-handle" role="slider" aria-label="取油口位置，从车尾到车头" aria-valuemin="5" aria-valuemax="95" tabindex="0"><circle r="15" fill="#e4963b" fill-opacity=".17"/><circle r="6" fill="#cf7422" stroke="white" stroke-width="2"/><circle r="19" fill="transparent"/></g>
            </g><g fill="#536e65" font-size="11"><text x="39" y="149">车尾</text><text x="282" y="149">车头 →</text></g>
          </svg>
          <div class="fuel-position"><span>取油口</span><button data-nudge="-5" aria-label="取油口移向车尾">←</button><output class="fuel-pos"></output><button data-nudge="5" aria-label="取油口移向车头">→</button></div>
        </div>
        <div class="fuel-controls"><div class="fuel-caption"><b>供油回路</b><span class="fuel-branch"></span></div>
          <div class="fuel-circuit"><span>油箱</span><i></i><button class="fuel-power" type="button"></button><i></i><span>喷油器</span></div>
          <p class="fuel-state" role="status"></p><div class="fuel-actions"><button class="fuel-start" type="button"></button><button class="fuel-reset" type="button">返回起点</button></div>
        </div>
      </section>
      <div class="fuel-records" aria-live="polite"></div>
      <details class="fuel-range"><summary>续航试验 · 12 L 汽油能否到达 180 km 外的加油站？</summary>
      <div class="fuel-route"><label>平均油耗 <input type="range" min="4" max="12" step="1" value="6"><output></output></label>
      <div class="fuel-scale" role="img"><div></div><i></i></div>
      <div class="fuel-scale-label"><span>出发</span><span>加油站 · 180 km</span><span>300 km</span></div><p class="fuel-distance"></p></div></details>
      <details class="fuel-notes"><summary>课程与模型</summary><p>《汽车构造》对应储油、泵送和喷油。《流体力学》对应自由液面和取油口浸没。《汽车理论》对应油耗与续航。剖面采用等截面矩形油箱，液面保持水平，省略晃动、储油槽和管路余压。试车按固定油量检查各路段的持续供油能力。${type==='hev'?'混动样车只检验发动机的燃油支路。':''}续航按恒定百公里油耗另行估算。</p></details>`;
    const handle=$('.fuel-handle'),vessel=$('.fuel-vessel'),start=$('.fuel-start'),power=$('.fuel-power');
    $('.fuel-branch').textContent=type==='hev'?'混动 · 发动机支路':'燃油 · 发动机支路';
    function live(){const slope=gradeAt(m),liquid=profile(slope),x=tankWidth*position/100;return {slope,liquid,x,wet:liquid.depth(x)>4};}
    function positionName(n){return '距车尾 '+n+'%';}
    function result(r){return r.m===distance?'通过全程':r.m+' m 中断';}
    function drawRecords(){
      const box=$('.fuel-records');box.replaceChildren();
      if(!records.length)return;
      const label=document.createElement('b');label.textContent='同路线试车记录';box.append(label);
      records.forEach(r=>{const item=document.createElement('span');item.textContent=positionName(r.position)+' · 泵'+(r.pump?'开':'关')+' · '+result(r);box.append(item);});
    }
    function draw(){
      const {slope,liquid,x,wet}=live(),angle=-Math.atan(slope)*180/Math.PI,flow=pump&&wet;
      const y=79-altitude(m);
      $('.fuel-car').setAttribute('transform','translate('+(34+m)+' '+y+') rotate('+angle+')');
      const pts=[0,60,165,202,337].filter(v=>v<m).concat(m);
      $('.fuel-trail').setAttribute('d',pts.map((v,i)=>(i?'L':'M')+(34+v)+' '+(79-altitude(v))).join(' '));
      vessel.setAttribute('transform','translate(46 109) rotate('+angle+' 130 -38)');
      $('.fuel-liquid').setAttribute('d',liquid.path);
      $('.fuel-line').setAttribute('d','M130 -78 V-57 H'+x+' V-4');
      $('.fuel-line').setAttribute('stroke',flow?'#227662':'#b16032');
      handle.setAttribute('transform','translate('+x+' -4)');handle.setAttribute('aria-valuenow',position);handle.setAttribute('aria-valuetext',positionName(position));handle.setAttribute('aria-disabled',phase==='running');
      $('.fuel-m').textContent=m+' / 360 m';$('.fuel-grade').textContent=Math.round(slope*100)+'%';
      $('.fuel-pos').textContent=positionName(position);power.textContent=pump?'油泵 · 开':'油泵 · 关';power.setAttribute('aria-pressed',pump);
      $('.fuel-circuit').dataset.flow=flow?'on':'off';$('.fuel-rig').dataset.phase=phase;
      const message=phase==='failed'?(pump?'供油中断 · 取油口露出液面。拖动橙色取油口，再跑一次。':'供油中断 · 油泵关闭。接通油泵后可复测。'):phase==='passed'?'全程供油 · 样车通过上坡和下坡，抵达终点。':phase==='edited'?'已修改 · 当前剖面供油'+(flow?'正常':'中断')+'。从起点复测。':phase==='running'?'试车中 · '+(slope>0?'上坡':slope<0?'下坡':'平路')+'，正在检查供油。':phase==='paused'?'试车暂停 · 可观察剖面或调整方案。':'样车就绪 · 从起点出发，观察橙色取油口。';
      if($('.fuel-state').textContent!==message)$('.fuel-state').textContent=message;
      start.textContent=phase==='running'?'暂停试车':phase==='paused'?'继续试车':phase==='ready'?'开始试车':'从起点复测';
      host.querySelectorAll('[data-nudge]').forEach(b=>b.disabled=phase==='running');
    }
    function end(ok){
      phase=ok?'passed':'failed';records=[...records,{m,position,pump}].slice(-3);persist();drawRecords();draw();report();
    }
    function tick(time){
      if(phase!=='running')return;
      if(!host.isConnected||!host.getClientRects().length){phase='paused';draw();return;}
      credit+=Math.min(100,time-lastTime)*.085;lastTime=time;
      while(credit>=1&&m<distance){m++;credit--;if(!live().wet||!pump){end(false);return;}}
      if(m===distance){end(true);return;}
      draw();frame=requestAnimationFrame(tick);
    }
    function changed(){if(phase!=='ready')phase='edited';draw();persist();report();}
    function move(value){if(phase==='running')return;position=Math.max(5,Math.min(95,Math.round(value)));changed();}
    start.onclick=()=>{
      if(phase==='running'){cancelAnimationFrame(frame);phase='paused';draw();report();return;}
      if(phase!=='paused')m=0;
      if(!pump||!live().wet){end(false);return;}
      phase='running';credit=0;lastTime=performance.now();draw();report();frame=requestAnimationFrame(tick);
    };
    $('.fuel-reset').onclick=()=>{cancelAnimationFrame(frame);m=0;phase='ready';draw();report();};
    power.onclick=()=>{pump=!pump;if(!pump&&phase==='running'){cancelAnimationFrame(frame);end(false);}else changed();};
    host.querySelectorAll('[data-nudge]').forEach(b=>b.onclick=()=>move(position+Number(b.dataset.nudge)));
    handle.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();move(e.key==='Home'?5:e.key==='End'?95:position+(e.key==='ArrowLeft'?-1:1));}};
    handle.onpointerdown=e=>{if(phase==='running')return;e.preventDefault();handle.focus();dragId=e.pointerId;handle.setPointerCapture(dragId);};
    handle.onpointermove=e=>{if(dragId===e.pointerId){const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(vessel.getScreenCTM().inverse());move(point.x*100/tankWidth);}};
    handle.onlostpointercapture=()=>{dragId=null;};
    const range=$('.fuel-range input');
    function rangeDraw(){
      const km=1200/Number(range.value);$('.fuel-range output').textContent=range.value+' L/100 km';
      $('.fuel-scale div').style.width=km/3+'%';$('.fuel-scale').dataset.reach=km>=180;
      const text=Math.round(km)+' km · '+(km>=180?'可到站，到站时预计剩余 '+(12-1.8*Number(range.value)).toFixed(1)+' L':'距加油站还差 '+Math.round(180-km)+' km');
      $('.fuel-distance').textContent=text;$('.fuel-scale').setAttribute('aria-label',text);
    }
    range.oninput=()=>{rangeDraw();report();};
    draw();drawRecords();rangeDraw();
    const context=()=>({title,question:guide,criterion:'在 6 L 油量下，全程 360 m 持续供油。',controls:[positionName(position),power.textContent],metrics:[$('.fuel-m').textContent,$('.fuel-grade').textContent,$('.fuel-state').textContent,...($('.fuel-range').open?[$('.fuel-distance').textContent]:[])],feedback:'',previous:records.map(r=>positionName(r.position)+' · '+result(r)),passed:phase==='passed'?true:phase==='failed'?false:null,course:window.vehicleTaskCourseNames('systems?unit=fuel')});
    context.dispose=()=>{cancelAnimationFrame(frame);phase='paused';};
    return context;
  }
  function showFit(host,task,values){
    const result=task.evaluate(values),[volume,gap]=result.metrics;
    const length=values.length*.52,height=values.height*.52;
    const floor=20+(values.height+gap.value)*.52,bottom=20+height;
    host.innerHTML=`
      <svg viewBox="0 0 480 130" role="img" aria-label="油箱外形与底部余隙，根据当前参数实时更新">
        <path d="M14 20H460" stroke="#596e65" stroke-width="4"/>
        <rect x="18" y="21" width="${length}" height="${height}" rx="5" fill="#deeee4" stroke="#386657"/>
        <text x="28" y="46" fill="#234e40">油箱 · ${volume.value.toFixed(1)} L</text>
        <path d="M14 ${floor}H460" stroke="#8d9b8f" stroke-dasharray="4 3"/>
        <path d="M411 ${bottom}V${floor} M407 ${bottom}h8 M407 ${floor}h8" fill="none" stroke="${gap.value>=18?'#226c54':'#ac5127'}"/>
        <text x="420" y="${(bottom+floor)/2+3}" font-size="11">${gap.value} mm</text>
        <text x="18" y="126" font-size="11" fill="#455f51">虚线为安装空间下边界</text>
      </svg>`;
  }
  return {title,guide,mount,showFit,profile};
})();
