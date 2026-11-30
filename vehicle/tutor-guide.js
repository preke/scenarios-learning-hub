/* The offline guide looks up teaching hints and interprets values visible in Motor Lab. */
(() => {
  'use strict';

  const vehicleNames = {ice:'燃油车', hev:'混动车', bev:'纯电车'};
  const assemblies = {
    body:['车身与座舱','打开车门以后，门槛、立柱和车顶边梁还围成一个框。沿这个框从车顶走到地板，看看力能从哪些连接处传过去。'],
    chassis:['底盘与轮端','从轮胎开始，沿轮毂、转向节和控制臂找到车身。如果前轮需要转向，哪个连接处必须还能运动？可以到「改进设计」改变底盘来检验。'],
    fuel:['燃油供给','从油箱沿供油管路找到发动机。油管里流动的是燃料，到了曲轴输出端，传递的量变成了转矩与转速。'],
    engine:['发动机','先标出往复运动的活塞和旋转的曲轴。连杆把这两种运动接起来。你可以继续沿曲轴末端追踪动力去了哪里。'],
    gearbox:['变速器','找到输入端和输出端，再比较齿轮大小。想象输入轴转 8 圈而输出轴只转 1 圈，先预测轮端转速怎样变化，再去「比较减速比」核对。'],
    battery:['动力电池','在分层图中先找储能的电芯，再找贴近电芯的冷却板。前者提供电能，后者帮助带走热量。能量离开电池后，还要经过哪一级才能成为机械输出？'],
    edrive:['电驱总成','从保持静止的定子绕组找到会转动的转子，再沿输出轴找到减速齿轮。分别观察哪些部件负责电能转换，哪些部件改变转速。'],
    hybrid:['混动驱动总成','先沿电池、牵引电机和输出齿轮追一条路径。然后再从发动机出发，观察机械接合处。两种驱动方式在哪个输出端汇合？'],
    electronics:['低压电气与控制','想象踏板传感器仍有低压供电，牵引电池的高压回路已经断开。此时控制器还能读到踏板请求吗？它还能够提供持续的轮端驱动功率吗？']
  };
  const paths = {
    ice:'沿油箱、发动机、传动装置找到驱动轮。先指出燃料在哪一处变成轴上的机械功率。',
    hev:'混动模型有两条牵引来源。先沿电池与牵引电机找到轮端，再从油箱沿发动机与机械连接追到同一轮端。',
    bev:'从动力电池沿逆变器找电机，再沿减速机构找驱动轮。在哪个部件的两边，传递的量从电功率变成机械功率？'
  };
  const interfaces = {
    '动力电池':'充电时接收电能并储存。驱动时通过高压端子向功率电子装置输出直流电能，再由电机把它转换成轴上的机械功率。',
    '驱动电机':'驱动时，定子绕组接收逆变器供给的电能，转子通过输出轴把转矩和转速交给传动装置。留意从电缆换成转轴的位置。',
    '油箱':'接收并储存燃料，供油系统把燃料送给发动机。沿这段管路输送的是带有化学能的燃料。',
    '发动机':'进气与供油系统提供空气和燃料。燃烧推动活塞，连杆带动曲轴，把转矩和转速交给传动装置。',
    '传动装置':'输入轴接收动力源给出的转矩和转速，齿轮匹配两者，再把机械功率传给驱动轮。找一找轮端总转矩和车轮转速怎样随减速比变化。',
    '驱动轮':'车轴把转矩传给轮毂。轮胎与地面接触时，地面可以向轮胎施加向前的纵向力，推动车辆。',
    '控制单元':'接收踏板、传感器等送来的请求和反馈，再向执行机构发出指令。把控制指令与为车轮提供牵引能量的支路分开追踪。',
    '车身':'车身承受乘员、货物等载荷，经结构和悬架支承点传力到底盘。追踪牵引能量时，可以透过车身找到内部动力部件。'
  };
  const handoffs = {
    body:interfaces['车身'],chassis:'车身载荷经悬架传到轮端，轮胎受到的路面作用力也经转向节、控制臂等传回车身。试着从轮胎反向追踪一遍。',
    fuel:interfaces['油箱'],engine:interfaces['发动机'],gearbox:interfaces['传动装置'],battery:interfaces['动力电池'],
    edrive:interfaces['驱动电机']+' 本图把电机和减速级放在同一个总成内，总成的机械输出通向轮端。',
    hybrid:'在本课的可并联构型中，发动机可以提供机械输入，电池可以为牵引电机供能。两条驱动支路最终把转矩经共同的输出端送往驱动轮。',
    electronics:interfaces['控制单元']
  };
  const geometryObservations = {
    '车身骨架':'从乘员舱前缘沿车身纵向追踪前部结构的连接。',
    '车身覆盖件':'对比覆盖件和下方骨架的轮廓，标出需要骨架支承的位置。',
    '车门与车窗':'合拢模型，观察这个分组如何与车身开口相配。',
    '轮组与制动':'对照轮端和车身的位置，展开后再看轮端内侧哪些结构被遮挡。',
    '悬架':'从轮端追到悬架与车身的连接位置，画一条可能的传力路径。',
    '发动机与变速器':'在装配位置观察动力总成靠近哪根车轴，再分开查看它与周围结构的空间关系。',
    '燃油与排气':'沿车身前后追踪燃油和排气部件的布置，区分管路与车身承载结构。',
    '冷却系统':'先找冷却件所占的空间，再观察它与前部结构的相对位置。',
    '车架与底板':'从轮端向内追踪到车架，找出把载荷传入底板周围结构的连接。',
    '前后吸能结构':'找到前后结构与车架的连接面。要判断实际吸收了多少能量，还需要碰撞记录。',
    '座舱框架':'顺着框架边缘找支承点，观察座舱框架怎样接到底盘。',
    '发动机托架':'找出托架与底盘相接的位置。这个分组展示支承件，发动机本体未包含在装配内。',
    '车轮':'找出车轮中心，再观察轮端与悬架的连接方向。',
    '悬架与转向':'从轮端往车架追一条连接，猜测哪些连接需要允许相对运动。',
    '制动系统':'从车轮内侧观察制动件与轮端的位置，比较展开前后能辨认出的接口。'
  };
  const courses = {
    structure:'《汽车构造》的「动力和控制信号各走哪条路？」',
    gearing:'《机械原理》的「增大减速比，轮端得到什么？」',
    turning:'《车辆动力学》的「轴距与转角怎样改变转弯半径？」',
    sensing:'《传感器与测试技术》的「怎样分辨转角响应慢和测量偏差？」',
    validation:'转向台架的「全转向半径验收」',
    'electric-drive':'《电机与电力电子》的「电机怎样分别改变转速和转矩？」'
  };
  const courseHints = {
    structure:'沿接口追踪两种量。踏板传感器和控制器之间传驾驶请求。从电池经电机到轮端，传递的是能量。试着预测高压断开时哪一项读数还能变化。',
    gearing:'这门课的示例用 2,400 r/min、80 N·m 和 90% 效率。你可以先算输出转速 n入 ÷ i，再算输出转矩 T入 × i × η。把算出的两列分别与题中的约束比较。',
    turning:'低速无侧滑时，后轴中点的转弯半径 R = L / tan(δ)。尝试一次只改轴距或等效前轮转角。哪种改变能让半径更小？',
    sensing:'用同一时刻的独立量角读数作为参照。两个通道一起缓慢到位，说明车轮有响应过程。稳定后两个通道仍相差相近的角度，可以先检验零点偏差。',
    validation:'对照全转向半径与试验区上限，判断底盘能否通过。',
    'electric-drive':'永磁同步电机稳态转速 n = 60f / p。保持极对数 p 不变，先预测频率变化对转速的影响。在转速固定、负载增加的实验里，再看转矩电流怎样变化。'
  };
  const partPatterns = [
    ['hybrid',/混动驱动|混动总成|接合离合器|双电机/], ['edrive',/电驱总成|电驱动总成/],
    ['electronics',/低压|踏板|控制信号|驾驶请求/], ['body',/白车身|车门|座舱|车身/],
    ['chassis',/轮端结构|车轮悬架|悬架|轮毂|控制臂/], ['fuel',/油箱|油泵|供油/],
    ['engine',/发动机|活塞|连杆|曲轴/], ['battery',/电池|电芯|冷却板/], ['gearbox',/变速器|变速箱/]
  ];
  const topicPatterns = [
    ['parking',/泊车|倒车|车位|重规划/], ['validation',/校准|复核|容差|模型误差|[AB]\s*组|验证模型|模型.*验证/i],
    ['sensing',/传感器|测量偏差|响应慢/], ['turning',/转弯|轴距|转角|转向|狭弯|弯道/],
    ['gearing',/减速比|齿比|传动比|转矩|扭矩|车速|轮速|\d+(?:\.\d+)?\s*[∶:：]\s*1|方案达标|台架工况/],
    ['electric-drive',/电频率|极对数|转子|定子|逆变器/], ['structure',/动力路径|能量|驱动轮|高压接触器|机械功率/],
    ['atlas',/爆炸图|拆解|燃油车|混动车|纯电车|车型/]
  ];
  const firstMatch = (patterns, text) => patterns.find(([,rule])=>rule.test(text))?.[0];
  const byType = value => Object.hasOwn(vehicleNames,value) ? vehicleNames[value] : '';
  const fmt = n => n.toFixed(1);
  const validRatio = n => Number.isFinite(n) && n >= 4 && n <= 12;
  const detailRequested = q => /为什么|为啥|原理|原因|算|推导|解释|讲解|直接|举例|详细|具体/.test(q);

  function gearing(q, data) {
    // Keep the example aligned with the fixed operating point printed on the experiment.
    const measure = i => ({torque:120 * i * .94, speed:3000 / i * 2 * Math.PI * .30 * 60 / 1000});
    const describe = i => {
      const {torque,speed} = measure(i);
      return `${i}∶1 时，轮端总转矩约 ${fmt(torque)} N·m，工况车速约 ${fmt(speed)} km/h`;
    };
    const trials = Array.isArray(data.trials) ? data.trials.filter(validRatio) : [];
    const requested = q.match(/(?:减速比|齿比|传动比|试|对比|比较|换成|从|如果是)\s*(\d+(?:\.\d+)?)\s*(?:[∶:：]1)?\s*(?:和|与|或|到|、|换成|改为|变成)\s*(\d+(?:\.\d+)?)/);
    const markedRatios = [...q.matchAll(/(\d+(?:\.\d+)?)\s*[∶:：]\s*1\b/g)]
      .map(match=>Number(match[1])).filter(validRatio);
    const single = q.match(/(?:改用|改成|换成|调到|设为|齿比为|齿比是|减速比为|减速比是)\s*(\d+(?:\.\d+)?)/);
    const proposed = markedRatios.length ? markedRatios[markedRatios.length-1] : (single ? Number(single[1]) : null);
    let pair = null, hypothetical = false;
    if (requested && validRatio(+requested[1]) && validRatio(+requested[2]) && +requested[1] !== +requested[2]) {
      pair = [+requested[1],+requested[2]]; hypothetical = true;
    } else if (validRatio(proposed)) {
      const other = markedRatios.length > 1 ? markedRatios[0] : data.ratio;
      if (validRatio(other) && other !== proposed) { pair = [other,proposed]; hypothetical = true; }
      else return '按实验台固定的 3,000 r/min、120 N·m 输入工况计算，'+describe(proposed)+'。你可以记录邻近的齿比来比较变化方向。';
    }
    else if (trials.includes(data.a) && trials.includes(data.b) && data.a !== data.b) pair = [data.a,data.b];
    else if (trials.length >= 2) pair = [trials[0],trials[trials.length-1]];
    const targets = {load:[1000,0], speed:[0,52], both:[850,40]};
    const target = /兼顾|同时满足|双重/.test(q) ? targets.both : /快速行驶/.test(q) ? targets.speed : /重载/.test(q) ? targets.load : targets[data.goal];
    const compare = hypothetical || /两[个组条套种]|对比|比较|记录|方案|选哪|达标|满足|够用|取舍|兼顾|重载|最快|判断|差多少|哪个/.test(q);
    if (pair && compare) {
      const [a,b] = pair;
      const opening = hypothetical ? '按你给的两个齿比计算' : '按实验台选中的两条记录';
      let result = opening + '，' + describe(a) + '。' + describe(b) + '。';
      if (target) {
        const limits = [];
        if (target[0]) limits.push('轮端总转矩至少 '+target[0]+' N·m');
        if (target[1]) limits.push('车速至少 '+target[1]+' km/h');
        const passes = pair.filter(i=>{ const m=measure(i); return m.torque >= target[0] && m.speed >= target[1]; });
        const direction = measure(Math.max(a,b)).torque < target[0] ? '增大齿比再看转矩' :
          measure(Math.min(a,b)).speed < target[1] ? '减小齿比再看车速' : '在这两个齿比之间寻找折中';
        result += '\n\n在'+limits.join('且')+'的条件下，'+(passes.length ? passes.map(i=>i+'∶1').join('、')+' 达标。' : '这两个方案都未达标。可以'+direction+'，重新检查目标。');
      } else result += '\n\n两次试验的输入轴工况相同。先给运输任务定一个最低车速或转矩，再判断哪一条记录更合适。';
      return result;
    }
    if (compare && !pair) {
      const count = trials.length ? '目前有一条记录。' : '当前没有已保存的两组对照记录。';
      return count + (validRatio(data.ratio) ? '当前读数为 '+describe(data.ratio)+'。' : '') +
        '试着记录两种不同的减速比，保持输入工况不变，再问我“比较这两条记录”。';
    }
    if (detailRequested(q)) return '固定输入轴工作点时，轮端总转矩 = 120 × 减速比 × 0.94，轮端转速 = 3,000 ÷ 减速比。车轮每转一圈前进约 2π × 0.30 m。' +
      (validRatio(data.ratio) ? '\n\n用当前滑杆代入，'+describe(data.ratio)+'。' : '')+'减速比提高后，输出每圈能提供更大的转矩，同样时间内转过的圈数却更少。';
    return (validRatio(data.ratio) ? '滑杆在 '+describe(data.ratio)+'。' : '') +
      '先预测一下，把减速比'+(data.ratio===12?'调小':'调大')+' 0.5 时，散点会往哪个方向走？保持电机工作点不变，观察横轴车速与纵轴转矩，再记录这一组。';
  }

  function atlas(q, data, context) {
    if (data.cadTitle) {
      const selection='当前查看「'+data.cadTitle+'」。'+(data.cadGroup?'选中分组为「'+data.cadGroup+'」。':'');
      const yaris=/Yaris/i.test(data.cadTitle), sgt=/SGT01/i.test(data.cadTitle);
      if (/验证|半径|缺哪些|有效转角/.test(q)) {
        const limit=yaris ? '这份轻量碰撞网格未完整展示转向几何，无法从中推算最大有效转角。' :
          sgt ? '这个静态装配能帮助定位轮端和悬架连接。要算半径，还需要知道组装后的车轮实际能转多大。' : '';
        return selection+limit+'在相同底盘与载荷下测量轴距和等效前轮转角，用 R = L / tan(δ) 预测低速后轴中点的轨迹半径。再留出一个新的转角工况，用独立轨迹记录核对。';
      }
      const observation=Object.hasOwn(geometryObservations,data.cadGroup) ? geometryObservations[data.cadGroup] : '';
      if (yaris) return selection+'这是 2010 款 Yaris 的碰撞有限元模型。轻量版聚焦车身与动力结构。'+(observation || geometryObservations['车身骨架'])+'完整转向几何与座舱内饰未展示。';
      if (sgt) return selection+'这份原型底盘 CAD 展示车架、悬架和轮端制动部件。'+(observation || geometryObservations['车架与底板'])+'这套装配的范围没有覆盖完整外壳和发动机。';
      return selection+'先在装配状态确认所选组与相邻构件的位置，再展开观察接触面和连接点。';
    }
    if (data.plateMode === 'photo' && !data.moduleId && !data.compareType) {
      const source = (context?.facts || []).find(f=>typeof f==='string' && f.startsWith('实车资料'));
      return (source ? '当前图注为「'+source.replace(/^实车资料\s*·\s*/,'')+'」。' : '当前查看的是实车资料。')+'先从图注确认这张图拍的是车身、底盘还是拆件陈列。圈出一个能从资料确认的部件，然后切换到教学示意图核对它的上下游。照片未给出的内部连接，可以暂时标为待核实。';
    }
    const part = firstMatch(partPatterns,q) || data.moduleId;
    if (part && Object.hasOwn(assemblies,part)) return '看'+assemblies[part][0]+'。'+(/传给|接收|传递|输出什么/.test(q) ? handoffs[part] : assemblies[part][1]);
    if (byType(data.type) && byType(data.compareType)) {
      const pair = [data.type,data.compareType];
      const difference = pair.includes('hev') ? '在混动车一侧分别沿油路和电路找到输出端，再看另一辆车保留了哪一条路。' :
        '纯电车从动力电池取能，燃油车从油箱取能。沿两条路往车轮追，找出它们各自在什么位置开始传递机械转矩。';
      return '当前并排看的是'+pair.map(byType).join('和')+'。'+difference+'两种构型都要通过机械传动把转矩交给驱动轮。';
    }
    return (Object.hasOwn(paths,data.type) ? paths[data.type] : '先选一种车型，在图中分别找出储能部件、动力转换部件与驱动轮。')+
      '要检验自己的猜想，可以选「对照另一种车」，看看同一位置换成了哪种总成。';
  }

  function visibleFact(context) {
    if (!Array.isArray(context.facts)) return '';
    const facts=context.facts.map(f=>typeof f==='string' ? f :
      (f && typeof f==='object' ? [f.label || f.name, f.value].filter(v=>typeof v==='string' || typeof v==='number').join(' ') : '')
    ).filter(f=>f.trim());
    return facts.slice(0,2).join('。').replace(/([。！？])。/g,'$1');
  }
  function topicForPage(context,data) {
    if (context.topic==='project') return 'project';
    if (data.lessonId && Object.hasOwn(courses,data.lessonId)) return data.lessonId;
    const raw=String(context.topic || context.stage || '');
    const topic=raw.replace(/^learn-/,'');
    if (Object.hasOwn(courses,topic)) return topic;
    return ({'gearing-lab':'bench',explore:'atlas',atlas:'atlas',path:'path',design:'turning',validate:'validation',upgrade:'parking',courses:'courses'})[raw] || firstMatch(topicPatterns,context.title || '') || 'atlas';
  }
  function suggestedCourse(topic,data) {
    if (Object.hasOwn(courses,topic)) return topic;
    if (topic==='bench') return 'gearing';
    if (topic==='parking') return 'sensing';
    return ({gearbox:'gearing',edrive:'electric-drive',electronics:'sensing',chassis:'turning'})[data.moduleId] || 'structure';
  }
  function pathGuide(q,data) {
    if (/信号|踏板|驾驶请求/.test(q)) {
      const supply = data.type==='ice' || (data.type==='hev' && data.branch==='fuel') ? '油箱中的燃料经发动机转换成轴上的机械功率' : '动力电池经功率电子装置供电，电机输出轴上的机械功率';
      return '先问这条连接上传递什么。踏板到控制单元传递驾驶请求。'+supply+'。试着用不同颜色把这两条路径追到动力源。';
    }
    if (/已连接|连对|连错|下一站|路径顺序/.test(q) && Array.isArray(data.path) && data.path.length) {
      const route=data.type==='ice' || (data.type==='hev' && data.branch==='fuel') ? ['油箱','发动机','传动装置','驱动轮'] : ['动力电池','驱动电机','传动装置','驱动轮'];
      const i=data.path.findIndex((p,i)=>p!==route[i]);
      return '你已经连接了「'+data.path.join(' → ')+'」。'+(i>=0?'先复查第 '+(i+1)+' 格。这里应当对应'+['储能','能量转换','机械传动','轮端输出'][i]+'，你选的部件能承担这个作用吗？':data.path.length===4?'这条链从储能、能量转换、传动一直通到了轮端。可以切换构型比较共同的末段。':'目前的顺序与这条支路相符。下一格的作用是'+['储能','能量转换','机械传动','轮端输出'][data.path.length]+'。');
    }
    const named=Object.keys(interfaces).find(name=>q.includes(name)) || data.part;
    if (Object.hasOwn(interfaces,named)) return '你可以从'+named+'的接口判断。'+interfaces[named];
    return paths[data.type] || courseHints.structure;
  }
  function courseFrom(text) {
    const listed = window.VehicleCourseMap?.courses.find(course=>String(text).includes(course.name));
    if (listed) return listed.id;
    return Object.keys(courses).find(id=>String(text).includes(courses[id].split('》')[0].slice(1)));
  }
  function mappedCourseReply(q, context) {
    const map = window.VehicleCourseMap;
    const knowledge = context.knowledge;
    if (!map || !knowledge) return '';
    const {uses,selected,finder,practice} = knowledge;
    if (practice && /这道练习|随堂练习|练习.*预测|我的选项|我选的答案/.test(q)) {
      const choice = practice.prediction ? '你选了「'+practice.prediction+'」。'+practice.feedback :
        '先在当前工况选一个预测，再展开反馈核对。';
      return '这道练习问「'+practice.question+'」'+choice+'\n\n回到「'+context.title+'」后，'+selected.action;
    }
    const named = courseFrom(q);
    const reverse = /哪些.*(?:任务|场景)|(?:问题|任务|场景).*用得上|哪些.*用得上|还有哪些.*用|用在(?:哪|什么)|用到哪|应用在哪|有何应用/.test(q) ||
      (named || /这门课|这个知识点/.test(q)) && /哪些.*问题|能[干做]什么/.test(q);
    if (reverse) {
      const id = named || finder?.course || selected?.course || uses[0]?.course;
      if (id) {
        const name = map.courses.find(course=>course.id===id)?.name;
        const sameConcept = !named && selected?.course===id && /(?:这个|该)知识点/.test(q) && !/这门课/.test(q);
        let rows = map.forCourse(id);
        if (sameConcept) rows = rows.filter(use=>use.concept===selected.concept);
        if (/还有|还在|其他|其它|别的/.test(q) && selected?.course===id) rows = rows.filter(use=>use.id!==selected.id);
        if (!rows.length && selected) return '当前课件中，「'+selected.concept+'」对应「'+selected.question+'」。'+selected.action;
        return (sameConcept?'「'+selected.concept+'」':'《'+name+'》')+'可以帮你回答下面的工程问题。\n\n'+
          rows.map(use=>'• '+use.question+'　用到「'+use.concept+'」。').join('\n');
      }
    }
    if (/哪些课|哪门课|学什么|学哪|需要.*课程|哪个知识点/.test(q) && uses.length) {
      return '在「'+context.title+'」，可以按你眼前的问题选用课程。\n\n'+uses.map(use=>'• 《'+use.name+'》 · '+use.concept).join('\n');
    }
    if (selected && /知识点|这条原理|这个原理|当前实验.*知识|怎样回到|怎么应用|用这.*(?:解释|验证|判断)/.test(q)) {
      const facts = context.facts || [];
      const evidence = context.topic==='project' ? facts.find(f=>!/^正在应用|^按课程找任务/.test(f)) :
        facts.find(f=>/^(当前减速比|正在观察|当前选择|预测最小半径|全转向台架记录|样例台架记录|经验证的半径)\s*[ ·]/.test(f));
      return '在「'+context.title+'」用到《'+selected.name+'》的「'+selected.concept+'」。'+selected.explanation+
        '\n\n'+(evidence ? '页面上可以核对「'+evidence+'」。' : '')+selected.action;
    }
    return '';
  }
  function courseGuide(q,context,page,inferred) {
    const data=context.data || {};
    const facts=(context.facts || []).filter(f=>typeof f==='string');
    if (page==='courses' && /当前任务/.test(context.summary || '')) {
      const listed=facts.map(courseFrom).filter(Boolean);
      if (listed.length) {
        const uses = {
          structure:'用汽车构造标出车辆已有的部件和接口',
          gearing:'用机械原理解释传动或转向机构怎样运动',
          turning:'用车辆动力学从轴距和转角预测轨迹',
          sensing:'用传感器与测试技术判断哪些量需要测、如何比对读数',
          validation:'用转向试验的半径读数核对场地约束',
          'electric-drive':'用电机与电力电子解释输入电能如何变成机械输出'
        };
        return context.summary.replace(/\s*·\s*/,'「')+'」用得上这些课程。'+listed.map(id=>uses[id]).join('，')+'。先找出你卡住的是部件、预测还是证据，再打开相应的知识点。';
      }
    }
    const target=courseFrom(q) || data.lessonId || courseFrom(context.title) || suggestedCourse(inferred || page,data);
    if (!Object.hasOwn(courses,target)) return '';
    if (/哪些.*(?:任务|场景)|哪些.*应用|工程任务|用在|用到|用得到|能干什么|应用在哪/.test(q)) {
      const rows = window.VehicleCourseMap?.forCourse(target) || [];
      return rows.length ? rows.map(use=>'• '+use.question+'　'+use.concept).join('\n') :
        '在「按课程找任务」中选这门课，可以逐项打开对应的工程问题。';
    }
    if (page==='courses' || !data.lessonId) return '可以打开'+courses[target]+'。'+courseHints[target];
    const prediction=facts.findIndex(s=>s.startsWith('我的预测'));
    if (prediction>=0 && facts[prediction+1]) return facts[prediction]+'。'+facts[prediction+1]+'\n\n'+courseHints[target];
    return (context.summary?'这一轮要判断的是「'+context.summary+'」。\n\n':'')+courseHints[target];
  }
  function parking(q,context) {
    const facts=(context.facts || []).filter(f=>typeof f==='string');
    if (/接口|感知|执行|控制|传感器/.test(q)) return '设想车尾正接近障碍。后向近距测距告诉车还有多远，轮速和转角反馈帮助判断车正沿哪条弧线走。接下来谁能改变轨迹、谁能停车？需要可控转向、倒车驱动和制动三个执行接口。';
    const bay=({open:'常规入口',tight:'紧凑入口'})[context.data?.bay];
    const readings=facts.filter(s=>/^(样例台架记录|经验证的半径|入口允许上限)\s*·/.test(s));
    return (bay?'当前选中'+bay+'。':'')+(readings.length ? readings.join('，')+'。\n\n' : '')+'这道题固定了单段倒车轨迹，净空已核对。比较车辆的最小半径和入口允许上限。前者超过上限时，这条轨迹无法通过，应保持停车并重新规划。';
  }
  function checkConjecture(context) {
    const data=context.data || {};
    const claim=(context.facts || []).find(f=>typeof f==='string' && f.startsWith('我想验证'));
    const evidence=gearing('比较两条记录',data);
    if (!claim || !Array.isArray(data.trials) || !data.trials.includes(data.a) || !data.trials.includes(data.b) || data.a===data.b) return evidence;
    const [low,high]=[data.a,data.b].sort((a,b)=>a-b);
    return '你的猜想是「'+claim.replace(/^我想验证\s*·\s*/,'')+'」。'+evidence+'\n\n从 '+low+'∶1 到 '+high+'∶1，轮端总转矩上升、工况车速下降。先对照你猜的变化方向。如果猜想还涉及能耗、爬坡或实车表现，这两条固定工况的记录不足以检验那一部分。';
  }
  function projectGuide(q,context) {
    const teaching = {
      requirements:[
        '把用车任务变成三项可复测的门槛：装多少有效载荷、一次补能要行驶多少公里、满载要通过多大的坡度。给每个数字同时写上单位和测试工况。',
        '如果样车只在空载时通过坡道，这条记录能用于哪一项验收？'
      ],
      architecture:[
        '从储能装置沿动力链追到车轮，再标出控制器的请求和反馈。换成燃油、纯电或并联混动时，储能与动力转换的总成会变，轮端和承载结构仍要与所选方案配合。',
        '换一种构型后，哪一个总成接口和哪一项整车指标需要在系统设计时重新核对？'
      ],
      systems:[
        '固定需求和动力构型，一次只改一个选项。先看车架和动力装置怎样占用质量预算，再比较满载牵引表现和单次补能行程。用（预测值−要求下限）÷ 要求下限比较三项指标各自的余量比例。',
        '保持其他选项不动，仅更换车架，哪一项余量会先发生变化？'
      ],
      manufacture:[
        '核对安装板对应的动力构型和两孔中心距。首件检验要把同一基准下的孔距读数与图样允许区间比较。自制和采购件都要保留这条记录，超出区间时先处理零件再交付。',
        '把当前孔距和允许区间放在一起，这块安装板可以交给装配吗？'
      ],
      assembly:[
        '先核对合上检修盖的时机，动力模块安装时要留有可接近的开口。再检查轮速信号和控制器的配置是否匹配。前一类问题要改装配顺序，后一类要核对接口。',
        '从本轮检查信息判断，应该先调整装配次序，还是核对轮速反馈的配置？'
      ],
      acceptance:[
        '逐项对齐原始要求、当前配置的模型预测和本轮模拟记录。以记录判定达标，再用记录与预测的差解释模型误差。载荷差距先查质量预算，行程差距先查储能和能耗，满载爬坡差距先查传动与整车质量。',
        '选一项余量最小的指标，你会带哪条记录回到哪个工作包复核？'
      ]
    };
    const {step,feedback,prerequisite,process} = context.data || {};
    if (process) {
      const {settings,latest,checks,changed}=process;
      const current='当前设置为'+settings.join('，')+'。';
      const prior=latest?'最近一次运行'+(latest.setup?'使用「'+latest.setup+'」':'')+'，得到「'+latest.summary+'」。':'还没有这一步的运行记录。';
      const rerun=changed?'新设置需要再运行一次才能得到对应的读数。':'';
      if (step==='manufacture') {
        const check=checks.find(row=>row.observation);
        const reading=check?'该件的图样要求为 '+check.target+'，模拟检验得到 '+check.observation+'。':'运行首件检验后，用测得的中心距和图样允许范围判断能否装配。';
        const hint=check?.pass===false?'在同一加工方式下，用目标中心距减去上次测量值，把这项带符号的补偿量加到上次设定上，再试制一件。':'检验时应当记录两孔中心距。自制和采购件都需要与同一份接口图样核对。';
        return current+'\n\n'+prior+reading+'\n\n'+rerun+hint;
      }
      const failed=checks.find(row=>row.pass===false);
      let hint='先定位车架，检查后续工序各自需要哪些连接。排好工序后运行联调，逐步查看执行记录。';
      if (/轮速|标定|脉冲|圈数/.test(q)) hint='在「转动轮端并采样」这一步，把收到的脉冲数除以模拟转动圈数，得到控制器应使用的每转脉冲数。';
      if (failed) hint='这次运行首先未通过「'+failed.label+'」。'+latest.text;
      return current+'\n\n'+prior+rerun+'\n\n'+hint;
    }
    let [hint,next] = teaching[step] || teaching.requirements;
    let match;
    if (/载荷|质量|称重/.test(q)) match=/载荷|质量|称重/;
    else if (/行程|补能|续航/.test(q)) match=/行程|补能|续航/;
    else if (/传动比|坡度|爬坡/.test(q)) match=/速比|传动比|爬坡|坡度/;
    else if (/孔|加工|首件|外购/.test(q)) match=/孔|规格|工艺|批次|采购/;
    else if (/轮速|接口|联调/.test(q)) match=/轮速|接口|脉冲|装配/;
    if (step==='systems' && /齿比|速比|传动比|爬坡/.test(q)) {
      hint='在固定输入转矩下，提高总传动比会增大轮端转矩。把轮端转矩除以轮胎半径，可估计牵引力，再与满载时的行驶阻力比较。相同输入转速下，传动比提高也会降低车速。';
      next='保持同一车架对比两种传动比，哪一套有足够的满载爬坡余量？';
    } else if (step==='assembly' && /轮速|脉冲|反馈/.test(q)) {
      hint='控制器用每圈脉冲数把脉冲频率换算成轮速。同样的实际轮速，如果轮端编码与控制器预期的每圈脉冲数不同，控制器得到的轮速就会偏高或偏低。';
      next='样车的轮端输出和控制器输入，使用的是同一个每圈脉冲数吗？';
    } else if (step==='acceptance' && /模型|预测|偏差/.test(q)) {
      hint='先确认预测和模拟记录对应同一辆样车、同一版配置和相同工况，再看差值。判定模型偏差看预测与记录；判定样车达标看原始要求与模拟记录。改动总成或参数后应重新生成对应的记录。';
      next='从这一版样车选一项指标，你会怎样分别判断预测误差与验收余量？';
    }
    const facts = (context.facts || []).filter(text=>typeof text==='string' && text!==feedback && !/^正在应用|^按课程找任务|^工作包预览/.test(text));
    const matching = match && facts.filter(text=>match.test(text));
    const evidence = (matching?.length ? matching : facts).slice(0,2);
    return [prerequisite ? '正在预览这个工作包。要生成本车的记录，先完成「'+prerequisite+'」。' : '',
      evidence.length ? (prerequisite?'预览中显示':'当前页面显示')+'「'+evidence.join('」，「')+'」。' : '',feedback || '',hint,next].filter(Boolean).join('\n\n');
  }
  const experimentActions = {
    load:'保持坡度、动力和传动比不变，只改「加配重」的载荷，再运行。到「运行路段」对照所需牵引力和牵引力余量。',
    slope:'保持载荷和输入转速不变，只改「设坡度」。对照两次的牵引力余量，并检查两次是否都完成了同一段路。',
    power:'保持路段和载荷不变，只改「接通动力」的可用转矩百分比。比较轮端可用牵引力，观察何时足以维持工况。',
    drive:'保持本段的输入转速、时长和工况不变，在传动总成换一档传动比，再跑同一序列。比较轮端参考车速和牵引力余量。',
    calibrate:'在一个成功运行的路段后读取轮速，再接入「标定轮速计」和第二个「读取轮速」。只改每转脉冲数，对照两次的仪表车速。',
    read:'在「读取轮速」的回放中对照轮端参考车速和仪表车速。两者有偏差时，查看此前「标定轮速计」设置的每转脉冲数。'
  };
  function compareExperiments(before,after) {
    const changes=[];
    const a=before.vehicle,b=after.vehicle;
    if (a.ratio!==b.ratio) changes.push('传动比 '+a.ratio+'∶1 → '+b.ratio+'∶1');
    if (a.type!==b.type || a.frame!==b.frame || a.energy!==b.energy) changes.push('整车配置由「'+a.label+'」变为「'+b.label+'」');
    if (a.installedCount!==b.installedCount || (!changes.length && a.signature!==b.signature)) changes.push('装入的总成有变化');
    const labels={mass:['载荷','kg'],grade:['坡度','%'],percent:['可用转矩','%'],rpm:['输入转速','rpm'],seconds:['时长','s'],pulses:['仪表标定','脉冲/转']};
    if (before.steps.length===after.steps.length && before.steps.every((node,i)=>node.id===after.steps[i].id)) {
      after.steps.forEach((node,i)=>{
        for (const [key,to] of Object.entries(node.params)) {
          const from=before.steps[i].params[key];
          if (from===to || !labels[key]) continue;
          const [label,unit]=labels[key];
          changes.push('第 '+(i+1)+' 步的'+label+' '+from+' → '+to+' '+unit);
        }
      });
    } else changes.push('模块数量或排列顺序有变化');
    const readings=[];
    for (const key of ['forceMargin','referenceSpeed','indicatedSpeed','wheelWork','distance']) {
      const right=after.outputs.find(row=>row.key===key);
      const left=before.outputs.find(row=>row.key===key && row.unit===right?.unit);
      if (right && left) readings.push({changed:left.value!==right.value,text:right.label+' '+left.value+' → '+right.value+' '+right.unit});
    }
    const lines=readings.sort((x,y)=>Number(y.changed)-Number(x.changed)).slice(0,3).map(row=>row.text);
    const conditions=changes.length?changes.slice(0,4).join('，'):'两份记录采用同一套配置、动作和参数';
    const status=[before,after].filter(run=>!run.ok).map(run=>'「'+run.title+'」'+run.summary);
    return ['按「'+before.title+'」到「'+after.title+'」的顺序比较，'+conditions+'。',...status,
      lines.length?'两次都有记录的量包括'+lines.join('，')+'。':'',
      changes.length>1?'多项条件同时改变了。复跑时固定其他条件，才能单独解释一个参数的影响。':''].filter(Boolean).join('\n\n');
  }
  function experimentGuide(q,context) {
    const {selected,car,active,reference,replay,latestFailure,changed,sequence=[]}=context.data?.experiment || {};
    const stale=changed?'当前样车或编排已改动，以下读数来自「'+active.title+'」保存时的配置。\n\n':'';
    const readingText=rows=>(rows || []).map(row=>row.label+' '+row.value+' '+row.unit).join('，');
    let id=selected?.id || 'slope';
    if (/传动比|减速比|齿比/.test(q)) id='drive';
    else if (/坡度|上坡/.test(q)) id='slope';
    else if (/载荷|配重/.test(q)) id='load';
    else if (/标定|脉冲/.test(q)) id='calibrate';
    const action=experimentActions[id];
    if (/课程|知识点|哪门课|有哪些课|学什么/.test(q)) {
      if (!selected) return '点选试验序列中的一个模块，右侧会显示它的参数和课程卡。可以先选择「运行路段」，观察它怎样把传动总成的输入转速换算成轮端车速。';
      const course='「'+selected.name+'」用到《'+selected.course+'》中的「'+selected.concept+'」。';
      if (/还有|还在|还能|哪些.*(?:任务|场景)|其他.*(?:问题|任务)/.test(q) && selected.applications?.length) {
        return course+'这门课也能回答这些问题。\n\n'+selected.applications.map(question=>'• '+question).join('\n');
      }
      return course+(selected.explanation || '')+'\n\n'+experimentActions[selected.id];
    }
    if (/如果|假如|为什么.*(?:不变|没变|不降|下降|会变|降低)|增大.*(?:怎样|怎么|会)|增加.*(?:怎样|怎么|会)/.test(q)) {
      const explanation={slope:'坡度增大，克服重力所需的牵引力增加。只要还有足够余量，模型仍按设定转速行驶。一旦余量小于零，本段运行就会中断。',
        load:'同一斜坡上增加配重，克服坡道和滚动阻力需要更大的牵引力。牵引力足够时，给定输入转速和传动比仍决定相同的车速。',
        drive:'输入转速相同时，增大总传动比会降低轮端转速。在相同输入转矩上限下，轮端可用牵引力则会增加。',
        calibrate:'控制器用脉冲频率除以标定的每转脉冲数来换算轮速。对同一段信号，增大标定值会降低显示的仪表车速，轮端参考车速保持原值。'};
      if (explanation[id]) return explanation[id]+'\n\n'+action;
    }
    if (/设计.*(?:对照|试验)|只改|怎样验证|我想验证|会怎样|会怎么|怎么对照/.test(q)) {
      return (car?.label?'使用当前方案「'+car.label+'」。':'')+(active?'保留「'+active.title+'」作参照。':'先运行一次作为参照。')+action;
    }
    if (/上一次失败|上次失败|最近.*(?:失败|中断|中止)/.test(q)) {
      if (!latestFailure) return '当前保留的试验里还没有中断的模块。执行序列后，如果某一步缺少输入条件，回放会停在那一步并显示原因。';
      const row=latestFailure.failure;
      return '最近中断的是「'+latestFailure.title+'」第 '+row.position+' 步「'+row.name+'」。'+row.message+(row.readings.length?'\n\n'+readingText(row.readings)+'。':'');
    }
    if (/比较|对照|对比|差异|两[份次组条].*(?:变化|有什么不同|记录)/.test(q)) {
      if (reference && active) return stale+compareExperiments(reference,active);
      return (active?'当前只选中「'+active.title+'」。可以从「对照」选择另一份已有记录，或只改一个条件后再运行。':'先保留一次运行记录，再只改一个条件做第二次运行。')+action;
    }
    if (/回放|这一步.*(?:读|量到)|当前步/.test(q) && replay) {
      return stale+'「'+active.title+'」回放到第 '+replay.position+' 步「'+replay.name+'」。'+replay.message+
        (replay.readings.length?'\n\n这一步记录了'+readingText(replay.readings)+'。':'');
    }
    if (active && /中止|失败|停止|停了|停在|中断|修正|错误|补救|修复|没跑|不动/.test(q)) {
      const row=active.failure;
      if (row) return stale+'「'+active.title+'」第一次中断在第 '+row.position+' 步「'+row.name+'」。'+row.message+
        (row.readings.length?'\n\n这一步记录了'+readingText(row.readings)+'。':'');
      return stale+'「'+active.title+'」'+(active.ok?'已完成。':'已执行到序列末尾。')+active.summary;
    }
    if (/实测|验收|能耗|电耗|耗油/.test(q)) {
      return (car?.mode?car.mode+'。':'')+'这里按运行时的样车配置和各段工况计算轮速、行程与轮端机械功。辨认配置后，可以把该版本的预测带到试制与验收区，与同一辆样车的模拟验收记录核对。轮端机械功只计算克服行驶阻力所做的功，估算电耗或油耗还需要动力系统效率。';
    }
    if (!active && /中止|失败|读数|结果|记录|回放/.test(q)) return '当前还没有运行记录。点击「运行试验」，再在记录里选择要查看的步骤。'+(selected?'现在选中的是「'+selected.settings+'」。':'');
    if (active && /结果|记录|读数|得到了|跑了|跑过|这次运行/.test(q)) {
      return stale+'「'+active.title+'」使用「'+active.vehicle.label+'」。'+active.summary+
        (active.ok?'\n\n'+readingText(active.outputs)+'。':'');
    }
    if (selected) return '当前选中「'+selected.settings+'」。'+selected.detail+'\n\n'+action;
    return sequence.length?'当前序列为'+sequence.join(' → ')+'。运行后，点选任一步回放它产生的记录。':
      '先拖入「接通动力」和「运行路段」，在末尾接上「读取轮速」。点击运行试验，再逐步回放这三个模块。';
  }
  function buildGuide(q,context) {
    const build=context.data.build || {};
    const {part,partName,installed,variant,blockedBy=[],removalBlockers=[],stack=[],pinned=[],metrics=[]}=build;
    if (!partName) return '点选整车图上的一个总成，或从总成列表选择。它的安装接口、可用方案和课程卡会一起出现。';
    const status='当前选中'+partName+'，'+(installed?'已装入':'待装入')+(variant?'，配置为「'+variant+'」':'')+'。';
    if (/展开了|已展开|打开了哪些|展开的.*(?:知识|课程)/.test(q)) {
      const expanded=build.expanded || [];
      return expanded.length?'当前展开的卡片有'+expanded.map(row=>'《'+row.course+'》的「'+row.concept+'」').join('、')+'。':
        '可以展开'+partName+'的课程卡查看具体知识点，多张卡能同时对照。';
    }
    if (/收藏|收集|我的知识|我的学习栈|我的课程栈|已叠入|我.*叠了|学习栈.*(?:有|存)|已保存.*知识/.test(q)) {
      return pinned.length?'已收集的知识点如下。\n'+pinned.map(row=>'• '+row.part+' · 《'+row.course+'》 · '+row.concept).join('\n'):
        '打开当前总成的一张课程卡，选取想保留的知识点，即可在其他总成上继续查看。';
    }
    if (/课程|知识点|学什么|学哪|哪门课|相关|还和哪/.test(q) || stack.some(row=>q.includes(row.course))) {
      const chosen=stack.find(row=>q.includes(row.concept)) || stack.find(row=>q.includes(row.course)) ||
        stack.find(row=>row.course===build.activeCourse && row.concept===build.concept);
      const reverse=/哪[些个].*(总成|部件|组件|模块)|还和哪|还在哪|还用在/.test(q);
      if ((chosen || reverse) && stack.length) {
        const row=chosen || stack[0];
        const related=(row.relatedParts || []).filter(name=>name!==partName);
        const step=row.action?'可以这样验证：'+row.action:'';
        const elsewhere=related.length?'这门课程也用于'+related.join('、')+'。点选其中一个总成，可以看到它对应的知识点。':'这张卡对应当前总成的这个工程问题。';
        return '在'+partName+'上，《'+row.course+'》用到「'+row.concept+'」。'+(row.explanation || '')+'\n\n'+(reverse?elsewhere:step || elsewhere);
      }
      return stack.length?partName+'的课程卡可以按下列顺序展开。\n\n'+stack.map(row=>'• 《'+row.course+'》 · '+row.concept).join('\n')+
        (stack[0].action?'\n\n先试第一张卡上的动作：'+stack[0].action:''):status;
    }
    if (/拆下|拆除|卸下|拆出|拆回/.test(q)) {
      if (!installed) return status+'这个总成尚未装进样车，可以继续查看它的接口或更换可选配置。';
      if (removalBlockers.length) return status+'要拆出它，先处理依赖它的'+removalBlockers.join('、')+'。可以从这些总成逐一拆回，观察可操作的接口如何改变。';
      return status+'当前没有其他已装总成依赖它。拆出后，对照已装数量和已装质量，再重新装入。';
    }
    if (/先装|装入|装上|准备|下一步|下一个|接着装|怎么装|如何装|能.*装|为什么.*装/.test(q)) {
      if (installed && build.nextPart) return status+'接下来可以装「'+build.nextPart+'」。选中它，观察图上的装车位置，再用它的课程卡解释与现有总成的连接。';
      if (installed && build.installedCount===build.partCount) return status+'七个总成已经装齐，可以把当前配置带入整车项目，继续试制并核对样车。';
      if (!installed && blockedBy.length) return status+'先装入'+blockedBy.join('、')+'，再回到'+partName+'查看安装状态。'+
        '装好后对照装入前后的已装质量，确认本次操作改变了哪一项读数。';
      return status+(installed?'在整车图或总成列表里选一个待装件，查看它的前置连接。':'它需要的前置连接已经就绪。装入后查看整车图上位置和已装质量的变化。');
    }
    if (/验收|实测|读数的?来源|验证预测|能上路/.test(q)) {
      return status+'搭建台用当前候选配置计算整车性能。装齐总成后，将方案带入整车项目。试制和装配完成后，在同一版样车、同一载荷下分别查看模拟试验记录与冻结预测的差值。';
    }
    const ideas={
      body:'这辆教学样车的上盖会遮住动力模块的装配口。先在展开图上找到动力总成、电控线束和传动装置，再收拢视图，判断盖上以后还能接近哪些接口。',
      frame:'载荷预算取决于车架许用总质量与设计整备质量之差。加强车架会增加自身质量，同时改变许用总质量。固定动力和储能方案，再比较两种车架的预测有效载荷。',
      drive:paths[context.data.type] || '从总成输入端沿能量路径找到机械输出轴，观察它与传动总成怎样相连。',
      energy:'保持车架与传动比相同，比较两档储能。更多可用能源能增加单次补能行程，也会增加储能模块质量，改变载荷余量。注意容量与每百公里消耗是否使用一致的能源单位。',
      transmission:'固定动力源的输入转矩时，轮端转矩约等于输入转矩乘以总传动比和传动效率。轮胎半径不变时，较大的轮端转矩带来较大的牵引力。保持车架和储能方案不变，选另一档传动比，观察满载爬坡预测。',
      wheels:'轮端转矩除以轮胎有效半径，得到理想牵引力。在附着充足的教学工况下，将它与满载坡道上的阻力比较。沿车轮向内点选传动总成，可以追溯轮端转矩来自哪里。',
      control:'比较轮速传感器每转输出的脉冲数与控制器每转预期的脉冲数。两者一致时转一圈才应回读一圈。虚拟装配后的接口联调可以检验这个关系。'
    };
    const readings=metrics.map(row=>row.label+' '+row.value);
    return status+(ideas[part] || '')+(readings.length?'\n\n当前读数为'+readings.join('、')+'。已装质量统计装入的总成，性能预测按当前方案整车装齐后计算。':'');
  }
  function reply(question, context = {}, history = []) {
    const q=String(question || '').trim(), data=context.data || {}, page=topicForPage(context,data);
    const previous = Array.isArray(history) ? [...history].reverse().find(m=>m?.role==='user' && (m.content || m.text)!==q) : null;
    const follow = /^(那|那么|能否|可以|请)?\s*(再说说|继续|展开|再具体|说具体|举个例|为什么|为啥|再解释|怎么算|怎么验证|然后呢|详细|还是不懂|没[看听弄]懂)[一两点些下吗呢吧啊么？?！!。\s]*$/.test(q);
    const priorQuestion = follow && previous ? String(previous.content || previous.text || '') : '';
    const scope = q+' '+priorQuestion;
    if (context.topic==='experiment') return experimentGuide(scope,context);
    if (context.topic==='build') return buildGuide(scope,context);
    const applied = mappedCourseReply(scope,context);
    if (applied) return applied;
    if (page==='project') return projectGuide(scope,context);
    const part = firstMatch(partPatterns,scope);
    const inferred = firstMatch(topicPatterns,scope);
    const suggested = Array.isArray(context.prompts) && context.prompts.includes(q);
    const pageHelp = suggested || follow || /怎么开始|怎么学|下一步|怎么探索|给.*提示|如何观察|怎么做|怎么看|怎么理解|该怎么|能举例|这意味着什么|选项|哪里错|怎么选|为什么会这样|还要什么|怎么证明|怎么验证|能否比较|怎么比较|比较一下|区别|共同点|相同点|不同点|当前|这一[步题页]|这[两种组个]|先看|帮我|提示|提个问题|观察什么|哪里入手|我该|^你好[！!。\s]*$/.test(q);
    if (/课程|知识点|学什么|学哪|哪门课|需要哪些课|哪些.*(?:工程任务|应用场景)/.test(scope) || (page==='courses' && suggested)) {
      return courseGuide(scope,context,page,inferred);
    }
    if (page==='bench' && /猜想|假设|我想验证/.test(scope)) return checkConjecture(context);
    if (page==='atlas' && (suggested || data.plateMode==='photo' || data.cadTitle) && (suggested || part || inferred || pageHelp || /几何|半径|部件|车轮|内饰|座椅|仪表|外壳|车架|轮端|有限元|碰撞/.test(scope))) return atlas(scope,data,context);
    if (page==='path' && (suggested || pageHelp || Object.keys(interfaces).some(name=>scope.includes(name)) || /已连接|连对|连错|下一站|路径顺序|信号|动力/.test(scope))) return pathGuide(scope,data);
    if (page==='parking' && (suggested || inferred==='parking' || /接口|车位|当前约束/.test(scope))) return parking(scope,context);
    if ((context.topic==='design'||context.topic==='validate') && /记录|验证|实测|证据|校正/.test(scope)) return '在转弯试验中运行全转向台架，读取后轴中点半径，再与场地允许上限 3.50 m 比较。';

    if (!inferred && !part && !pageHelp && !/两条记录|两[个种组]方案|我的方案|达标|兼顾|牵引|快慢|我的预测|实测|证据|换成\s*\d|改用\s*\d|改成\s*\d|调到\s*\d/.test(q)) {
      const prompt=Array.isArray(context.prompts) && context.prompts.find(p=>typeof p==='string');
      return '离线提示可以解读这份课件里的车型、参数与实验记录。'+(prompt ? '可以从“'+prompt+'”继续，也可以点开一个感兴趣的总成。' : '例如，可以问“减速比改变后，轮端转矩为什么变化？”');
    }
    if (page==='bench' && ((!inferred && !part) || inferred==='gearing')) {
      if (follow && priorQuestion && !/怎么验证|然后|下一步/.test(q)) {
        return gearing('解释计算过程',data) + '\n\n你可以用散点图检查这条关系。若车轮半径和输入工况都保持不变，轮端总转矩与工况车速的乘积应大致相同，显示值有四舍五入。';
      }
      return gearing(scope,data);
    }
    const topic = inferred || (part?'atlas':page);
    if (topic==='atlas') return atlas(scope,data,context);
    if (topic==='path') return pathGuide(scope,data);
    if (topic==='parking') return parking(scope,context);
    if (topic==='validation' && !data.lessonId) return '先运行全转向试验，读取所选底盘的半径，再与场地上限 3.50 m 比较。记录这个半径，之后可以用它检查泊车入口。';

    if (topic==='turning' && page==='turning' && !data.lessonId) {
      const fact=visibleFact(context);
      return (fact ? '你现在看到的是'+fact+'。\n\n' : '')+courseHints.turning+'最后与入口允许的半径比较。';
    }
    if (topic==='courses') return '你可以从想解决的现象反查课程。齿比与轮端转矩对应机械原理，窄弯半径对应车辆动力学，试车读数与验收判据对应测试技术。你想预测哪一种变化？';
    if (Object.hasOwn(courseHints,topic)) return courseHints[topic];
    return atlas(scope,data,context);
  }
  window.MotorTutorGuide = {reply};
})();
