/* Each component names its interface, one independently controllable experiment and a course outcome. */
window.SystemKnowledge=(()=>{
  const part=(name,slot,topic,principle,question,measure,read,labels)=>({name,slot,topic,principle,question,measure,read,labels});
  const m=(label,value,unit,digits=1)=>({label,value,unit,digits});
  const P=window.FuelTankLesson.profile;
  const lessons={
    drive:[
      part('动力源',0,'转矩输入','动力源向传动输入轴施加转矩，齿组改变它到达车轮时的大小。','传动比相同时，换动力源能给齿组多少转矩？','固定低挡总传动比，比较输入端。',s=>m('输入转矩',s.a.torque,'N·m',0)),
      part('两挡齿组',1,'速比与转矩变换','齿轮啮合把转速和转矩传给下一级。增大减速比，在同一输入转速下，输出转得更慢。','在相同输入转速下，换齿组会让输出轴转多快？','固定输入 2400 rpm，选择低挡齿组。',s=>m('输出转速',2400/s.a.ratio,'rpm',0)),
      part('驱动轴',2,'轴的转矩容量','驱动轴把转矩传给轮端。轴的额定容量决定它能否承受上一级传来的转矩。','相同转矩加载到不同轴上，还有多少承载余量？','余量 = 额定转矩 − 本组合要求的轴端转矩。',s=>m('轴端余量',[820,1500,2100][s.v]-s.a.torque*s.a.ratio*.91,'N·m',0))],
    spring:[
      part('前弹簧',0,'静载与挠度','弹簧通过变形支撑前轴载荷。单轮载荷固定时，静压缩量与刚度成反比。','前轴载荷不变，换弹簧后车头能升高多少？','满载、配重居中，观察前轴静压缩量。',s=>m('前轮静压缩',s.b.front.sag,'mm')),
      part('后弹簧',1,'后轴载荷与行程','后弹簧承受后轴分得的载荷。静压缩占去的行程越多，留给过坎的空间越小。','满载时，换后弹簧能释放多少压缩行程？','保持同一满载工况，单独改变后弹簧。',s=>m('后轮静压缩',s.b.back.sag,'mm')),
      part('减振器',2,'相对运动与阻尼','减振器在相对运动时产生阻尼力，耗散振动能量。它与弹簧共同决定过坎后的回弹。','保持弹簧不变，改变阻尼后车身怎样回稳？','相同接缝输入，比较后轴车身位移曲线。',s=>m('峰值车身加速度',s.a.acc,'m/s²',2)),
      part('限位块',3,'压缩行程边界','悬架接近压缩极限时，限位块限制进一步运动。其安装长度影响自由压缩行程。','车轮经历同一个凸起，哪种限位块会更早介入？','行程余量 = 允许压缩量 − 两轴最大压缩量。',s=>m('压缩余量',s.b.lim-s.b.stroke,'mm'))],
    brake:[
      part('前制动器',0,'前轴制动力容量','前制动器在前轮产生摩擦制动转矩。制动时载荷向前转移，可用附着也随之改变。','固定踏板需求，增大前制动器容量还会缩短停车距离吗？','干地、初速 50 km/h，在同一制动力分配下比较。',s=>m('干地停车距离',s.a.dist,'m')),
      part('后制动器',1,'附着与后轮抱死','后轮减速时轴荷减小。达到附着上限以后，继续增加制动器容量也不能增加地面制动力。','后制动器变大时，停车距离和后轮抱死会一起改善吗？','固定湿地附着与分配阀，检查后轮状态。',s=>m('湿地停车距离',s.b.dist,'m')),
      part('制动力分配阀',2,'轴荷转移与制动力分配','分配阀改变同一制动请求分给前、后轴的比例。实际制动力还受制动器容量与路面附着限制。','将同一制动请求更多地分给前轴，后轴还承担多少？','教学湿地制动请求为 0.47 倍车重。',s=>m('请求分给后轴的比例',(1-s.b.share)*100,'%',0))],
    fuel:[
      part('燃油箱',null,'自由液面与油箱姿态','油箱储存汽油。车辆倾斜时，静止液面仍保持水平，油箱两端的液深会改变。','同样剩下 6 L 油，车头一侧的油深会怎样变？','改变路面姿态，读取距车尾 88% 处的液深。',s=>m('前侧液深',P([-.14,0,.18][s.v]).depth(260*.88),'刻度'),['下坡 14%','平路','上坡 18%']),
      part('取油口',0,'取油口浸没','取油口连接油箱与泵的入口。入口露出液面时，即使油泵运行，持续供油也会中断。','坡度和油量都不变，只移动取油口会怎样？','上坡 18%，比较入口高出或低于液面的距离。',s=>m('浸没余量',s.a.depth-4,'刻度')),
      part('燃油泵',1,'额定供油能力','油泵把汽油输向喷油端。入口浸没时，可供流量取决于泵的额定流量和下游管路。','换一只额定流量更大的泵，出口能多送多少油？','单件台架保持入口浸没、出口直通；教学流量按额定值的 98% 估算。',s=>m('出口可供流量',[32,48,60][s.v]*.98,'L/h')),
      part('供油管路',2,'管路损失','燃油经管路送到喷油端。管路弯曲影响流动损失，在本模型中体现为可供流量的折减。','同一只泵，改变管路走向会损失多少可供流量？','单件台架固定 48 L/h 油泵与浸没入口。',s=>m('管路出口流量',48*[.69,.92,.98][s.v],'L/h')),
      part('喷油端',null,'供油能力与用油需求','喷油端是供油路径的负载。发动机需求升高时，管路能提供的流量必须覆盖用油需求。','供油能力固定，增加发动机负荷会在何时出现缺口？','固定可供流量 44 L/h，逐级提高用油需求。',s=>m('供需余量',44-[28,43,52][s.v],'L/h',0),['低负荷','巡航负荷','高负荷'])],
    battery:[
      part('电池模块阵列',0,'串并联与母线电压','串联模块的电压相加，并联支路分担电流。总模块数固定时，改变串数也会改变并联支路数。','同样 24 个模块，重新接线后母线开路电压是多少？','每个等效模块 24 V，保持总数 24。',s=>m('开路电压',s.a.V,'V',0)),
      part('电驱控制器',1,'电压窗口与电流上限','控制器接收电池的直流输入，为电机调节供电。母线电压与需求电流均须在可用范围内。','同一组电池带相同负载，哪个控制器先触及电流上限？','短时加速工况，比较额定电流与需求电流。',s=>m('电流余量',[100,140,190][s.v]-s.a.amps,'A')),
      part('冷却组件',2,'损耗与持续散热','电池内阻产生热量。冷却组件把热量带走，短时加速和连续爬坡的温升会有差别。','同一个负载持续十分钟，冷却方式会怎样改变温升？','环境温度 25 °C，比较十分钟后的电池温度。',s=>m('长坡末温度',s.b.temp,'°C')),
      part('驱动电机',null,'功率、转速与转矩','电机把电能转为机械功。在轴功率恒定的理想单件试验中，提高转速会降低可输出的轴转矩。','固定输出功率，只提高转速，轴转矩会怎样变化？','独立恒轴功率试验，P = Tω，轴功率 20 kW。',s=>m('轴转矩',20000/(2*Math.PI*[1500,3000,4500][s.v]/60),'N·m'),['1500 rpm','3000 rpm','4500 rpm'])],
    door:[
      part('门体与侧围',null,'配合边界与间隙','门体与侧围构成一对配合边界。门关合后要沿门边测量多个位置，单点读数不能代表整条边。','同一扇门，上、中、下三处的间隙一样吗？','在首件上移动测点，保持定位与垫片不变。',s=>m('门边间隙',s.a.rows[0][s.v],'mm',2),['上端','中部','下端']),
      part('定位夹具',0,'定位基准与误差传递','夹具将样件定位到工装。基准重复性影响换件后门边相对侧围的位置。','换一批门，更换定位基准会怎样改变间隙的分散程度？','六个固定样件，比较上端间隙的最大值与最小值之差。',s=>{const z=s.b.rows.map(r=>r[0]);return m('批次极差',Math.max(...z)-Math.min(...z),'mm',2);}),
      part('铰链与垫片',1,'装配调整与尺寸链','铰链确定门的转轴位置，垫片改变门体相对侧围的装配姿态，上下端间隙会随之改变。','只换垫片，上下间隙会朝相同方向变化吗？','保持首件与定位基准不变，读取上端减下端的间隙差。',s=>m('上下间隙差',s.a.rows[0][0]-s.a.rows[0][2],'mm',2)),
      part('测量检具',2,'检测覆盖与漏检','检具只观察布置了探针的位置。增加测点会改变检出率，但不会修正零件本身的尺寸。','同一件只有中部超差的门，哪种检具能发现它？','固定样件上中下间隙 3.2 / 4.5 / 3.4 mm，允许范围 2.5–4.2 mm。',s=>m('检出的超差点',s.v===2?1:0,'处',0))]
  };
  const overview={
    drive:'动力源输出转矩，经齿组变速、变矩，由驱动轴送往车轮。',spring:'前后弹簧承载，减振器耗散振动能量，限位块限定极端压缩位置。',brake:'分配阀将制动请求分给前后制动器；轮胎附着决定可传给地面的制动力。',fuel:'燃油箱储油，取油口吸入，油泵经管路向喷油端供油。',battery:'电池阵列通过控制器给电机供电，冷却组件从电池带走热量。',door:'夹具定位门体，铰链与垫片调整装配姿态，检具测量门体与侧围的间隙。'};
  function lab(id,i,type,kit,value){
    const p=lessons[id][i],config=[...kit];if(p.slot!==null)config[p.slot]=value;
    const a=window.MotorDesign.run(id,config,0,type).signal,b=window.MotorDesign.run(id,config,1,type).signal;
    return {measurement:p.read({a,b,v:value}),a,b,config};
  }
  const carNames={ice:'燃油车',hev:'48 V 轻混车',bev:'纯电车'};
  const positions=['靠前','居中','靠后'],probeNames=['上端','中部','下端'];
  const starts={
    drive:'保持动力源与驱动轴不变，只换一组齿轮。先预测低挡牵引力会怎样变，再用同一套件跑坡起和巡航。',
    spring:'先跑一次空载接缝。保持弹簧不变，只换减振器，再跑同一工况，比较两次位移曲线。',
    brake:'保持两端制动器和 50 km/h 初速不变，只改前轴分配比例。在湿地制动时观察哪一轴的轮速先偏离车速。',
    fuel:'先保持泵和管路不变，运行低油量上坡。车头抬起时，观察取油口和液面的位置，再读浸没余量。',
    battery:'固定控制器和冷却方式，只改 24 个模块的串并联。在同一负载下，母线电压落在控制器窗口的哪个位置？',
    door:'固定定位基准和检具，只换一片铰链垫片。用同一首件比较门边上端和下端的间隙。'
  };
  // The selected seat determines which physical relationship is explained at the bench.
  const why={
    drive:['为什么换齿组会同时改变牵引力和车速？','轮端转矩 ≈ 输入转矩 × 传动比 × 效率；输出转速 = 输入转速 ÷ 传动比。','在同一动力源下查看低挡的轴端载荷与高挡的车速上限。'],
    spring:[
      ['为什么移动行李会改变压缩量？','静压缩量 = 单轮载荷 ÷ 弹簧刚度。','配重位置改变前后轴分担的载荷，过凸起时还要为动态压缩保留行程。'],
      ['为什么同一条接缝会引起不同的振动？','阻尼力的大小 = 阻尼系数 × 相对速度的大小。','保持路面输入和弹簧不变，就能用曲线对照减振器对回弹的影响。']
    ],
    brake:[
      ['为什么前后轴不一定同时抱死？','附着所允许的制动力上限 = 附着系数 × 车轴法向载荷。','制动时轴荷前移，分配阀把踏板请求分给前后轴。'],
      ['为什么要在两种路面各测一次？','停车距离 ≈ 初速² ÷（2 × 减速度）。','从同一初速制动，用停车距离和轮速分别检查制动力与附着限制。']
    ],
    fuel:[
      ['为什么坡上还剩油也可能断油？','浸没余量 = 取油口处液深 − 入口高度。','油箱随车倾斜，静止液面保持水平。观察坡度变化时入口是否仍在液面下。'],
      ['为什么泵的额定流量和出口读数不同？','入口浸没时，可供流量 = 泵额定流量 × 管路折减系数。','保持泵和入口不变，改变管路走向，比较喷油端的可供流量。']
    ],
    battery:['为什么有电还会触及功率上限？','负载电压 = 开路电压 − 电流 × 等效内阻；电池发热功率 = 电流² × 等效内阻。','串并联影响负载电压与电流。台架另用持续发热和散热量计算长坡温升。'],
    door:[
      ['为什么调好首件还要换批试装？','批次极差 = 同一测点最大间隙 − 最小间隙。','垫片改变上下间隙，定位基准决定换件时有多少制造偏差传到门边。'],
      ['为什么增加测点可能只改变漏检数？','漏检件数 = 实际超差、且所有已测位置均合格的件数。','检具只读取被覆盖的位置，同一扇门的物理间隙保持不变。']
    ]
  };
  function relationship(id,slot){
    if(id==='spring')return why.spring[slot===2?1:0];
    if(id==='brake')return why.brake[slot===2?0:1];
    if(id==='fuel')return why.fuel[slot===0?0:1];
    if(id==='door')return why.door[slot===2?1:0];
    return why[id];
  }
  function capture(id,kit,mode,out){
    const row={mode,checks:out.checks,pass:out.pass};
    if(id==='drive')row.ratio=out.signal.ratio;
    if(id==='spring'&&!mode)row.displacement=out.signal.back.samples.map(point=>Number((point.z*1000).toFixed(2)));
    if(id==='spring'&&mode)row.compression=[out.signal.front.stroke,out.signal.back.stroke];
    if(id==='door'){
      row.gaps=out.signal.rows.map(gaps=>gaps.map(mm=>Number(mm.toFixed(4))));
      const outside=v=>v<2.5||v>4.2;
      const measured=[[0],[0,2],[0,1,2]][kit[2]];
      row.missed=out.signal.rows.flatMap((gaps,i)=>gaps.some(outside)&&!measured.some(j=>outside(gaps[j]))?[i]:[]);
    }
    return row;
  }
  function compare(records,attempt,row){
    const def=window.MotorDesign.modules[attempt.id];
    const previous=records.slice(0,records.indexOf(attempt)).reverse();
    for(const prior of previous){
      if(prior.type!==attempt.type||prior.id!==attempt.id||prior.kit.length!==attempt.kit.length)continue;
      const before=prior.cases.find(c=>c.mode===row.mode);
      if(!before||!row.checks.every(c=>before.checks.some(p=>p.name===c.name)))continue;
      const changes=[];
      def.slots.forEach((s,i)=>{
        if(prior.kit[i]!==attempt.kit[i])changes.push(s.name+'由「'+s.choices[prior.kit[i]]+'」改为「'+s.choices[attempt.kit[i]]+'」');
      });
      if(attempt.id==='spring'&&row.mode&&prior.cargo!==attempt.cargo)changes.push('配重由'+positions[prior.cargo]+'移到'+positions[attempt.cargo]);
      if(changes.length===1)return {before,sequence:prior.sequence,change:changes[0]};
    }
    return null;
  }
  function analysis(records,attempt,shown){
    const id=attempt.id,def=window.MotorDesign.modules[id];
    let row=shown.find(r=>!r.pass)||shown[0];
    if(id==='brake')row=shown.find(r=>!r.checks[1].pass)||row;
    if(id==='door')row=shown.find(r=>r.missed?.length)||row;
    const checks=row.checks;
    let i=Math.max(0,checks.findIndex(c=>!c.pass)),question='';
    if(row.pass){
      question={
        drive:'保留这套齿组。低挡牵引余量和高挡车速上限分别回答了哪个问题？',
        spring:'保留这套弹簧。你会用哪一项读数说明乘坐振动，哪一项说明还剩压缩行程？',
        brake:'保持初速和制动器不变，换一种路面。停车距离和抱死状态会一起改变吗？',
        fuel:'保持这套取油口、泵和管路，换一种坡向与负荷。哪一项读数最接近限值？',
        battery:'保留接线和控制器。你会用哪个读数判断短时加速，用哪个读数判断长坡持续带载？',
        door:'查看同一设置下的合格件数与漏检数。哪个读数说明装配质量，哪个说明检具覆盖？'
      }[id];
    }else if(id==='drive'){
      if(row.mode)question='这次高挡总传动比为 '+row.ratio.toFixed(1)+'。保持动力源与轴不变，换一个齿组，车速上限往哪边变？';
      else if(!checks[1].pass){i=1;question='保持动力源和齿组，只换驱动轴，比较轴的额定上限和同一轴端转矩。';}
      else question='保持动力源和轴不变，只改齿组。坡起牵引余量与轴端载荷分别怎样变？';
    }else if(id==='spring'){
      if(row.mode){
        i=row.compression[1]>row.compression[0]?1:0;
        const excess=row.compression[i]-parseFloat(checks[i].limit.replace('≤',''));
        question='该端超出允许行程约 '+excess.toFixed(1)+' mm。保持弹簧和阻尼不变，只移动行李，哪端压缩量变化最大？';
      }else question='保持两端弹簧和路面不变，只换减振器。比较两次曲线与车身峰值加速度。';
    }else if(id==='brake'){
      if(!checks[1].pass){i=1;question='保持两端制动器不变，只改前轴分配比例。复测时哪一轴的轮速先偏离车速？';}
      else{const excess=parseFloat(checks[0].value)-parseFloat(checks[0].limit.replace('≤',''));
        question='两轴均未抱死，停车点越过限线约 '+excess.toFixed(1)+' m。固定前后分配，只换一端制动器再测。';}
    }else if(id==='fuel'){
      question=!checks[0].pass?'先固定泵和管路，只移动取油口。它重新浸没时，喷油端的流量怎样变？':'取油口浸没余量为 '+checks[0].value+'。保持取油口与油泵不动，只换管路能让出口流量改变多少？';
    }else if(id==='battery'){
      if(!row.mode&&!checks[1].pass)i=1;
      question=['保持控制器和冷却不变，只改串并联。负载电压与控制器窗口的关系会怎样变？','保持控制器和冷却不变，只改串并联。比较相同功率下的电压和需求电流。','保持接线和控制器不变，只换冷却方式，再比较同一负载结束时的温度。'][i];
    }else if(id==='door'){
      if(row.missed?.length){
        i=1;const n=row.missed[0];
        question='样件 '+(n+1)+' 的上、中、下间隙分别为 '+row.gaps[n].map(v=>v.toFixed(2)).join(' / ')+' mm，当前检具为「'+def.slots[2].choices[attempt.kit[2]]+'」。哪个越界位置没有量到？';
      }else question=row.mode?'保持垫片与检具不变，只换定位基准。复测同一批 6 件，合格件数怎样变？':'保持定位和检具不变，更换垫片。比较同一首件的上端与下端间隙。';
    }
    const metric=checks[i],comparable=compare(records,attempt,row);
    let text=carNames[attempt.type]+' · '+def.cases[row.mode]+'，本次'+metric.name+'为 '+metric.value+'，验收条件为 '+metric.limit+'。';
    if(comparable){const was=comparable.before.checks.find(c=>c.name===metric.name);text+='对照第 '+comparable.sequence+' 次同工况，只将'+comparable.change+'，该项由 '+was.value+' 变为 '+metric.value+'。';}
    return text+question;
  }
  return {lessons,overview,lab,carNames,probeNames,positions,starts,relationship,capture,compare,analysis};
})();
