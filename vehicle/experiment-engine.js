(() => {
  'use strict';

  const limit = 24;
  const maxRuns = 8;
  const field = (key,label,unit,min,max,step,initial) => ({key,label,unit,min,max,step,initial});
  const catalog = [
    {id:'load',name:'加配重',group:'条件',part:'frame',course:'vehicle-design',use:'vehicle-mass-budget',
      detail:'设置本段试验的总载荷。重复放入可比较空载和满载。',fields:[field('mass','试验载荷','kg',0,500,10,150)]},
    {id:'slope',name:'设坡度',group:'条件',part:'wheels',course:'turning',use:'vehicle-gradeability',
      detail:'设置后续路段的坡度。0% 为平路，10% 表示水平前进 100 m 时上升 10 m。',fields:[field('grade','道路坡度','%',0,30,1,8)]},
    {id:'power',name:'接通动力',group:'驱动',part:'control',course:'sensing',use:'pedal-feedback',
      detail:'启用动力并设置输入轴的可用转矩上限。再次放入可以调整下一段的驱动能力。',fields:[field('percent','可用转矩','%',0,100,5,85)]},
    {id:'drive',name:'运行路段',group:'驱动',part:'transmission',course:'gearing',use:'compare-drive-ratios',
      detail:'在指定输入转速下运行一段时间。轮端牵引足够时保持稳态，并累计行程和轮端机械功。',fields:[
        field('rpm','输入转速','rpm',300,3000,100,1200),field('seconds','持续时间','s',5,180,5,30)]},
    {id:'calibrate',name:'标定轮速计',group:'测量',part:'control',course:'sensing',use:'wheel-speed-calibration',
      detail:'设置仪表换算车速时使用的每转脉冲数。可以对同一个路段先后用两种标定读数。',fields:[field('pulses','仪表标定','脉冲/转',8,96,1,32)]},
    {id:'read',name:'读取轮速',group:'测量',part:'control',course:'metrology',use:'prototype-test',
      detail:'取最近一次成功路段的原始轮速脉冲，用当前标定换算车速，与轮端参考车速对照。',fields:[]}
  ];
  const blocks = new Map(catalog.map(block=>[block.id,block]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const rounded = (n,digits=1) => Number(n.toFixed(digits));
  const reading = (key,label,value,unit,digits) => ({key,label,value:rounded(value,digits),unit});
  const assumptions = '各路段按稳态匀速计算，坡度按升高量与水平距离之比计算。使用当前构型的输入转矩上限、0.31 m 轮胎半径、0.87 传动效率和 0.018 滚阻系数；忽略加速、风阻与轮胎打滑。机械功按轮端牵引力与行程计算。';

  function newBlock(book,id) {
    const params = Object.fromEntries(blocks.get(id).fields.map(f=>[f.key,f.initial]));
    return {uid:'b'+book.nextBlock++,id,params};
  }
  function exampleSequence(book) {
    return ['load','slope','power','drive','read'].map(id=>newBlock(book,id));
  }
  function data(state) {
    if (state.driveExperiment?.schema!==1) {
      const book={schema:1,nextBlock:1,nextRun:1,sequence:[],runs:[]};
      book.sequence=exampleSequence(book);
      state.driveExperiment=book;
    }
    return state.driveExperiment;
  }
  function vehicle(state) {
    const build=window.MotorBuildState.view(state);
    const preview=window.VehicleProjectModel.builderPreview(state,build);
    const spec={type:build.type,typeLabel:build.typeLabel,frame:build.frame,energy:build.energy,
      ratio:Number(build.ratio),curb:preview.curb,payloadCapacity:preview.predicted.payload,pulses:preview.pulses,...preview.bench,
      installedCount:build.installed.length,mode:build.ready?'已装齐样车的设计仿真':'按拟装齐配置仿真'};
    spec.label=[spec.typeLabel,preview.frame,'传动比 '+spec.ratio+'∶1',preview.capacity].join(' · ');
    spec.signature=JSON.stringify([spec.type,spec.frame,spec.energy,spec.ratio,...[...build.installed].sort()]);
    return spec;
  }
  function signature(car,sequence) {
    return JSON.stringify([car.signature,sequence.map(({id,params})=>[id,...blocks.get(id).fields.map(f=>params[f.key])])]);
  }
  function view(state) {
    const book=data(state),car=vehicle(state);
    return {catalog,limit,assumptions,car,sequence:clone(book.sequence),runs:clone(book.runs),
      signature:signature(car,book.sequence)};
  }
  function add(state,id,at) {
    const book=data(state);
    const index=at??book.sequence.length;
    if (!blocks.has(id) || book.sequence.length>=limit || !Number.isInteger(index) || index<0 || index>book.sequence.length) return false;
    book.sequence.splice(index,0,newBlock(book,id));
    return true;
  }
  function move(state,uid,toIndex) {
    const seq=data(state).sequence,index=seq.findIndex(o=>o.uid===uid);
    if (index<0 || !Number.isInteger(toIndex) || toIndex<0 || toIndex>=seq.length) return false;
    seq.splice(toIndex,0,seq.splice(index,1)[0]);
    return true;
  }
  function remove(state,uid) {
    const seq=data(state).sequence,index=seq.findIndex(o=>o.uid===uid);
    if (index<0) return false;
    seq.splice(index,1);
    return true;
  }
  function set(state,uid,key,raw) {
    const block=data(state).sequence.find(b=>b.uid===uid);
    const f=block && blocks.get(block.id).fields.find(o=>o.key===key);
    if (!f || (typeof raw!=='number' && (typeof raw!=='string' || !raw.trim()))) return false;
    const value=Number(raw);
    if (!Number.isFinite(value) || value<f.min || value>f.max || !Number.isInteger((value-f.min)/f.step)) return false;
    block.params[key]=value;
    return true;
  }
  function clear(state) { data(state).sequence=[]; return true; }
  function example(state) { const book=data(state);book.sequence=exampleSequence(book);return true; }

  function drive(vehicle,m,params) {
    if (m.throttle===null) return {ok:false,message:'输入轴尚未启用。在这个路段之前接入「接通动力」，再运行。',readings:[]};
    const angle=Math.atan(m.grade/100);
    const gross=vehicle.curb+m.payload;
    const required=gross*9.81*(Math.sin(angle)+vehicle.rolling*Math.cos(angle));
    const available=vehicle.torqueLimit*m.throttle/100*vehicle.ratio*vehicle.efficiency/vehicle.wheelRadius;
    const margin=available-required;
    m.forceMargin=margin;
    const readings=[reading('requiredForce','所需牵引力',required,'N'),reading('availableForce','可用牵引力',available,'N'),
      reading('forceMargin','牵引力余量',margin,'N')];
    if (margin<0) return {ok:false,message:'轮端还差 '+rounded(-margin)+' N，无法维持这段稳态工况。可调整转矩上限、总传动比、载荷或坡度，再对比。',readings};
    const turnsPerSecond=params.rpm/vehicle.ratio/60;
    const speed=2*Math.PI*vehicle.wheelRadius*turnsPerSecond;
    const distance=speed*params.seconds;
    const work=required*distance/3600000;
    m.referenceSpeed=speed*3.6;
    m.pulseRate=turnsPerSecond*vehicle.pulses;
    m.indicatedSpeed=null;
    m.distance+=distance;m.elapsed+=params.seconds;m.work+=work;
    readings.push(reading('referenceSpeed','轮端参考车速',m.referenceSpeed,'km/h',2),
      reading('segmentDistance','本段行程',distance,'m'),reading('segmentWork','本段轮端机械功',work,'kWh',4));
    return {ok:true,message:m.grade+'% 坡度、'+m.payload+' kg 载荷下保持设定转速 '+params.seconds+' s，行程已累计。',readings};
  }
  function execute(car,m,block) {
    const p=block.params;
    if (block.id==='drive') return drive(car,m,p);
    if (block.id==='load') {
      m.payload=p.mass;
      const extra=m.payload-car.payloadCapacity;
      return {message:'载荷设为 '+m.payload+' kg，总质量 '+(car.curb+m.payload)+' kg。'+(extra>0?'本次探索超出本车载荷预算 '+extra+' kg。':''),
        readings:[reading('testMass','试验总质量',car.curb+m.payload,'kg',0)]};
    }
    if (block.id==='slope') {
      m.grade=p.grade;
      return {message:'后续路段使用 '+m.grade+'% 坡度。'};
    }
    if (block.id==='power') {
      m.throttle=p.percent;
      return {message:'动力已接通，最高可用输入转矩为 '+rounded(car.torqueLimit*m.throttle/100)+' N·m。',
        readings:[reading('inputTorque','输入转矩上限',car.torqueLimit*m.throttle/100,'N·m')]};
    }
    if (block.id==='calibrate') {
      m.calibration=p.pulses;
      return {message:'轮速计按 '+p.pulses+' 脉冲/转换算；当前编码器每转输出 '+car.pulses+' 个脉冲。'};
    }
    if (m.referenceSpeed===null) return {ok:false,message:'还没有已运行的路段。先接通动力并运行一段，再读取该段的轮速信号。'};
    m.indicatedSpeed=m.pulseRate/m.calibration*2*Math.PI*car.wheelRadius*3.6;
    return {message:'采样最近路段的轮速信号。'+(m.calibration===car.pulses?'仪表与轮端参考值一致。':'仪表读数与参考值有偏差，可复核每转脉冲数后再次取样。'),
      readings:[reading('pulseRate','脉冲频率',m.pulseRate,'Hz',2),reading('referenceSpeed','轮端参考车速',m.referenceSpeed,'km/h',2),
        reading('indicatedSpeed','仪表车速',m.indicatedSpeed,'km/h',2)]};
  }
  function outputs(m) {
    const items=[reading('distance','累计行程',m.distance,'m'),reading('elapsed','有效运行时长',m.elapsed,'s',0),reading('wheelWork','累计轮端机械功',m.work,'kWh',4)];
    if (m.forceMargin!==null) items.push(reading('forceMargin','最近尝试路段的牵引力余量',m.forceMargin,'N'));
    if (m.referenceSpeed!==null) items.push(reading('referenceSpeed','最近完成路段的参考车速',m.referenceSpeed,'km/h',2));
    if (m.indicatedSpeed!==null) items.push(reading('indicatedSpeed','最近读取的仪表车速',m.indicatedSpeed,'km/h',2));
    return items;
  }
  function run(state) {
    const book=data(state),car=vehicle(state),sequence=clone(book.sequence);
    const m={payload:0,grade:0,throttle:null,calibration:car.pulses,elapsed:0,distance:0,work:0,
      referenceSpeed:null,indicatedSpeed:null,forceMargin:null,pulseRate:0};
    const trace=[];
    for (const block of sequence) {
      const step={uid:block.uid,id:block.id,name:blocks.get(block.id).name,ok:true,readings:[],...execute(car,m,block)};
      trace.push(step);
      if (!step.ok) break;
    }
    const last=trace[trace.length-1];
    const ok=Boolean(last?.ok && m.elapsed>0);
    const summary=!last?'从模块库拖入或点选模块，再运行试验。':
      !last.ok?'停止在第 '+trace.length+' 步「'+last.name+'」。'+last.message:
      !m.elapsed?'已设置工况，尚未产生路段读数。加入「运行路段」以验证本车。':
      '共运行 '+m.elapsed+' s，累计行程 '+rounded(m.distance)+' m，轮端机械功 '+rounded(m.work,4)+' kWh。';
    const id=book.nextRun++;
    const record={id,title:'试验 '+id,ok,summary,vehicle:car,sequence,trace,outputs:outputs(m),signature:signature(car,sequence)};
    book.runs.unshift(record);
    if (book.runs.length>maxRuns) book.runs.pop();
    return clone(record);
  }
  window.MotorExperiment={view,add,move,remove,set,clear,example,run};
})();
