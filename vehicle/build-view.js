/* The assembly desk and the reference lab share the same vehicle geometry. */
(() => {
  'use strict';
  const ids=['body','frame','drive','energy','transmission','wheels','control'];
  const names={body:'车身',frame:'车架',drive:'动力总成',energy:'储能总成',transmission:'传动总成',wheels:'车轮',control:'控制器'};
  const aliases={engine:'drive',motor:'drive',battery:'energy',tank:'energy',controller:'control'};
  const mapped=id=>aliases[id] || id;
  const svgNS='http://www.w3.org/2000/svg';

  // Use the same meshes, camera and ray casting on browsers without a GPU context.
  // The canvas painter needs no external libraries beyond the geometry already in Three.
  function drawingRenderer(T) {
    const probe=document.createElement('canvas');
    let context;
    try { context=probe.getContext('2d'); } catch {}
    const surface=context?probe:document.createElementNS(svgNS,'svg');
    let w=1,h=1,dpr=1;
    const vp=new T.Matrix4(), transform=new T.Matrix4(), norm=new T.Matrix3();
    const normal=new T.Vector3(), edge=new T.Vector3(), a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3();
    const light=new T.Vector3(.32,.88,.45).normalize();
    const geometryCache=new WeakMap();
    function facesFor(g) {
      let cached=geometryCache.get(g);
      if(cached) return cached;
      const positions=g.getAttribute('position'), index=g.getIndex(), count=index?index.count:positions.count;
      const list=[];
      for(let i=0;i<count;i+=3) {
        const aa=index?index.getX(i):i,bb=index?index.getX(i+1):i+1,cc=index?index.getX(i+2):i+2;
        a.fromBufferAttribute(positions,aa);b.fromBufferAttribute(positions,bb);c.fromBufferAttribute(positions,cc);
        normal.crossVectors(edge.subVectors(b,a),c.sub(a)).normalize();
        list.push([aa,bb,cc,normal.x,normal.y,normal.z]);
      }
      cached={positions,list,screens:new Float32Array(positions.count*3)};geometryCache.set(g,cached);
      return cached;
    }
    function render(scene,camera) {
      if(w<2 || h<2)return;
      scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const triangles=[];
      scene.traverseVisible(mesh=>{
        const m=mesh.material;
        if(!mesh.isMesh || !mesh.userData.part || !m || m.opacity===0)return;
        const {positions,list,screens}=facesFor(mesh.geometry);
        transform.multiplyMatrices(vp,mesh.matrixWorld);norm.getNormalMatrix(mesh.matrixWorld);
        for(let i=0;i<positions.count;i++) {
          a.fromBufferAttribute(positions,i).applyMatrix4(transform);
          screens[i*3]=(a.x+1)*w/2;screens[i*3+1]=(1-a.y)*h/2;screens[i*3+2]=a.z;
        }
        const col=m.color.getHex(), rr=col>>16,gg=col>>8&255,bb=col&255;
        const swatches=new Map();
        for(const f of list) {
          const A=f[0]*3,B=f[1]*3,C=f[2]*3;
          const x=screens[A],y=screens[A+1],xx=screens[B],yy=screens[B+1],xxx=screens[C],yyy=screens[C+1];
          const signed=(xx-x)*(yyy-y)-(yy-y)*(xxx-x);
          if(Math.abs(signed)<.07)continue;
          if(signed>0 && mesh.userData.part!=='body') continue;
          normal.set(f[3],f[4],f[5]).applyMatrix3(norm).normalize();
          if(signed>0)normal.negate();
          const tone=Math.round(20*(.67+.39*Math.max(0,normal.dot(light))+.045*Math.max(0,normal.y)));
          let color=swatches.get(tone);
          if(!color){
            const scale=tone/20;
            color='rgb('+[rr,gg,bb].map(v=>Math.min(255,Math.round(v*scale+7))).join(',')+')';
            swatches.set(tone,color);
          }
          triangles.push([screens[A+2]+screens[B+2]+screens[C+2],color,m.opacity,x,y,xx,yy,xxx,yyy]);
        }
      });
      triangles.sort((one,two)=>two[0]-one[0]);
      if(context) {
        context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);
        context.lineWidth=.45; context.lineJoin='round';
        for(const [,color,opacity,x,y,xx,yy,xxx,yyy] of triangles) {
          context.globalAlpha=opacity;context.fillStyle=color;context.strokeStyle=color;
          context.beginPath();context.moveTo(x,y);context.lineTo(xx,yy);context.lineTo(xxx,yyy);context.closePath();context.fill();context.stroke();
        }
        context.globalAlpha=1;
      } else {
        const markup=[];
        for(const [,color,opacity,...p] of triangles) {
          const pts=p.map(n=>+n.toFixed(1));
          markup.push('<path d="M'+pts[0]+' '+pts[1]+'L'+pts[2]+' '+pts[3]+' '+pts[4]+' '+pts[5]+'Z" fill="'+color+'" stroke="'+color+'" stroke-width=".35" opacity="'+opacity+'"></path>');
        }
        surface.innerHTML=markup.join('');
      }
    }
    return {domElement:surface, setPixelRatio:n=>{dpr=n;},setClearColor(){},dispose(){},
      setSize(width,height){w=width;h=height;if(context){probe.width=w*dpr;probe.height=h*dpr;}else surface.setAttribute('viewBox',[0,0,w,h].join(' '));},render};
  }

  function mount(host,{onSelect}={}) {
    const view=document.createElement('div');
    view.className='motor-build-view';
    view.innerHTML='<div class="mbv-stage"></div><svg class="mbv-guides" aria-hidden="true"><path></path></svg><div class="mbv-spots" aria-label="选择整车总成"></div>'+
      '<div class="mbv-controls" role="group" aria-label="模型视角">'+
      '<button type="button" data-view-action="in" title="放大模型" aria-label="放大模型">+</button>'+
      '<button type="button" data-view-action="out" title="缩小模型" aria-label="缩小模型">−</button>'+
      '<button type="button" data-view-action="reset" title="复位视角" aria-label="复位视角">⟲</button></div>';
    host.replaceChildren(view);
    const stage=view.querySelector('.mbv-stage'), spots=view.querySelector('.mbv-spots');
    let state={type:'bev',selected:'frame',installed:[],spread:.8,frame:'light',ratio:'7',energy:'standard'};
    const buttons=new Map();
    for(const id of ids) {
      const btn=document.createElement('button');btn.type='button';btn.className='mbv-spot';btn.dataset.buildSpot=id;
      const label=document.createElement('span');label.className='mbv-label';label.textContent=names[id];btn.append(label);
      btn.setAttribute('aria-label','选择'+names[id]);btn.addEventListener('click',()=>onSelect?.(id));spots.append(btn);buttons.set(id,btn);
    }
    let rig,extraFrame=[],highRatio=[],api,hovered=null,worldBounds=null;
    const guideLine=view.querySelector('.mbv-guides path');
    let instanceType=state.type, anchor, wheelCenter;
    const zoomBy=factor=>api?.adjust(0,0,factor);
    function updateLabels() {
      const typed={...names,
        drive:{bev:'驱动电机',hev:'混动动力总成',ice:'发动机'}[state.type],
        energy:{bev:'动力电池',hev:'油箱与动力电池',ice:'燃油箱'}[state.type]};
      for(const [id,btn] of buttons) {
        const installed=state.installed.includes(id);
        btn.dataset.selected=String(state.selected===id);
        btn.dataset.installed=String(installed);
        btn.dataset.hover=String(hovered===id);
        btn.setAttribute('aria-pressed',String(state.selected===id));
        btn.setAttribute('aria-label',typed[id]+'，'+(installed?'已装入':'待装入'));
        btn.querySelector('span').textContent=typed[id];
      }
    }
    function buildGeometry(g) {
      rig=g;
      const {T,parts,box,beam,cylinder,steel,alloy,black,copper,teal,orange,paint,glass}=g;
      anchor=new T.Vector3();wheelCenter=new T.Vector3();
      // Separate lower rails, floor pan, axle links and removable reinforcement.
      box(parts.frame,-.12,.46,0,2.72,.085,1.27,steel);
      for(let x=-1.25;x<1.26;x+=.32)box(parts.frame,x,.51,0,.035,.022,1.18,alloy);
      for(const z of [-.72,.72]) {
        extraFrame.push(box(parts.frame,0,.53,z,3.62,.13,.13,black));
        for (const x of [-1.55,1.53]) {
          beam(parts.frame,[x-.23,.47,z],[x,.49,z*1.31],.032,alloy);
          beam(parts.frame,[x+.23,.47,z],[x,.49,z*1.31],.032,alloy);
          cylinder(parts.frame,x,.60,z*1.18,.057,.28,black,'y',12);
          for(let i=0;i<4;i++)cylinder(parts.frame,x,.51+i*.055,z*1.18,.068,.021,alloy,'y',12);
        }
      }
      for(const x of [-.7,.45])extraFrame.push(beam(parts.frame,[x-.43,.53,-.65],[x+.43,.53,.65],.045,alloy));
      // A compact finned gearbox and a visible second reduction wheel on the larger ratio.
      for(const z of [-.165,.165]) {
        highRatio.push(cylinder(parts.transmission,.23,.08,z,.19,.055,copper));
        for(let j=0;j<12;j++) {
          const angle=j*Math.PI/6;
          const t=box(parts.transmission,.23+.18*Math.cos(angle),.08+.18*Math.sin(angle),z,.065,.035,.042,alloy);
          t.rotation.z=angle; highRatio.push(t);
        }
      }
      for(let i=0;i<5;i++)box(parts.transmission,-.13+.068*i,.19,0,.023,.039,.31,alloy);
      for(const z of [-.57,.57])box(parts.battery,-.06,.235,z,2.18,.035,.026,orange);
      for(const z of [-.18,.18])box(parts.controller,.08,.112,z,.26,.023,.025,teal);
      for(const s of [-1,1]) {
        // Fine bonnet shut lines and body-side mouldings continue around the wheel apertures.
        beam(parts.body,[1.04,1.231,s*.73],[2.46,1.075,s*.64],.009,black);
        beam(parts.body,[-1.08,.58,s*1.035],[.98,.57,s*1.028],.021,black);
        beam(parts.body,[-1.93,1.42,s*.85],[-1.47,1.73,s*.78],.025,paint);
      }
      for(let n=0;n<4;n++)box(parts.body,2.681,.62+n*.032,0,.018,.012,1.03,alloy);
      for(const id of ['frame','body','motor','engine','battery','tank','transmission','controller']) {
        const mats=new Set();parts[id].traverse(o=>{if(o.material)mats.add(o.material)});
        mats.forEach(m=>{m.userData.builderBase=m.color.clone();});
      }
      const selectedMaterials=new Set();
      parts.wheels.traverse(o=>{if(o.material)selectedMaterials.add(o.material);});
      selectedMaterials.forEach(m=>{m.userData.builderBase=m.color.clone()});
    }
    function separation(id,s) {
      // Both endpoints show the same vehicle layout. In between, loose parts sit
      // slightly farther out, so installing a part brings it toward its mount.
      return state.installed.includes(id)?s:s+.84*s*(1-s);
    }
    function placeParts(s,type) {
      instanceType=type;
      const {parts:p,wheelGroups}=rig;
      const e=id=>separation(id,s);
      // Offsetting to both sides keeps the small drive and signal modules separately pickable.
      p.body.position.set(-.60*e('body'),1.73*e('body'),-.14*e('body'));
      const looseFrame=state.installed.includes('frame')?0:4*s*(1-s);
      p.frame.position.set(-.20*looseFrame,.17*looseFrame,-.25*looseFrame);
      const d=e('drive'),n=e('energy'),tr=e('transmission'),ctl=e('control'),wh=e('wheels');
      if(type==='hev') {
        p.engine.position.set(1.33+.97*d,.70+.77*d,-.31-.78*d);
        p.motor.position.set(1.24+1.17*d,.81+.65*d,.42+.12*d);
        p.tank.position.set(-1.48-.65*n,.61+.08*n,-.40-.34*n);
        p.battery.position.set(-.56-.18*n,.47+.36*n,.11+.95*n);
      } else {
        p.engine.position.set(1.48+1.23*d,.70+.84*d,-.08-.81*d);
        p.motor.position.set(1.43+1.23*d,.82+.66*d,.04-.70*d);
        p.battery.position.set(-.32-.80*n,.51+.28*n,.20+.81*n);
        p.tank.position.set(-1.48-.74*n,.60+.35*n,.2+.47*n);
      }
      const cap=state.energy==='extended'?1.13:.88;
      p.battery.scale.set(type==='hev'?.60*cap:cap,type==='hev'?.72:1,type==='hev'?.68:.92);
      p.tank.scale.set(cap,1,cap);
      p.transmission.position.set(1.53+.69*tr,.55+.19*tr,.31+.90*tr);
      p.controller.position.set(1.02+1.04*ctl,1.01+1.62*ctl,-.50-1.58*ctl);
      for(const {g,x,s:side} of wheelGroups)g.position.set(x+Math.sign(x)*.30*wh,.50,side*(1.015+.63*wh));
      extraFrame.forEach(mesh=>{mesh.visible=state.frame==='heavy'});
      highRatio.forEach(mesh=>{mesh.visible=Number(state.ratio)>7});
      worldBounds=null;
    }
    function fit(camera,zoom,aspect) {
      if(!worldBounds) {
        worldBounds=[];
        for(const group of Object.values(rig.parts)) {
          group.updateWorldMatrix(true,true);
          group.traverseVisible(mesh=>{
            if(!mesh.isMesh)return;
            const g=mesh.geometry;
            if(!g.boundingBox)g.computeBoundingBox();
            const {min,max}=g.boundingBox;
            for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]) {
              anchor.set(x,y,z).applyMatrix4(mesh.matrixWorld);
              worldBounds.push(anchor.x,anchor.y,anchor.z);
            }
          });
        }
      }
      const m=camera.matrixWorldInverse.elements;
      let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
      for(let i=0;i<worldBounds.length;i+=3) {
        const x=worldBounds[i],y=worldBounds[i+1],z=worldBounds[i+2];
        const u=m[0]*x+m[4]*y+m[8]*z+m[12],v=m[1]*x+m[5]*y+m[9]*z+m[13];
        left=Math.min(left,u);right=Math.max(right,u);top=Math.max(top,v);bottom=Math.min(bottom,v);
      }
      const cx=(left+right)/2,cy=(bottom+top)/2;
      const half=Math.max((top-bottom)*.575,(right-left)*.55/aspect,.8)*zoom;
      camera.left=cx-half*aspect;camera.right=cx+half*aspect;
      camera.top=cy+half;camera.bottom=cy-half;
    }
    function shadeParts(materials) {
      for(const m of materials.values()) {
        const id=mapped(m.userData.part),isSelected=id===state.selected,installed=state.installed.includes(id);
        if(m.userData.builderBase)m.color.copy(m.userData.builderBase);
        m.opacity=1;m.transparent=false;m.depthWrite=true;
        m.emissive.copy(m.userData.glow);m.emissiveIntensity=m.userData.strength;
        if(isSelected && id!=='body'){
          m.color.lerp(tint,.27);
          m.emissive.setHex(0x176f6a);m.emissiveIntensity=.25;
        }
        if(!installed && id!=='body' && !isSelected) m.color.lerp(mist,.1);
      }
    }
    const T=window.THREE;
    const tint=new T.Color(0x40bda3),mist=new T.Color(0xc2cacc);
    function pin(camera,w,h) {
      if(w<2||h<2)return;
      const p=rig.parts;
      const sources={body:[p.body,[.23,1.80,.05]], frame:[p.frame,[.15,.49,-.53]],
        drive:[instanceType==='ice'||instanceType==='hev'?p.engine:p.motor,[0,.22,0]],
        energy:[instanceType==='ice'?p.tank:p.battery,[-.1,.19,.25]],
        transmission:[p.transmission,[.05,.21,0]],control:[p.controller,[0,.12,0]]};
      const broken=[];
      const point=(object,pos)=>{
        anchor.set(...pos);object.localToWorld(anchor).project(camera);
        return ((anchor.x+1)*w/2).toFixed(1)+' '+((1-anchor.y)*h/2).toFixed(1);
      };
      if(separation('body',state.spread)>.20) {
        for(const [x,z] of [[-1.18,.65],[.77,.68],[.77,-.68]]) {
          broken.push('M'+point(p.body,[x,.51,z])+'L'+point(p.frame,[x,.49,z]));
        }
      }
      guideLine.setAttribute('d',broken.join(''));
      for(const [id,button] of buttons) {
        if(id==='wheels') {
          const candidates=rig.wheelGroups.filter(wheel=>wheel.x<0);
          const nearest=candidates.reduce((best,wheel)=>wheel.g.getWorldPosition(wheelCenter).distanceToSquared(camera.position)<best.distance?
            {group:wheel.g,distance:wheelCenter.distanceToSquared(camera.position)}:best,{group:candidates[0].g,distance:Infinity});
          nearest.group.getWorldPosition(anchor);
        } else {
          const [object,offset]=sources[id];
          anchor.set(...offset); object.localToWorld(anchor);
        }
        anchor.project(camera);
        const x=(anchor.x+1)*w/2,y=(1-anchor.y)*h/2;
        button.hidden=x<10||x>w-10||y<12||y>h-12;
        button.style.left=x.toFixed(1)+'px';button.style.top=y.toFixed(1)+'px';
        button.classList.toggle('mbv-pin-left',x>w*.66);
      }
    }
    const hooks={
      renderer(three){
        if(window.WebGLRenderingContext || window.WebGL2RenderingContext) {
          try { const r=new three.WebGLRenderer({alpha:true,antialias:true});view.dataset.renderer='webgl';return r; } catch {}
        }
        view.dataset.renderer='projection';return drawingRenderer(three);
      },
      geometries:buildGeometry,layout:placeParts,shade:shadeParts,project:pin,
      centerHeight:()=>.90+.52*separation('body',state.spread),
      fit,
      hover(raw){const next=mapped(raw);if(next!==hovered){hovered=next;stage.firstElementChild.style.cursor=hovered?'pointer':'grab';updateLabels();}}
    };
    api=window.createVehicleModel(stage,id=>onSelect?.(mapped(id)),hooks);
    const surface=stage.firstElementChild;
    surface.tabIndex=0;surface.setAttribute('aria-label','可操作的整车爆炸图，拖动旋转、滚轮缩放。方向键旋转，按加减键缩放。');
    surface.addEventListener('keydown',e=>{
      const change={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.12],ArrowDown:[0,-.12],'+':[0,0,.9],'=':[0,0,.9],'-':[0,0,1.11]};
      if(change[e.key]){e.preventDefault();api.adjust(...change[e.key]);}
      else if(e.key==='Home'){e.preventDefault();api.reset();}
    });
    for(const btn of view.querySelectorAll('[data-view-action]'))btn.addEventListener('click',()=>{
      if(btn.dataset.viewAction==='reset')api.reset();else zoomBy(btn.dataset.viewAction==='in'?.85:1/.85);
    });
    function setSpread(value) {
      if(!Number.isFinite(value))return;
      state.spread=Math.max(0,Math.min(1,value));
      api.setExplode(state.spread);
    }
    return {setSpread,update(next) {
      const previous=state.type;
      state={...state,...next};
      if(previous!==state.type)api.setType(state.type);
      api.setExplode(state.spread);
      updateLabels();
    },reset:()=>api.reset(),dispose(){api.dispose();view.remove();}};
  }
  window.MotorBuildView={mount};
})();
