/* Orthographic cutaway used when the WebGL vehicle cannot be drawn. */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const labels = {
    body: '车身与底盘', battery: '动力电池', motor: '驱动电机', engine: '发动机',
    tank: '燃油箱', transmission: '传动系统', wheels: '车轮', controller: '控制器'
  };
  const offsets = {
    body: [0, -7, 78], battery: [-31, -18, 9], motor: [0, -33, 25],
    engine: [7, -37, 43], tank: [-44, 9, 23], transmission: [31, 16, 16],
    controller: [-7, 32, 51]
  };
  const paint = {
    frame: ['#b3c6cd', '#8ca5af', '#6f8e9e', '#516d7d'],
    battery: ['#8ed5bb', '#5aaf96', '#478f80', '#316f66'],
    controller: ['#a7e7eb', '#67b6c3', '#5597a8', '#367786'],
    motor: ['#94d8d0', '#62b9af', '#4a958e', '#326e71'],
    engine: ['#f2c59c', '#ce9572', '#b67d5f', '#855a48'],
    tank: ['#e6ceab', '#c2a07d', '#ac896b', '#7f674f'],
    drive: ['#b7c7dc', '#819db9', '#6c8bab', '#506f8c']
  };
  let nextId = 0;

  function project([x, y, z]) {
    return [303 + 1.23 * x + 0.83 * y, 247 - 0.42 * x + 0.56 * y - 1.02 * z];
  }
  function point(p) {
    return project(p).map(n => n.toFixed(1)).join(',');
  }
  function shifted(p, d, fraction) {
    return p.map((n, i) => n + d[i] * fraction);
  }
  function translation(delta, fraction) {
    const [x, y] = project(delta);
    return 'translate(' + ((x - 303) * fraction).toFixed(1) + ' ' + ((y - 247) * fraction).toFixed(1) + ')';
  }
  function polygon(points, fill, stroke, width = 1) {
    return '<polygon points="' + points.map(point).join(' ') + '" fill="' + fill +
      '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linejoin="round"/>';
  }
  function line(points, stroke, width = 1) {
    return '<polyline points="' + points.map(point).join(' ') + '" fill="none" stroke="' +
      stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function box(x, y, z, length, breadth, height, palette) {
    const [top, side, end, edge] = palette;
    const X = x + length, Y = y + breadth, Z = z + height;
    return polygon([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]], side, edge) +
      polygon([[x,Y,z],[x,y,z],[x,y,Z],[x,Y,Z]], end, edge) +
      polygon([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]], side, edge) +
      polygon([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]], top, edge);
  }
  // Each wheel face is drawn in the x–z plane instead of as a screen-space oval.
  function ring(x, y, z, radius, scale = 1) {
    return Array.from({length: 30}, (_, index) => {
      const angle = index * Math.PI / 15;
      return [x + radius * Math.cos(angle), y, z + radius * scale * Math.sin(angle)];
    });
  }
  function wheel(x, y) {
    const z = 22, r = 22, inside = y - 8, outside = y + 8;
    const inner = ring(x, inside, z, r), outer = ring(x, outside, z, r);
    let out = polygon(inner, '#3f5360', '#354952');
    for (let i = 0; i < 30; i++) {
      const j = (i + 1) % 30;
      out += polygon([inner[i],inner[j],outer[j],outer[i]], i % 3 === 0 ? '#5d717c' : '#50636e', '#455962', .45);
    }
    out += polygon(outer, '#445865', '#344b58', 1.35);
    out += polygon(ring(x, outside, z, 16.2), '#98abb3', '#273e4b', 1.5);
    out += polygon(ring(x, outside, z, 12.4), '#576e7c', '#68818b', .75);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      out += line([[x, outside, z], [x+12*Math.cos(a), outside, z+12*Math.sin(a)]], '#bdcbd1', 2.4);
    }
    return out + polygon(ring(x, outside, z, 4.5), '#cdd8db', '#526b77');
  }
  function frame() {
    const p = paint.frame;
    let out = box(-139,-32,19,270,6,8,p) + box(-139,26,19,270,6,8,p);
    [-126,-84,-26,31,92,120].forEach(x => { out += box(x,-32,19,6,64,6,p); });
    [-97,96].forEach(x => {
      out += line([[x,-50,22],[x,50,22]], '#5c7580', 4);
      [-1,1].forEach(s => {
        out += line([[x-15,s*30,24],[x,s*45,21],[x+13,s*30,24]], '#91a6ad', 2.5);
      });
    });
    return out;
  }
  function shell() {
    const profile = [[-143,35],[-143,66],[-136,77],[-29,77],[-16,96],
      [-8,101],[33,101],[43,97],[68,77],[113,70],[140,56],[144,49],[144,31],
      [123,31],[116,43],[108,48],[88,48],[78,42],[70,31],[-69,31],[-77,43],
      [-87,48],[-106,48],[-115,43],[-123,32]];
    const side = y => profile.map(([x,z]) => [x,y,z]);
    let out = polygon(side(-40),'#deedf1','#7a939d',1.1);
    const roof = [[-140,70],[-135,77],[-29,77],[-16,96],[-8,101],[33,101],[43,97],[68,77],[113,70],[140,56]];
    for (let i = 1; i < roof.length; i++) {
      const [a,b]=roof[i-1], [c,d]=roof[i];
      const windscreen = a === 43;
      out += polygon([[a,-40,b],[c,-40,d],[c,40,d],[a,40,b]],
        windscreen ? '#83b8c7' : '#e9f2f3', '#7e99a1', .95);
    }
    out += polygon(side(40),'#d8e8ea','#637f8b',1.65);
    out += polygon([[-22,40,77],[-9,40,96],[8,40,96],[8,40,77]],'#9abec8','#6b8d98');
    out += polygon([[13,40,77],[13,40,96],[32,40,96],[39,40,92],[55,40,77]],'#98bdc8','#6b8d98');
    out += line([[-24,40,74],[-24,40,43],[55,40,43],[58,40,72]],'#819ba4');
    out += line([[-17,40,70],[-10,40,70]],'#6d8590',1.8);
    for (const x of [-117,-94,-71,-48]) {
      out += line([[x,40,49],[x,40,72]],'#91a7af',.75);
    }
    return out + line([[-135,40,62],[-135,40,55]],'#cc875f',2.4) +
      line([[134,40,55],[140,35,54]],'#ecbc78',2.4);
  }
  function battery(x, y, length, width) {
    let out = box(x,y,27,length,width,12,paint.battery);
    for (let i = 1; i < 6; i++) {
      const a = x + i * length / 6;
      out += line([[a,y+2,39],[a,y+width-2,39]], '#519a8b', .85);
    }
    out += line([[x+3,y+width/2,39],[x+length-3,y+width/2,39]], '#599d8a',1);
    return out;
  }
  function motor(x,y,z) {
    let out = '';
    const back = ring(x,y-11,z,12), face = ring(x,y+11,z,12);
    out += polygon(back,paint.motor[0],paint.motor[3]);
    for (let i=0;i<30;i++) {
      const j=(i+1)%30;
      out += polygon([back[i],back[j],face[j],face[i]],i%3===0?'#90ccc1':'#6cb6ac','#549a93',.55);
    }
    return out + polygon(face,paint.motor[1],paint.motor[3]) +
      polygon(ring(x,y+11,z,7),paint.motor[0],paint.motor[3]) +
      line([[x,y+12,z],[x,y+24,z]],'#617e89',3.8);
  }
  function engine(x,y) {
    let out = box(x,y,28,34,24,18,paint.engine);
    out += box(x+2,y+1,46,30,22,5,paint.engine);
    for (let i=0;i<4;i++) {
      out += line([[x+5+i*7,y+3,51],[x+5+i*7,y+19,51]],'#a37558',1.4);
      out += line([[x+5+i*7,y+24,43],[x+5+i*7,y+28,39],[x+8+i*7,y+28,35]],'#98674d',1.25);
    }
    return out;
  }
  function tank(x,y) {
    let out = box(x,y,28,46,25,14,paint.tank);
    for (const a of [x+10,x+35]) {
      out += line([[a,y+1,42],[a,y+25,42],[a,y+25,30]],'#9a856c',2);
    }
    return out;
  }
  function gearbox(x,y) {
    return box(x,y,27,22,17,13,paint.drive) +
      box(x+5,y+2,40,12,12,4,paint.drive) +
      line([[x+16,y+7,30],[96,0,22],[96,32,22]],'#718fa9',3.4);
  }
  function controller(x,y) {
    let out=box(x,y,36,20,15,8,paint.controller);
    for (let i=1;i<=5;i++) {
      out += line([[x+i*3,y+1,44],[x+i*3,y+14,44]],'#5b9ca8',.9);
    }
    return out;
  }

  window.createVehicleFallback = function (container, onSelect) {
    const prefix = 'vehicle-fallback-' + (++nextId);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class','vehicle-fallback');
    svg.setAttribute('viewBox','0 0 600 340');
    svg.setAttribute('role','group');
    svg.setAttribute('aria-label','车辆等距结构图，可选择部件查看详情');
    svg.style.cssText='display:block;width:100%;height:100%;min-height:180px;max-height:100%;overflow:visible';
    container.appendChild(svg);
    let type = 'bev', fraction = 0, selected = '', showFlow = false, branch = 'both';
    let anchors = {}, groups = [], flowLayer, guides, focusParts;
    const wheelOffset = side => [0,side*23,0];
    const gradient = prefix+'-shadow';

    function renderType() {
      groups = [];
      const mixed = type === 'hev', electric = type !== 'ice', fuel = type !== 'bev';
      const bx = mixed ? -59 : -73, by = mixed ? -26 : -24, bl = mixed ? 47 : 105, bw = mixed ? 24 : 48;
      const tx = mixed ? -103 : -80, ty = mixed ? 4 : -10;
      const ax = mixed ? 67 : 40, ay = mixed ? -14 : 0;
      const ex = mixed ? 39 : 46, ey = mixed ? 1 : -12;
      const cx = mixed ? 7 : 10, cy = mixed ? -22 : 14;
      anchors = {body:[-5,0,84],wheels:[96,44,22], transmission:[92,12,33],
        controller:[cx+9,cy+8,44]};
      if (electric) Object.assign(anchors,{battery:[bx+bl/2,by+bw/2,41],motor:[ax,ay,42]});
      if (fuel) Object.assign(anchors,{engine:[ex+17,ey+12,53],tank:[tx+24,ty+14,44]});

      function part(id, geometry, d, main = true, extraClass = '') {
        const idx = groups.push({id,d})-1;
        const a11y = main ? 'role="button" tabindex="0" aria-label="'+labels[id]+'"' : 'aria-hidden="true"';
        return '<g data-part="'+id+'" data-index="'+idx+'" class="piece '+extraClass+'" '+a11y+'><title>'+
          labels[id]+'</title>'+geometry+'</g>';
      }
      const wheelsAt = side => [-97,96].map(x=>wheel(x,side*44)).join('');
      let pieces=part('wheels',wheelsAt(-1),wheelOffset(-1),false);
      pieces+=part('body',frame(),[0,0,0],false);
      if (electric) pieces+=part('battery',battery(bx,by,bl,bw),offsets.battery);
      if (fuel) pieces+=part('tank',tank(tx,ty),offsets.tank);
      if (electric) pieces+=part('motor',motor(ax,ay,40),offsets.motor);
      if (fuel) pieces+=part('engine',engine(ex,ey),offsets.engine);
      pieces+=part('transmission',gearbox(81,4),offsets.transmission);
      pieces+=part('controller',controller(cx,cy),offsets.controller);
      pieces+=part('wheels',wheelsAt(1),wheelOffset(1));
      // The translucent shell is selectable around its perimeter only so the
      // hardware below remains a pointer target even when assembled.
      pieces+=part('body',shell(),offsets.body,true,'outer-shell');
      let grid='';
      for (let x=-180;x<=180;x+=24) grid+=line([[x,-82,0],[x,82,0]],'#8ba3af',.65);
      for (let y=-80;y<=80;y+=20) grid+=line([[-178,y,0],[178,y,0]],'#8ba3af',.65);
      svg.innerHTML='<defs><radialGradient id="'+gradient+'"><stop stop-color="#7992a0" stop-opacity=".28"/>'+
        '<stop offset="1" stop-color="#7992a0" stop-opacity="0"/></radialGradient></defs>'+
        '<style>.vehicle-fallback .piece{cursor:pointer;outline:none}.vehicle-fallback .piece:not(.outer-shell):hover,'+
        '.vehicle-fallback .piece:not(.outer-shell):focus-visible{filter:brightness(1.13)}'+
        '.vehicle-fallback .piece.active:not(.outer-shell){filter:drop-shadow(0 0 2.4px #007f84)}'+
        '.vehicle-fallback .outer-shell polygon,.vehicle-fallback .outer-shell polyline{pointer-events:stroke}'+
        '.vehicle-fallback .outer-shell.active polygon,.vehicle-fallback .outer-shell:focus-visible polygon{stroke:#247d83;stroke-width:1.8}'+
        '.vehicle-fallback .piece:focus-visible polygon{stroke:#006b79;stroke-width:2}</style>'+
        '<g pointer-events="none" opacity=".2">'+grid+'</g><ellipse cx="302" cy="251" rx="196" ry="28" '+
        'transform="rotate(-15 302 251)" fill="url(#'+gradient+')" pointer-events="none"/>'+
        '<g class="vfb-guides" pointer-events="none"></g>'+pieces+'<g class="vfb-flow" pointer-events="none"></g>';
      flowLayer=svg.querySelector('.vfb-flow');
      guides=svg.querySelector('.vfb-guides');
      focusParts=Array.from(svg.querySelectorAll('[data-part]'));
      if (!(selected in anchors)) selected='';
      position();
    }
    function offsetFor(id) { return id==='wheels' ? wheelOffset(1) : offsets[id]; }
    function position() {
      for (const part of focusParts) {
        part.setAttribute('transform',translation(groups[Number(part.dataset.index)].d,fraction));
        if (part.classList.contains('outer-shell')) {
          part.setAttribute('opacity',(.37+.49*fraction).toFixed(2));
          // Face transparency keeps interior components legible in assembly.
          part.setAttribute('fill-opacity',(.36+.43*fraction).toFixed(2));
        }
      }
      guides.innerHTML = fraction < .12 ? '' : Object.entries(anchors).map(([id,p]) =>
        line([p,shifted(p,offsetFor(id),fraction)],'#829aa4',.9)).join('');
      guides.setAttribute('stroke-dasharray','3 4');
      guides.setAttribute('opacity',(.52*fraction).toFixed(2));
      highlight();
      drawFlow();
    }
    function highlight() {
      for (const part of focusParts) {
        const active = part.dataset.part===selected;
        part.classList.toggle('active',active);
        if (part.hasAttribute('tabindex')) part.setAttribute('aria-pressed',String(active));
      }
    }
    function arrow(from,to,color,wheelSide = 1) {
      const a=project(shifted(anchors[from],offsetFor(from),fraction));
      const end = to==='wheels' ? [96,44*wheelSide,22] : anchors[to];
      const endOffset = to==='wheels' ? wheelOffset(wheelSide) : offsetFor(to);
      const b=project(shifted(end,endOffset,fraction));
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      if (length<4) return '';
      const ux=dx/length,uy=dy/length;
      const mx=a[0]+dx*.62,my=a[1]+dy*.62;
      const coords = (x,y) => x.toFixed(1)+','+y.toFixed(1);
      return '<path d="M'+coords(...a)+' L'+coords(...b)+'" fill="none" stroke="#f0f6f6" stroke-width="4.6"/>'+
        '<path d="M'+coords(...a)+' L'+coords(...b)+'" fill="none" stroke="'+color+'" stroke-width="2.2"/>'+
        '<polygon points="'+coords(mx+ux*5,my+uy*5)+' '+coords(mx-ux*3-uy*3.5,my-uy*3+ux*3.5)+' '+
        coords(mx-ux*3+uy*3.5,my-uy*3-ux*3.5)+'" fill="'+color+'"/>';
    }
    function drawFlow() {
      if (!showFlow) { flowLayer.innerHTML=''; return; }
      const power=[['battery','motor'],['motor','transmission']];
      const fuel=[['tank','engine'],['engine','transmission']];
      let drawings='';
      const path=(edges,color,active)=>'<g opacity="'+(active ? '.98' : '.26')+'">'+
        edges.map(pair=>arrow(...pair,color)).join('')+'</g>';
      const paths=[];
      if(type!=='ice') paths.push([power,'#087f79',type==='bev'||branch!=='fuel']);
      if(type!=='bev') paths.push([fuel,'#ac6730',type==='ice'||branch!=='electric']);
      paths.sort((a,b)=>Number(a[2])-Number(b[2])).forEach(args=>{drawings+=path(...args);});
      flowLayer.innerHTML=drawings+[-1,1].map(side=>arrow('transmission','wheels','#3f6282',side)).join('');
    }
    function select(id) {
      selected=Object.prototype.hasOwnProperty.call(anchors,id) ? id : '';
      highlight();
    }
    function activate(target) {
      const part=target.closest('[data-part]');
      if (!part || !svg.contains(part)) return;
      select(part.dataset.part);
      if (typeof onSelect==='function') onSelect(part.dataset.part);
    }
    svg.addEventListener('click',event=>activate(event.target));
    svg.addEventListener('keydown',event=>{
      if (event.key==='Enter'||event.key===' ') { event.preventDefault();activate(event.target); }
    });
    renderType();
    return {
      setType(value) {
        if (['bev','hev','ice'].includes(value) && type!==value) { type=value;renderType(); }
      },
      setExplode(value) {
        const n=Number(value);
        if (Number.isFinite(n)) { fraction=Math.max(0,Math.min(1,n));position(); }
      },
      select,
      setFlow(value) { showFlow=Boolean(value);drawFlow(); },
      setBranch(value) {
        if (['electric','fuel','both'].includes(value)) { branch=value;drawFlow(); }
      },
      // Orthographic orientation is fixed; resetting the view preserves lesson controls.
      reset() { position(); }
    };
  };
})();
