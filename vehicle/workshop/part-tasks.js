/* Motor Lab teaching fixtures. All numeric fixtures below are constructed for this worksheet. */
(() => {
  'use strict';

  const names={
    isg:'皮带式启动发电机',battery48:'48 V 电池包',skin:'车身覆盖件与车门',cas:'车身外覆盖面',frame:'车身骨架',engine:'发动机与变速器',tank:'燃油箱',
    exhaust:'排气系统',cooling:'散热器与风扇',frontaxle:'前悬架与制动',front2:'前悬架与制动',
    rearaxle:'后悬架与制动',reararms:'后桥与悬架',steering:'转向操纵机构',battery:'动力电池包',
    powertrain:'电驱动总成',controller:'电机控制器',traction:'动力电池包与托架',inverter:'后电驱逆变控制器',
    edrive:'后桥电驱与半轴',frontwheelL:'左前车轮',frontwheelR:'右前车轮',rearwheelL:'左后车轮',rearwheelR:'右后车轮'
  };
  const wheels=['frontwheelL','frontwheelR','rearwheelL','rearwheelR'];
  const core=['skin','frame','engine','tank','exhaust','cooling','frontaxle','rearaxle',...wheels];
  const inventory={
    ice:core,hev:[...core,'battery48','isg'],
    bev:['cas','frame','cooling','steering','front2','reararms','battery','powertrain','controller',...wheels]
  };
  const tune=(id,label,unit,min,max,step,initial)=>({id,label,unit,min,max,step,initial});
  const metric=(label,value,unit,digits=1)=>({label,value,unit,digits});
  const check=(label,passed,change)=>({label,passed:Boolean(passed),change});
  const within=(v,min,max)=>v>=min-1e-9&&v<=max+1e-9;
  const rpmSpeed=(rpm,r)=>2*Math.PI*r*rpm*3.6/60;
  function reading(metrics,checks,success){
    const failed=checks.filter(item=>!item.passed);
    return {passed:failed.length===0,metrics,checks:checks.map(({label,passed})=>({label,passed})),
      feedback:failed.length?failed.map(item=>item.change).join(' '):success};
  }
  function fixture(title,question,procedure,model,criterion,controls,measure){
    return {title,question,procedure,model,criterion,controls,measure};
  }

  function skin(type){
    const base=type==='hev'?4.2:4.0;
    return fixture('配平车门上下端间隙','同一扇门的上端偏紧、下端偏松，怎样在关门位置同时校准两处间隙？',
      '调整门体横向偏移和倾斜校正，运行量规检查，对照上下端间隙及其差值。',
      '教学双点量规。基准间隙 '+base+' mm；横移等量改变上下端读数，倾斜在上下端产生大小相同、方向相反的修正。',
      '上下间隙均在 3～5 mm，两者差值不超过 0.8 mm。',
      [tune('offset','横向偏移','mm',-2,2,.1,.6),tune('tilt','倾斜折算位移','mm',-2,2,.1,1.4)],
      ({offset,tilt})=>{const hi=base+offset+tilt,lo=base+offset-tilt,diff=Math.abs(hi-lo);
        return reading([metric('上端间隙',hi,'mm'),metric('下端间隙',lo,'mm'),metric('上下差值',diff,'mm')],
          [check('两端各 3～5 mm',within(hi,3,5)&&within(lo,3,5),'平移门体，让两端平均读数靠近 4 mm。'),check('上下差值 ≤ 0.8 mm',diff<=.80001,'减小倾斜修正量，使两个读数靠近。')],
          '上下端同时留有间隙，门体偏斜也在量规允差内。');});
  }

  function cover(){
    return fixture('检查轮拱运动包络','车轮上跳到教学极限位置时，外覆盖面在侧向和顶部还能留下足够空间吗？',
      '调整覆盖面横向位置和轮拱抬高量，运行包络检查。分别查看最窄侧隙和上跳余量。',
      '对称轮拱的居中侧隙为 19 mm，侧向偏移会减小较窄一侧的间隙。名义顶部间隙为 43 mm，规定上跳量为 38 mm。',
      '最窄侧隙 ≥ 12 mm，上跳后的顶部间隙 ≥ 13 mm。',
      [tune('side','覆盖面横向偏移','mm',-16,16,1,13),tune('lift','轮拱抬高量','mm',0,20,1,2)],
      ({side,lift})=>{const s=19-Math.abs(side),t=43+lift-38;
        return reading([metric('最窄侧隙',s,'mm'),metric('顶部余隙',t,'mm')],
          [check('最窄侧隙 ≥ 12 mm',s>=12,'将覆盖面向轮胎中心平移。'),check('顶部余隙 ≥ 13 mm',t>=13,'增加轮拱高度，给上跳后的车轮留出空间。')],
          '教学上跳位置的顶部和侧向包络均已避开覆盖面。');});
  }

  function frame(type){
    const force={ice:4.8,hev:5.4,bev:4.2}[type],limit=Number((force*.6).toFixed(2));
    return fixture('分配车架支座反力','怎样布置两个支座与集中载荷，使任一支座都不过载？',
      '调整支座跨距及载荷离支座 A 的距离，运行静力计算，比较两端反力。',
      '教学等效简支梁承受 '+force+' kN 集中载荷。B 端反力 = 总载荷 × 载荷至 A 距离 / 跨距，A 端承受其余载荷。',
      '两个支座的反力均不超过 '+limit+' kN。',
      [tune('span','支座跨距','mm',1250,2200,50,2000),tune('loadPos','载荷距支座 A','mm',250,1150,25,350)],
      ({span,loadPos})=>{const b=force*loadPos/span,a=force-b;
        return reading([metric('支座 A 反力',a,'kN',2),metric('支座 B 反力',b,'kN',2)],
          [check('A 端 ≤ '+limit+' kN',a<=limit+1e-8,'A 端过重，将载荷向 B 端移或缩短跨距。'),check('B 端 ≤ '+limit+' kN',b<=limit+1e-8,'B 端过重，将载荷向 A 端移或增大跨距。')],
          '两端反力之和等于外加载荷，各自均低于台架限值。');});
  }

  function engine(type){
    const wheel=type==='hev'?260:240,input=type==='hev'?88:80,minimum=type==='hev'?575:510;
    return fixture(type==='hev'?'同步混动前轴机端转速':'同步发动机与前轴传动',
      '规定前轮保持 '+wheel+' r/min 时，怎样选择总传动比和发动机转速，使预接合接口转速接近且仍具有足够输出转矩？',
      '先改变传动比，观察目标机端转速，再同步发动机转速；检查转速差和等效轴端转矩。',
      '教学等效传动链。理想同步输入转速 = 轮速 × 总传动比。规定输入转矩 '+input+' N·m，机械效率为 0.90。轴端转矩为本轴总量。',
      '同步转速差 ≤ 60 r/min，轴端转矩 ≥ '+minimum+' N·m。',
      [tune('ratio','总传动比','∶1',4,12,.5,5),tune('rpm','发动机转速','r/min',900,3300,20,1500)],
      ({ratio,rpm})=>{const target=wheel*ratio,err=Math.abs(rpm-target),t=input*ratio*.9;
        return reading([metric('同步目标转速',target,'r/min',0),metric('同步转速差',err,'r/min',0),metric('轴端转矩',t,'N·m')],
          [check('转速差 ≤ 60 r/min',err<=60,'把发动机转速调近同步目标，再核对差值。'),check('轴端转矩 ≥ '+minimum+' N·m',t>=minimum,'增加总传动比，再重新同步输入转速。')],
          '传动接口已达到教学同步窗口，同时满足轴端转矩需求。');});
  }

  function tank(type){
    const volume=type==='hev'?23:26,w=340,room=type==='hev'?161:170;
    return fixture('油箱装进底盘后，储油空间够吗？','在固定车宽和地板高度下，油箱的有效容积与底部间隙能同时满足吗？',
      '调整箱体长度与高度，运行包装检查。若高度受到限制，尝试沿车长方向增加容积。',
      '教学矩形包络。固定箱宽 '+w+' mm，底部空间高 '+room+' mm，有效容积按几何体积的 90% 估算。',
      '有效容积 ≥ '+volume+' L，底部余隙 ≥ 18 mm。',
      [tune('length','箱体长度','mm',420,720,10,450),tune('height','箱体高度','mm',85,175,5,95)],
      ({length,height})=>{const v=length*w*height*.9/1e6,g=room-height;
        return reading([metric('有效容积',v,'L',2),metric('底部余隙',g,'mm',0)],
          [check('有效容积 ≥ '+volume+' L',v>=volume,'容积不足，先检查能否增加箱长。'),check('底部余隙 ≥ 18 mm',g>=18,'降低箱体高度，再补偿所需长度。')],
          '油箱教学包络同时满足有效容积和底部余隙要求。');});
  }

  function exhaust(type){
    const flow=type==='hev'?.028:.030,limit=type==='hev'?650:700;
    return fixture('匹配排气管径与地板间距','加粗排气管能降低流动损失，但管外壁还留有多少几何间隙？',
      '调整管内径与中心线到地板的距离，分别检查局部压降及外壁间距。',
      '稳态教学流量 '+flow.toFixed(3)+' m³/s，密度 1.0 kg/m³，总局部阻力系数 4，壁厚 1.5 mm。流速 = 流量 / 截面积；压降 = 4ρv²/2。',
      '局部压降 ≤ '+limit+' Pa，外壁至地板间距 ≥ 20 mm。此处只量几何间距。',
      [tune('diameter','管内径','mm',32,64,1,34),tune('center','中心线到地板','mm',32,68,1,36)],
      ({diameter,center})=>{const v=flow/(Math.PI*(diameter/2000)**2),dp=2*v*v,g=center-diameter/2-1.5;
        return reading([metric('气流速度',v,'m/s'),metric('局部压降',dp,'Pa',0),metric('外壁间隙',g,'mm')],
          [check('压降 ≤ '+limit+' Pa',dp<=limit,'增大管径以降低流速与压降。'),check('外壁间隙 ≥ 20 mm',g>=20,'把管中心线移离地板，给外壁留出余量。')],
          '排气管教学流量的压降和与地板的几何距离均达标。');});
  }

  function cooling(type){
    const demand=type==='hev'?6.3:5.7;
    const task=fixture('核对散热器空气侧带热量','把风速限制在教学台架范围内，怎样让通过散热器的空气带走规定热量？',
      '改变有效开口和迎面风速，运行空气侧热平衡，观察通流面积与带热量。',
      '固定迎风面积 0.12 m²。空气密度 1.2 kg/m³，比热 1.0 kJ/(kg·K)，规定温升 12 K。带热功率 = ρ × 有效面积 × 风速 × 比热 × 温升。',
      '空气侧带热量 ≥ '+demand+' kW，迎面风速 ≤ 5.0 m/s。',
      [tune('open','有效开口','%',35,100,5,50),tune('speed','迎面风速','m/s',1,7,.25,3)],
      ({open,speed})=>{const a=.12*open/100,m=1.2*a*speed,q=m*12;
        return reading([metric('有效面积',a,'m²',3),metric('空气质量流量',m,'kg/s',2),metric('空气侧带热量',q,'kW',2)],
          [check('带热量 ≥ '+demand+' kW',q>=demand,'增大有效开口，或在限值内提高风速。'),check('迎面风速 ≤ 5.0 m/s',speed<=5,'降低风速，并增大通流面积补偿。')],
          '规定空气温升下的携热能力通过检查，风速也在教学限制内。');});
    return {...task,heatTarget:demand};
  }

  function spring(type){
    const force={ice:2200,hev:2400,bev:1850}[type];
    return fixture('保留前轮压缩行程','前轮承担 '+force+' N 静载时，怎样匹配弹簧刚度与可用压缩行程？',
      '调整轮端等效弹簧刚度和机械压缩限位，运行准静态加载试验。',
      '线性轮端等效弹簧，忽略运动比变化、预紧与阻尼。静挠度 = 静载 / 刚度，余量 = 总压缩行程 − 静挠度。',
      '静挠度在 35～55 mm，静载后剩余压缩行程 ≥ 40 mm。',
      [tune('rate','轮端等效刚度','N/mm',20,80,1,28),tune('travel','总压缩行程','mm',65,135,1,78)],
      ({rate,travel})=>{const sag=force/rate,remaining=travel-sag;
        return reading([metric('静挠度',sag,'mm'),metric('剩余压缩行程',remaining,'mm')],
          [check('静挠度 35～55 mm',within(sag,35,55),sag>55?'弹簧偏软，增大等效刚度。':'弹簧偏硬，降低等效刚度。'),check('行程余量 ≥ 40 mm',remaining>=40,'增加总行程，并同时检查静挠度。')],
          '前轮静态工作点落在预设区间，仍有足够压缩行程。');});
  }

  function rearBrake(type){
    const normal={ice:2300,hev:2600,bev:2100}[type],r={ice:.29,hev:.29,bev:.30}[type],mu=.65,target={ice:1000,hev:1170,bev:950}[type];
    return fixture('设置后轮制动转矩','在给定单轮静载与附着条件下，怎样达到后轮制动力需求而不超过可用附着？',
      '改变单轮制动转矩，运行稳态对照。先达到需求，再检查附着裕量是否仍为正。',
      '单轮台架法向力 '+normal+' N，附着系数 0.65，滚动半径 '+r.toFixed(2)+' m。所需纵向力 = 制动转矩 / 半径；附着上限 = μN。',
      '单轮制动力 ≥ '+target+' N，距附着极限保留 ≥ 80 N。',
      [tune('torque','单轮制动转矩','N·m',140,680,5,175)],
      ({torque})=>{const force=torque/r,margin=normal*mu-force;
        return reading([metric('所需制动力',force,'N',0),metric('附着裕量',margin,'N',0)],
          [check('制动力 ≥ '+target+' N',force>=target,'增加制动转矩至满足需求。'),check('附着裕量 ≥ 80 N',margin>=80,'制动需求接近或超过附着上限，减小转矩。')],
          '所选制动转矩既达到需求，也保留了规定的单轮附着裕量。');});
  }

  function steering(){
    return fixture('校准内外轮转向角','低速左转时，前内轮和前外轮能否指向同一个瞬时转动中心？',
      '分别调整内外轮转角，运行几何校准。先对齐两条半径，再核对目标转弯半径。',
      '教学轴距 2.40 m，轮距 1.50 m，忽略侧偏。后轴中心转弯半径分别由 L/tan(内轮角) + 半轮距、L/tan(外轮角) − 半轮距反推。',
      '两次反推半径之差 ≤ 0.20 m，平均半径在 5.0～6.2 m。',
      [tune('inner','左前内轮角','°',18,37,.5,30),tune('outer','右前外轮角','°',13,33,.5,29)],
      ({inner,outer})=>{const i=2.4/Math.tan(inner*Math.PI/180)+.75,o=2.4/Math.tan(outer*Math.PI/180)-.75,d=Math.abs(i-o),mean=(i+o)/2;
        return reading([metric('内轮反推半径',i,'m',2),metric('外轮反推半径',o,'m',2),metric('半径差',d,'m',2)],
          [check('半径差 ≤ 0.20 m',d<=.2,'分别调整角度使两个反推半径接近；一般内轮转角较大。'),check('平均半径 5.0～6.2 m',within(mean,5,6.2),mean<5?'略减小两个转角以增大转弯半径。':'略增大两个转角以缩小转弯半径。')],
          '内外轮几何轨迹接近共心，半径落在教学目标范围。');});
  }
  function pack(){
    return fixture('匹配纯电电池串并联','在规定电芯数和母线电压窗口内，如何组合出足够的名义能量？',
      '分别调节串联数和并联支路数，运行电池配置检查。观察哪一项改变电压、哪一项增加容量。',
      '教学电芯为 3.6 V、10 Ah，视作一致。总电压等于单体电压乘串数，总安时容量等于单体容量乘并数。',
      '电压 290～330 V，名义能量 ≥ 16.0 kWh，电芯总数 ≤ 600。',
      [tune('series','每支路串联数','节',64,108,1,72),tune('parallel','并联支路数','路',1,9,1,4)],
      ({series,parallel})=>{const v=series*3.6,cells=series*parallel,e=v*parallel*10/1000;
        return reading([metric('名义电压',v,'V'),metric('名义能量',e,'kWh',2),metric('电芯总数',cells,'节',0)],
          [check('电压 290～330 V',within(v,290,330),'用串联数把电压移入母线窗口。'),check('名义能量 ≥ 16.0 kWh',e>=16,'在电压合适后增加并联支路。'),check('电芯总数 ≤ 600',cells<=600,'减少总电芯数，再确认能量下限。')],
          '串并联配置满足电压、名义能量和电芯数量三个条件。');});
  }
  function controller(){
    return fixture('标定电机控制器转矩估计','零电流和负载电流两个标定点都能对准参考力矩计吗？',
      '调节电流到转矩的增益与零偏，运行双点标定。先对零，再检查 50 A 负载点。',
      '线性教学标定表：转矩估计 = 增益 × 电流 + 零偏。参考台架在 0 A 读 0 N·m，在 50 A 读 70 N·m。',
      '零点绝对误差 ≤ 2 N·m；50 A 负载点绝对误差 ≤ 3 N·m。',
      [tune('gain','估计增益','N·m/A',.7,2.1,.05,.9),tune('bias','转矩零偏','N·m',-12,12,1,8)],
      ({gain,bias})=>{const loaded=50*gain+bias;
        return reading([metric('零电流估计',bias,'N·m'),metric('50 A 转矩估计',loaded,'N·m'),metric('负载点绝对误差',Math.abs(loaded-70),'N·m')],
          [check('零点误差 ≤ 2 N·m',Math.abs(bias)<=2,'先将零偏调近零。'),check('负载点误差 ≤ 3 N·m',Math.abs(loaded-70)<=3.000001,loaded>70?'降低增益并重新读取两个点。':'提高增益并重新读取两个点。')],
          '两个标定点同时通过，在线性教学范围内可使用此转矩换算。');});
  }
  function drive(){
    const rpm=1800,r=.30,eff=.92,speedMin=21,speedMax=28,target=2050;
    return fixture('匹配纯电驱动工作点','纯电驱动总成在给定电机转速下工作。怎样兼顾轴上总牵引力与参考车速？',
      '改变减速比与电机输入转矩，运行等效轮端试验，比较速度窗口和牵引力下限。',
      '固定电机转速 '+rpm+' r/min，滚动半径 '+r.toFixed(2)+' m，传动效率 '+eff.toFixed(2)+'。总牵引力 = 电机转矩 × 减速比 × 效率 / 半径；车速由输出转速换算，忽略滑移。',
      '参考车速在 '+speedMin+'～'+speedMax+' km/h，轴上总牵引力 ≥ '+target+' N。',
      [tune('ratio','总减速比','∶1',4,14,.5,4),tune('torque','电机输入转矩','N·m',40,130,5,70)],
      ({ratio,torque})=>{const speed=rpmSpeed(rpm/ratio,r),force=torque*ratio*eff/r;
        return reading([metric('轴上总牵引力',force,'N',0),metric('参考车速',speed,'km/h',2),metric('轮端转速',rpm/ratio,'r/min',1)],
          [check('牵引力 ≥ '+target+' N',force>=target,'增加输入转矩或提高减速比，再检查速度。'),check('参考车速 '+speedMin+'～'+speedMax+' km/h',within(speed,speedMin,speedMax),speed>speedMax?'车速偏高，增大减速比。':'车速偏低，减小减速比。')],
          '给定电机工作点下的速度和总牵引力同时落在目标范围。');});
  }
  function leftFront(type){
    const travel={ice:18.22,hev:18.41,bev:18.85}[type];
    return fixture('标定左前轮滚动半径','左前轮在量距台上滚动十圈后，换算行程能否与量距基准吻合？',
      '调节左前轮有效滚动半径，运行十圈量距对照。',
      '教学台架记录十圈实际行程 '+travel.toFixed(2)+' m；忽略滑移，换算行程 = 10 × 2π × 有效半径。',
      '十圈换算行程相对基准的误差 ≤ 0.8%。',
      [tune('radius','左前轮标定半径','mm',245,350,1,261)],
      ({radius})=>{const v=20*Math.PI*radius/1000,error=Math.abs(v-travel)/travel;
        return reading([metric('十圈换算行程',v,'m',3),metric('量距基准',travel,'m',2),metric('相对误差',error*100,'%',2)],
          [check('行程误差 ≤ 0.8%',error<=.008,v<travel?'换算行程偏短，增大标定半径。':'换算行程偏长，减小标定半径。')],
          '左前轮半径标定通过十圈量距对照。');});
  }
  function rightFront(type){
    const radius={ice:.290,hev:.293,bev:.300}[type],reference={ice:24,hev:27,bev:30}[type],
      teeth={ice:48,hev:52,bev:60}[type],hz=Number((reference/(3.6*2*Math.PI*radius)*teeth).toFixed(2));
    return fixture('校准右前轮速脉冲换算','在滚筒给出参考车速时，每圈脉冲的换算设置是否正确？',
      '调整右前轮读数通道的每转脉冲数，运行测量，比较换算车速与滚筒速度。',
      '教学测得脉冲频率 '+hz.toFixed(2)+' Hz；有效半径 '+radius.toFixed(3)+' m，滚筒基准 '+reference+' km/h。车轮每秒转数 = 脉冲频率 / 每转脉冲数。',
      '换算车速与滚筒基准相差不超过 1.0%。',
      [tune('pulses','右前轮每转脉冲数','脉冲/转',24,72,1,36)],
      ({pulses})=>{const speed=hz/pulses*2*Math.PI*radius*3.6,error=Math.abs(speed-reference)/reference;
        return reading([metric('换算车速',speed,'km/h',2),metric('滚筒基准',reference,'km/h'),metric('相对误差',error*100,'%',2)],
          [check('车速误差 ≤ 1.0%',error<=.01,speed>reference?'换算车速偏快，增加每转脉冲设置。':'换算车速偏慢，减小每转脉冲设置。')],
          '右前轮通道与本台架滚筒速度一致。');});
  }
  function leftRear(type){
    const mu={ice:.57,hev:.60,bev:.58}[type],target={ice:1120,hev:1260,bev:1150}[type];
    return fixture('测试左后轮附着余量','教学滚筒对左后轮施加纵向需求，能否达到规定加载力并给附着极限留出余量？',
      '设置滚筒纵向加载力与法向载荷，运行接触试验。检查要求的加载力和附着裕量。',
      '教学单轮准静态台架。附着系数 '+mu.toFixed(2)+'；附着裕量 = μ × 法向载荷 − 纵向加载力。滚筒加载不依赖整车的驱动轴形式。',
      '纵向加载力 ≥ '+target+' N，附着裕量 ≥ 120 N。',
      [tune('demand','纵向加载力','N',750,1800,10,920),tune('normal','法向载荷','N',1850,3200,25,2000)],
      ({demand,normal})=>{const limit=normal*mu,reserve=limit-demand;
        return reading([metric('纵向加载力',demand,'N',0),metric('附着上限',limit,'N',0),metric('附着裕量',reserve,'N',0)],
          [check('加载力 ≥ '+target+' N',demand>=target,'提高纵向加载力以达到试验目标。'),check('附着裕量 ≥ 120 N',reserve>=120,'提高教学法向载荷，或在不低于目标的前提下减小纵向加载力。')],
          '左后轮在规定纵向载荷下仍保留足够附着裕量。');});
  }
  function rightRear(type){
    const eccentric={ice:16,hev:18,bev:20}[type],angle={ice:20,hev:30,bev:50}[type],speed={ice:700,hev:750,bev:800}[type];
    return fixture('配平右后轮旋转不平衡','右后轮的已知不平衡会产生周期载荷，怎样选取校正块的质量和方位？',
      '在 180 mm 校正圆上调整配重质量、安装角度，运行单平面平衡检查。',
      '教学转子已有 '+eccentric+' g 偏心质量，半径 200 mm，方位 '+angle+'°。残余不平衡量等于两质量偏心矢量之和的大小；周期力 = 残余不平衡量 × 角速度²（统一为 SI 单位）。',
      '残余不平衡量 ≤ 450 g·mm，并读取 '+speed+' r/min 下的周期力。',
      [tune('mass','校正质量','g',0,38,1,8),tune('angle','校正方位','°',0,355,5,45)],
      v=>{const u=eccentric*200,w=v.mass*180,a=(v.angle-angle)*Math.PI/180,res=Math.sqrt(Math.max(0,u*u+w*w+2*u*w*Math.cos(a))),force=res*1e-6*(speed*2*Math.PI/60)**2;
        return reading([metric('残余不平衡量',res,'g·mm',0),metric('周期力',force,'N',2)],
          [check('残余不平衡量 ≤ 450 g·mm',res<=450,'先将配重放到已知偏心的对面，再调整质量减小残余量。')],
          '校正块抵消了大部分偏心量，右后轮通过该转速下的单平面教学检查。');});
  }

  function battery48(){
    return fixture('一次助力会用掉多少电量？','保持同一个电池包，怎样用功率和持续时间预测 SOC？',
      '设定电池放电功率和持续时间，对照容量与 SOC 的变化。','名义容量 0.50 kWh，起始 SOC 60%，忽略辅助用电。',
      'SOC 下降 6～7 个百分点。',[tune('power','电池输出','kW',2,6,.5,4),tune('time','助力时长','s',5,20,1,10)],
      ({power,time})=>{const drop=window.MhevLab.socDelta(power,time,.5);
        return reading([metric('SOC 下降',drop,'百分点',2),metric('结束 SOC',60-drop,'%',2)],
          [check('SOC 下降 6～7 个百分点',within(drop,6,7),'提高输出功率或延长助力时间。')],'本次输出的电能与电量变化一致。');});
  }
  function isg(){
    return fixture('皮带能把多少功率送到曲轴？','电池输出 6 kW 时，怎样区分电功率与曲轴助力？',
      '改变电池功率，观察 48 V 母线电流与曲轴收到的功率。','电机、控制器和皮带的合并教学效率为 90%。',
      '曲轴获得至少 5.0 kW 助力。',[tune('power','电池输出','kW',2,6,.5,4)],
      ({power})=>reading([metric('曲轴助力功率',power*.9,'kW',2),metric('母线电流',power*1000/48,'A')],
        [check('曲轴助力 ≥ 5.0 kW',power*.9>=5,'提高电池端输出，再核对转换损耗。')],'曲轴端达到助力目标。'));
  }
  const factories={battery48,isg,
    skin,cas:cover,frame,engine,tank,exhaust,cooling,frontaxle:spring,front2:spring,rearaxle:rearBrake,reararms:rearBrake,
    steering,battery:pack,controller,powertrain:drive,
    frontwheelL:leftFront,frontwheelR:rightFront,rearwheelL:leftRear,rearwheelR:rightRear
  };
  const lessons={
    frame:{
      why:'为什么移动载荷会改变两端反力？',
      principle:'对支座 A 取力矩，B 端反力等于总载荷乘以载荷距 A 的距离再除以跨距。两端反力之和等于总载荷。',
      start:v=>'保持支座跨距 '+v.span+' mm，先猜载荷向'+(v.loadPos<1150?' B ':' A ')+'端移动时，哪端反力会上升。移动载荷，观察两个反力箭头，再测试。',
      analyze:(v,m,r)=>{const i=r.checks.findIndex(c=>!c.passed);
        return (i>=0?'支座 '+(i===0?'A':'B')+' 的反力超过限值。':'两端均在限值内。')+'把 A、B 两个反力相加。若保持跨距 '+v.span+' mm，移动载荷会怎样改变两端各自承担的份额？';},
      slots:[['overload','过载位置','fail'],['accepted','达标位置','pass']]
    },
    cooling:{
      why:'为什么在同一风速下，开大进风口能带走更多热量？',
      principle:'空气质量流量 ṁ = ρAv。台架固定空气比热和温升，带热功率 Q = ṁcₚΔT 随质量流量增大。',
      start:v=>'固定当前开口 '+v.open+'%，只改变迎面风速。先观察质量流量和带热功率是否同步变化，再检查风速限值。',
      analyze:(v,m,r)=>!r.checks[1].passed?'迎面风速超过 5 m/s。把风速降回限值，怎样调整开口才能补回质量流量？':
        (!r.checks[0].passed&&v.speed===5?'风速已经达到 5 m/s 上限。保持这个风速，怎样让每秒通过散热器的空气更多？':'保持风速 '+v.speed+' m/s，只改变开口。质量流量和带热功率会怎样变？'),
      slots:[['baseline','对照起点'],['comparison','只改一个参数的记录','single'],['accepted','最终达标方案','pass']]
    },
    exhaust:{
      why:'为什么加粗管径会同时改变压降和净距？',
      principle:'固定流量下，内径增大使流速降低，局部压降随流速的平方减小。保持中心线位置时，外半径增大会减少地板净距。',
      start:v=>'固定管中心到地板的距离 '+v.center+' mm，'+(v.diameter<64?'只加大':'只减小')+'内径，预测压力表和间隙尺会怎样变，再运行一次。',
      analyze:(v,m,r)=>!r.checks[1].passed?'外壁至地板净距还差 '+(20-m[2].value).toFixed(1)+' mm。保持管内径 '+v.diameter+' mm，怎样移动管中心才能增加净距并保住这次的压降？':
        (!r.checks[0].passed?'净距已达标。保持中心位置，增大截面积会怎样改变气流速度和压降？再检查净距。':'这组内径和中心位置同时通过了两项检查。如果增大内径，哪项余量会缩小？'),
      slots:[['section','达标的截面记录','pass']]
    },
    battery48:{
      why:'怎样从功率和时长算出 SOC 下降量？',
      principle:'功率–时间图的面积就是放电能量。把 kW·s 除以 3600 得到 kWh，再除以 0.50 kWh 并乘 100，即为 SOC 下降的百分点数。',
      start:v=>'固定电池输出 '+v.power+' kW，'+(v.time<=10?'让助力时长从 '+v.time+' s 翻倍':'将 '+v.time+' s 的助力缩短')+'。先预测图中面积和 SOC 下降量会怎样变，再记录两次读数。',
      analyze:(v,m,r)=>'从图形面积得到 '+(v.power*v.time/3.6).toFixed(2)+' Wh。把它和 500 Wh 容量相比，能还原这次 SOC 的下降量吗？'+(r.passed?'若只缩短时长，下降量会怎样变？':v.time<20?'保持功率，应如何改变助力时长，让下降量靠近目标？':'时长已到 20 s 上限，若要继续增大面积，还能调哪一个量？'),
      slots:[['baseline','第一组助力'],['comparison','另一组助力','distinct']]
    },
    isg:{
      why:'母线电流和曲轴功率分别在哪里量？',
      principle:'在 48 V 直流母线上，电流 I = P入 / U，输入功率用 W 表示。台架另设电机、控制器与皮带的合并效率为 90%，曲轴功率为 0.90 × P入。',
      start:v=>'保持母线电压 48 V，以当前输入 '+v.power+' kW 预测电流，再沿部件图点到母线和曲轴，核对电流与助力功率各在哪里量。',
      analyze:(v,m,r)=>'本次输入与曲轴输出相差 '+(v.power-m[0].value).toFixed(2)+' kW。沿传动路径找到标有 5.0 kW 验收要求的测点。'+(r.passed?'怎样用两端读数核对效率？':'若用输入功率判断是否达标，会漏算哪段损耗？'),
      slots:[['measurement','输入、母线和曲轴的同次读数','pass']]
    }
  };
  const catalog=new Map();
  const normalize=type=>type==='hybrid'?'hev':type;

  function partName(type,id) {
    if(id==='frame')return {ice:'车身骨架',hev:'车身骨架与地板',bev:'车身骨架'}[type];
    if(id==='engine'&&type==='hev')return '前置发动机与变速器';
    return names[id];
  }
  function build(type,id){
    const def=factories[id](type);
    const task=window.HubCurriculum.vehicle.find(t=>t.key==='parts?part='+id);
    const {measure,...ui}=def;
    return {
      ...ui,id:type+'/'+id,type,partId:id,partName:partName(type,id),lesson:lessons[id],
      courses:task.uses.map(([code,knowledge])=>({name:window.polyuCourseLabel(code),knowledge,code})),
      evaluate(input={}){
        const values={};
        for(const field of def.controls){
          const raw=input?.[field.id],v=raw===undefined?field.initial:typeof raw==='number'||(typeof raw==='string'&&raw.trim()!=='')?Number(raw):NaN;
          const n=(v-field.min)/field.step;
          if(!Number.isFinite(v)||!within(v,field.min,field.max)||Math.abs(n-Math.round(n))>1e-6){
            const label=field.label+'须在 '+field.min+'～'+field.max+' '+field.unit+'，步长 '+field.step+'。';
            return {passed:false,metrics:[],checks:[{label,passed:false}],feedback:label+'调整后重新运行。'};
          }
          values[field.id]=v;
        }
        return measure(values);
      }
    };
  }
  for(const [type,ids] of Object.entries(inventory))catalog.set(type,new Map(ids.map(id=>[id,build(type,id)])));
  function list(type){return [...(catalog.get(normalize(type))?.values()||[])];}
  function get(type,id){return catalog.get(normalize(type))?.get(id)||null;}

  // Build/QA entry point. Check the whole discrete control grid on demand without altering student records.
  function validate(){
    const results=[];
    for(const [type,items] of catalog){
      for(const item of items.values()){
        const defaults=Object.fromEntries(item.controls.map(c=>[c.id,c.initial]));
        const trials={pass:0,fail:0},example={};
        function sweep(index,values){
          if(index<item.controls.length){
            const c=item.controls[index],steps=Math.round((c.max-c.min)/c.step);
            for(let n=0;n<=steps;n++)sweep(index+1,{...values,[c.id]:Number((c.min+n*c.step).toFixed(6))});
            return;
          }
          const result=item.evaluate(values);
          if(!result.metrics.length||!result.metrics.every(m=>Number.isFinite(m.value))||!result.checks.length||
              result.passed!==result.checks.every(c=>c.passed)||!result.feedback)throw Error('无效台架读数 '+item.id);
          const key=result.passed?'pass':'fail';trials[key]++;
          if(!example[key])example[key]={...values};
        }
        sweep(0,{});
        if(!item.partName||!trials.pass||!trials.fail||item.evaluate(defaults).passed)
          throw Error('台架覆盖或初始状态不合格 '+item.id);
        results.push({type,id:item.id,passCases:trials.pass,failCases:trials.fail,example});
      }
    }
    return results;
  }
  window.TaskCatalog=Object.freeze({get,list,validate});
})();
