// Fixed teaching rigs use the same nominal physics as the centre workbench.
// Each profile defines the observable, intervention, and two distinct test settings.
window.PartTwinModels=(()=>{
  const gain=(name,min,max)=>({name,min,max,step:.01,nominal:1,apply:(y,k)=>y*k});
  const offset=(name,range,step)=>({name,min:-range,max:range,step,nominal:0,apply:(y,k)=>y+k});
  function profile(question,metric,param,a,b,goal,aim){
    return {question,metric,param,a,b,goal,aim};
  }
  const p={
    skin:profile('量规的安装零偏会让门缝看起来偏大多少？','上端间隙',offset('量规零偏（mm）',1,.05),{offset:0,tilt:0},{offset:.4,tilt:.2},[3,5],'让校正后的上端间隙落在 3～5 mm，并在台架核对下端。'),
    cas:profile('车轮上跳时，轮拱内衬占掉了多少顶部余隙？','顶部余隙',offset('内衬造成的间隙修正（mm）',5,.25),{lift:5},{lift:12},[13,null],'抬高轮拱，让修正后的顶部余隙达到 13 mm。'),
    frame:profile('加上支座预载，哪种载荷位置能避免 A 端过载？','支座 A 反力',offset('A 端预载（kN）',.8,.02),{loadPos:700},{span:1700,loadPos:800},t=>[0,{ice:2.88,hev:3.24,bev:2.52}[t]],'移动载荷或支点，使 A 端不超过限值，再检查 B 端。'),
    engine:profile('改变传动比后，能送到前轴的转矩还够吗？','轴端转矩',gain('轴端转矩传递系数',.7,1),{ratio:6},{ratio:8},t=>[t==='hev'?575:510,null],'选择速比提高轴端转矩，并在工作台重新对准机端转速。'),
    tank:profile('油箱包络能装下多少真正可用的燃油？','有效容积',gain('可用容积修正系数',.75,1),{length:500,height:100},{length:620,height:120},t=>[t==='hev'?23:26,null],'调整箱长和高度，达到可用容积目标，再核对底部余隙。'),
    exhaust:profile('换了管径，原模型会低估多少排气压降？','局部压降',gain('弯管阻力修正系数',1,1.6),{diameter:38},{diameter:50},t=>[0,t==='hev'?650:700],'扩大内径降低压降，同时核对管外壁与地板的间距。'),
    frontaxle:profile('悬架带载后，衬套柔度会增加多少静挠度？','静挠度',gain('等效柔度倍率',1,1.4),{rate:40},{rate:56},[35,55],'选轮端刚度，使带载挠度在 35～55 mm，再核对行程储备。'),
    rearaxle:profile('后轮实际建立的制动力能达到需求吗？','所需制动力',gain('制动转矩传递系数',.7,1),{torque:250},{torque:370},t=>[{ice:1000,hev:1170,bev:950}[t],null],'在附着允许范围内调制动转矩，使轮端制动力达到需求。'),
    steering:profile('转向角测量装置的误差会把内轮反推半径偏移多少？','内轮反推半径',offset('半径读数偏置（m）',.8,.02),{inner:24},{inner:30},[5,6.2],'调整内轮角，使预测半径进入 5～6.2 m，再核对外轮是否共心。'),
    battery48:profile('电池实际可用容量能解释 SOC 降幅吗？','SOC 下降',gain('电量降幅修正系数',1,1.2),{power:6,time:20},{power:4,time:15},[6,7],'参照校准后的降幅，调整输出与持续时间。'),
    isg:profile('皮带把多少电池功率送到了曲轴？','曲轴助力功率',gain('传动效率修正系数',.8,1),{power:4},{power:6},[5,null],'校准输出，再提高电池功率以达到曲轴助力目标。'),
    battery:profile('同一组串并联电芯，实际可用能量有多少？','名义能量',gain('可用能量比例',.75,1),{series:84,parallel:5},{series:90,parallel:6},[16,null],'组合串并联，保证可用能量至少 16 kWh，再核对电压与电芯数。'),
    controller:profile('转矩估计器的零点漂移会不会带入负载读数？','50 A 转矩估计',offset('读数零漂（N·m）',10,.5),{gain:1.2,bias:0},{gain:1.5,bias:2},[67,73],'调整估计增益与零偏，使 50 A 读数接近 70 N·m，再核对零点。'),
    powertrain:profile('电驱传动损失会吃掉多少牵引力？','轴上总牵引力',gain('牵引力传递系数',.7,1),{ratio:6,torque:75},{ratio:8,torque:90},[2050,null],'匹配电机转矩与速比，使牵引力达到 2050 N，再检查车速窗口。'),
    frontwheelL:profile('滚动半径受载后，十圈里程会偏多少？','十圈换算行程',gain('受载滚动半径系数',.86,1),{radius:270},{radius:305},t=>{const d={ice:18.22,hev:18.41,bev:18.85}[t];return [d*.992,d*1.008]},'调整标定半径，让十圈行程与该车型的量距基准相差不超过 0.8%。'),
    frontwheelR:profile('车速通道有比例误差时，滚筒速度还能对准吗？','换算车速',gain('测速通道增益',.85,1.15),{pulses:40},{pulses:60},t=>{const v={ice:24,hev:27,bev:30}[t];return [v*.99,v*1.01]},'调整脉冲换算设置，让速度读数进入滚筒基准的 ±1%。'),
    rearwheelL:profile('同一轮载换了路面，轮胎的附着上限还够吗？','附着上限',gain('路面附着修正系数',.65,1),{normal:2200},{normal:2750},(t,v)=>[v.demand+120,null],'配平轮载和纵向需求，给修正后的附着上限留出至少 120 N 余量。'),
    rearwheelR:profile('轮端传到测力台的周期力，能用不平衡模型预测吗？','周期力',gain('测力台传递倍率',1,1.6),{mass:8,angle:45},{mass:14,angle:150},[0,3],'改变配重质量与方位，将本课测力台上的周期力降到 3 N 以下。')
  };
  p.battery.observable='可用能量';p.rearaxle.observable='实际制动力';
  p.frontwheelL.observable='受载十圈行程';p.frontwheelR.observable='测速通道读数';
  p.front2=p.frontaxle;p.reararms=p.rearaxle;
  // Carry over the workbench constraints that do not change with calibration.
  const keep={cas:[0],frame:[1],engine:[0],tank:[1],exhaust:[1],battery:[0,2],
    powertrain:[1],rearwheelL:[0],rearwheelR:[0]};
  for(const [id,indices] of Object.entries(keep)){
    p[id].otherChecks=(bench)=>indices.map(i=>bench.checks[i]);
  }
  const check=(label,passed)=>({label,passed});
  p.skin.otherChecks=(b,y)=>{
    const lower=b.metrics[1].value;
    return [check('下端间隙 3～5 mm',lower>=3&&lower<=5),check('上下端差值 ≤ 0.8 mm',Math.abs(y-lower)<=.800001)];
  };
  p.frontaxle.otherChecks=(b,y,v)=>[check('剩余压缩行程 ≥ 40 mm',v.travel-y>=40)];
  p.rearaxle.otherChecks=(b,y)=>[check('附着裕量 ≥ 80 N',b.metrics[0].value+b.metrics[1].value-y>=80)];
  p.steering.otherChecks=(b,y)=>[check('内外轮反推半径之差 ≤ 0.20 m',Math.abs(y-b.metrics[1].value)<=.2)];
  p.controller.otherChecks=(b,y)=>[check('零点绝对误差 ≤ 2 N·m',Math.abs(b.metrics[0].value+y-b.metrics[1].value)<=2)];
  return p;
})();
