// Original, schematic isometric assembly plates. Coordinates run rearward, across the car, and upward.
(() => {
  'use strict';

  const colors = {
    body: '#53728a', chassis: '#617985', engine: '#b3693e', fuel: '#946c43',
    gearbox: '#817397', battery: '#3b8278', edrive: '#397d91', hybrid: '#607da3',
    electronics: '#7f7199'
  };
  const names = {
    body: '车身与座舱', chassis: '车轮与底盘', engine: '发动机', fuel: '燃油箱',
    gearbox: '变速器', battery: '动力电池', edrive: '前桥电驱', hybrid: '混动传动总成',
    electronics: '控制电子'
  };
  const offsets = {
    body: [0, -104], chassis: [0, 3], engine: [-91, -18], fuel: [138, 3],
    gearbox: [-86, 62], battery: [24, 84], edrive: [-88, 40],
    hybrid: [-92, 63], electronics: [-195, -71]
  };
  const palette = {
    metal: ['#e1e9ec', '#a3b5bd', '#839ba7', '#617987'],
    graphite: ['#a3b2b9', '#6d828d', '#546b76', '#4d6571'],
    engine: ['#eedbc9', '#c39f83', '#ba9176', '#86664f'],
    electric: ['#bcd9dd', '#8bb7c0', '#779eaa', '#4f7886'],
    battery: ['#c9e4dd', '#8fb9af', '#76a69d', '#547f77'],
    violet: ['#ddd9e8', '#ada6bf', '#9390a6', '#706b83'],
    tank: ['#e6d4b5', '#c4ad89', '#b19d7d', '#8b795e']
  };

  function project(x, y, z) { return [410 + x * 1.34 + y * .74, 280 - x * .29 + y * .52 - z * 1.12]; }
  function pair(p) { return p.map(n => +n.toFixed(1)).join(','); }
  function pt(p) { return pair(project(...p)); }
  function segment(points, color, width = 1.3, more = '') {
    return '<polyline points="' + points.map(pt).join(' ') + '" fill="none" stroke="' + color +
      '" stroke-width="' + width + '" stroke-linejoin="round" stroke-linecap="round" ' + more + '/>';
  }
  function face(points, fill, stroke, width = 1) {
    return '<polygon points="' + points.map(pt).join(' ') + '" fill="' + fill + '" stroke="' +
      stroke + '" stroke-width="' + width + '" stroke-linejoin="round"/>';
  }
  // Every path command below is expressed in three-dimensional body coordinates.
  function path(commands, fill, stroke, width = 1.25) {
    const d = commands.map(([verb, ...points]) => verb + points.map(pt).join(' ')).join(' ');
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width +
      '" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  function box(x, y, z, l, w, h, paint) {
    const [top, side, front, edge] = paint, X = x + l, Y = y + w, Z = z + h;
    return face([[x,y,z],[x,Y,z],[x,Y,Z],[x,y,Z]],front,edge) +
      face([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],side,edge) +
      face([[x,y,Z],[x,Y,Z],[X,Y,Z],[X,y,Z]],top,edge);
  }
  function round(x, y, z, radius, axis, segments = 36) {
    return Array.from({length: segments}, (_, i) => {
      const a = i * Math.PI * 2 / segments, c = radius * Math.cos(a), s = radius * Math.sin(a);
      return axis === 'x' ? [x,y+c,z+s] : [x+c,y,z+s];
    });
  }
  function cylinder(x, y, z, length, radius, axis, paint) {
    const near = axis === 'x' ? [x,y,z] : [x,y+length,z];
    const far = axis === 'x' ? [x+length,y,z] : [x,y,z];
    const back = round(...far,radius,axis,28), front = round(...near,radius,axis,28);
    let out = face(back,paint[1],paint[3],.8);
    for (let i = 0; i < back.length; i++) {
      const j = (i + 1) % back.length;
      out += face([back[i],back[j],front[j],front[i]],i < 13 ? paint[0] : paint[1],
        i < 13 ? paint[0] : paint[1],.5);
    }
    return out + face(front,paint[2],paint[3],1.2);
  }

  function wheel(x, y) {
    const z = 23, width = 12, radius = 23, Y = y + width;
    let out = cylinder(x,y,z,width,radius,'y',['#626d76','#384650','#3d4b55','#323e48']);
    out += face(round(x,Y,z,19.5,'y'),'#35434e','#77838b',.8);
    out += face(round(x,Y,z,15.3,'y'),'#aebdc1','#283f49',1);
    out += face(round(x,Y,z,13.3,'y'),'#50606c','#f2f6f7',.8);
    out += face(round(x,Y,z,9.2,'y'),'#82959c','#8c9da3',.6);
    for (let i = 0; i < 7; i++) {
      const a = i * 2 * Math.PI / 7;
      const spoke = (r,t) => [x+r*Math.cos(t),Y,z+r*Math.sin(t)];
      out += face([spoke(3,a-.33),spoke(14,a+.04),spoke(13.5,a+.27),spoke(5,a+.47)],
        '#dbe3e5','#a6b7bc',.5);
    }
    return out + face(round(x,Y+.4,z,4,'y'),'#778b95','#dfe6e8',1);
  }
  function chassis() {
    const steel = palette.graphite, metal = palette.metal;
    let out = '';
    // Separate subframes, sills and crossmembers leave the floor and axle positions visible.
    for (const y of [-43,34]) {
      out += box(-122,y,18,244,8,6,steel);
      out += box(-65,y-1,24,136,10,2,metal);
    }
    for (const x of [-117,-83,-44,20,71,100]) out += box(x,-39,18,6,79,5,steel);
    out += box(-67,-30,19,143,61,3,['#ccd9dc','#a4b8be','#90a9b0','#819aa3']);
    for (let i = -57; i < 73; i += 12) out += segment([[i,-28,22.4],[i,27,22.4]],'#b0c1c4',1);
    for (const x of [-109,107]) {
      out += cylinder(x,-53,22,105,2.2,'y',steel);
      for (const sign of [-1,1]) {
        out += segment([[x-16,sign*35,20],[x,sign*54,18],[x+14,sign*35,20]],'#5c7783',3);
        out += segment([[x-4,sign*51,22],[x-2,sign*41,41]],'#b4c4cc',4);
        for (let i=0; i<4; i++) out += segment([[x-5,sign*(50-i*2.1),24+i*3.2],[x,sign*(46-i*2.1),26+i*3.2]],'#546977',1.4);
      }
    }
    return out;
  }
  function exhaust() {
    const tube = [[-112,-9,22],[-91,-9,22],[-74,-4,20],[-34,-4,20],[57,-4,20],
      [75,-19,21],[102,-19,22],[121,-14,22],[146,-14,22]];
    return segment(tube,'#889595',4) + segment(tube,'#c5c9c4',1.8) +
      box(79,-26,20,26,15,7,['#d0cdc0','#aeab9e','#9e9d91','#8a8d86']);
  }
  function frontHarness() {
    const route = [[-54,-24,24],[-67,-30,25],[-80,-30,27],[-94,-22,32],[-103,-22,34]];
    const parallel = route.map(([x,y,z]) => [x,y+3,z]);
    return segment(route,'#c88751',2) + segment(parallel,'#d99a66',2);
  }
  function seating() {
    const cloth = ['#c1d0d2','#9daeb2','#8d9fa6','#6f8790'];
    let out = '';
    for (const [x,y,w] of [[36,-39,74],[-27,-38,29],[-27,9,29]]) {
      out += box(x,y,27,22,w,5,cloth);
      out += face([[x+15,y,30],[x+21,y+w,30],[x+29,y+w,49],[x+25,y,51]],
        '#afc1c6','#788f9a');
      out += box(x+23,y+w*.28,48,4,Math.min(12,w*.45),8,cloth);
      if (w>35) out += box(x+23,y+w*.68,48,4,11,8,cloth);
    }
    out += box(-66,-39,41,13,78,6,cloth);
    out += segment([[-51,22,35],[-56,22,46]],'#546976',2);
    out += face(round(-54,22,48,5.5,'y'),'none','#5c7180',2);
    return out;
  }

  function bodyShell(ref, kind) {
    const panel=ref('shell'), side=ref('side'), glass=ref('glass'), edge='#536e80', seam='#738b99';
    const Q=(p,q)=>['Q',p,q], L=p=>['L',p], M=p=>['M',p];
    let out='';
    // Far rocker and outer upper surfaces establish the car's width.
    out += face([[-159,-52,35],[-120,-56,56],[-65,-53,63],[121,-53,63],[162,-48,46],[153,-51,28]],'#c9d6dc',seam);
    out += face([[-161,-48,49],[-143,-53,57],[-66,-51,65],[-66,51,65],[-144,53,56],[-161,47,49]],
      panel,edge);
    for (const y of [-37,37]) out += segment([[-147,y*.92,55],[-114,y,60],[-69,y*.93,64]],'#91a7b2',1.1);
    // Continuous cabin defined by the two glazed sides, windshield, roof and backlight.
    out += face([[-66,-51,64],[-18,-41,96],[60,-39,96],[105,-50,64]],glass,edge);
    out += face([[-66,-51,64],[-18,-41,96],[-18,41,96],[-66,51,64]],glass,edge,1.7);
    out += segment([[-60,-43,65],[-18,-34,93],[-18,30,93]],'#b8d2de',1.2);
    out += path([M([-21,-42,96]),Q([8,-46,103],[54,-41,99]),L([65,-39,96]),
      L([65,39,96]),Q([22,43,103],[-19,42,97]),['Z']],panel,edge);
    out += face([[64,-40,96],[106,-50,65],[107,50,65],[64,40,96]],glass,edge);
    out += face([[105,-52,65],[155,-51,57],[164,-42,48],[164,43,48],[154,52,58],[105,52,65]],panel,edge);
    // Near body skin, drawn around both open wheel arches.
    out += path([M([-162,48,48]),Q([-151,55,61],[-64,53,64]),L([105,53,65]),
      Q([150,55,62],[164,48,51]),L([164,48,33]),Q([159,51,29],[134,53,28]),
      Q([132,54,52],[111,54,56]),Q([88,54,58],[82,54,28]),L([-81,54,28]),
      Q([-85,54,52],[-105,54,55]),Q([-127,54,57],[-135,54,29]),
      L([-153,52,30]),Q([-168,48,35],[-162,48,48]),['Z']],side,edge,1.5);
    // Roof pillars and waist rail form a separate closed frame for both near-side windows.
    out += path([M([-65,53,63]),Q([-39,51,85],[-19,42,97]),Q([9,44,102],[63,41,97]),
      Q([81,43,87],[109,52,64]),['Z']],panel,edge);
    out += face([[-53,51,66],[-17,43,93],[8,43,94],[9,51,67]],glass,edge,.9);
    out += face([[14,51,67],[13,43,94],[59,42,93],[89,50,69],[83,51,67]],glass,edge,.9);
    out += segment([[-54,53.5,63],[39,53.5,63],[104,53,64]],'#e5f0f5',1.7);
    for (const x of [-60,10,77]) out += path([M([x,53,62]),Q([x+1,55,45],[x-3,54,34])],
      'none',seam,.85);
    out += segment([[-77,54,33],[-24,56,32],[76,54,33]],'#728c99',1.3);
    for (const x of [-3,64]) out += segment([[x,54,58],[x+7,54,58.2]],'#4d6572',1.55);
    out += face([[-50,52,69],[-49,62,69],[-42,65,70],[-40,61,73],[-46,56,74]],panel,edge,.9);
    // Visible nose has paired headlights and a grille; the EV uses a closed nose panel.
    out += path([M([-157,-50,50]),Q([-169,-32,50],[-171,0,49]),Q([-171,31,49],[-159,50,48]),
      L([-157,52,30]),Q([-169,32,27],[-171,0,27]),Q([-170,-37,27],[-160,-49,32]),['Z']],side,edge,1.3);
    out += face([[-168,-31,43],[-171,-23,43],[-171,25,43],[-166,35,44],[-168,29,37],[-170,-24,37]],
      kind==='bev'?'#b0c5cf':'#43596a',edge,.9);
    if(kind!=='bev') for (const h of [38.7,40.8]) out+=segment([[-169,-23,h],[-171,0,h],[-169,25,h]],'#aabdc6',.6);
    for (const s of [-1,1]) {
      out+=face([[-159,49*s,49],[-167,37*s,48],[-169,22*s,46],[-165,35*s,44],[-157,48*s,46]],
        '#e6f6fb','#7f9ba9',.8);
      out+=segment([[-165,38*s,47],[-158,48*s,48]],'#fff',1.4);
    }
    out+=segment([[-163,-44,33],[-170,-20,31],[-170,19,31],[-162,44,33]],'#617e8d',2);
    out+=segment([[145,53,57],[159,51,54],[163,48,51]],'#bc776e',2.7);
    return out;
  }

  function engine() {
    let out=box(-126,-27,27,30,48,17,palette.engine)+box(-129,-28,40,34,49,7,palette.metal);
    out+=box(-126,-26,47,27,46,7,palette.engine);
    for(let y=-22;y<18;y+=11){
      out+=box(-120,y,53,11,6,2,palette.graphite);
      out+=path([['M',[-126,y,44]],['Q',[-138,y-3,43],[-137,y-2,34]]],
        'none','#a6a7a3',2.4);
    }
    out+=cylinder(-102,21,34,4,8,'y',palette.graphite);
    out+=segment([[-100,-25,52],[-99,14,52],[-103,20,53]],'#795e54',1.5);
    return out;
  }
  function fuel() {
    const outline=[[61,-35],[78,-37],[86,-31],[104,-30],[111,-22],[111,20],[105,29],[65,30],[58,20],[58,-24]];
    const ring=z=>outline.map(([x,y])=>[x,y,z]);
    let out=face(ring(26),'#c5b08f','#897859');
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length];
      out+=face([[...a,26],[...b,26],[...b,34],[...a,34]],'#c4ad8d','#9b896b',.8);
    }
    out+=face(ring(34),palette.tank[0],palette.tank[3]);
    for(const x of [69,96]) out+=face([[x,-34,34.2],[x+3,-34,34.2],[x+3,29,34.2],[x,29,34.2]],'#a59982','#a59982',.5);
    out+=box(78,-5,34,7,10,2,palette.graphite);
    out+=segment([[104,-25,32],[110,-31,36],[115,-40,39]],'#a69a88',3.2);
    return out;
  }
  function battery(compact) {
    const x=compact?-26:-62, l=compact?72:137, y=compact?-23:-37, w=compact?49:77, z=14;
    let out=box(x-2,y-2,z-1,l+4,w+4,4,palette.graphite)+box(x,y,z+3,l,w,8,palette.battery);
    // Embossed lid stripes and bolted perimeter distinguish the pack from the chassis floor.
    for(let i=x+7;i<x+l-4;i+=12) out+=segment([[i,y+4,z+11.4],[i,y+w-4,z+11.4]],'#8db7ac',1.15);
    for(let i=x+4;i<x+l;i+=11) for(const side of [y+1,y+w-1]){
      const p=project(i,side,z+11.4);
      out+='<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="1.05" fill="#678a82"/>';
    }
    out+=box(x-5,y+w*.2,z+4,5,11,4,['#e9ae78','#c88b59','#d59662','#aa794e']);
    return out;
  }
  function transmission(electric, hybrid) {
    const x=electric?-119:-108, y=electric?-22:17, z=32;
    let out='';
    if(electric||hybrid) {
      out+=cylinder(x+2,y-3,z,24,12,'y',palette.electric);
      for(let dy=0;dy<23;dy+=5) out+=segment([[x-6,y+dy,z+9],[x+1,y+dy,z+12],[x+8,y+dy,z+9]],'#6f99a4',.95);
    }
    const gy = (electric||hybrid) ? y+19 : y;
    out+=cylinder(x,gy,z,12,12,'y',palette.metal);
    out+=cylinder(x+12,gy+2,z-3,10,7,'y',palette.metal);
    out+=segment([[x-6,gy+12,z+7],[x-6,gy+12,z-3],[x+6,gy+12,z-8],[x+16,gy+12,z-4]],
      '#a3b5bd',1.4);
    if(electric||hybrid) {
      out+=box(x-9,y-2,z+9,23,17,6,palette.electric);
      out+=box(x-6,y+2,z+15,10,5,2,['#eab07b','#bf8957','#cf905f','#a57953']);
    }
    return out;
  }
  function electronic() {
    let out = box(-66,-38,48,25,17,6,palette.violet);
    for(let i=-63;i<-42;i+=3.3) out+=segment([[i,-36,54.2],[i,-23,54.2]],'#a5a1b5',.9);
    for(let y=-36;y<-22;y+=7) out+=box(-69,y,49,4,4,3,palette.graphite);
    return out;
  }

  let plateIndex = 0;
  window.VehicleAtlasCar = function renderCar(type, active, spread) {
    const kind = ['ice','hev','bev'].includes(type) ? type : 'bev';
    const value = Number(spread);
    const e = Number.isFinite(value) ? Math.max(0,Math.min(1,value)) : 1;
    const id = 'motor-plate-' + (++plateIndex) + '-';
    const ref = name => 'url(#' + id + name + ')';
    const enabled = ['body','chassis','electronics'];
    if(kind!=='bev') enabled.push('engine','fuel',kind==='ice'?'gearbox':'hybrid');
    if(kind!=='ice') enabled.push('battery');
    if(kind==='bev') enabled.push('edrive');
    const isActive = enabled.includes(active);
    const defs = '<defs>' +
      '<linearGradient id="'+id+'shell" x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f9fcfd"/><stop offset=".52" stop-color="#d9e5eb"/><stop offset="1" stop-color="#adbfca"/></linearGradient>'+
      '<linearGradient id="'+id+'side" x1="0" y1="0" x2=".25" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#dfebef"/><stop offset=".5" stop-color="#c2d1db"/><stop offset=".58" stop-color="#afc2cc"/><stop offset="1" stop-color="#9bb3c1"/></linearGradient>'+
      '<linearGradient id="'+id+'glass" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#8eaebf"/><stop offset=".48" stop-color="#607d91"/><stop offset="1" stop-color="#365266"/></linearGradient>'+
      '<filter id="'+id+'selection" x="-.25" y="-.25" width="1.5" height="1.5"><feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="wider"/><feFlood flood-color="#6550a6" flood-opacity=".9"/><feComposite in2="wider" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    const translation = delta => 'translate('+pair(delta.map(n=>n*e))+')';
    const group = (key, content, delta=offsets[key], opacity=1) =>
      '<g data-system="'+key+'" transform="'+translation(delta)+'" opacity="'+opacity+
      '" style="cursor:pointer" '+(active===key?'filter="'+ref('selection')+'"':'')+'><title>'+names[key]+'</title>'+content+'</g>';
    // Exploded displacement is given in the image plane. The dotted leaders reconnect each
    // lifted assembly to its installation point and scale continuously with the slider.
    const origins = {
      body:[64,43,94], chassis:[107,58,25], fuel:[82,12,33], engine:[-116,-4,50],
      battery:[4,8,22], gearbox:[-107,27,34], hybrid:[-104,30,34], edrive:[-117,0,32],
      electronics:[-52,-28,53]
    };
    let guides='';
    for(const key of enabled) {
      if (key==='chassis') continue;
      const p=project(...origins[key]), move=offsets[key];
      guides+='<path d="M'+pair(p)+' l'+pair(move.map(n=>n*e))+'" fill="none" stroke="'+colors[key]+
        '" stroke-opacity="'+(.37*e).toFixed(2)+'" stroke-width="1" stroke-dasharray="3 4" pointer-events="none"/>';
    }
    const tires=(near)=>{
      let out='';
      for(const x of [107,-109]) {
        const y=near?49:-62;
        const dx=(near?1:-1)*21+(x<0?-9:9),dy=(near?14:-13)+(x<0?3:-3);
        out+=group('chassis',wheel(x,y),[dx,dy]);
      }
      return out;
    };
    const parts={
      engine:kind!=='bev'?engine():'',
      fuel:kind!=='bev'?fuel():'',
      gearbox:kind==='ice'?transmission(false,false):'',
      hybrid:kind==='hev'?transmission(false,true):'',
      edrive:kind==='bev'?transmission(true,false):'',
      electronics:electronic(),
      battery:kind!=='ice'?battery(kind==='hev'):''
    };
    const groupIfPresent = key => parts[key] ? group(key,parts[key]) : '';
    const shell=bodyShell(ref,kind);
    let drawing='<ellipse cx="408" cy="287" rx="212" ry="27" transform="rotate(-11 408 287)" fill="#899faa" opacity=".09"/>'+guides;
    drawing+=tires(false)+group('chassis',chassis());
    if(kind!=='bev') drawing+=group('engine',exhaust(),[0,1]);
    if(kind!=='ice') drawing+=group('battery',frontHarness(),[0,1]);
    drawing+=groupIfPresent('fuel')+groupIfPresent('battery');
    drawing+=group('body',seating(),[3,-30]);
    drawing+=groupIfPresent('electronics')+groupIfPresent('engine')+
      groupIfPresent('gearbox')+groupIfPresent('hybrid')+groupIfPresent('edrive')+tires(true);
    const showInside=isActive&&active!=='body'&&e<.84;
    const shellOpacity=showInside ? .34+.48*e : 1-.12*Math.sin(Math.PI*e);
    drawing+=group('body',shell,offsets.body,shellOpacity.toFixed(2));
    // In the assembled view a selected internal unit remains visible through the shell.
    if(showInside && parts[active]) drawing+=group(active,parts[active]);

    const labelPositions={
      body:[663,58], chassis:[682,277], fuel:[706,215], electronics:[25,128],
      engine:[31,226], gearbox:[30,349], hybrid:[30,352], battery:[598,372], edrive:[30,312]
    };
    let callouts='';
    if(e>.3) {
      const alpha = Math.min(1,(e-.3)/.32);
      for(const key of enabled) {
        const [x,y]=labelPositions[key];
        const sw = names[key].length*13+19, left=x<300;
        const pos = project(...origins[key]), move = offsets[key];
        const px=pos[0]+move[0]*e, py=pos[1]+move[1]*e;
        const end=left?x+sw:x-5, elbow=left?end+15:end-15;
        const hi=active===key;
        callouts+='<g data-system="'+key+'" opacity="'+alpha.toFixed(2)+'" style="cursor:pointer">'+
          '<path d="M'+pair([px,py])+' L'+pair([elbow,y])+' H'+end+
          '" stroke="'+colors[key]+'" stroke-width="'+(hi?1.65:1)+'" stroke-opacity="'+(hi?.95:.68)+'" fill="none" pointer-events="none"/>'+
          '<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="2.4" fill="'+colors[key]+'" stroke="white" stroke-width=".8"/>'+
          '<rect x="'+x+'" y="'+(y-10)+'" width="'+sw+'" height="21" rx="4" fill="'+(hi?'#eeebf8':'#f6f9fb')+'" stroke="'+(hi?'#aa9dc9':'#c8d4db')+'" stroke-width=".8"/>'+
          '<circle cx="'+(x+7)+'" cy="'+y+'" r="2.1" fill="'+colors[key]+'"/>'+
          '<text x="'+(x+13)+'" y="'+(y+4)+'" fill="'+(hi?'#514079':'#405464')+'" font-size="11.5" font-weight="600" font-family="system-ui, sans-serif">'+names[key]+'</text></g>';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 803 405" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+
      ({ice:'燃油',hev:'插电混动',bev:'纯电'}[kind])+'车整车总成教学分解图">'+defs+drawing+callouts+'</svg>';
  };
})();
