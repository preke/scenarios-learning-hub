(() => {
  'use strict';

  // Keep the catalogue order used by existing course links and saved progress.
  const courses = [
    ...window.VehicleLearning.items,
    {id:'vehicle-design',name:window.polyuCourseLabel('ME32002')},
    {id:'manufacturing',name:'零件试制与检验'},
    {id:'metrology',name:window.polyuCourseLabel('ISE204')}
  ];

  const projectNames = {
    requirements:'定义整车指标', architecture:'确定整车架构', systems:'设计关键系统',
    manufacture:'试制与检验零件', assembly:'装配与调试样车', acceptance:'试验与验收整车'
  };

  // Each row is one decision on the same six-package prototype.
  const projectUses = [
    {
      id:'vehicle-targets',step:'requirements',course:'vehicle-design',concept:'使用条件与整车指标',
      question:'这辆车准备怎么用，怎样才算达到要求？',
      explanation:'把用车任务写成带单位的目标。本项目记录有效载荷（kg）、单次补能行程（km）和满载爬坡度（%）。先对齐工况和单位，最终的验收记录才能逐项回到原要求。',
      action:'切换两种用车任务，对比哪些指标变了。选定一种，把它的约束写入这辆车的需求记录。'
    },
    {
      id:'vehicle-architecture',step:'architecture',course:'structure',concept:'动力构型与总成接口',
      question:'决定使用哪种动力后，哪些总成必须一起进入整车方案？',
      explanation:'燃油构型需要燃料供给、发动机和机械传动。纯电构型通过电池、功率电子、电机和减速机构驱动车轮。混动构型还要组织两条动力支路。三者都需要车身、底盘和控制接口。',
      action:'对比燃油、混动和纯电构型，指出一个共用总成和一个随构型改变的接口，再为样车选择构型。'
    },
    {
      id:'vehicle-constraints',step:'architecture',course:'vehicle-design',concept:'整车约束的分配',
      question:'选定动力构型以后，质量和性能目标由哪些系统共同承担？',
      explanation:'整车指标约束多个系统。动力和储能装置要占用质量与布置空间；要检验这项选择，需连同底盘、载荷和传动方案一起比较。',
      action:'保留需求记录，对照候选动力构型的参数。找出一个需要在下一步通过底盘或传动选型落实的目标。'
    },
    {
      id:'vehicle-mass-budget',step:'systems',course:'vehicle-design',concept:'质量预算与载荷余量',
      question:'选好的动力系统和底盘放在一起，还能留出多少载荷？',
      explanation:'载荷能力取决于允许总质量和整备质量的差值。动力、储能或车架的选择会改变这项余量，因此同一总成在两种整车组合中可能得到不同的结果。',
      action:'固定动力构型，只改一项底盘选择，比较两套方案对载荷指标的影响，再定下系统方案。'
    },
    {
      id:'vehicle-drive-match',step:'systems',course:'gearing',concept:'传动匹配',
      question:'怎样把动力源的转矩和转速匹配到轮端？',
      explanation:'在给定输入转矩和轮胎半径时，增大等效传动比可提高轮端牵引力，同时降低相同输入转速下的车速。选多少，要联系整车质量、使用任务和动力源。',
      action:'固定动力构型与车架，将总传动比分别设为 7.0 和 10.5。对照两次满载爬坡预测，解释你为这辆车保留哪套传动。'
    },
    {
      id:'vehicle-gradeability',step:'systems',course:'turning',concept:'满载爬坡的牵引力平衡',
      question:'轮端牵引力能克服这辆满载样车的坡道阻力吗？',
      explanation:'在低速稳态和附着充足的教学工况下，轮端转矩除以轮胎半径给出牵引力。扣除滚动阻力后，剩余牵引力要克服重力沿坡道方向的分量。相同轮端转矩下，总质量增加会降低爬坡能力。',
      action:'固定传动比，只改变储能或车架配置。将两次试验总质量、爬坡预测和需求中的坡度下限一起比较。'
    },
    {
      id:'part-process',step:'manufacture',course:'manufacturing',concept:'自制、采购与工艺路线',
      question:'同一张部件清单，哪些件要安排加工，哪些件可以采购？',
      explanation:'自制件需要给出加工路线与检验依据；采购件也需要明确规格和交付接口。两条路线最终都要交付能与其他部件配合的实物或本实验中的零件记录。',
      action:'对照本车的部件清单，决定动力总成安装板自制还是采购。核对两种路线应满足的安装孔距。'
    },
    {
      id:'part-tolerance',step:'manufacture',course:'metrology',concept:'名义尺寸、公差与检验',
      question:'一批零件做完了，哪一件能交给下一站装配？',
      explanation:'图样给出需要达到的尺寸范围。把检验读数与同一特征的允许范围比较，才能决定是否可以交付；超差时应追溯具体的零件或工序。',
      action:'把安装板首件的两孔中心距与允许区间比较，用这次检验说明能否交付装配。'
    },
    {
      id:'assembly-order',step:'assembly',course:'manufacturing',concept:'装配基准与先后依赖',
      question:'哪些部件必须先就位，后面的总成才有安装基准？',
      explanation:'先找到承载和定位其他部件的基础件，再根据连接关系安排装配次序。提前安装遮挡件或在支承件就位前安装总成，都可能阻断后续装配。',
      action:'查看部件间的依赖关系，安排装配并检查结果。发生冲突时，找出缺失的前置总成再调整顺序。'
    },
    {
      id:'assembly-interfaces',step:'assembly',course:'structure',concept:'动力总成与底盘的连接',
      question:'零部件都齐了，怎样确认它们确实能够连成一辆车？',
      explanation:'每个总成至少要在预定位置得到支承，与配套的上游和下游接口连接。结构上装得下、机械或电气接口能匹配，是两项不同的检查。',
      action:'对照前一步的安装板检验记录，检查安装板是否与这辆车的动力模块匹配，再核对合上检修盖的时机。'
    },
    {
      id:'wheel-speed-calibration',step:'assembly',course:'sensing',concept:'轮速脉冲与圈数标定',
      question:'车轮实际转了一圈，为什么控制器可能只显示半圈？',
      explanation:'控制器用接收的脉冲数除以标定的每转脉冲数换算圈数。同一个编码器，如果标定值设成实际值的两倍，控制器就把真实的一圈换算成半圈。',
      action:'在轮端转一圈的模拟工况下，比较控制器的两种标定。找出能读回一整圈的配置。'
    },
    {
      id:'prototype-acceptance',step:'acceptance',course:'vehicle-design',concept:'整车验收与需求追溯',
      question:'哪些试验能证明这辆样车满足最初的用车任务？',
      explanation:'将每项验收结果连回最初的指标，并保留模型预测、试验记录和判定三列。若某项未达到要求，先定位影响它的设计选择，再决定返工范围。',
      action:'执行样车的教学模拟验收，逐项比较需求和记录。将一项差距追溯到总成或传动方案。'
    },
    {
      id:'prototype-test',step:'acceptance',course:'metrology',concept:'样车配置与试验记录',
      question:'本次试车达到了哪些设计指标？',
      explanation:'在同一配置下核对载荷、行程与坡道读数。每项验收都要引用对应工况的试验记录。',
      action:'选择一项指标，用试车读数和验收限值说明结果。'
    }
  ].map(use => ({...use,stage:'project',route:'project?step='+use.step,lesson:null}));

  // Each entry is one application of a concept. Both directions of navigation
  // use this same entry, including its destination and its on-site experiment.
  const uses = [
    {
      id:'drive-path', stage:'explore', course:'structure', route:'path', lesson:'structure',
      places:['atlas','path','compare','fuel','battery','hybrid','electronics','燃油与排气'],
      question:'换一种动力，哪些部件仍把转矩送到车轮？', concept:'能量路径与控制信号',
      explanation:'沿供油管或高压电路先找到能量来源，再沿机械输出轴找到车轮。踏板传感器给控制器的是驾驶请求。混动车还可以分别追踪发动机和电机的支路。',
      action:'选一种车型排出驱动路径，再换一种，找出两条路径开始相同的位置。'
    },
    {
      id:'load-bearing-frame', stage:'explore', course:'structure', route:'explore?car=ice&plate=cad&model=yaris', lesson:null,
      places:['atlas','body','cad','整车总装','车身骨架','车身覆盖件','车门与车窗','车架与底板','前后吸能结构','座舱框架','发动机托架'],
      question:'把外覆盖件移开后，哪些结构仍然连在一起？', concept:'外覆盖件与承载结构',
      explanation:'先分清车身表面由什么围成、轮端与动力总成又固定在哪里。承载式车身可沿门槛、立柱和纵梁追踪；有独立车架的原型车可从轮端安装点沿框架追踪。',
      action:'在当前结构图中选中骨架或车架，找出一处连向车轮或动力总成的支承位置。'
    },
    {
      id:'wheel-to-frame', stage:'explore', course:'structure', route:'explore?car=ice&part=chassis', lesson:null,
      places:['chassis','cad','整套底盘','车轮','悬架与转向','制动系统','轮组与制动','悬架'],
      question:'轮端受力后，力怎样传到车身？', concept:'轮端与悬架的连接',
      explanation:'轮胎与路面接触，轮毂和轴承将轮端支承在转向节上。沿转向节、悬架连接件向车身追踪，可以找出轮端受力传给车身的路径。',
      action:'从图中一侧车轮开始，找出轮端和悬架的连接处，再沿悬架追到车身侧的固定点。'
    },
    {
      id:'cooling-layout', stage:'explore', course:'structure', route:'explore?car=ice&plate=cad&model=yaris&group=冷却系统', lesson:null,
      places:['冷却系统'],
      question:'散热器为什么布置在车头？', concept:'冷却系统的布置',
      explanation:'发动机产生的热量由冷却液带到散热器，再经散热器传给流过的空气。观察散热器与车头开口、发动机之间的位置，可以解释迎风布置。',
      action:'在 Yaris 整车中选中“冷却系统”，查看散热器，再回到总装辨认它与发动机的相对位置。'
    },
    {
      id:'crank-motion', stage:'explore', course:'gearing', route:'explore?car=ice&part=engine', lesson:null,
      places:['engine','发动机与变速器'],
      question:'活塞的往复运动怎样带动曲轴转动？', concept:'曲柄连杆机构',
      explanation:'活塞在气缸内直线运动。连杆两端分别连接活塞销和曲柄销，曲柄销偏离曲轴轴线，连杆由此将活塞的推力转化为作用在曲轴上的转矩。',
      action:'打开“发动机”，按活塞、连杆、曲轴的顺序追踪运动，再找到向传动装置输出转矩的一端。'
    },
    {
      id:'compare-drive-ratios', stage:'explore', course:'gearing', route:'gearing-lab', lesson:'gearing',
      places:['gearing-lab','gearbox','edrive','hybrid','发动机与变速器'],
      question:'让轮端获得更大转矩，车速会怎样变化？', concept:'减速比与轮端转矩',
      explanation:'输入工作点固定时，轮端总转矩等于输入转矩乘以减速比和传动效率，轮速等于输入转速除以减速比。轮胎尺寸相同，车速便与轮速成正比。',
      action:'固定实验台的输入工况，记录两个不同的减速比，用转矩和车速两列读数判断哪组满足目标。'
    },
    {
      id:'electric-shaft', stage:'explore', course:'electric-drive', route:'explore?car=bev&part=edrive', lesson:'electric-drive',
      places:['electric-atlas','edrive','hybrid','battery'],
      question:'动力电池供电以后，哪个部件开始输出机械转矩？', concept:'逆变器、电机与机械输出',
      explanation:'逆变器调节流入定子绕组的电流，定子磁场与转子相互作用产生转矩。转子轴接到减速机构，因此电机转速和车轮转速一般不同。',
      action:'从“电驱总成”的定子和转子找到输出轴，再找输出轴连接的第一级减速齿轮。'
    },
    {
      id:'pedal-feedback', stage:'explore', course:'sensing', route:'explore?car=bev&part=electronics', lesson:null,
      places:['electronics'],
      question:'怎样知道驾驶员请求了多大驱动力？', concept:'驾驶请求的测量',
      explanation:'踏板位置传感器把踏板位移变成电信号，控制器据此计算转矩请求。要判断请求是否落实，还需要轮速或电机实际输出等反馈。',
      action:'在“低压电气与控制”中从踏板追到控制器，分清哪条线承载信号、哪条线为部件供电。'
    },
    {
      id:'predict-turn', stage:'design', course:'turning', route:'design', lesson:'turning',
      question:'哪套底盘满足试验场给定的转弯半径指标？', concept:'轴距、前轮转角与转弯半径',
      explanation:'低速且车轮无侧滑时，后轴中点半径 R = L / tan(δ)。轴距 L 和最大等效前轮转角 δ 一起决定最小半径。先预测哪条轨迹更紧，再核对 3.50 m 的上限。',
      action:'依次选择两套底盘，对照轴距、转角和预测半径，保存你的选择与依据。'
    },
    {
      id:'design-model-boundary', stage:'design', course:'turning', route:'design', lesson:null,
      question:'图上的哪条轨迹可以和 3.50 m 的限值比较？', concept:'模型输出与适用条件',
      explanation:'本试验把车辆简化成低速平面单轨模型，给定的限值针对后轴中点。车头外侧与车尾各自扫过不同的轨迹，题设另行核对了车身间隙。',
      action:'在俯视图中找到所选底盘的后轴轨迹和限值线，明确要交给下一步验证的预测量。'
    },
    {
      id:'turning-test', stage:'validate', course:'turning', route:'validate', lesson:'turning',
      question:'全转向时，后轴中点能否通过试验弯道？', concept:'转弯半径与场地限值',
      explanation:'读取全转向时的后轴中心半径，并与试验场限值比较。',
      action:'运行转向试验并根据台架记录判断底盘是否达标。'
    },
    {
      id:'check-measurement', stage:'validate', course:'sensing', route:'validate', lesson:'sensing',
      question:'轨迹推算出的轮角偏小，怎样区分执行滞后与测量偏差？', concept:'同一时刻的独立测量',
      explanation:'轨迹能给出一个等效轮角。要解释偏差的来源，还需对齐指令、传感器与独立量角装置的采样时刻，并比较响应初期与稳定后的读数。',
      action:'在知识练习中比较同一时刻的两路角度读数，区分转向响应与传感器读数偏差。'
    },
    {
      id:'parking-feedback', stage:'upgrade', course:'sensing', route:'upgrade', lesson:null,
      question:'车能看见车位，还需要哪些反馈才能倒进去？', concept:'环境感知与车辆状态反馈',
      explanation:'后向近距测距提供车辆与障碍物的距离，轮速和转角反馈帮助控制器判断车辆实际走了多远、转了多少。两类信息分别约束环境间距和车辆运动。',
      action:'在“感知与反馈”中选择一套方案，说明其中哪个量描述车外环境，哪个量描述车辆自身。'
    },
    {
      id:'parking-radius', stage:'upgrade', course:'turning', route:'upgrade', lesson:'turning',
      question:'同一套泊车硬件，为什么换个入口就可能需要重新规划？', concept:'已验证半径与车位约束',
      explanation:'同一底盘的低速转向能力可以带入倒车判断。比较同一参考点上的两个量，即已验证的后轴轨迹半径与入口允许的半径，才能决定预设单段轨迹是否可行。',
      action:'保持底盘和接口相同，切换常规与紧凑入口，分别用半径记录判断是否能执行这条轨迹。'
    },
    {
      id:'parking-actuation', stage:'upgrade', course:'structure', route:'upgrade', lesson:null,
      question:'能发出泊车提示的车，还需哪些接口才能自行完成动作？', concept:'转向、驱动与制动执行接口',
      explanation:'自动泊车控制器要把规划结果交给车辆执行。转向机构改变轮角，驱动系统提供倒车转矩，制动系统调节并停止运动。提示音只把信息交给驾驶员。',
      action:'在“车辆控制接口”中选择配置，再结合当前入口的半径约束检验放行决定。'
    },
    ...projectUses
  ];

  const handoffs = {
    explore:'想研究转向性能时，可以在底盘专题中用轴距与最大前轮转角比较两套底盘。',
    design:'把选定底盘的轴距、最大转角和预测半径带到台架，检验它实际能够转多紧。',
    validate:'读取所选底盘的全转向半径，与场地上限对照，再用于泊车试验。',
    upgrade:'沿用已经验收的底盘，分别给两个入口作出放行或重新规划的判断。'
  };

  function forCourse(id) {
    return uses.filter(use => use.course === id);
  }

  function forProject(step) {
    return projectUses.filter(use => use.step === step);
  }

  function forTask(stage, context) {
    if (stage === 'project' && context?.step) return forProject(context.step);
    const entries = uses.filter(use => use.stage === stage);
    if (stage !== 'explore' || !context?.mode) return entries;
    const {mode, moduleId, cadGroup, cadTitle, compareType, type} = context;
    const at = place => entries.filter(use => use.places.includes(place));
    if (mode !== 'atlas') {
      const matches = at(mode);
      return matches.length ? matches : entries;
    }
    if (moduleId) return at(moduleId);
    if (cadTitle || cadGroup || context.plateMode === 'cad') {
      const groups = at(cadGroup);
      return groups.length ? groups : at('cad');
    }
    if (compareType) return at('compare');
    const matches = at('atlas');
    if (type === 'bev' || type === 'hev') matches.push(...at('electric-atlas'));
    return matches;
  }

  window.VehicleCourseMap = {
    courses, uses, handoffs, projectNames, forCourse, forTask, forProject,
    getUse: id => uses.find(use => use.id === id)
  };
})();
