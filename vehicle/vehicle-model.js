/* Offline schematic. X points towards the front axle, Y upwards, Z across the car. */
(() => {
  'use strict';

  window.createVehicleModel = function createVehicleModel(container, onSelect, builder) {
    const T = window.THREE;
    if (!T) throw new Error('Three.js is unavailable');
    const renderer = builder ? builder.renderer(T) : new T.WebGLRenderer({ alpha: true, antialias: true });
    const canvas = renderer.domElement;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setClearColor(0x000000, 0);
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '可旋转的整车结构模型');
    const scene = new T.Scene();
    const camera = builder ? new T.OrthographicCamera(-4,4,3,-3,.1,70) : new T.PerspectiveCamera(33, 1, .1, 70);
    const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
    const hemi = new T.HemisphereLight(0xfffaf0, 0xa7c4c0, 2.15);
    scene.add(hemi);
    function sunlight(color, intensity, position) {
      const light = new T.DirectionalLight(color, intensity);
      light.position.fromArray(position);
      scene.add(light);
    }
    sunlight(0xffeddb, 2.6, [3, 7, 5]);
    sunlight(0xd3f2ff, 2.0, [-4, 4, -5]);
    const car = new T.Group();
    scene.add(car);
    const parts = {};
    const meshes = [];
    const offsets = {
      body: [0, 2.05, 0], battery: [-.45, .16, -.78], motor: [.44, 1.0, .85],
      engine: [.29, 1.02, -.72], tank: [-.72, .59, .63], transmission: [1.05, .50, -.30],
      wheels: [0, 0, 0], controller: [.48, 1.65, -.63]
    };
    Object.keys(offsets).forEach(id => {
      parts[id] = new T.Group();
      car.add(parts[id]);
    });
    function material(color, metallic = .12, roughness = .45) {
      return new T.MeshStandardMaterial({ color, metalness: metallic, roughness, side: T.DoubleSide });
    }
    const paint = material(0xe9743e, .30, .31);
    const sill = material(0x2d4547, .30);
    const steel = material(0x829499, .48);
    const alloy = material(0xd3dedb, .43);
    const glass = material(0x284e58, .35, .22);
    const tyre = material(0x253238, .05, .86);
    const black = material(0x1e3238);
    const orange = material(0xf99c45);
    const teal = material(0x2d9493, .32);
    const pale = material(0xb6c9be, .35);
    const copper = material(0xc78953, .43);
    const lights = material(0xffe9bd);
    lights.emissive.setHex(0xfbd9a2);
    lights.emissiveIntensity = .6;
    const tail = material(0xb03d33);
    const ownedMaterials = new Map();
    function add(parent, geometry, base, x = 0, y = 0, z = 0) {
      const id = parent.userData.part;
      const key = id + '/' + base.uuid;
      if (!ownedMaterials.has(key)) {
        const m = base.clone();
        m.userData = { part: id, glow: m.emissive.clone(), strength: m.emissiveIntensity };
        ownedMaterials.set(key, m);
      }
      const mesh = new T.Mesh(geometry, ownedMaterials.get(key));
      mesh.userData.part = id;
      mesh.position.set(x, y, z);
      parent.add(mesh);
      meshes.push(mesh);
      return mesh;
    }
    Object.entries(parts).forEach(([id, group]) => { group.userData.part = id; });
    function box(parent, x, y, z, dx, dy, dz, mat) {
      return add(parent, new T.BoxGeometry(dx, dy, dz), mat, x, y, z);
    }
    function cylinder(parent, x, y, z, radius, length, mat, axis = 'z', segments = 24) {
      const m = add(parent, new T.CylinderGeometry(radius, radius, length, segments), mat, x, y, z);
      if (axis === 'z') m.rotation.x = Math.PI / 2;
      if (axis === 'x') m.rotation.z = Math.PI / 2;
      return m;
    }
    function beam(parent, a, b, radius, mat) {
      const from = V(...a), to = V(...b);
      const d = to.clone().sub(from);
      const mesh = cylinder(parent, 0, 0, 0, radius, d.length(), mat, 'y', 9);
      mesh.position.copy(from).lerp(to, .5);
      mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      return mesh;
    }
    function strip(parent, a, b, mat) {
      const verts = [], indices = [];
      for (let i = 0; i < a.length; ++i) {
        verts.push(...a[i], ...b[i]);
        if (i) {
          const j = (i - 1) * 2;
          indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      return add(parent, g, mat);
    }
    const body = parts.body;
    const sections = [
      [-2.66,.63,.99],[-2.52,.90,1.11],[-2.10,1.03,1.18],[-1.55,1.06,1.21],
      [-.65,1.08,1.20],[.5,1.08,1.17],[1.48,1.04,1.15],[2.10,1.00,1.13],
      [2.48,.91,1.05],[2.68,.68,.95]
    ];
    function sectionAt(x) {
      const j = Math.max(1, sections.findIndex(section => section[0] >= x));
      const a = sections[j - 1], b = sections[j];
      const t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])));
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    function baseEdge(x) {
      const distance = Math.min(Math.abs(x - 1.53), Math.abs(x + 1.58));
      return distance < .53 ? .51 + Math.sqrt(.53 ** 2 - distance ** 2) : .49;
    }
    const axial = Array.from({length: 89}, (_, i) => -2.66 + 5.34 * i / 88);
    // Curved shoulder, tapered nose, wheel cutouts and painted rocker panels.
    const shoulder = sign => axial.map(x => {
      const [w, h] = sectionAt(x);
      return [x,h,sign * w * .91];
    });
    const rims = sign => axial.map(x => {
      const [w,h] = sectionAt(x);
      return [x, Math.max(baseEdge(x) + .04, h - .13), sign * w];
    });
    const skirt = sign => axial.map(x => [x,baseEdge(x),sign * sectionAt(x)[0] * .97]);
    const top = axial.map(x => [x,sectionAt(x)[1] + .055,0]);
    for (const sign of [-1,1]) {
      strip(body, top, shoulder(sign), paint);
      strip(body, shoulder(sign), rims(sign), paint);
      strip(body, rims(sign), skirt(sign), paint);
      strip(body, skirt(sign), axial.map(x => [x,baseEdge(x) - .045,sign * sectionAt(x)[0] * .92]), sill);
    }
    for (const x of [-2.66,2.68]) {
      const [w,h] = sectionAt(x);
      strip(body, [[x,h,-.91*w],[x,h+.055,0],[x,h,.91*w]],
        [[x,.51,-.94*w],[x,.46,0],[x,.51,.94*w]], paint);
    }
    // Greenhouse stations: rear glass, roof, windscreen and dark side glazing.
    const canopy = [[-2.24,1.235,.82],[-1.92,1.43,.86],[-1.46,1.75,.77],
      [-1.15,1.84,.76],[-.40,1.88,.77],[.25,1.82,.77],[.51,1.72,.77],
      [.92,1.46,.82],[1.28,1.21,.85]];
    const crown = (p, s) => [p[0],p[1],s*p[2]];
    const waist = (p,s) => [p[0],sectionAt(p[0])[1]+.014,s*(sectionAt(p[0])[0]*.905)];
    for (let i=0; i<canopy.length-1; ++i) {
      const a = canopy[i], b = canopy[i+1];
      const roof = i>=2 && i<=5;
      strip(body,[crown(a,-1),crown(b,-1)],[crown(a,1),crown(b,1)],roof ? paint : glass);
      for (const s of [-1,1]) {
        strip(body,[crown(a,s),crown(b,s)],[waist(a,s),waist(b,s)],glass);
        beam(body,crown(a,s),crown(b,s),.026,paint);
        beam(body,waist(a,s),waist(b,s),.017,alloy);
      }
    }
    for(const s of [-1,1]) {
      for(const [i,dx,r,mat] of [[2,-.27,.044,paint],[4,-.05,.042,black],[6,.69,.034,paint]]) {
        const p = canopy[i];
        const lower = [p[0]+dx,sectionAt(p[0]+dx)[1],s*.956];
        beam(body, crown(p,s), lower, r, mat);
      }
      for(const x of [-1.01,.37]) {
        const [w,h] = sectionAt(x);
        box(body,x,h-.145,s*(w+.003),.18,.032,.022,black);
      }
      for(const x of [-.48,.94]) {
        beam(body,[x,1.14,s*1.025],[x-.07,.57,s*1.026],.009,sill);
      }
      beam(body,[.68,1.23,s*.92],[.60,1.30,s*1.13],.036,black);
      const mirror = add(body,new T.SphereGeometry(1,14,9),paint,.59,1.32,s*1.15);
      mirror.scale.set(.14,.070,.095);
      // Strips wrap around the corners so the vehicle reads from either side.
      beam(body,[2.69,.95,s*.31],[2.60,.98,s*.75],.034,lights);
      beam(body,[2.60,.98,s*.75],[2.38,1.02,s*.91],.031,lights);
      beam(body,[-2.67,.92,s*.30],[-2.62,.94,s*.71],.034,tail);
      beam(body,[-2.62,.94,s*.71],[-2.44,.98,s*.92],.032,tail);
    }
    box(body,2.692,.67,0,.025,.125,.98,black);
    box(body,2.69,.82,0,.018,.027,.98,alloy);
    box(body,-2.668,.68,0,.015,.125,.45,pale);

    // Lower frame stays with the chassis when the bodyshell is lifted.
    const frame = new T.Group();
    frame.userData.part = builder ? 'frame' : 'wheels';
    if (builder) parts.frame = frame;
    car.add(frame);
    for (const side of [-.77,.77]) {
      box(frame,0,.40,side,3.92,.14,.10,steel);
    }
    for(const axle of [-1.58,0,1.53]) {
      box(frame,axle,.41,0,.12,.095,1.56,steel);
    }
    const wheelGroups = [];
    for (const x of [-1.58,1.53]) for(const s of [-1,1]) {
      const g = new T.Group();
      g.userData.part = 'wheels';
      parts.wheels.add(g);
      wheelGroups.push({g,x,s});
      const ring = add(g,new T.TorusGeometry(.373,.126,14,44),tyre);
      ring.scale.z = 1.27;
      cylinder(g,0,0,s*.024,.322,.23,black);
      cylinder(g,0,0,s*.117,.256,.055,steel);
      const rim = add(g,new T.TorusGeometry(.294,.022,8,44),alloy,0,0,s*.148);
      rim.scale.z = .90;
      cylinder(g,0,0,s*.164,.091,.03,alloy);
      for(let i=0;i<6;i++) {
        const a = i * Math.PI / 3;
        const spoke = box(g,Math.sin(a)*.178,Math.cos(a)*.178,s*.151,.064,.226,.030,alloy);
        spoke.rotation.z = -a-.13;
      }
      cylinder(g,0,0,s*.187,.055,.021,sill);
      beam(frame,[x,.45,s*.55],[x,.53,s*.96],.045,black);
    }

    const pack = parts.battery;
    box(pack,0,0,0,2.48,.18,1.42,black);
    box(pack,0,.1,0,2.43,.10,1.38,steel);
    for(let i=0;i<6;i++) for(const z of [-.325,.325]) {
      box(pack,-.98+i*.39,.17,z,.355,.085,.60,teal);
      box(pack,-.98+i*.39,.22,z+.17,.28,.012,.032,pale);
    }
    const motor = parts.motor;
    cylinder(motor,0,0,0,.282,.59,teal);
    for(let i=0;i<7;i++) cylinder(motor,0,0,-.24+i*.08,.299,.022,steel);
    cylinder(motor,0,0,.326,.241,.065,alloy);
    cylinder(motor,0,0,.405,.093,.135,copper);
    box(motor,.06,.258,0,.22,.08,.26,black);
    const engine = parts.engine;
    box(engine,0,0,0,.79,.49,.54,steel);
    box(engine,0,.29,0,.82,.16,.56,black);
    for (let i=0; i<4; ++i) {
      const x = -.285+i*.19;
      box(engine,x,.392,0,.112,.075,.43,alloy);
      beam(engine,[x,.088,.26],[x+.034,-.094,.39],.052,copper);
    }
    const tank = parts.tank;
    box(tank,0,0,0,1.03,.27,.63,pale);
    for(const x of [-.30,.30]) box(tank,x,.013,0,.072,.29,.65,sill);
    cylinder(tank,.31,.17,.15,.075,.055,black,'y');
    const gearbox=parts.transmission;
    cylinder(gearbox,0,0,0,.205,.36,alloy);
    cylinder(gearbox,.19,.056,0,.141,.36,steel);
    cylinder(gearbox,0,0,0,.062,.78,black);
    for(const s of [-1,1]) cylinder(gearbox,0,0,s*.23,.103,.046,copper);
    const controller = parts.controller;
    box(controller,0,0,0,.49,.14,.37,sill);
    for(let i=0;i<6;i++) box(controller,-.19+i*.076,.088,0,.028,.06,.32,alloy);
    for(const z of [-.09,.09]) cylinder(controller,.26,0,z,.038,.074,orange,'x');
    builder?.geometries({T,parts,wheelGroups,box,cylinder,beam,add,steel,alloy,black,teal,orange,copper,paint,glass});

    const ground = new T.Group();
    scene.add(ground);
    const shade = document.createElement('canvas');
    shade.width = 128; shade.height = 128;
    const ctx = shade.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64,64,8,64,64,63);
      grad.addColorStop(0,'rgba(37,63,57,.30)');
      grad.addColorStop(.55,'rgba(37,63,57,.16)');
      grad.addColorStop(1,'rgba(37,63,57,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0,0,128,128);
      const shadow = new T.Mesh(new T.PlaneGeometry(7.3,3.45),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(shade), transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -.015;
      ground.add(shadow);
    }

    let type = 'bev', branch = 'both', explode = 0, selected = '', showFlow = false;
    let yaw, elevation, zoom, width = 1, height = 1, scheduled = 0;
    const flow = new T.Group();
    scene.add(flow);
    const flows = [];
    const ray = new T.Raycaster(), cursor = new T.Vector2();
    const base = {
      body:[0,0,0],battery:[-.37,.52,0],motor:[1.43,.81,.13],engine:[1.56,.84,-.09],
      tank:[-1.49,.60,0],transmission:[1.59,.52,-.31],wheels:[0,0,0],controller:[.99,.93,-.51]
    };
    if (builder) { base.frame=[0,0,0]; offsets.frame=[0,0,0]; }
    function clearFlow() {
      while(flow.children.length) {
        const child = flow.children[0];
        flow.remove(child);
        child.geometry.dispose();
        child.material.dispose();
      }
      flows.length = 0;
    }
    function path(a, b, col) {
      if (a.distanceTo(b)<.01) return;
      const mid = a.clone().lerp(b,.5);
      mid.y += .16;
      const curve = new T.QuadraticBezierCurve3(a,mid,b);
      const mat = new T.MeshBasicMaterial({ color:col, transparent:true, opacity:.82, depthTest:false });
      const tube = new T.Mesh(new T.TubeGeometry(curve,20,.018,6,false),mat);
      tube.renderOrder = 5;
      flow.add(tube);
      const dot = new T.Mesh(new T.SphereGeometry(.052,10,8),new T.MeshBasicMaterial({color:col, depthTest:false}));
      dot.renderOrder = 6;
      flow.add(dot);
      flows.push({curve,dot});
    }
    function buildFlow() {
      clearFlow();
      if (!showFlow) return;
      const at = id => parts[id].position.clone().add(V(0,.17,0));
      if (type === 'bev' || (type === 'hev' && branch !== 'fuel')) {
        path(at('battery'),at('motor'),0xf49a24);
        path(at('motor'),at('transmission'),0x068a8a);
      }
      if (type === 'ice' || (type === 'hev' && branch !== 'electric')) {
        path(at('tank'),at('engine'),0xdb7828);
        path(at('engine'),at('transmission'),0x068a8a);
      }
      wheelGroups.filter(w => w.x > 0).forEach(({g}) => {
        path(at('transmission'),g.position.clone(),0x068a8a);
      });
    }
    function refreshMaterials() {
      const inspect = showFlow || (selected && selected!=='body' && selected!=='wheels');
      ownedMaterials.forEach(m => {
        const id = m.userData.part;
        const ghost = id === 'body' && inspect && explode < .72;
        m.transparent = ghost;
        m.opacity = ghost ? .16 + .16*explode : 1;
        m.depthWrite = !ghost;
        m.emissive.copy(m.userData.glow);
        m.emissiveIntensity = m.userData.strength;
        if (selected === id && selected !== 'body') {
          m.emissive.setHex(0xe5a742);
          m.emissiveIntensity = .28;
        }
      });
      builder?.shade(ownedMaterials);
    }
    function positionParts() {
      const positions = { ...base };
      if(type === 'hev') {
        positions.engine = [1.36,.86,-.29];
        positions.motor = [1.19,.73,.40];
        positions.battery = [-.63,.50,.13];
        positions.tank = [-1.61,.62,-.31];
      }
      parts.battery.scale.setScalar(type==='hev' ? .55 : 1);
      parts.motor.scale.setScalar(type==='hev' ? .75 : 1);
      Object.keys(parts).forEach(id => {
        parts[id].position.fromArray(positions[id]).addScaledVector(V(...offsets[id]),explode);
      });
      for (const {g,x,s} of wheelGroups) g.position.set(x+Math.sign(x)*.22*explode,.51,s*(1.01+.83*explode));
      parts.tank.visible = parts.engine.visible = type !== 'bev';
      parts.battery.visible = parts.motor.visible = type !== 'ice';
      builder?.layout(explode,type);
      buildFlow();
      refreshMaterials();
    }
    function draw(time) {
      scheduled = 0;
      const targetY = builder ? builder.centerHeight() : .85+.52*explode;
      const aspect = width/height;
      const distance = builder ? 12 : (7.9+explode*1.1)*Math.max(1,1.60/aspect)*zoom;
      camera.position.set(distance*Math.cos(elevation)*Math.sin(yaw),
          targetY+distance*Math.sin(elevation), distance*Math.cos(elevation)*Math.cos(yaw));
      camera.lookAt(0,targetY,0);
      if (builder) {
        camera.updateMatrixWorld(true);
        builder.fit(camera,zoom,aspect);
      } else camera.aspect=aspect;
      camera.updateProjectionMatrix();
      const ratio = (time*.00052)%1;
      for(const {curve,dot} of flows) curve.getPoint(ratio,dot.position);
      renderer.render(scene,camera);
      builder?.project(camera,width,height);
      if (showFlow && container.isConnected) requestDraw();
    }
    function requestDraw() {
      if (!scheduled) scheduled = requestAnimationFrame(draw);
    }
    function resize() {
      width = Math.max(1,container.clientWidth || 0);
      height = Math.max(1,container.clientHeight || 0);
      renderer.setSize(width,height,false);
      requestDraw();
    }
    function reset() {
      yaw = builder ? .68 : .61;
      elevation = builder ? .36 : .33;
      zoom = 1;
      requestDraw();
    }
    const pressed = new Map();
    let startX=0, startY=0, dragged=false, pinch=0;
    function fingerDistance() {
      const [a,b] = Array.from(pressed.values());
      return Math.hypot(a.x-b.x,a.y-b.y);
    }
    function pick(x,y) {
      const rect = canvas.getBoundingClientRect();
      cursor.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
      ray.setFromCamera(cursor,camera);
      const hits = ray.intersectObjects(meshes.filter(m=>m.visible && parts[m.userData.part].visible), false);
      const hit = hits.find(h=>h.object.material.opacity>=.45) || hits[0];
      return hit?.object.userData.part;
    }
    canvas.addEventListener('pointerdown',event=>{
      if(event.button!==0) return;
      pressed.set(event.pointerId,{x:event.clientX,y:event.clientY});
      canvas.setPointerCapture(event.pointerId);
      if(pressed.size===1) {
        startX=event.clientX; startY=event.clientY; dragged=false;
      } else if(pressed.size===2) {
        pinch=fingerDistance(); dragged=true;
      }
      canvas.style.cursor='grabbing';
    });
    canvas.addEventListener('pointermove',event=>{
      const prev=pressed.get(event.pointerId);
      if(!prev) {
        if (builder && event.pointerType !== 'touch') builder.hover(pick(event.clientX,event.clientY));
        return;
      }
      const dx=event.clientX-prev.x, dy=event.clientY-prev.y;
      pressed.set(event.pointerId,{x:event.clientX,y:event.clientY});
      if(pressed.size===2) {
        const d=fingerDistance();
        if(d && pinch) zoom=T.MathUtils.clamp(zoom*pinch/d,.65,1.9);
        pinch=d;
      } else {
        if(Math.hypot(event.clientX-startX,event.clientY-startY)>4) dragged=true;
        if(dragged) {
          yaw-=dx*.008;
          elevation=T.MathUtils.clamp(elevation+dy*.008,-.05,1.24);
        }
      }
      requestDraw();
    });
    const release=event=>{
      if(!pressed.has(event.pointerId)) return;
      pressed.delete(event.pointerId);
      if(!pressed.size) {
        canvas.style.cursor='grab';
        if(!dragged && event.type==='pointerup') {
          const id=pick(event.clientX,event.clientY);
          if(id && typeof onSelect==='function') onSelect(id);
        }
      }
    };
    canvas.addEventListener('pointerup',release);
    canvas.addEventListener('pointercancel',release);
    if(builder) canvas.addEventListener('pointerleave',()=>builder.hover(null));
    canvas.addEventListener('wheel',event=>{
      event.preventDefault();
      zoom=T.MathUtils.clamp(zoom*Math.exp(Math.sign(event.deltaY)*.09),.65,1.9);
      requestDraw();
    },{passive:false});
    container.appendChild(canvas);
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    if (observer) observer.observe(container);
    else window.addEventListener('resize',resize);
    reset();
    positionParts();
    resize();
    return {
      setType(value) {
        if(!['bev','hev','ice'].includes(value)) return;
        type=value;
        if((value==='bev' && ['engine','tank'].includes(selected)) ||
           (value==='ice' && ['motor','battery'].includes(selected))) selected='';
        positionParts(); requestDraw();
      },
      setExplode(value) {
        const amount=Number(value);
        if(!Number.isFinite(amount)) return;
        explode=T.MathUtils.clamp(amount,0,1);
        positionParts(); requestDraw();
      },
      select(id) {
        selected=parts[id] && parts[id].visible ? id : '';
        refreshMaterials(); requestDraw();
      },
      setFlow(value) {
        showFlow=Boolean(value);
        buildFlow(); refreshMaterials(); requestDraw();
      },
      setBranch(value) {
        if (!['electric', 'fuel', 'both'].includes(value)) return;
        branch = value;
        if (type === 'hev' && showFlow) { buildFlow(); requestDraw(); }
      },
      reset,
      adjust(horizontal,vertical,scale=1) {
        yaw+=horizontal; elevation=T.MathUtils.clamp(elevation+vertical,-.05,1.24);
        zoom=T.MathUtils.clamp(zoom*scale,.65,1.9); requestDraw();
      },
      dispose() {
        if (observer) observer.disconnect();
        else window.removeEventListener('resize',resize);
        if (scheduled) cancelAnimationFrame(scheduled);
        const materials=new Set(ownedMaterials.values());
        scene.traverse(node=>{if(node.geometry)node.geometry.dispose(); if(node.material)materials.add(node.material);});
        materials.forEach(m=>{m.map?.dispose();m.dispose();});
        renderer.dispose(); canvas.remove();
      }
    };
  };
})();
