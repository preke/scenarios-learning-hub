/* Original schematic assemblies, rendered from triangle meshes on Canvas for offline and no-WebGL previews. */
window.SystemAtlas=(()=>{
  const C={metal:0xa9b9b5,dark:0x3d5654,green:0x438675,light:0xb9d4c4,copper:0xbf7845,rubber:0x414849,blue:0x76999f};
  function makeGeometry(id,type){
    const T=window.THREE,groups=[];
    function part(at,offset,draw){
      const g=new T.Group();
      function mesh(geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new T.Mesh(geo,new T.MeshBasicMaterial({color}));o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o;}
      const box=(x,y,z,w,h,d,c=C.metal)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
      function cyl(x,y,z,r,len,c=C.metal,axis='y',sides=16,r2=r){return mesh(new T.CylinderGeometry(r,r2,len,sides),c,x,y,z,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);}
      function tube(points,r,c=C.dark){
        for(let i=1;i<points.length;i++){
          const a=new T.Vector3(...points[i-1]),b=new T.Vector3(...points[i]),delta=b.clone().sub(a);
          const o=mesh(new T.CylinderGeometry(r,r,delta.length(),8),c);o.position.copy(a.add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
        }
      }
      function coil(x,y,z,r=.31,h=1.05,color=C.green){
        const pts=Array.from({length:67},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+h*i/66,z+r*Math.sin(i*Math.PI/6)]);tube(pts,.055,color);
      }
      function gear(x,y,z,r){cyl(x,y,z,r,.34,C.metal,'z',24);for(let i=0;i<14;i++){const a=2*Math.PI*i/14;const tooth=box(x+r*Math.cos(a),y+r*Math.sin(a),z,.2,.2,.34,C.metal);tooth.rotation.z=a;}cyl(x,y,z+.12,r*.4,.22,C.dark,'z');}
      function motor(){cyl(0,0,0,.58,1.15,C.green,'x');for(let x=-.42;x<.48;x+=.17)cyl(x,0,0,.61,.045,C.dark,'x');cyl(.78,0,0,.14,.5,C.metal,'x');box(-.15,.57,0,.45,.25,.4,C.copper);}
      draw({box,cyl,tube,coil,gear,motor});g.userData.at=at;g.userData.delta=offset;groups.push(g);
    }
    if(id==='fuel'){
      part([0,-.38,0],[-1.4,-.75,0],({box})=>{box(0,0,0,2.55,.65,1.4,C.light);for(const x of [-.84,.84])box(x,-.02,0,.13,.72,1.43,C.dark);box(-.7,.37,.24,.56,.11,.49,C.green);});
      part([-.68,.06,.24],[-.7,.65,1.0],({tube,box})=>{tube([[0,.48,0],[0,.02,0],[.25,-.18,0],[.52,-.18,0]],.075,C.copper);box(.53,-.17,0,.39,.11,.26,C.dark);});
      part([-.65,.47,.24],[0,1.5,0],({cyl,box})=>{cyl(0,0,0,.23,.68,C.metal);cyl(0,.34,0,.35,.12,C.green);cyl(0,-.38,0,.09,.16,C.copper);box(.11,.47,0,.19,.16,.21,C.dark);});
    }else if(id==='drive'){
      part([-.40,0,0],[-.25,.12,.62],({gear,cyl})=>{gear(0,0,0,.30);cyl(0,0,0,.11,.95,C.dark,'z');});
      part([.42,0,0],[.38,-.12,-.64],({gear,cyl})=>{gear(0,0,0,.41);cyl(0,0,0,.13,1.15,C.copper,'z');});
    }else if(id==='spring'){
      part([0,0,0],[0,.8,0],({coil,cyl})=>{coil(0,-.5,0);cyl(0,-.53,0,.38,.08,C.metal);});
      part([0,0,0],[0,-.78,0],({cyl})=>{cyl(0,-.27,0,.13,.69,C.copper);cyl(0,.25,0,.06,.66,C.metal);cyl(0,-.7,0,.13,.15,C.dark,'z');});
      part([0,.31,0],[0,1.26,0],({cyl})=>{for(let i=0;i<3;i++)cyl(0,i*.08,0,.12+i*.02,.08,C.rubber);});
    }else if(id==='brake'){
      part([0,0,0],[0,0,-.85],({cyl})=>{cyl(0,0,0,.59,.11,C.metal,'z',32);cyl(0,0,.11,.19,.16,C.dark,'z');});
      part([.47,0,0],[.23,.50,.40],({box})=>{box(.13,0,0,.1,.49,.46,C.green);for(const z of [-.18,.18])box(0,0,z,.23,.49,.10,C.green);});
      part([.45,0,0],[-.16,-.5,.5],({box})=>{for(const z of [-.085,.085])box(0,0,z,.18,.34,.04,C.rubber);});
    }else if(id==='battery'){
      part([0,0,0],[0,.72,0],({box})=>{for(let i=0;i<6;i++)for(let j=0;j<4;j++)box((i-2.5)*.3,.02,(j-1.5)*.28,.265,.36,.245,C.green);});
      part([0,-.23,0],[.1,-.08,.43],({box,tube})=>{box(0,0,0,1.98,.09,1.26,C.blue);tube([[-.8,-.08,-.43],[.72,-.08,-.43],[.72,-.08,.15],[-.8,-.08,.15]],.035,C.metal);});
      part([0,-.40,0],[0,-.75,0],({box})=>{box(0,0,0,2.10,.12,1.38,C.dark);for(const z of [-.66,.66])box(0,.13,z,2.1,.19,.06,C.metal);});
    }else{
      part([0,0,0],[.55,0,0],({box})=>{box(0,-.39,0,1.65,.85,.14,C.green);box(0,.4,0,1.54,.68,.095,C.blue);for(const x of [-.81,.81])box(x,.33,0,.07,.88,.14,C.dark);box(0,.76,0,1.68,.08,.16,C.dark);});
      part([-.87,-.10,0],[-.62,.27,.26],({box,cyl})=>{for(const y of [-.35,.35]){box(0,y,0,.24,.17,.09,C.metal);cyl(-.1,y,0,.05,.25,C.dark);}});
      part([-.85,-.1,-.065],[-.84,-.35,-.33],({box})=>{for(const y of [-.35,.35])box(0,y,0,.20,.15,.025,C.copper);});
    }
    return groups;
  }
  function mount(canvas,id,type,names,onSelect){
    const ctx=canvas.getContext('2d'),groups=makeGeometry(id,type),T=window.THREE;
    const meshes=groups.flatMap((g,k)=>g.children.map(o=>{o.updateMatrix();const geo=o.geometry,pos=geo.attributes.position,idx=geo.index;
      const pts=Array.from({length:pos.count},(_,i)=>new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)).applyMatrix4(o.matrix));
      const triangles=[];for(let i=0,n=idx?idx.count:pos.count;i<n;i+=3)triangles.push([0,1,2].map(j=>idx?idx.getX(i+j):i+j));
      return {k,pts,triangles,color:o.material.color.getHex()};}));
    let yaw=-.32,pitch=.29,spread=.88,selected=0,hits=[],labels=[],gesture=null,frame=0;
    function proj(v){const a=Math.cos(yaw),b=Math.sin(yaw),x=a*v[0]+b*v[2],z=-b*v[0]+a*v[2];return [x,-v[1]*Math.cos(pitch)+z*Math.sin(pitch),v[1]*Math.sin(pitch)+z*Math.cos(pitch)];}
    function draw(){
      if(!canvas.isConnected||!canvas.clientWidth)return;
      const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const faces=[],bounds=[Infinity,Infinity,-Infinity,-Infinity],limits=[Infinity,Infinity,-Infinity,-Infinity];
      function grow(b,p){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}
      const centers=groups.map(g=>g.userData.at.map((v,i)=>v+g.userData.delta[i]*spread));
      for(const m of meshes){
        const g=groups[m.k],ps=m.pts.map(p=>{const base=[p.x,p.y,p.z].map((v,i)=>v+g.userData.at[i]);const q=proj(base.map((v,i)=>v+g.userData.delta[i]*spread));grow(bounds,q);grow(limits,proj(base.map((v,i)=>v+g.userData.delta[i])));grow(limits,proj(base));return q;});
        for(const tri of m.triangles){const [a,b,c]=tri.map(i=>ps[i]),u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]),nz=u[0]*v[1]-u[1]*v[0];if(nz>=-1e-8)continue;
          const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],norm=Math.hypot(nx,ny,nz);
          const light=.76+.27*(nx*.3+ny*.65-nz*.48)/norm;
          const rgb=[16,8,0].map(n=>Math.min(255,Math.max(0,Math.round(((m.color>>n)&255)*light+(m.k===selected?4:0)))));
          faces.push({a,b,c,k:m.k,z:(a[2]+b[2]+c[2])/3,color:'rgb('+rgb+')'});
        }
      }
      const scl=Math.min((w-56)/(limits[2]-limits[0]),(h-45)/(limits[3]-limits[1])),ox=w/2-scl*(bounds[0]+bounds[2])/2,oy=h/2-scl*(bounds[1]+bounds[3])/2;
      const xy=p=>[ox+p[0]*scl,oy+p[1]*scl];
      if(spread>.12){ctx.strokeStyle='#91aaa0';ctx.setLineDash([4,4]);groups.forEach((g,i)=>{ctx.beginPath();ctx.moveTo(...xy(proj(g.userData.at)));ctx.lineTo(...xy(proj(centers[i])));ctx.stroke();});ctx.setLineDash([]);}
      hits=[];faces.sort((a,b)=>a.z-b.z);
      for(const f of faces){const poly=[f.a,f.b,f.c].map(xy);ctx.fillStyle=ctx.strokeStyle=f.color;ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(...poly[0]);ctx.lineTo(...poly[1]);ctx.lineTo(...poly[2]);ctx.closePath();ctx.fill();ctx.stroke();hits.push({poly,k:f.k});}
      labels=[];
      // Attach callouts to actual surfaces, including paired parts whose midpoint is empty space.
      const anchors=centers.map((v,k)=>{
        const [x,y]=xy(proj(v));let closest=null,dist=Infinity;
        for(let j=hits.length-1;j>=0;j--){
          const f=hits[j];if(f.k!==k)continue;
          const cx=(f.poly[0][0]+f.poly[1][0]+f.poly[2][0])/3,cy=(f.poly[0][1]+f.poly[1][1]+f.poly[2][1])/3;
          const d=(cx-x)**2+(cy-y)**2;if(d<dist){closest=[cx,cy];dist=d;}
        }
        return {k,x:closest?.[0]??x,y:closest?.[1]??y};
      });
      for(const side of [-1,1]){
        const items=anchors.filter(a=>(a.x<w/2?-1:1)===side&&(w>=440&&spread>.25||a.k===selected)).sort((a,b)=>a.y-b.y);
        let next=18;for(const a of items){a.labelY=Math.max(next,Math.min(h-17,a.y));next=a.labelY+26;}
        if(items.length&&items.at(-1).labelY>h-17){let end=h-17;for(const a of items.slice().reverse()){a.labelY=Math.min(a.labelY,end);end=a.labelY-26;}}
        for(const a of items){
          const active=a.k===selected;ctx.font=(active?'600 ':'')+'12px system-ui';const width=ctx.measureText(names[a.k]).width+14;
          const left=side<0?9:w-9-width,edge=side<0?left+width:left,y=a.labelY;
          ctx.strokeStyle=active?'#518775':'#93aaa0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(edge-side*10,y);ctx.lineTo(edge,y);ctx.stroke();
          ctx.fillStyle=active?'#205d4d':'#f7faf6';ctx.fillRect(left,y-10,width,20);ctx.strokeRect(left,y-10,width,20);
          ctx.fillStyle=active?'white':'#476459';ctx.fillText(names[a.k],left+7,y+4);
          ctx.beginPath();ctx.arc(a.x,a.y,active?4:2.5,0,Math.PI*2);ctx.fillStyle=active?'#e2a052':'#698a77';ctx.fill();ctx.strokeStyle='white';ctx.stroke();
          labels.push({k:a.k,left,right:left+width,top:y-10,bottom:y+10});
        }
      }
    }
    function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}
    function pick(x,y){const lab=labels.find(a=>x>=a.left&&x<=a.right&&y>=a.top&&y<=a.bottom);if(lab){onSelect(lab.k);return;}for(let i=hits.length-1;i>=0;i--){const {poly,k}=hits[i];const d=poly.map(([a,b],j)=>{const [c,d]=poly[(j+1)%3];return (x-a)*(d-b)-(y-b)*(c-a);});if(d.every(v=>v>=0)||d.every(v=>v<=0)){onSelect(k);return;}}}
    canvas.onpointerdown=e=>{gesture={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};canvas.setPointerCapture(e.pointerId);};
    canvas.onpointermove=e=>{if(!gesture)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.abs(dx)+Math.abs(dy)>4)gesture.moved=true;if(gesture.moved){yaw=gesture.yaw+dx*.009;pitch=Math.max(-.7,Math.min(.95,gesture.pitch+dy*.006));schedule();}};
    canvas.onpointerup=e=>{if(gesture&&!gesture.moved){const b=canvas.getBoundingClientRect();pick(e.clientX-b.left,e.clientY-b.top);}gesture=null;};
    canvas.onpointercancel=()=>gesture=null;
    canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();yaw+=e.key==='ArrowLeft'?-.2:.2;schedule();};
    const observer=new ResizeObserver(schedule);observer.observe(canvas);draw();
    return {select(i){selected=i;schedule();},expand(f){spread=f;schedule();},dispose(){observer.disconnect();cancelAnimationFrame(frame);groups.forEach(g=>g.children.forEach(o=>{o.geometry.dispose();o.material.dispose();}));}};
  }
  return {mount};
})();
