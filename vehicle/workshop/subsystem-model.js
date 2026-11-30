/* All dimensions and test limits describe the virtual teaching benches. */
window.MotorDesign = (() => {
  const slot=(name,...choices)=>({name,choices});
  const modules={
    drive:{name:'动力与传动',title:'怎样兼顾满载爬坡和巡航车速？',course:window.vehicleTaskCourseNames('systems?unit=drive'),goal:'组合动力源、两挡传动和驱动轴，完成满载坡起与 80 km/h 巡航。',scene:'坡道测功台',cases:['满载坡起','直道巡航'],questions:['换低挡后，坡上的轮端牵引力够吗？','同一动力源，换高挡后能跑多快？'],slots:[slot('动力源','经济型','平衡型','高转矩型'),slot('两挡齿组','长齿比','均衡齿比','爬坡齿比'),slot('驱动轴','轻型轴','标准轴','加强轴')]},
    spring:{name:'悬架',title:'怎样让空载和满载都坐得稳？',course:window.vehicleTaskCourseNames('systems?unit=spring'),goal:'组装前后弹簧、减振器与限位块，在空载接缝和满载凸起两种路面验收。',scene:'悬架振动台',cases:['空载接缝','满载凸起'],questions:['换一只减振器，过接缝后车身多久平稳？','把行李拖向后轴，哪一端先用完行程？'],slots:[slot('前弹簧','软簧','中等刚度','硬簧'),slot('后弹簧','软簧','中等刚度','硬簧'),slot('减振器','低阻尼','中阻尼','高阻尼'),slot('限位块','长限位块','短限位块')]},
    brake:{name:'制动',title:'怎样让满载样车在湿地停稳？',course:window.vehicleTaskCourseNames('systems?unit=brake'),goal:'匹配前后制动器与分配阀，在干湿两种路面内停车并避免车轮抱死。',scene:'制动试验道',cases:['干地制动','湿地制动'],questions:['踩下踏板后，哪根车轴承受更多载荷？','路面变湿，哪一轴的轮速最先偏离车速？'],slots:[slot('前制动器','小盘','标准盘','大盘'),slot('后制动器','小盘','标准盘','大盘'),slot('前轴分配','50%','62%','68%')]},
    fuel:{name:'燃油供给',title:'油箱里还有油，为什么会断油？',course:window.vehicleTaskCourseNames('systems?unit=fuel'),goal:'布置取油口，配好油泵和管路，使 6 L 剩余燃油在上下坡和高负荷时都能送达喷油端。',scene:'透明油箱台架',cases:['低油量上坡','下坡后加负荷'],questions:['油泵开着，上坡时取油口还在液面下吗？','下坡时有油可取，为什么喷油端流量仍可能不足？'],slots:[slot('取油口位置','靠车头','居中','靠车尾'),slot('燃油泵','32 L/h','48 L/h','60 L/h'),slot('管路','紧弯','缓弯','直通')]},
    battery:{name:'动力电池与电驱',title:'电池有电，为什么还会限功率？',course:window.vehicleTaskCourseNames('systems?unit=battery'),goal:'将相同的 24 个模块接成电池包，匹配控制器和冷却方式，通过短时加速和持续爬坡。',scene:'电池接线台',cases:['短时加速','连续爬坡'],questions:['电芯数量相同，改接串并联后母线电压怎样变化？','加速能通过，持续带载时又是谁先达到上限？'],slots:[slot('24 个模块','6 串 4 并','8 串 3 并','12 串 2 并'),slot('电驱控制器','低压 100 A','宽压 140 A','宽压 190 A'),slot('冷却','自然散热','强制风冷','液冷')]},
    door:{name:'车身制造与装配',title:'零件都合格，车门为什么关不上？',course:window.vehicleTaskCourseNames('systems?unit=door'),goal:'组合定位、铰链调整和检验工位，换用未参与调整的一批样件，检查门边间隙与漏检数。',scene:'车门装配检具',cases:['首件试装','换批检验'],questions:['试关车门，哪一段门边最接近侧围？','首件调好后，换批误差会在哪个测点累积？'],slots:[slot('定位基准','外板边缘','车身定位孔','定位孔＋止挡'),slot('铰链垫片','−1 mm','0 mm','＋1 mm'),slot('检验工位','上端测点','上下两点','上中下三点')]},
    aero:{name:'车身与风阻',title:'保住后排空间，车身还能怎样减阻？',goal:'搭配车顶、车尾与护板，保留后排空间并降低巡航风阻功率。',cases:['后排空间','80 km/h 风阻'],slots:[slot('车顶高度','标准顶','低顶','高顶'),slot('车尾轮廓','直背','缓收尾','深收尾'),slot('底部护板','开放底部','平整护板')]},
    can:{name:'轮速与 CAN 通信',title:'车轮在转，仪表怎样及时显示可信的车速？',goal:'连通轮速传感器与仪表，在正常停车和发报中断时给出正确读数或提示。',cases:['加速后停车','行驶中停止发报'],slots:[slot('传感器信号线','断开','接到 ECU'),slot('CAN 双线','断开','H 对 H / L 对 L','H/L 对调'),slot('120 Ω 终接','均断开','仅 ECU 端','仅仪表端','两端接入'),slot('每转脉冲数','24','48','52','60','96'),slot('发报周期','100 ms','200 ms','500 ms'),slot('仪表超时','150 ms','350 ms','700 ms')]}
  };
  const ids=type=>['aero',type==='bev'?'battery':'fuel','drive','spring','brake','can','door'];
  const kit=id=>modules[id].slots.map(()=>0);
  const axles=[.42,.54,.69];
  function springTrace(kg,k,c,bump){
    // Sprung quarter mass, displacement relative to static equilibrium; one smooth road bump.
    const samples=[];let z=0,v=0,peak=0,acc=0;
    for(let i=0;i<=600;i++){
      const t=i*.004,T=.32,road=t<T?bump*(1-Math.cos(2*Math.PI*t/T))/2:0;
      const rv=t<T?bump*Math.PI/T*Math.sin(2*Math.PI*t/T):0;
      const a=(k*(road-z)+c*(rv-v))/kg;
      peak=Math.max(peak,road-z);acc=Math.max(acc,Math.abs(a));
      if(i%5===0)samples.push({z,road});
      v+=a*.004;z+=v*.004;
    }
    return {samples,sag:1000*kg*9.81/k,stroke:1000*(kg*9.81/k+peak),acc};
  }
  const check=(name,value,limit,pass)=>({name,value,limit,pass});
  const num=(n,k=0)=>Number(n).toFixed(k);
  function run(id,c,mode,type,opts={}){
    if(id==='aero')return window.VehicleFixtures.aeroTest(c,mode,type);
    if(id==='can')return window.VehicleFixtures.canTest(c,mode,type);
    const baseMass=({ice:1180,hev:1300,bev:1240})[type];
    const fullMass=opts.mass||baseMass+320;
    let checks,signal,diagnosis;
    if(id==='drive'){
      const electric=type==='bev',rpm=electric?7200:5300;
      const ratio=(mode?[6,6.8,8.4]:[7,10,13])[c[1]]*(electric?1.22:1);
      const torque=[100,152,185][c[0]]*(opts.derate??1);
      const wheel=Math.min(torque*ratio*.91,[820,1500,2100][c[2]]);
      const force=wheel/.3,slope=opts.slope??.22,resist=fullMass*9.81*(slope+.014)/Math.sqrt(1+slope*slope);
      const speed=rpm/ratio*.3*Math.PI*2*.06,shaft=torque*ratio*.91;
      checks=mode?[check('转速上限对应车速',num(speed)+' km/h','≥ 80 km/h',speed>=80)]:[check('牵引余量',num(force-resist)+' N','≥ 0 N',force>=resist),check('轴端转矩',num(shaft)+' N·m','≤ '+[820,1500,2100][c[2]]+' N·m',shaft<=[820,1500,2100][c[2]])];
      signal={force,resist,speed,ratio,torque};diagnosis=mode?'比较高挡总传动比和动力源转速上限。':'分别检查轮端力与轴的额定转矩。提高传动比也会提高轴上载荷。';
    }else if(id==='spring'){
      const payload=mode?fullMass-baseMass:0,rear=axles[opts.cargo??1],damp=[900,2000,3100][c[2]];
      const front=springTrace((baseMass*.54+payload*(1-rear))/2,[23500,31500,39000][c[0]],damp,mode?.048:.019);
      const back=springTrace((baseMass*.46+payload*rear)/2,[23500,31500,39000][c[1]],damp,mode?.048:.019);
      const stroke=Math.max(front.stroke,back.stroke),lim=[143,175][c[3]],acc=Math.max(front.acc,back.acc);
      checks=mode?[check('前轴单轮压缩量',num(front.stroke)+' mm','≤ '+lim+' mm',front.stroke<=lim),check('后轴单轮压缩量',num(back.stroke)+' mm','≤ '+lim+' mm',back.stroke<=lim)]:[check('车身峰值加速度',num(acc,2)+' m/s²','≤ 2.8 m/s²',acc<=2.8)];
      signal={front,back,lim,stroke,acc,rear};diagnosis=mode?'找出压缩量较大的一端，比较弹簧承载能力和限位块允许行程。':'查看过接缝时的车身曲线，再比较弹簧与阻尼搭配。';
    }else if(id==='brake'){
      const mu=mode?.55:.82,request=mode?.47:.64,share=[.50,.62,.68][c[2]],weight=fullMass*9.81;
      const frontLoad=.53+.19*request,front=Math.min(share*request,[3600,6200,8400][c[0]]/weight),rear=Math.min((1-share)*request,[2100,3700,5300][c[1]]/weight);
      const a=9.81*(Math.min(front,mu*frontLoad)+Math.min(rear,mu*(1-frontLoad)));
      const dist=(50/3.6)**2/(2*a),lockF=front>mu*frontLoad,lockR=rear>mu*(1-frontLoad);
      const limit=mode?23:18;
      checks=[check('停车距离',num(dist,1)+' m','≤ '+limit+' m',dist<=limit),check('车轮抱死',lockF?'前轮':lockR?'后轮':'无','无抱死',!lockF&&!lockR)];
      signal={dist,lockF,lockR,frontLoad,a,share};diagnosis='查看前后轮速。若轮速先归零，检查分配；若都未抱死却超线，检查制动器容量。';
    }else if(id==='fuel'){
      const pos=[.88,.50,.12][c[0]],slope=mode?-.14:.18,depth=window.FuelTankLesson.profile(slope).depth(260*pos);
      const need=mode?43:28,flow=depth<=4?0:[32,48,60][c[1]]*[.69,.92,.98][c[2]];
      checks=[check('取油口浸没余量',num(depth-4,1)+' 刻度','> 0 刻度',depth>4),check('可供流量',num(flow,1)+' L/h','≥ '+need+' L/h',flow>=need)];
      signal={pos,slope,depth,need,flow};diagnosis=depth<=4?'停在坡上查看液面与取油口的相对位置。':'取油口能取到油。比较泵额定流量、管路损失和喷油端需求。';
    }else if(id==='battery'){
      const series=[6,8,12][c[0]],parallel=24/series,V=series*24,R=.065*series/parallel;
      const power=mode?22000:28500,time=mode?600:8;
      const amps=(V-Math.sqrt(Math.max(0,V*V-4*R*power)))/(2*R),volts=V-amps*R;
      const heat=amps*amps*R,h=[22,80,150][c[2]],temp=25+heat/h*(1-Math.exp(-h*time/23000));
      const lower=[110,150,150][c[1]],upper=[210,310,320][c[1]],imax=[100,140,190][c[1]];
      checks=[check('负载母线电压',num(volts)+' V',lower+'–'+upper+' V',volts>=lower&&volts<=upper),check('需求电流',num(amps)+' A','≤ '+imax+' A',amps<=imax),check('电池温度',num(temp,1)+' °C','≤ 55 °C',temp<=55)];
      signal={series,parallel,V,volts,amps,temp,time,heat,h};diagnosis='先对照控制器电压窗口和电流上限。若只在长坡超温，再检查持续损耗和冷却。';
    }else{
      const batch=mode?[-1.6,1.15,-.8,1.8,-1.35,.6]:[.28];
      const tol=[1,.48,.23][c[0]],shim=[-1,0,1][c[1]],points=[1,2,3][c[2]];
      const rows=batch.map((offset,i)=>{const d=offset*tol;return [3.3+d+shim,3.4+d*.45+shim*.25+(mode&&i===3?.75:0),3.3-d-shim];});
      const outside=n=>n<2.5||n>4.2;
      const ng=rows.filter(row=>row.some(outside)).length,miss=rows.filter(row=>row.some(outside)&&![row[0],...(points>1?[row[2]]:[]),...(points>2?[row[1]]:[])].some(outside)).length;
      checks=[check('间隙合格样件',rows.length-ng+' / '+rows.length,(mode?'至少 5 / 6':'首件合格')+' · 2.5–4.2 mm',ng<=(mode?1:0)),check('漏检',miss+' 件','0 件',miss===0)];
      signal={rows,ng,miss,points};diagnosis='比较上、中、下测点。统一偏移可调垫片；换批后偏差方向变化时，要检查定位基准。';
    }
    const pass=checks.every(x=>x.pass);
    return {checks,signal,pass,diagnosis:pass?'本工况所有指标均在教学验收范围内。':diagnosis};
  }
  return {modules,ids,kit,run};
})();
