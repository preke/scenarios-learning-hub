/* System placement and functional connections. Local exploded views contain one physical assembly. */
window.VehicleSystemLayout=(()=>{
  const layouts={
    fuel:{title:'燃油供给布置',description:'从车尾的油箱沿底盘追踪管路，到车头的喷油端。油箱内的泵和取油口可单独拆看。',detail:'油箱与泵总成',names:['燃油箱','取油口','油泵模块'],parts:[0,1,2]},
    drive:{title:'整车动力路径',description:'选择动力支路，沿传动方向检查动力源、齿组和驱动轮。',detail:'齿轮传动副',names:['输入齿轮与轴','输出齿轮与轴'],parts:[1,1]},
    spring:{title:'悬架布置',description:'选择车轴，再查看该轴单轮弹簧减振单元的载荷路径。此处采用教学用同轴弹簧减振构型。',detail:'单轮弹簧减振单元',names:['螺旋弹簧','减振器','限位块'],parts:[0,2,3]},
    brake:{title:'制动系统原理',description:'沿制动作用路径到达轮端，再沿反馈路径观察 ECU 如何取得轮速。',detail:'轮端盘式制动器',names:['制动盘','卡钳','摩擦片'],parts:[0,0,0]},
    battery:{title:'电驱系统能量路径',description:'沿高压电路追踪电池、控制器和电机。电池包内的冷却组件可以独立拆看。',detail:'电池包',names:['电池模块','冷却板','托盘'],parts:[0,2,0]},
    door:{title:'车门装配工位',description:'工位夹具先定位，铰链和垫片随车安装，检具在关门后测量间隙。',detail:'门体与铰链',names:['门体','铰链','调整垫片'],parts:[0,2,2]}
  };
  function mount(figure,id,type,spread,name,onPart,save,initialBranch=0,saveBranch=()=>{}){
    const def=layouts[id];let branch=initialBranch,selected=0;
    const pick=(n)=>{selected=n;onPart(n);};
    const selectNode=(s,x,y,i)=>({s,x,y,i});
    function drawing(){
      const n=selectNode;let nodes=[],paths=[],car=false,side='',subtitle='';
      if(id==='fuel'){car=true;side='车尾';subtitle='车头';nodes=[n('油箱',75,94,0),n('取油口',80,150,1),n('油泵',197,150,2),n('车底管路',320,150,3),n('喷油端',445,94,4)];paths=[[0,1],[1,2],[2,3],[3,4]];}
      if(id==='drive'){
        const rear=type==='hev'&&branch===1;
        const label=rear?'启动发电机':type==='bev'?'驱动电机':'发动机';
        
        nodes=[n(label,66,95,0),n(rear?'皮带与曲轴':type==='bev'?'减速齿组':'变速齿组',205,95,1),n(rear?'变速器与半轴':'半轴',331,95,2),n(type==='bev'?'驱动轮':'前轮',454,95,2)];paths=[[0,1],[1,2],[2,3]];
      }
      if(id==='spring'){const ix=branch?1:0;nodes=[n('车身支点',255,28,ix),n(branch?'后弹簧':'前弹簧',136,94,ix),n('减振器',259,94,2),n('限位块',385,94,3),n('轮端支座',255,172,ix)];paths=[[0,1],[0,2],[0,3],[1,4],[2,4],[3,4]];}
      if(id==='brake'){nodes=[n('踏板 / 主缸',79,51,-1),n('制动力分配',222,51,2),n('前制动器',422,43,0),n('后制动器',422,108,1),n('轮速传感器',292,167,-1),n('制动 ECU',98,167,-1)];paths=[[0,1],[1,2],[1,3],[4,5,'signal']];}
      if(id==='battery'){nodes=[n('电池阵列',83,66,0),n('电驱控制器',257,66,1),n('驱动电机',430,66,3),n('冷却组件',84,158,2)];paths=[[0,1],[1,2],[0,3,'heat']];}
      if(id==='door'){nodes=[n('车身基准',65,49,-1),n('铰链与垫片',245,49,2),n('门体',419,49,0),n('定位夹具',132,153,1),n('间隙检具',369,153,3)];paths=[[0,1],[1,2],[3,0,'fixture'],[4,2,'fixture']];}
      const outline=car?'<rect x="20" y="47" width="473" height="137" rx="43" fill="#ebf1ec" stroke="#bdcec3"/>'+[85,390].map(x=>[39,178].map(y=>'<rect x="'+x+'" y="'+y+'" width="43" height="12" rx="4" fill="#75887f"/>').join('')).join('')+'<text x="35" y="27">'+side+'</text><text x="401" y="27">'+subtitle+'</text>':'';
      const colors={signal:'#48668d',heat:'#b3773f',fixture:'#8d765d',normal:'#33745d'};
      const arrows=paths.map(([i,j,k='normal'])=>{const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y;
        const scale=Math.min(dx?48/Math.abs(dx):Infinity,dy?18/Math.abs(dy):Infinity);
        return '<path d="M'+(a.x+dx*scale)+' '+(a.y+dy*scale)+'L'+(b.x-dx*scale)+' '+(b.y-dy*scale)+'" stroke="'+colors[k]+'" stroke-width="2.5" '+(k==='normal'?'':'stroke-dasharray="5 4"')+' marker-end="url(#sys-'+k+')"/>';}).join('');
      return '<svg viewBox="0 0 515 205" aria-label="'+def.title+'"><defs>'+Object.entries(colors).map(([k,c])=>'<marker id="sys-'+k+'" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="'+c+'"/></marker>').join('')+'</defs>'+outline+arrows+nodes.map((n,j)=>'<g '+(n.i>=0?'class="vl-node" tabindex="0" role="button" data-node="'+n.i+'" aria-label="'+n.s+'"':'')+'><rect x="'+(n.x-46)+'" y="'+(n.y-16)+'" width="92" height="32" rx="5" fill="'+(n.i===selected?'#c6e4d4':'#fafcf9')+'" stroke="#78a18d"/><text text-anchor="middle" x="'+n.x+'" y="'+(n.y+4)+'">'+n.s+'</text></g>').join('')+'</svg>';
    }
    function render(){
      const modes=id==='drive'&&type==='hev'?['前轴 · 发动机','曲轴 · 电助力']:id==='spring'||id==='brake'?['前轴','后轴']:[];
      figure.innerHTML='<div class="vl-controls">'+modes.map((s,i)=>'<button data-branch="'+i+'" aria-pressed="'+(i===branch)+'">'+s+'</button>').join('')+'</div>'+
        '<div class="vl-map">'+drawing()+'</div><div class="vl-controls"><button data-local>在部件工作台拆看 ↑</button></div>';
    }
    figure.addEventListener('click',e=>{const b=e.target.closest('[data-branch],[data-fold],[data-local],[data-node]');if(!b)return;
      e.stopPropagation();const d=b.dataset;
      if(d.branch!==undefined){branch=+d.branch;saveBranch(branch);if(id==='spring'||id==='brake')pick(branch);render();}
      if(d.local!==undefined)document.getElementById('accent-detail').scrollIntoView({block:'center'});
      if(d.node!==undefined){const i=+d.node;if((id==='spring'||id==='brake')&&i<2)branch=i;pick(i);render();}
    });
    figure.onkeydown=e=>{if(e.target.dataset.node!==undefined&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}};
    render();return {select(i){selected=i;if((id==='spring'||id==='brake')&&i<2)branch=i;render()},expand(){},dispose(){}};
  }
  return {layouts,mount};
})();
