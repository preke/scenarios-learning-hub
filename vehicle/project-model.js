(() => {
  'use strict';

  // All specifications, process capabilities and virtual test records belong to the teaching prototype.
  const steps = [
    {id:'requirements', title:'定义整车指标', question:'这辆车要载多少、走多远、爬多陡的坡？', output:'整车指标表'},
    {id:'architecture', title:'确定整车架构', question:'选定动力形式后，能量和转矩怎样到达车轮？', output:'整车架构与接口图'},
    {id:'systems', title:'设计关键系统', question:'车架、储能和传动比怎样一起满足整车指标？', output:'配置清单与性能预测'},
    {id:'manufacture', title:'试制与检验零件', question:'动力总成安装板怎样取得，又凭什么可以入库？', output:'制造工艺与首件检验单'},
    {id:'assembly', title:'装配与调试样车', question:'零件齐套后，能装到位，也能交换正确信号吗？', output:'样车装配与联调记录'},
    {id:'acceptance', title:'试验与验收整车', question:'这辆造出来的样车，达到了最初写下的三项指标吗？', output:'整车试验与验收报告'}
  ];
  const profiles = {
    commute:{name:'日常通勤', detail:'两人及随身物品，日常补能方便。', payload:'150', range:'60', grade:'8'},
    delivery:{name:'载物配送', detail:'载荷较大，一次补能覆盖较长的配送班次。', payload:'330', range:'120', grade:'12'},
    field:{name:'坡地巡检', detail:'随车携带工具，经常遇到较陡的坡道。', payload:'180', range:'90', grade:'20'}
  };
  const cars = {
    bev:{name:'纯电', detail:'电池供能，电机经减速机构驱动车轮。', drive:'逆变器＋驱动电机', energy:'动力电池', gear:'减速机构',
      path:'动力电池 → 逆变器 → 电机 → 减速机构 → 车轮', signal:'踏板请求 → 整车控制器 → 逆变器',
      mass:180, torque:94, capacity:[16,26], energyMass:[130,190], unit:'kWh', consumption:15.8, spacing:160, scale:11, benchTorque:90},
    ice:{name:'燃油', detail:'发动机输出转矩，经变速器和主减速器驱动车轮。', drive:'发动机', energy:'燃油箱', gear:'变速器与主减速器',
      path:'油箱供油 → 发动机 → 变速器 → 主减速器 → 车轮', signal:'踏板请求 → 发动机控制器 → 发动机执行机构',
      mass:210, torque:92, capacity:[8,14], energyMass:[20,27], unit:'L', consumption:7.7, spacing:180, scale:8, benchTorque:88},
    hev:{name:'48 V P0 轻混', detail:'1.5 L 水平对置发动机驱动前轮，启动发电机通过皮带与曲轴交换功率。', drive:'发动机＋皮带式启动发电机', energy:'油箱＋0.50 kWh 电池', gear:'六速 iMT 变速器',
      path:'油箱 → 发动机曲轴 ← 皮带式启动发电机 ← 48 V 电池。曲轴 → 六速变速器 → 前轮', signal:'踏板请求 → 混动控制器 → 发动机与电机转矩分配',
      mass:235, torque:104, capacity:[6,10], energyMass:[54,61], unit:'L', consumption:5.5, spacing:200, scale:13, benchTorque:99}
  };
  const frames = {
    light:{name:'轻型车架',mass:150,rating:1010},
    heavy:{name:'加强车架',mass:220,rating:1340}
  };
  const defaults = {
    requirements:{profile:'commute',payload:'150',range:'60',grade:'8'},
    architecture:{car:'bev',path:''},
    systems:{frame:'light',ratio:'7',energy:'standard'},
    manufacture:{supply:'make',spec:'',inspection:''},
    assembly:{order:'',signal:''}, acceptance:{}
  };
  const goalOptions = {payload:['150','180','240','330'],range:['60','90','120'],grade:['8','12','20']};
  const goalNames = {payload:'有效载荷',range:'单次补能行程',grade:'满载爬坡度'};
  const goalUnits = {payload:'kg',range:'km',grade:'%'};
  const actionLabels = {requirements:'保存整车指标',architecture:'核对并保存架构',systems:'冻结配置与预测',
    manufacture:'运行首件检验',assembly:'模拟装配与接口联调',acceptance:'运行整车验收试验'};

  const pair = (label,value) => ({label,value});
  const opt = (value,label,detail='') => ({value,label,detail});
  const input = (draft,key,label,options) => ({key,label,options,value:draft[key]});
  const rounded = (v,precision=0) => Number(v.toFixed(precision));
  const fixed = (v,unit) => String(v)+' '+unit;
  const goal = (d,k) => fixed(d[k],goalUnits[k]);
  const idOf = (book) => '教学样车 01 · 第 '+book.revision+' 版';
  const good = (book,id) => book.attempts[id]?.ok === true;
  const firstMissing = (book) => steps.find(s=>!good(book,s.id));
  function bookFor(state) {
    if (!state.projectBuild || state.projectBuild.schema!==1) {
      state.projectBuild={schema:1, drafts:Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,{...v}])),
        attempts:{}, history:[], revision:0};
    }
    return state.projectBuild;
  }
  function permitted(book,id) {
    const index=steps.findIndex(s=>s.id===id);
    return index>=0 && steps.slice(0,index).every(s=>good(book,s.id));
  }
  function design(book) {
    const req=book.drafts.requirements, sys=book.drafts.systems;
    const car=cars[book.drafts.architecture.car], frame=frames[sys.frame];
    const size=sys.energy==='extended'?1:0, ratio=Number(sys.ratio);
    const energy=car.capacity[size], storeMass=car.energyMass[size];
    const curb=350+frame.mass+car.mass+storeMass, testMass=curb+Number(req.payload);
    // Low-speed, steady ascent. The small-angle approximation reports rise/run as percent grade.
    const climb=(torque,efficiency,mass,rolling)=>100*(torque*ratio*efficiency/(0.31*mass*9.81)-rolling);
    const consumption=car.consumption*(1+(testMass-900)*0.00038+(ratio>7?0.06:0));
    const capacity=frame.rating-curb;
    return {car,frame,size,ratio,energy,storeMass,curb,testMass,consumption,
      predicted:{payload:capacity,range:rounded(energy/consumption*100,1),grade:rounded(climb(car.torque,.87,testMass,.018),1)},
      testRecords:{
        // The synthetic test vehicle includes harness/fastener mass omitted from the design model.
        curb:curb+car.scale, consumption:rounded(consumption*1.045,2), torque:car.benchTorque
      },
      observed:{
        payload:capacity-car.scale,
        range:rounded(energy/rounded(consumption*1.045,2)*100,1),
        grade:rounded(climb(car.benchTorque,.85,testMass+car.scale,.022),1)
      }};
  }
  function configuration(book,p) {
    const architecture=book.drafts.architecture.car;
    const spacing=p.car.spacing+(p.frame===frames.heavy?10:0);
    return {spacing,
      series:(architecture==='bev'?'电驱':architecture==='ice'?'机驱':'双动力')+'安装板 '+spacing,
      pulses:architecture==='hev'?48:architecture==='bev'?32:24};
  }
  function billOfMaterials(p,c) {
    return [
      {part:p.frame.name,quantity:'1 件'}, {part:p.car.drive,quantity:'1 套'},
      {part:p.car.energy+'（'+p.energy+' '+p.car.unit+' 可用）',quantity:'1 套'},
      {part:p.car.gear+'（'+p.ratio+'∶1）',quantity:'1 套'},
      {part:'车身、轮端、转向、制动与低压电控',quantity:'1 套'},
      {part:c.series,quantity:'1 件',spacing:c.spacing,tolerance:.4}
    ];
  }
  const formatBom = bom=>bom.map(item=>item.part+' × '+item.quantity).join('；');
  function issuedPlate(book,c) {
    return book.attempts.systems?.bom?.find(item=>item.spacing) || {part:c.series,spacing:c.spacing,tolerance:.4};
  }
  function choices(book,id) {
    const d=book.drafts[id], p=design(book), c=configuration(book,p);
    if (id==='requirements') return [
      input(d,'profile','车辆用途',Object.entries(profiles).map(([k,v])=>opt(k,v.name,v.detail))),
      ...Object.keys(goalNames).map(k=>input(d,k,goalNames[k]+'下限',goalOptions[k].map(v=>opt(v,fixed(v,goalUnits[k])))))];
    if (id==='architecture') return [
      input(d,'car','整车动力构型',Object.entries(cars).map(([k,v])=>opt(k,v.name,v.detail))),
      input(d,'path','为这辆车选择动力路径',Object.entries(cars).map(([k,v])=>opt(k,v.path)))];
    if (id==='systems') return [
      input(d,'frame','车架总成',Object.entries(frames).map(([k,f])=>opt(k,f.name,'质量 '+f.mass+' kg，教学许用总质量 '+f.rating+' kg'))),
      input(d,'ratio','爬坡工况的总传动比',[opt('7','7∶1','固定输入转速时轮速较高。'),opt('10.5','10.5∶1','固定输入转矩时轮端转矩较大，给定循环的能耗也略高。')]),
      input(d,'energy','可用储能',p.car.capacity.map((n,i)=>opt(i?'extended':'standard',fixed(n,p.car.unit),
        '储能模块质量 '+p.car.energyMass[i]+' kg'+(book.drafts.architecture.car==='hev'?'，维持电池荷电状态，以燃油计行程。':'。'))))];
    if (id==='manufacture') {
      const make=d.supply==='make';
      return [
        input(d,'supply','安装板来源',[opt('make','按图自制','从下料件取得首件，做定位孔加工和首件检验。'),opt('buy','按目录采购','从标准板系列选择型号，做接口复核和来料检验。')]),
        input(d,'spec',make?'定位孔加工依据':'供应商零件系列',make?[
          opt('matched','采用图纸装配基准','与总成接口使用相同定位基准。'),opt('offset','两孔分别从相对毛坯边缘定位','孔距受毛坯宽度影响，本批毛坯的宽度有偏差。')
        ]:[opt('matched','中心距 '+c.spacing+' mm 的系列','供应商的标称接口尺寸与本车图纸一致。'),opt('offset','中心距 '+(c.spacing+5)+' mm 的系列','板外形相同，接口系列相邻。')]),
        input(d,'inspection','放行依据',[opt('holes','检测两定位孔中心距'),opt('outline','只检测板的外轮廓')])];
    }
    if (id==='assembly') return [
      input(d,'order','虚拟装配顺序',[
        opt('accessible','车架定位 → 安装动力模块 → 接入线束 → 合上检修盖','检修盖位于动力模块的装配路径上。'),
        opt('blocked','车架定位 → 合上检修盖 → 安装动力模块 → 接入线束','使用相同零件，改变合盖的时机。')]),
      input(d,'signal','轮速接口的控制器标定',[
        opt('matched',c.pulses+' 脉冲/转'),opt('mismatch',(c.pulses*2)+' 脉冲/转')])];
    return [];
  }
  function forecastRows(book,p,measured) {
    const req=book.drafts.requirements;
    const advice={payload:'回到关键系统，对照许用总质量和整备质量，调整车架或储能模块。',
      range:'回到关键系统，比较可用能源与循环消耗，可增加储能或调整传动比。',
      grade:'回到关键系统，比较满载质量与轮端转矩，尝试更大的总传动比。'};
    return Object.keys(goalNames).map(k=>{
      const actual=p.observed[k], estimate=p.predicted[k], unit=goalUnits[k];
      const delta=rounded(actual-estimate,1), gap=rounded(actual-Number(req[k]),1);
      return {label:goalNames[k],target:'≥ '+goal(req,k),prediction:fixed(estimate,unit),
        observation:measured?fixed(actual,unit):'待试验',pass:measured?gap>=0:null,
        residual:measured?(delta>0?'+':'')+delta+(k==='grade'?' 个百分点':' '+unit):'',
        rework:measured && gap<0?advice[k]:''};
    });
  }
  function renderPanel(book,id) {
    const step=steps.find(s=>s.id===id);
    if (!step) return null;
    const d=book.drafts[id], req=book.drafts.requirements, p=design(book), c=configuration(book,p);
    const result=book.attempts[id], prior=firstMissing(book), plate=issuedPlate(book,c);
    const enabled=permitted(book,id);
    let lead='', facts=[], checks=[];
    if (id==='requirements') {
      lead='从车辆的使用工况出发。选一个用途，可再修改三项指标。后面的配置、试验载荷和验收门槛都从这张表读取。';
      facts=[pair('试验口径','载荷包含乘员与货物；行程按一次补能；坡度指升高量与水平距离之比。'),pair('后续使用','按目标载荷计算整车性能，用相同三项门槛验收样车。')];
    } else if (id==='architecture') {
      lead='先选动力构型，再把能源、动力总成与车轮连接起来。底盘、转向、制动和车身仍是整车共同的组成。';
      facts=[pair('输入指标',profiles[req.profile].name+' · '+goal(req,'payload')+' · '+goal(req,'range')+' · '+goal(req,'grade')),
        pair('控制接口',p.car.signal),pair('下游接口','转矩交给传动总成，动力模块通过安装板与车架定位。')];
    } else if (id==='systems') {
      lead='比较不同配置在同一组需求下的预测。储能更多会增加质量；较大的总传动比提升爬坡能力，也改变循环能耗。可以冻结候选方案，再让样车试验检验判断。';
      facts=[pair('整车物料清单（BOM）',formatBom(billOfMaterials(p,c))),
        pair('质量预算',p.curb+' kg = 基础总成 350 + 车架 '+p.frame.mass+' + 动力 '+p.car.mass+' + 储能 '+p.storeMass+' kg；按 '+p.testMass+' kg 试验载荷总质量计算。'),
        pair('行程预测',p.energy+' '+p.car.unit+' ÷ 每百公里 '+p.consumption.toFixed(2)+' '+p.car.unit+' × 100。'),
        pair('爬坡预测','低速稳态、附着充足；输入 '+p.car.torque+' N·m，总传动比 '+p.ratio+'，效率 0.87，轮胎半径 0.31 m。坡度约为轮端牵引力 ÷ 车重 − 滚阻系数 0.018。'),
        pair('安装接口',c.series+'，两孔中心距 '+c.spacing+' ± 0.40 mm。')];
      checks=forecastRows(book,p,false);
    } else if (id==='manufacture') {
      lead='从本车冻结的图样读取孔距与公差。试调安装板的定位孔中心距，比较首件模拟测量值与图样，再决定怎样修正。其余总成按物料清单配套。';
      facts=[pair('来自冻结清单',plate.part+' × 1 件，图样规定两定位孔中心距 '+plate.spacing+' ± '+plate.tolerance.toFixed(2)+' mm。'),
        pair('合格范围',(plate.spacing-plate.tolerance).toFixed(2)+' 至 '+(plate.spacing+plate.tolerance).toFixed(2)+' mm'),
        pair('装配交接','首件或来料经孔距检验合格后，安装板随检验记录进入总装。')];
      checks=result?.checks || [];
    } else if (id==='assembly') {
      lead='把工序块排成自己的装配顺序，再给控制器输入每转脉冲数。转动模拟轮端，比较实际模拟圈数、编码器脉冲和控制器回读。';
      const inspection=book.attempts.manufacture;
      facts=[pair('装配输入',good(book,'manufacture')?(inspection.part || plate.part)+' · '+inspection.summary:'等待安装板检验合格'),
        pair('配套总成',good(book,'systems')?formatBom((book.attempts.systems.bom || billOfMaterials(p,c)).filter(row=>!row.spacing)):'等待冻结配套物料清单'),
        pair('装配约束','检修盖闭合后会遮住动力模块的安装开口。'),pair('轮速接口',p.car.name+'轮端编码器每转输出 '+c.pulses+' 个脉冲，控制器负责换算圈数。')];
      checks=result?.checks || [];
    } else {
      lead='用装配记录绑定样车与冻结的模型。先读三项预测，再运行模拟称重、行驶循环和满载坡道试验；对照指标决定验收或返修。';
      facts=[pair('对应样车',good(book,'assembly')?idOf(book)+' · '+p.car.name+' · '+p.frame.name:'等待装配联调完成'),
        pair('试验条件',goal(req,'payload')+' 有效载荷；固定教学行驶循环与低速稳态坡道。混动车行程按起止荷电状态相同计算。')];
      if (result) facts.push(pair('虚拟样车记录','称重 '+p.testRecords.curb+' kg，循环消耗 '+p.testRecords.consumption+' '+p.car.unit+'/100 km，坡道动力端 '+p.testRecords.torque+' N·m。'),
        pair('记录来源','离线教学仿真。称重包含设计中省略的装配附件；循环消耗、坡道转矩及传动损失采用另一组试验参数。'));
      checks=forecastRows(book,p,Boolean(result));
      if (!good(book,'systems')) checks=checks.map(row=>({...row,prediction:'待冻结'}));
    }
    const inputs=choices(book,id);
    return {lead,inputs,facts,checks,artifact:result?.ok?result.artifact:[],
      action:{label:actionLabels[id],enabled:enabled && inputs.every(field=>field.options.some(o=>o.value===field.value))},
      feedback:result?{ok:result.ok,text:result.text}:null, locked:!enabled,
      prerequisite:!enabled?prior?.id:null,prerequisiteLabel:!enabled?prior?.title:null};
  }
  function choose(state,id,key,value) {
    const book=bookFor(state);
    if (!permitted(book,id)) return false;
    const field=choices(book,id).find(i=>i.key===key);
    if (!field || !field.options.some(o=>o.value===value) || field.value===value) return false;
    if (book.revision>0 && good(book,id)) book.revision++;
    const d=book.drafts[id];
    d[key]=value;
    if (id==='requirements' && key==='profile') {
      for (const kind of Object.keys(goalNames)) d[kind]=profiles[value][kind];
    }
    if (id==='architecture' && key==='car') d.path='';
    if (id==='manufacture' && key==='supply') d.spec='';
    const index=steps.findIndex(s=>s.id===id);
    for (const s of steps.slice(index)) delete book.attempts[s.id];
    return true;
  }
  function checked(label,target,observation,pass) {
    return {label,target,prediction:'',observation,pass,residual:'',rework:''};
  }
  function run(state,id) {
    const book=bookFor(state);
    if (!permitted(book,id) || !renderPanel(book,id).action.enabled) return false;
    const d=book.drafts[id], p=design(book), c=configuration(book,p);
    let ok=true, text='', summary='', artifact=[], checks=[], production={};
    if (id==='requirements') {
      summary=Object.keys(goalNames).map(k=>goal(d,k)).join(' · ');
      artifact=Object.keys(goalNames).map(k=>pair(goalNames[k]+'下限',goal(d,k)));
      text='已保存'+profiles[d.profile].name+'的三项指标。本车各系统将在这些条件下设计。';
    } else if (id==='architecture') {
      ok=d.car===d.path;
      if (!ok) text='当前路径与'+p.car.name+'构型不相符。检查储能件、可输出机械转矩的动力源，以及两条支路是否需要汇合。';
      else {
        if (!book.revision) book.revision=1;
        summary=p.car.name+' · '+p.car.drive;
        artifact=[pair('动力路径',p.car.path),pair('控制路径',p.car.signal)];
        text='架构已保存。动力总成、储能形式和接口尺寸随车型带入设计。';
      }
    } else if (id==='systems') {
      summary=p.frame.name+' · '+p.ratio+'∶1 · '+fixed(p.energy,p.car.unit);
      const rows=forecastRows(book,p,false);
      production={bom:billOfMaterials(p,c)};
      artifact=[pair('冻结配置',summary),pair('冻结物料清单',formatBom(production.bom)),pair('冻结预测',rows.map(r=>r.label+' '+r.prediction).join('，')),pair('安装板图样',c.series+' · '+c.spacing+' ± 0.40 mm')];
      const missed=Object.keys(goalNames).filter(k=>p.predicted[k]<Number(book.drafts.requirements[k]));
      text=missed.length?'方案已冻结。模型预测有 '+missed.length+' 项低于目标，可修改配置或试制后对照虚拟样车。':'方案已冻结。将接口尺寸交给试制，把预测留到整车试验时核对。';
    } else if (id==='manufacture') {
      const make=d.supply==='make', isMatch=d.spec==='matched', holes=d.inspection==='holes';
      const plate=issuedPlate(book,c);
      const delta=make?(isMatch?0.18:0.92):(isMatch?-0.25:4.75);
      const read=(plate.spacing+delta).toFixed(2)+' mm';
      ok=holes && Math.abs(delta)<=plate.tolerance;
      checks=[checked('定位孔中心距',c.spacing+' ± 0.40 mm',holes?read:'只检查外轮廓，中心距无记录',ok)];
      if (ok) {
        production={part:plate.part,inspectionReading:read};
        summary=read+' · 检验合格'; artifact=[pair('零件',plate.part),pair('来源',make?'按装配基准自制':'按接口系列采购'),pair('检验单','模拟首件 '+read+'，可入库。')];
        text='安装板首件合格。这次检验的尺寸和零件型号已交给装配。';
      } else text=holes?'模拟检验得到 '+read+'，超出图样公差。'+(make?'调整定位孔的加工基准，再次试制。':'检查采购的中心距系列，再次来料检验。'):'这张检验单缺少两定位孔的中心距，无法确认安装板和动力模块匹配。补做接口尺寸检验。';
    } else if (id==='assembly') {
      const accessible=d.order==='accessible', signal=d.signal==='matched';
      checks=[checked('装配可达性','安装时开口可达',accessible?'动力模块就位':'检修盖遮挡模块',accessible),
        checked('轮速接口回读','转一圈显示 1.00 圈',!accessible?'待模块就位后测量':signal?'1.00 圈':'0.50 圈',accessible?signal:null)];
      ok=accessible && signal;
      if (ok) {
        summary='模块就位 · 一圈回读 1.00 圈';artifact=[pair('样车',idOf(book)),pair('装配记录',c.series+' · 模块就位'),pair('联调记录',c.pulses+' 脉冲 / 转，回读 1.00 圈')];
        text='虚拟样车装配与接口联调完成，已与本版数字模型配对。';
      } else text=!accessible?'模块在合盖后无法就位。先恢复可达的安装顺序，再联调轮速接口。':'轮端转一圈，控制器只读到 0.50 圈。让控制器的每转脉冲数与轮端编码器一致，再运行联调。';
    } else {
      checks=forecastRows(book,p,true);
      const failed=checks.filter(row=>!row.pass);ok=!failed.length;
      summary=ok?'三项教学指标通过':failed.map(row=>row.label).join('、')+'未达到指标';
      artifact=[pair('试验对象',idOf(book)),pair('验收结论',summary),...checks.map(r=>pair(r.label,r.observation+'（目标 '+r.target+'）'))];
      text=ok?'三项模拟试验通过，已保存对应样车的验收记录。可以扩展新功能，也可以改动设计再验证。':'试验未通过：'+summary+'。'+failed[0].rework;
      if (!book.history.some(row=>row.revision===book.revision && row.summary===summary)) {
        book.history.push({prototypeId:idOf(book),revision:book.revision,summary,ok,checks:checks.map(row=>({...row}))});
        if (book.history.length>8) book.history.shift();
      }
    }
    book.attempts[id]={ok,text,summary,artifact,checks,...production};
    return ok;
  }
  function view(state) {
    const book=bookFor(state), current=firstMissing(book)?.id || 'acceptance';
    const p=design(book);
    return {current,profile:profiles[book.drafts.requirements.profile].name,car:book.drafts.architecture.car,
      powertrain:good(book,'architecture')?book.drafts.architecture.car:null,
      prototypeId:good(book,'architecture')?idOf(book):'待定型样车',revision:book.revision,
      steps:steps.map(s=>({...s,status:good(book,s.id)?'done':book.attempts[s.id]?'rework':permitted(book,s.id)?'ready':'locked',
        summary:book.attempts[s.id]?.summary || ''})),
      outcomes:good(book,'systems')?forecastRows(book,p,Boolean(book.attempts.acceptance)):[],
      records:steps.filter(s=>good(book,s.id)).map(s=>({step:s.id,title:s.output,summary:book.attempts[s.id].summary,items:book.attempts[s.id].artifact})),
      history:book.history.map(row=>({...row}))};
  }
  function processContext(state,id) {
    const book=bookFor(state);
    const c=configuration(book,design(book)), plate=issuedPlate(book,c);
    return {permitted:permitted(book,id),nominal:plate.spacing,tolerance:plate.tolerance,
      part:plate.part,pulses:c.pulses,prototype:idOf(book),
      key:JSON.stringify([book.drafts.architecture.car,book.drafts.systems,plate.part,
        id==='assembly'?book.attempts.manufacture?.inspectionReading:null])};
  }
  function recordProcess(state,id,record) {
    const book=bookFor(state);
    if (!['manufacture','assembly'].includes(id) || !permitted(book,id)) return null;
    const prior=book.attempts[id];
    if (prior?.processKey===record.processKey) return prior;
    if (prior?.ok) {
      book.revision++;
      for (const later of steps.slice(steps.findIndex(s=>s.id===id)+1)) delete book.attempts[later.id];
    }
    const attempt={...record, prototype:idOf(book)};
    if (id==='assembly' && attempt.ok) attempt.artifact=[pair('样车',attempt.prototype),...attempt.artifact];
    book.attempts[id]=attempt;
    if (!book.processTrials) book.processTrials={};
    const trials=book.processTrials[id] || [];
    const number=(trials[trials.length-1]?.number || 0)+1;
    book.processTrials[id]=[...trials.slice(-7),{number,prototype:attempt.prototype,ok:attempt.ok,summary:attempt.summary,
      reading:attempt.inspectionReading || attempt.signalReading || '',setup:attempt.setup}];
    return attempt;
  }
  // Preview a proposed digital assembly without changing the issued configuration or releasing trial records.
  function builderPreview(state,proposal) {
    const book=bookFor(state), drafts=book.drafts;
    const candidate={...book,drafts:{...drafts,architecture:{...drafts.architecture,car:proposal.type},
      systems:{frame:proposal.frame,ratio:proposal.ratio,energy:proposal.energy}}};
    const p=design(candidate), c=configuration(candidate,p);
    return {car:p.car.name,drive:p.car.drive,store:p.car.energy,gear:p.car.gear,frame:p.frame.name,
      curb:p.curb,predicted:p.predicted,capacity:fixed(p.energy,p.car.unit),spacing:c.spacing,pulses:c.pulses,
      bench:{torqueLimit:p.car.torque,wheelRadius:0.31,efficiency:0.87,rolling:0.018},
      // The base allowance of 350 kg in the engineering model is distributed among four teaching assemblies.
      mass:{body:160,wheels:135,transmission:40,control:15,drive:p.car.mass,frame:p.frame.mass,energy:p.storeMass},
      options:{type:choices(candidate,'architecture')[0],...Object.fromEntries(choices(candidate,'systems').map(i=>[i.key,i]))}};
  }
  window.VehicleProjectModel={steps,view,panel:(state,id)=>renderPanel(bookFor(state),id),choose,run,builderPreview,processContext,recordProcess};
})();
