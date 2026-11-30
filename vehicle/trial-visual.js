/* A side elevation of the teaching vehicle, driven by the selected trial frame. */
(() => {
  'use strict';
  const canvases = new WeakMap();
  let nextId = 0;
  const formatter = new Map([0,1,2].map(n=>[n,new Intl.NumberFormat('zh-CN',{maximumFractionDigits:n})]));
  const valid = Number.isFinite;
  const number = (x, digits=1) => valid(x) ? formatter.get(digits).format(x) : '—';

  function wheel(x, name) {
    return `<g transform="translate(${x} -8.5)">
      <circle r="8.5" fill="#1b343b"/><circle r="6" fill="#587279"/><circle r="4.7" fill="#cdd9d9"/>
      <g data-tv="${name}" stroke="#425c64" stroke-width="1.65" stroke-linecap="round">
        <path d="M0 -3.9V-1.5 M3.7 -1.2L1.45 -.47 M2.3 3.15L.9 1.22 M-2.3 3.15L-.9 1.22 M-3.7 -1.2L-1.45 -.47"/>
      </g><circle r="1.05" fill="#1a3942"/></g>`;
  }
  function drawing(uid) {
    return `<svg class="tv-drawing" viewBox="0 0 640 220" preserveAspectRatio="xMidYMid meet" role="img" aria-label="试车道路侧视图">
      <defs>
        <linearGradient id="${uid}sky" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#e2f0ed"/><stop offset="1" stop-color="#f4f6e7"/></linearGradient>
        <linearGradient id="${uid}ground" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#c1d4c9"/><stop offset=".55" stop-color="#dce6d9"/><stop offset="1" stop-color="#e4ece1"/></linearGradient>
        <linearGradient id="${uid}paint" x1="0" y1="0" x2=".3" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#ffc483"/><stop offset=".48" stop-color="#ef9550"/><stop offset="1" stop-color="#cc6c31"/></linearGradient>
        <pattern id="${uid}grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0 H0 V32" fill="none" stroke="#6c9287" opacity=".17" stroke-width=".8"/></pattern>
        <pattern id="${uid}soil" width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M-3 3L3 -3 M0 14L14 0 M11 17L17 11" fill="none" stroke="#7f9f90" opacity=".2" stroke-width=".8"/></pattern>
      </defs>
      <rect width="640" height="220" fill="url(#${uid}sky)"/>
      <path d="M0 113C59 99 91 106 137 87S219 64 265 79s80 17 119-7 59-17 100-1 90 20 156-10V220H0Z" fill="#cbded4"/>
      <path d="M0 124C46 115 94 121 133 112s72-25 121-17 79 32 125 22 87-39 136-36 76 14 125 5V220H0Z" fill="#bcd3c7"/>
      <path d="M0 132C72 113 111 144 184 122s88-20 142-2 82 10 147-10 125-11 167 0" fill="none" stroke="#9fbfb0" opacity=".72"/>
      <rect width="640" height="220" fill="url(#${uid}grid)"/>
      <g data-tv="road">
        <path d="M-560 0H560V210H-560Z" fill="url(#${uid}ground)"/>
        <path d="M-560 10H560V29H-560Z" fill="url(#${uid}soil)"/>
        <path d="M-560 4 H560" stroke="#527375" stroke-width="8"/>
        <path d="M-560 0 H560" stroke="#314d53" stroke-width="2"/>
        <path d="M-560 6 H560" stroke="#acc6bc" stroke-width="1.1" stroke-dasharray="6 10"/>
        <path d="M-560 12H560" stroke="#829e8f" stroke-width=".8"/>
        <path d="M-222 12v6 M-111 12v3 M0 12v5 M111 12v3 M222 12v6" stroke="#768f87" stroke-width="1.3"/>
        <g fill="#dae5dd" stroke="#64847d" stroke-width="1">
          <path d="M-119 -.5v-12.5l2-1 2 1V-.5Z M103 -.5v-12.5l2-1 2 1V-.5Z"/>
          <path d="M-119 -9h4 M103 -9h4" stroke="#a86c43" stroke-width="3"/>
        </g>
        <line data-tv="trail" x1="-222" x2="-222" y1="2.4" y2="2.4" stroke="#48aa92" stroke-width="3" stroke-linecap="round"/>
        <g data-tv="vehicle">
          <ellipse cx="0" cy="1" rx="48" ry="3.4" fill="#263e40" opacity=".18"/>
          <g transform="scale(1.27)">
            <path d="M-43 -13l1-10 6-2 5-11 15-4 22 1 12 5 11 9 11 3 5 5v7l-5 2h-6a10 10 0 0 0-19 0h-36a10 10 0 0 0-19 0l-4-2z" fill="url(#${uid}paint)" stroke="#395259" stroke-width="1.4" stroke-linejoin="round"/>
            <path d="M-32 -26l5-8 12-3h15l11 3 11 9-30-.5z" fill="#e0eeeb" stroke="#425f64" stroke-width=".9"/>
            <path d="M-30 -26.5l4-6.3 11.8-2.7-.8 9.3zm18-9.5h12l2.5 10.5-15.1-.5zm15 .7l7.2 2.4 9.1 7.4-13.6-.1z" fill="#526f79"/>
            <path d="M-26 -33.1l11.8-2.5-.2 2.8-13.2 3.6zm15-2.3 10.1-.2 1.1 3.6-11.5 2.7z" fill="#8fa9b0"/>
            <path d="M-13 -25.3l.2 11.2 2.3 2.3H3.8l2.8-2.1-.8-11" fill="none" stroke="#a96132" stroke-width=".68"/>
            <path d="M-39 -20.3l74-.7" fill="none" stroke="#fdcf98" stroke-width="1.2"/>
            <path d="M-18.5 -10H18" stroke="#395259" stroke-width="3"/>
            <path class="tv-driveline" d="M-13.8 -10H12.8" stroke="#72b4b2" stroke-width="1.2"/>
            <path d="M-5 -23h3.4m12.3 0h3.4" stroke="#6a6250" stroke-width="1.1" stroke-linecap="round"/>
            <path d="M34 -20l6 1.4 1.8 2.5-7.1-.5z" fill="#fff0bd" stroke="#9e7137" stroke-width=".6"/>
            <path d="M-41 -22l4.9-.4-.9 3.8-4.4.3" fill="#ad4940"/>
            <path d="M38 -11.4l5-.8m-84-.3h3.5" stroke="#364f53" stroke-width="2.3" stroke-linecap="round"/>
            <path d="M13 -26.2l3.6-.7 1.7 2.7-4.7.5z" fill="#3c5e66"/>
            ${wheel(-28,'rearWheel')}${wheel(28,'frontWheel')}
          </g>
        </g>
      </g>
      <g class="tv-mark-label" aria-hidden="true" text-anchor="middle"><text data-tv="origin">0 m</text><text data-tv="endpoint"></text></g>
      <g data-tv="mark" class="tv-scene-mark" aria-hidden="true">
        <circle r="9"/><path data-tv="symbol" fill="none" stroke="white" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </svg>`;
  }
  const metric=(label,key,unit)=>`<div><dt>${label}</dt><dd><strong data-tv="${key}">—</strong> <small>${unit}</small></dd></div>`;
  const bar=(name)=>`<div class="tv-bar"><div><span data-tv="${name}Label"></span><b data-tv="${name}Value"></b></div>
    <div class="tv-rail"><i data-tv="${name}Bar"></i></div></div>`;

  function mount(host) {
    const uid='tv-scene-'+(++nextId)+'-';
    host.innerHTML=`<div class="tv-panel">
      <figure class="tv-viewport" aria-label="坡道试车场">
        <figcaption><span data-tv="sceneTitle">道路侧视</span><span data-tv="condition" class="tv-condition"></span></figcaption>
        <div class="tv-landscape">${drawing(uid)}</div>
        <dl class="tv-metrics">${metric('轮端车速','speed','km/h')}${metric('累计行程','distance','m')}${metric('有效时长','elapsed','s')}</dl>
      </figure>
      <section class="tv-instrument" aria-label="当前步骤的读数对比">
        <div class="tv-instrument-head"><h4 data-tv="chartTitle"></h4><span data-tv="unit"></span></div>
        ${bar('required')}${bar('available')}
        <div class="tv-verdict" data-tv="verdict"><span data-tv="verdictLabel"></span><strong data-tv="verdictValue"></strong></div>
      </section>
    </div>`;
    const nodes={};
    for (const el of host.querySelectorAll('[data-tv]')) nodes[el.dataset.tv]=el;
    const ctx={nodes,host,draw:host.querySelector('.tv-drawing'),cache:new Map()};
    canvases.set(host,ctx);
    return ctx;
  }
  function set(ctx,node,key,value) {
    const cacheKey=node+'/'+key;
    if (ctx.cache.get(cacheKey)===value) return;
    ctx.cache.set(cacheKey,value);
    const el=ctx.nodes[node];
    if (key==='text') el.textContent=value;
    else el.setAttribute(key,value);
  }
  function barValue(ctx,name,label,value,scale,digits) {
    set(ctx,name+'Label','text',label);
    set(ctx,name+'Value','text',number(value,digits));
    set(ctx,name+'Bar','style','width:'+(valid(value)&&scale>0?Math.max(0,Math.min(100,100*value/scale)):0).toFixed(2)+'%');
  }
  function instrumentation(ctx,frame) {
    const isMeter=frame.stepId==='read' && valid(frame.indicatedSpeed) && valid(frame.referenceSpeed);
    const left=isMeter?frame.referenceSpeed:frame.forceRequired;
    const right=isMeter?frame.indicatedSpeed:frame.forceAvailable;
    const scale=Math.max(left || 0,right || 0);
    const margin=isMeter?right-left:frame.forceMargin;
    const lastDrive=valid(frame.forceStepIndex) && frame.forceStepIndex!==frame.stepIndex;
    set(ctx,'chartTitle','text',isMeter?'轮速校核':lastDrive?'上段牵引力 · '+number(frame.forceGrade)+'% 坡度':'轮端牵引力');
    set(ctx,'unit','text',isMeter?'km/h':'N');
    barValue(ctx,'required',isMeter?'轮端参考':'工况所需',left,scale,isMeter?2:1);
    barValue(ctx,'available',isMeter?'仪表读数':'可用上限',right,scale,isMeter?2:1);
    const hasMargin=valid(margin);
    const warning=hasMargin && (isMeter?Math.abs(margin)>=.005:margin<0);
    set(ctx,'verdict','data-state',hasMargin?(warning?'warning':'good'):'pending');
    set(ctx,'verdictLabel','text',hasMargin?(isMeter?(warning?'仪表与参考相差':'仪表与参考一致'):(warning?'牵引力缺口':'牵引力余量')):'等待读数');
    set(ctx,'verdictValue','text',hasMargin?number(Math.abs(margin),isMeter?2:1)+(isMeter?' km/h':' N'):(frame.failed?'未产生牵引力读数':'运行路段后显示'));
  }
  function render(host,frame) {
    if (!host || !frame) return;
    const old=canvases.get(host);
    const ctx=(old && host.contains(old.draw))?old:mount(host);
    const grade=valid(frame.grade)?frame.grade:0;
    const angle=Math.atan(grade/100);
    const progress=Math.max(0,Math.min(1,valid(frame.routeProgress)?frame.routeProgress:0));
    const position=-222+444*progress;
    const wheelRadius=valid(frame.vehicle?.wheelRadius) && frame.vehicle.wheelRadius>0?frame.vehicle.wheelRadius:.31;
    const turn=valid(frame.distance)?frame.distance/(2*Math.PI*wheelRadius)*360%360:0;
    set(ctx,'road','transform','translate(320 132) rotate('+(-angle*180/Math.PI).toFixed(3)+')');
    set(ctx,'vehicle','transform','translate('+position.toFixed(2)+' 0)');
    set(ctx,'trail','x2',position.toFixed(2));
    const cos=Math.cos(angle),sin=Math.sin(angle);
    set(ctx,'origin','x',(320-222*cos).toFixed(1));
    set(ctx,'origin','y',Math.min(217,132+222*sin+28).toFixed(1));
    set(ctx,'endpoint','x',(320+222*cos).toFixed(1));
    set(ctx,'endpoint','y',(132-222*sin+28).toFixed(1));
    set(ctx,'endpoint','text',valid(frame.totalDistance) && frame.totalDistance>0?'记录 '+number(frame.totalDistance)+' m':'');
    set(ctx,'rearWheel','transform','rotate('+turn.toFixed(1)+')');
    set(ctx,'frontWheel','transform','rotate('+turn.toFixed(1)+')');
    set(ctx,'sceneTitle','text',frame.idle?'道路预览 · 待运行':'道路侧视');
    set(ctx,'condition','text','坡度 '+number(grade)+'%　载荷 '+number(frame.payload,0)+' kg');
    set(ctx,'speed','text',frame.idle?'—':number(frame.speed,2));
    set(ctx,'distance','text',frame.idle?'—':number(frame.distance));
    set(ctx,'elapsed','text',frame.idle?'—':number(frame.elapsed));
    const showMark=frame.failed || frame.complete;
    set(ctx,'mark','display',showMark?'inline':'none');
    if (showMark) {
      const x=320+position*cos;
      const y=132-position*sin;
      const warning=frame.diagnostic?.level==='warning';
      set(ctx,'mark','transform','translate('+(x-45).toFixed(2)+' '+(y-57).toFixed(2)+')');
      set(ctx,'mark','fill',frame.failed?'#ad452c':warning?'#99701b':'#117562');
      set(ctx,'symbol','d',frame.failed || warning?'M0 -4v5 M0 4v.2':'M-4 0l2.6 2.7L4 -3.2');
    }
    instrumentation(ctx,frame);
  }
  window.MotorTrialVisual={render};
})();
