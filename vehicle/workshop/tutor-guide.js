/* Motor Lab reference tutor. Uses the existing same-origin Motor Lab tutor-server.mjs protocol. */
(() => {
  'use strict';

  const vehiclePaths = {
    hev: '48 V 电池向皮带式启动发电机供电，助力汇入发动机曲轴，经六速变速器传至前轮。减速时沿已接合的传动链反向回收。',
    bev: '在 Accent 纯电版中，动力电池输出直流电，电机控制器调节电机电流，电驱动总成经机械传动把转矩送到驱动轮。沿图分别找储能、控制和机械输出的位置。',
    ice: '这辆 Accent 燃油版的油箱储存汽油。前置发动机把燃料的化学能转成曲轴机械功，经变速器与前半轴驱动前轮。图中的发动机和变速器共用一个总成轮廓。'
  };
  const lessons = {
    isg:'观察皮带与曲轴。电池端的功率要扣除转换损耗才是曲轴助力。',battery48:'先算功率乘以时间，再除以可用容量，预测 SOC 下降多少。',
    engine: '沿发动机的输出找到变速器，再沿半轴找前轮。发动机把燃料中的能量转为机械功，变速器改变输出转速与转矩的组合，两者承担的功能不同。',
    powertrain: '动力电池经控制器向电机供电，电机的轴输出机械功。沿输出轴找减速机构，再找轮端。相同输入转速下，较大的减速比会降低轮端转速，提高理想轮端转矩。',
    battery: '电池包位于前后轴之间。串联主要提高端电压，并联主要增加安时容量。名义能量可用“额定电压 × 安时容量”估算；回到合拢位置可检查包体和车架的布置关系。',
    controller: '电机控制器接收转矩请求，通过逆变器调节电机电流。在图中先认出电池侧和电机侧，再区分传递电能的连接与传递指令的连接。',
    tank: '油箱负责储存燃料。合成整车看它与后地板的关系，再沿车辆纵向找前置发动机。安装设计既要给油箱留出空间，也要避免与高温排气管过近。',
    exhaust: '沿车底从发动机排气侧追踪至尾部消声器。管径、长度和弯曲会影响压降；与地板及油箱的相邻位置涉及热隔离。旋转模型对照走向和间隙。',
    cooling: '散热器让冷却液通过管壁、翅片与空气换热，风扇提高流经翅片的空气流量。将散热器合回车头，看空气从哪个方向流入，也看风扇与散热器怎样配合。',
    frame: '车架或车身骨架提供其他总成的安装基准，也把悬架支点和动力总成支座处的载荷传入车身。先在合拢位置找支点，再展开覆盖件观察承载结构仍在哪里。',
    body: '合成整车看轮拱与车轮的相对位置，再展开外覆盖件。外形边界、门缝和安装间隙要和骨架、车门及运动件配合；整车图可用于识别这些接口。',
    frontAxle: '从前轮向内依次找轮毂、转向节和悬架连接点。轮胎接地力经这些连接传到车身，制动时还需传递制动力。旋转视图，区分轮胎转动与悬架运动。',
    rearAxle: '从后轮向车身追踪轮端、后悬架及其支点。悬架传递垂向和纵向载荷，也允许一定行程；后桥是否同时传递驱动转矩，取决于本车的动力构型。',
    wheel: '轮胎把轴上的转矩转成路面上的纵向力。忽略滑移时，车速约等于车轮角速度乘滚动半径；给定轮端转矩时，理想牵引力约等于转矩除以半径，实际还受附着限制。',
    steering: '从方向盘沿转向柱和连接件向前轮追踪。转向机构传递运动并改变车轮朝向，轮端还需允许悬架上下运动。合拢检查它与前悬架的空间关系。'
  };
  const aliases = {skin:'body',cas:'body',front2:'frontAxle',frontaxle:'frontAxle',rearaxle:'rearAxle',reararms:'rearAxle',frontwheelL:'wheel',frontwheelR:'wheel',rearwheelL:'wheel',rearwheelR:'wheel'};
  const moduleLessons = {
    frame:'车架提供安装基准，其他总成的支座和载荷都要由它承接。',
    drive:'动力总成产生机械输出；动力源及它驱动的车轴随构型变化。',
    transmission:'传动总成负责把输入转矩经齿轮或半轴送到轮端，安装时要先建立上游接口。',
    energy:'储能总成提供动力源所需的能量。油箱与电池的输出介质和连接方式不同。',
    wheels:'轮端和悬架将车轮接地力传给车身，也保留车轮转动和悬架行程。',
    control:'电控与线束传递控制指令、传感信息和相应供电，各端需要匹配连接。',
    body:'覆盖件的安装要给内部连接、装配与检修留出空间，可在整车图上合拢检查。'
  };

  const join = values => (values || []).join('、');
  const text = (value, limit = 500) => typeof value === 'string' ? value.trim().slice(0,limit) : '';
  const list = values => Array.isArray(values) ? values.map(v => text(v,100)).filter(Boolean).slice(0,12) : [];
  const courseRecord = value => value && typeof value === 'object' ? {name:text(value.name,100),knowledge:text(value.knowledge,200)} : null;
  const number = value => Number.isFinite(value) ? value : null;

  // Retain only the public fields used on this layout, never DOM text, model payloads or source records.
  function snapshot(raw = {}) {
    raw=raw||{};
    const p=raw.part, a=raw.assembly, v=a?.variant;
    return {
      type:raw.type==='hev'||raw.type==='hybrid'?'hev':raw.type==='ice'?'ice':'bev',
      activity:'从整车图选择总成，完成该车型的模块实验，再用通过的方案配置整车、进行虚拟试车。台架和路试读数来自教学模型。',
      car:text(raw.car,120),stage:['road','systems','telemetry','overview','assembly','parts','grade','experiment','project'].includes(raw.stage)?raw.stage:'overview',
      topic:text(raw.topic,80),title:text(raw.title,120),
      task:raw.task?{title:text(raw.task.title,180),question:text(raw.task.question,260),
        criterion:text(raw.task.criterion,450),mode:text(raw.task.mode,32),course:text(raw.task.course,330)||list(raw.task.courses).join('、'),
        controls:list(raw.task.controls),metrics:list(raw.task.metrics),checks:list(raw.task.checks),
        previous:list(raw.task.previous),feedback:text(raw.task.feedback,600),passed:typeof raw.task.passed==='boolean'?raw.task.passed:null,
        dirty:raw.task.dirty===true}:null,
      part:p?{id:text(p.id,90),name:text(p.name,100),description:text(p.description),
        courses:(Array.isArray(p.courses)?p.courses:[]).map(courseRecord).filter(Boolean).slice(0,6),modules:list(p.modules)}:null,
      course:courseRecord(raw.course),
      assembly:a?{id:text(a.id,90),name:text(a.name,100),summary:text(a.summary),installed:a.installed===true,
        installedNames:list(a.installedNames),count:number(a.count),total:number(a.total),
        blockedBy:list(a.blockedBy),removalBlockers:list(a.removalBlockers),prerequisites:list(a.prerequisites),
        readyNames:list(a.readyNames),feedback:text(a.feedback,320),feedbackTone:text(a.feedbackTone,20),
        variant:v?{label:text(v.label,100),value:text(String(v.value??''),120),options:list(v.options)}:null}:null
    };
  }

  function typeName(c) { return c.car || {hev:'Accent 48 V 轻混',ice:'Accent 燃油版',bev:'Accent 纯电版'}[c.type]; }
  function observation(c) {
    const p=c.part;
    return p ? lessons[aliases[p.id]||p.id] || p.description : c.assembly?.summary || '';
  }
  function progress(a) {
    return a && a.count!==null && a.total!==null ? '当前已装入 '+a.count+' / '+a.total+' 个总成。' : '';
  }
  function mapping(c) {
    const p=c.part;
    if(!p) return c.assembly ? '整车图没有为当前「'+c.assembly.name+'」单列可点选实体。可以在装配台查看该模块的功能和依赖。' : '在整车图点选一个总成，打开对应的实验，查看可以调整和测量的量。';
    if(['engine','powertrain'].includes(p.id)) return '整车图中的「'+p.name+'」把动力源与相邻传动部件集中展示。装配台将“产生转矩”和“改变、传递转矩”分别放在「动力总成」和「传动总成」。';
    return p.modules.length?'整车图中的「'+p.name+'」在简化装配台中对应「'+join(p.modules)+'」。在总成实验中对照它与相邻部件的接口。':'先看「'+p.name+'」和车身的安装关系，点选相邻总成对照接口。';
  }
  function next(c) {
    const a=c.assembly;
    if(!a) return mapping(c);
    if(a.count!==null && a.total!==null && a.count===a.total) return progress(a)+'回到整车图合成模型，沿「'+(c.part?.name||a.name)+'」回顾它的两个接口。如果想验证装配依赖，可以选中一个已装模块，查看页面列出的拆卸条件。';
    if(!a.installed && a.blockedBy.length) {
      const direct=a.blockedBy.find(name=>a.readyNames.includes(name));
      return '「'+a.name+'」还缺少「'+join(a.blockedBy)+'」。'+(direct?'当前可先装入「'+direct+'」，然后回到「'+a.name+'」查看前置条件是否已满足。':'点开前置项「'+a.blockedBy[0]+'」，查看它自己的安装条件；从最先可装的一项开始，再逐步返回。');
    }
    if(!a.installed) return '当前「'+a.name+'」可以装入。拖到样车或点击“装入”，观察选中项是否变为“已装入”，以及计数是否加一。'+progress(a);
    if(a.readyNames.length) return '「'+a.name+'」已经装入。下一步可选择「'+a.readyNames[0]+'」查看它的接口，再拖入样车。'+progress(a);
    return progress(a)+'「'+a.name+'」已经装入。选择一个待装模块，先看它列出的前置条件，再决定下一次装入动作。';
  }
  function diagnosis(c, removing) {
    const a=c.assembly;
    if(!a) return '先在装配台选中发生问题的模块，再尝试同一操作。导师可读取这次页面反馈和对应的前置条件。';
    const status=a.feedbackTone==='error'&&a.feedback?'台上反馈为“'+a.feedback+'”。':'';
    if((removing||a.installed) && a.removalBlockers.length)
      return status+'「'+a.name+'」仍被「'+join(a.removalBlockers)+'」依赖。选中其中一个，查看它自己的拆卸条件；先拆下已没有后续依赖的模块，再回到「'+a.name+'」重试。';
    if(!a.installed && a.blockedBy.length) return status+next(c);
    if(removing && a.installed) return status+'现在「'+a.name+'」已装入，页面未列出拆卸阻挡。点击“拆下”，核对模块状态和已装数是否同时更新。';
    if(removing && !a.installed) return status+'目前「'+a.name+'」是待装状态，没有可拆下的实体。若要练习拆卸，先按照页面所列前置条件装入，再查看哪些后续模块依赖它。';
    if(a.feedbackTone==='ok'&&a.feedback) return '最近一次反馈是“'+a.feedback+'”。'+next(c);
    return status+(status?'请按当前状态重新核对。':'目前没有新的错误记录。')+next(c);
  }
  const concepts = {
    '电机转矩与转速':'转矩 T 表示轴的转动作用，角速度 ω 表示转得多快，轴机械功率 P = T × ω。举例来说，100 N·m、300 rad/s 对应 30 kW；相同功率下，转速加倍时转矩减半。沿模型先指出电机输出轴，再指出减速器输出端，比较公式中的转速分别属于哪根轴。',
    '传动比与轮端牵引力':'设减速比 i 为输入转速除以输出转速，则轮端转速约为输入转速除以 i，轮端转矩约为输入转矩 × i × 传动效率。同一输入转矩下，较大的 i 有利于增大轮端牵引力。看图辨认变速器的输入端与通向车轮的输出端。',
    '发动机与变速器的连接':'发动机曲轴输出机械功，变速器接收转矩并选取传动比，最终由半轴把力矩传给前轮。本车模型把发动机与变速器合在同一外形中。先指出合件，再在简化台分别定位动力与传动模块。',
    '悬架支点与载荷传递':'路面对轮胎的力经轮端、悬架连接和支点传到车身。将车轮与骨架略微拉开，沿这条路线标出受力经过的接口；支点的位置影响车身承担载荷的方式。',
    '纵梁、横梁和安装位置':'纵梁主要沿车长方向布置，横梁连接左右结构。合拢后找动力与悬架总成相对梁的位置，再展开观察哪些接口可作为安装基准。',
    '车门与侧围的装配间隙':'车门与侧围之间需有可开闭的间隙，还要配合密封和外观。先在合成位置沿门边找缝线，再展开辨认两个配合面；动画的拉开距离不能当作实际门缝尺寸。',
    '轮拱、外覆盖面与车架边界':'轮拱限定外形，车轮在转向或悬架运动中需要工作空间。合拢时先认出轮拱和车轮，再展开外覆盖面检查它与承载车架之间的区别。',
    '供油系统的储油环节':'燃油箱储存燃料，发动机把燃料的化学能转成轴上机械功。沿车身纵向分别找油箱和发动机；图中的空间距离不能直接给出油耗。',
    '容器固定与安装空间':'油箱需要由车身承托，布置要兼顾空间、固定与附近热源。把油箱合回后地板下方，再旋转视图找它与排气系统的相邻位置。',
    '排气温度与热隔离':'高温排气会向相邻零件传热。合拢后沿排气管寻找接近地板和油箱的区段，用这些位置说明设计中何处需考虑间距、隔热或热屏蔽。',
    '管路压降与流动阻力':'直管摩擦和弯头会使流体损失压力。沿排气系统从歧管追到消声器，找出较长的管段和弯曲位置。要计算压降还需要管径、流量和相应阻力系数。',
    '散热器的强制对流':'风扇提高空气通过散热器翅片的速度，改变空气侧对流换热。将散热器合回车头，找出风扇、散热器和预期气流方向，再说明为何低车速时也需要空气流动。',
    '冷却液循环与风扇布置':'冷却液把热量从发热部件输送到散热器，风扇推动空气把热量带走。图中检查两种介质在哪个总成交接热量，再辨认风扇和散热器的相对位置。',
    '转向机构的运动传递':'方向盘转角沿转向柱传给转向机构，最终改变车轮指向。先在图中找到操纵端，再向前轮追踪机械连接，注意车轮转向和车轮滚动属于两种不同运动。',
    '转向节与轮端的连接':'转向节连接轮毂与悬架，使轮端既能承载又能改变指向。把前轮从原位移开，先认出轮的安装侧，再向内追踪到悬架连接处。',
    '前轮定位与悬架构造':'车轮相对车身的定位由转向节及悬架几何决定。合拢时看前轮朝向，稍展开后找支点与轮毂。静态示意可帮助辨认零件，定位角的数值还需实际测量。',
    '制动力和轮胎附着':'制动器给车轮施加制动力矩，路面通过轮胎接触区对车辆施加纵向力。可用附着力限制解释为何增大制动力矩并不总能等比例减小制动距离。',
    '后桥约束与悬架构造':'后悬架通过若干连接点限制轮端在不希望方向上的运动，同时允许规定行程。展开后桥，沿轮端到车身逐一找支点，再合回确认它们在车上的相对位置。',
    '悬架行程与轮胎接地':'悬架压缩和回弹使车轮能跟随路面变化。先看合成位置的轮胎、车身和悬架，再判断哪些间隙会限制运动。拆合动画只分离部件，不能给出真实悬架行程。',
    '电池包布置与电气连接':'先辨认储能与供电两个接口：电池包由托架固定，电能经直流连接送入逆变器。沿后电驱线路说明电池输出怎样变成电机三相输入。',
    '托架的固定与承载':'电池质量在重力和车辆加减速下都会给托架加载，载荷还要经安装点传到车身。合拢后找出电池支承在哪里，再沿托架指出载荷传递方向。',
    '串并联与储能量':'相同电芯串联主要提高电压，并联主要增加安时容量。名义能量 E（Wh）约为额定电压 U（V）乘容量 Q（Ah）。先辨认整包与电机的位置；整包外形本身不能推断内部串并联数量。',
    '电池包容量与整车布置':'容量与电压共同决定名义储能，给定电芯条件下还要在包体空间、质量和固定位置之间权衡。合成整车，看电池包如何利用前后轴之间的空间。',
    '直流母线与三相逆变':'直流母线连接电池和逆变器。逆变器控制开关器件，把直流电变成电机所需的三相交流。先在图上指出直流侧，再指出通向电机的交流侧。',
    '三相电流与电机转矩':'三相绕组电流形成旋转磁场，与转子磁场作用而产生转矩。控制器通过调节电流大小与相位跟踪转矩请求。沿图从逆变器追到电机，区分电气输入与轴的机械输出。',
    '转矩指令与电流控制':'转矩请求给出目标，控制器根据电机特性换算目标电流，再根据电流反馈调节逆变器。指出控制器与电机之间的接口，区分“希望输出多少转矩”和“实际测到多少电流”。',
    '滚动半径与车速换算':'无滑移时 v = ωr，ω 是车轮角速度（rad/s），r 是有效滚动半径（m）。例如 20 rad/s、0.30 m 对应 6 m/s，即 21.6 km/h。先在图上指出旋转轴与接地点，分清轮速和电机转速。',
    '轮胎接触处的受力':'路面对轮胎的作用可分为垂向支承力、纵向驱动或制动力、侧向力。合成车辆，指出接地位置，再沿轮毂与悬架追踪这些力如何进入车身。',
    '轮胎附着和纵向力':'轮端转矩可产生纵向力，受轮胎与路面附着上限约束。相同驱动转矩下，更低的附着条件可能导致打滑。先指认后轮，再判断当前构型有没有把驱动转矩送到后轴。',
    '轮端转矩与地面反力':'在理想滚动条件下，轮端转矩对应的纵向力约为 T轮 / r。轮胎向后作用于地面时，地面给车轮向前的反力。对照轮端中心与接地点，把轴上力矩和地面力分开标注。'
  };
  concepts['电机转矩与转速的关系']=concepts['电机转矩与转速'];
  concepts['减速比与轮端牵引力']=concepts['传动比与轮端牵引力'];
  concepts['直流母线与逆变']=concepts['直流母线与三相逆变'];

  function courseAnswer(c,q) {
    const p=c.part, rows=p?.courses||[];
    const explicit=rows.find(row=>row.knowledge&&q.includes(row.knowledge))||rows.find(row=>row.name&&q.includes(row.name));
    const course=explicit||c.course||rows[0];
    if(!course?.name) return '在场景顶部可以查看当前车型关联的课程。进入已关联课程的实验，在工作台顶部的「本实验关联课程」点英文主题，可打开 PolyU 的对应教学内容。';
    if(/还.*用|未来|哪些场景|其他.*(任务|应用)|还能/.test(q)){
      const applications=[
        [/电机|电力电子|电机控制/,'后桥电驱匹配时，用转矩和转速核对电机的工作点；逆变控制时，用同一转矩请求反推电流需求。'],
        [/汽车理论|工程力学/,'轮端牵引力分析要把轴上转矩换算成地面力；满载爬坡估算还需把坡道阻力和滚动阻力纳入受力平衡。'],
        [/电池|电化学/,'储能匹配时用电量和电压估算名义能量；电池包布置时，再检查所需包体空间与托架对车身的载荷。'],
        [/传热|热力|流体/,'散热器布置要估算空气侧换热；排气路线设计还要兼顾管路压降与附近部件的热隔离。'],
        [/机械|构造|车身/,'动力总成布置要核对支座与传力路径；轮端安装还要保证运动件的行程、间隙与可装配性。']
      ];
      const example=applications.find(([pattern])=>pattern.test(course.name));
      if(example)return '《'+course.name+'》在这里对应“'+(course.knowledge||'装配接口')+'”。换到其他工程任务，'+example[1]+'这些是后续可研究的应用，当前页可用图上的部件和连接位置提出要测的量。';
    }
    const concept=concepts[course.knowledge]||observation(c)||'合拢确认安装位置，再展开检查与相邻总成的连接。';
    const other=rows.find(x=>x.name&&x.name!==course.name);
    const pair=/两门|衔接|跨|联系|分别|哪些课/.test(q)&&other
      ? '\n\n接下来可对照《'+other.name+'》中的“'+(other.knowledge||'相邻接口')+'”，看同一部件的另一个工程问题。':'';
    return '《'+course.name+'》的“'+(course.knowledge||'安装接口')+'”可以这样用在「'+(p?.name||c.title)+'」上。'+concept+pair;
  }
  const comparative='Accent 燃油版由发动机驱动前轴，48 V 轻混在曲轴上加入皮带助力，纯电版由电池、控制器和后桥电机驱动车轮。切换车型，分别追踪能量储存的位置和把转矩送入轮端的路径。';
  function detect(q) {
    if(/验收|实车测|速度是多少|续航多少|能不能爬|能否爬|工况|试验|仿真|测试数据/.test(q))return 'test';
    if(/比较.*(车型|燃油|混动|纯电)|车型.*区别|三种车|三类车|不同构型|燃油.*(纯电|混动)|混动.*纯电/.test(q))return 'compare';
    if(/装不|拆不|装不了|拆不了|没法|无法|报错|失败|受阻|阻挡|卡住|为什么.{0,4}不能|不能.{0,3}(装|拆)|提示先|诊断/.test(q))return 'error';
    if(/映射|对应|合并|归入|简化|几个模块|两个模块|哪个模块/.test(q))return 'map';
    if(/《|课程|知识|学科|哪门|先学|学过|学了|怎么学|怎样学/.test(q))return 'courses';
    if(/拆下|拆卸|移出/.test(q))return 'remove';
    if(/参数|改.*传动比|齿比|可选|配置|换一个|配置项/.test(q))return 'variant';
    if(/进度|几件|几个.*装|装.{0,4}几个|装了|完成了多少/.test(q))return 'progress';
    if(/下一步|先装|后装|怎么装|如何装|安装|装入|装配顺序|接下来|开工/.test(q))return 'next';
    if(/构型|两条路径|前轴.*后轴|能量流|动力路径|哪个轴|前轮.*后轮/.test(q))return 'path';
    if(/这|总成|传|转矩|电池|电机|齿轮|逆变|轮|悬架|车身|位置|作用|工作|结构|怎么连|为什么|原理|解释|接口|用于|观察/.test(q))return 'part';
    return '';
  }
  function explainTask(q,c) {
    const t=c.task;
    const name='「'+t.title+'」';
    const control=t.controls.length?'当前设置为'+t.controls.join('，')+'。':'';
    if(/学科|课程|知识点/.test(q)&&t.course)return name+'关联'+t.course+'。'+(t.criterion?'用以下指标判断你的设计是否满足要求：'+t.criterion:'可以先定位模型的输入与输出，再判断哪个知识点解释两者的关系。');
    if(/上一次|两次|对比|比较|重测记录/.test(q)&&t.previous.length)return t.previous.join('。')+'。比较相同工况的记录，确认本轮改变的参数，再用对应读数解释差异。';
    if(/条件|验收|看什么|判定|怎么做|如何开始/.test(q)&&t.criterion)return name+'的判据是'+t.criterion+'。'+control+(t.dirty?'调参后需要再运行一次，才有本组参数的结果。':'');
    const runLabel=t.mode||'试验';
    const status=t.dirty?'你刚调整了参数。下列读数属于上一次运行，重新运行后才能判断当前方案。':t.passed===true?'最近一次'+runLabel+'达标。':t.passed===false?'最近一次'+runLabel+'未达标。':'';
    const measured=t.metrics.length?'记录的读数为'+t.metrics.join('，')+'。':'';
    if(measured||status||t.feedback) return [status,measured,t.feedback,t.checks.length?'检查项：'+t.checks.join('，')+'。':'',t.dirty?'':t.criterion&&!t.feedback?'对照任务判据：'+t.criterion+'。':''].filter(Boolean).join(' ');
    return [t.question,control,t.criterion?'验收条件是'+t.criterion+'。':'','可以先记录一组初始结果，再只改一个相关参数复测。'].filter(Boolean).join(' ');
  }
  function offline(question,c,history) {
    let intent=detect(question);
    if(c.stage==='road'&&c.task)return explainTask(question,c);
    if(c.stage==='telemetry'&&c.task){
      const readings=c.task.metrics.join('，')+'。';
      if(/课程|知识/.test(question))return c.task.course+'。先用轮速脉冲解释仪表车速，暂停 ECU 发报，检查仪表何时提示数据过期。';
      return readings+'把滚筒设为 150 rpm，暂停 ECU 发报，单步推进四次。观察哪个节点仍在更新。再恢复发报并把转速设为零，比较仪表显示和报文年龄。';
    }
    if(c.task?.title===window.FuelTankLesson?.title && c.task){
      if(/复测|两次|比较/.test(question)&&c.task.previous.length)return c.task.previous.join('。')+'。比较两次停止的位置，检查改动是否也经得住下坡。';
      if(/中断|坡|取油口|液面/.test(question))return (c.task.metrics[2]||'')+' '+ '看剖面里的橙色取油口。保持油量不变，分别在上坡和下坡暂停，观察哪一端油更深。把取油口拖到两段都能取到油的位置，再跑一次。能否持续取油还取决于油箱形状、取油口位置和内部结构。';
      if(/里程|续航|油耗/.test(question))return '先固定 12 L 可用汽油，把平均油耗从 6 改到 8 L/100 km。预计里程会从 200 km 变为 150 km。你能用每 100 km 多用的那 2 L 解释变化吗？';
      if(/混动|电池/.test(question))return '油箱经供油系统向发动机供油，动力电池经逆变器向驱动电机供电。停泵实验观察的是发动机这一支。';
      return '沿图看汽油依次经过油箱、油泵、供油管路和喷油器。油箱负责储存，油泵维持输送。'+(c.task.metrics[0]||'')+' 比较停泵前后，哪个部件还有油，哪个部件失去了持续供油？';
    }
    if(c.task && intent!=='compare')return explainTask(question,c);
    if(/^(?:为什么(?:呢|呀)?|然后呢|再说说|详细点|展开说|举个例子)[？?。!！\s]*$/.test(question)){
      const prev=[...history].reverse().find(t=>t.role==='user'&&detect(t.content));intent=prev?detect(prev.content):intent;
    }
    if(intent==='map')return mapping(c);
    if(intent==='courses')return courseAnswer(c,question);
    if(intent==='compare')return comparative;
    if(intent==='error'||intent==='remove')return diagnosis(c,intent==='remove'||/拆|移出/.test(question));
    if(intent==='next')return next(c);
    if(intent==='progress')return c.assembly?progress(c.assembly)+(c.assembly.installedNames.length?'已装入「'+join(c.assembly.installedNames)+'」。':'')+next(c).replace(progress(c.assembly),''):next(c);
    if(intent==='path')return typeName(c)+'。'+vehiclePaths[c.type];
    if(intent==='variant'){
      const a=c.assembly,v=a?.variant;
      if(!v) return '「'+(a?.name||c.title)+'」当前没有可切换的配置项。可先选中传动或储能模块，查看该模块是否给出配置选择。';
      return '「'+a.name+'」的配置项是“'+v.label+'”，当前选择“'+v.value+'”。'+(v.options.length?'备选包括'+join(v.options)+'。':'')+(/传动比|减速比/.test(v.label+question)?'保持输入转速相同，减速比越大，轮端转速越低；在相同输入转矩和传动效率下，轮端转矩越大。':'先记下当前配置，再只改这一项；观察模型、选项或反馈中哪些信息随之改变。');
    }
    if(intent==='test')return '选择“整车验证”里的满载爬坡试验，固定载荷和坡度，运行预测并记录牵引力与阻力的差值。换传动比后在相同工况复测。整车装齐后还可以运行样车虚拟校核。'+progress(c.assembly);
    if(intent==='part'){
      if(c.stage==='assembly' && c.assembly) return '「'+c.assembly.name+'」'+(c.assembly.installed?'已装入。':'待装入。')+(c.assembly.summary||moduleLessons[c.assembly.id]||'可从当前总成的安装接口开始观察。')+'\n\n'+(c.part?mapping(c):next(c));
      return c.part?'当前选中「'+c.part.name+'」。'+(observation(c)||c.part.description)+'\n\n'+mapping(c):vehiclePaths[c.type];
    }
    return '离线导师可解释这页的结构、课程和装配条件。'+(c.stage==='assembly'?next(c):c.part?'当前选中「'+c.part.name+'」。'+observation(c):vehiclePaths[c.type]);
  }
  function suggestions(raw) {
    const c=snapshot(raw),a=c.assembly,p=c.part;
    if(c.stage==='road'&&c.task)return [c.task.question||'怎样理解当前读数？','怎样解释当前结果？'];
    if(c.stage==='telemetry')return ['怎样区分零速与超时？','沿哪条信号链排查？','涉及哪些课程？'];
    if(c.task && c.task.title===window.FuelTankLesson?.title)return ['当前取油口能持续供油吗？','怎样比较两次复测？','油耗如何影响预计里程？'];
    if(c.task) return ['这项任务怎样判定通过？',c.task.dirty?'刚调过参数，哪些读数需要重测？':'怎样解释当前试验结果？',c.task.previous.length?'最近两次记录怎样对比？':'我应该先改变哪一个参数？'];
    if(c.stage==='assembly'&&a)return [a.feedbackTone==='error'?'为什么刚才的操作失败了？':a.installed?'拆下这个总成前需要做什么？':'现在可以装入这个总成吗？',
      a.variant?'当前配置改变了什么？':'这个模块怎样对应整车图？','下一步可以装哪个总成？'];
    return [p?'“'+p.name+'”是怎么工作的？':'这辆车的动力路径是什么？',
      c.course?.name?'怎样用《'+c.course.name+'》解释这个部件？':'这个总成涉及哪些课程？',p?'它在装配台对应哪个模块？':'这三种车型有什么区别？'];
  }

  let connected=false,modelName='';
  function localServiceEligible(){
    return ['http:','https:'].includes(window.location.protocol)&&
      ['localhost','127.0.0.1','[::1]','::1'].includes(window.location.hostname);
  }
  async function request(path, options, timeout, signal) {
    const controller=new AbortController();
    const cancel=()=>controller.abort();
    if(signal?.aborted)cancel();
    signal?.addEventListener('abort',cancel,{once:true});
    let timedOut=false;
    const clock=setTimeout(()=>{timedOut=true;cancel()},timeout);
    try{
      const response=await fetch(path,{...options,signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'error'});
      if(!response.headers.get('content-type')?.includes('application/json'))throw Error('本机地址未返回导师服务的 JSON 响应。');
      const body=await response.json();
      if(!response.ok)throw Error(text(body?.error,220)||'本地服务返回 HTTP '+response.status+'。');
      return body;
    }catch(error){
      if(signal?.aborted)throw new DOMException('已取消','AbortError');
      if(timedOut)throw Error('等待本地导师服务超时。');
      if(error instanceof TypeError)throw Error('无法连接本地导师服务。');
      throw error;
    }finally{clearTimeout(clock);signal?.removeEventListener('abort',cancel);}
  }
  async function probe({signal}={}) {
    connected=false;modelName='';
    if(!localServiceEligible()||typeof fetch!=='function')return {available:false,model:'',reason:'独立文件和网页预览使用离线导师。可用课包内的 tutor-server.mjs 在本机打开本页，以连接 AI。'};
    try{
      const status=await request('/api/tutor/status',{method:'GET'},3000,signal);
      connected=status.available===true;modelName=connected?text(status.model,120):'';
      return {available:connected,model:modelName,reason:connected?'':'本地导师服务已连接，服务端尚未配置模型密钥。'};
    }catch(error){
      if(error.name==='AbortError')throw error;
      return {available:false,model:'',reason:error.message||'本地导师服务尚未就绪。'};
    }
  }
  async function reply({question,context,guidance,history=[],mode='offline',signal}={}) {
    const q=text(question,4000),c=snapshot(context);
    if(!q)throw Error('请输入要问的问题。');
    if(signal?.aborted)throw new DOMException('已取消','AbortError');
    const recent=Array.isArray(history)?history.filter(t=>t&&['user','assistant'].includes(t.role)&&typeof t.content==='string').slice(-8)
      .map(t=>({role:t.role,content:text(t.content,1800)})).filter(t=>t.content):[];
    const hint=text(guidance?.hint,2400);
    if(hint&&['start','analysis'].includes(guidance.kind))c.guidance={kind:guidance.kind,hint};
    const fallback=notice=>({mode:'offline',text:c.guidance?.hint||offline(q,c,recent),...(notice?{notice}:{} )});
    if(mode!=='ai')return fallback('');
    if(!connected||!localServiceEligible())return fallback('本轮使用离线引导。请先连接已配置的本地 AI 服务。');
    try{
      const result=await request('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question:q,history:recent,context:c})},65000,signal);
      const answer=text(result.reply,10000);
      if(!answer)throw Error('模型未返回有效回复。');
      return {mode:'ai',text:answer,model:modelName};
    }catch(error){
      if(error.name==='AbortError')throw error;
      return fallback('本轮 AI 请求未完成。'+(error.message||'本地服务暂时不可用。')+'以下为离线情境引导。');
    }
  }
  window.LayoutTutorGuide=Object.freeze({suggestions,reply,probe,localServiceEligible});
})();
