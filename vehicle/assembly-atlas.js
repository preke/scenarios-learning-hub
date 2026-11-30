(() => {
  'use strict';
  const vehicles = {
    ice: {
      name: '燃油车', systems: ['body','chassis','fuel','engine','gearbox','electronics'],
      question: '从油箱到前轮，动力经历了哪两次变化？',
      note: '先找出储存燃料的位置，再打开发动机和变速器，分别观察能量转换与转速变化。',
      caseName: '吉利博瑞 · 燃油实车拆解',
      caseNote: '同一辆车依次拆下外覆盖件、内饰、底盘件和发动机，可以对照装车位置与拆下后的形状。',
      refs: [['博瑞整车拆解图文','https://yp.xcar.com.cn/201607/news_1946699_1.html?viewtype=all'],['博瑞发动机拆解','https://yp.xcar.com.cn/201607/news_1946699_4.html'],['吉利整车展开示例 · 未标车型，第 32 页','https://www.geely.bh/wp-content/uploads/2024/12/Geely-ESG-Report-2022.pdf#page=32']],
      photo: ['同类车型 · 吉利缤越车身爆炸图','车顶、侧围、车门与地板按位置展开。图中展示车身钣金件。','https://geelyksa.com/wp-content/uploads/2023/02/coolray-web_no8-654x671b.jpg']
    },
    hev: {
      name: '混动车', systems: ['body','chassis','fuel','battery','engine','hybrid','electronics'],
      question: '油箱和电池同时存在，两条动力路径在哪里汇合？',
      note: '沿供油和供电两条支路分别找下去。这里用可并联驱动的前驱构型，观察发动机与电机如何连接轮端。',
      caseName: '吉利银河 L7 · 插混整车实物拆解',
      caseNote: '先看车辆周围陈列的各个总成，再对照动力电池拆开后的实物。展台上零件的摆放位置与装车位置不同。',
      refs: [['整车拆解全景原图','https://dm30webimages.geely.com/GeelyPromotion/ANEW2/news/2023/0818/1.png'],['电池包实物原图','https://dm30webimages.geely.com/GeelyPromotion/ANEW2/news/2023/0818/10.jpg'],['现场图文','https://huacheng.gz-cmc.com/pages/2023/07/27/3ff832ae18ea4dc78d255c5bf3c640f2.html']],
      photo: ['吉利银河 L7 整车拆件陈列','白车身周围陈列着车轮、动力部件、车门与内饰。图源为吉利银河。','https://dm30webimages.geely.com/GeelyPromotion/ANEW2/news/2023/0818/1.png']
    },
    bev: {
      name: '纯电车', systems: ['body','chassis','battery','edrive','electronics'],
      question: '拿掉发动机以后，什么部件给驱动轮提供转矩？',
      note: '沿车底电池找到前轴电驱，再拆开电驱，找出将电能变成转矩的部件和改变转速的齿轮。',
      caseName: '吉利银河 E5 / EX5 · 底盘与电驱',
      caseNote: '去壳底盘图保留电池与前轴的位置关系。技术演示第 11 页把电驱内部件分开，拆车照片可对照真实装车状态。',
      refs: [['EX5 电驱爆炸图 · 第 11 页','https://www.gaikindo.or.id/wp-content/uploads/2025/07/04.-GEELY-TECHNOLOGY-PRESENTATION-20250729-Final-2.pdf#page=11'],['银河 E5 底盘拆车实拍','https://chejiahao.autohome.com.cn/info/18425050'],['同类整车实拆 · 极氪 007 样张第 34 页','https://fm.nikkeibp.co.jp/rs/806-WCU-896/images/file_NBP_sougou_cat_2025s_report_1575.pdf#page=34']],
      photo: ['吉利 EX5 去壳底盘','前电驱、电池包和四轮保持装车相对位置。图源为吉利厄瓜多尔车型页。','https://images.squarespace-cdn.com/content/v1/6977db6fcaf10808a9aa7aab/251dc35c-0103-426b-9ea5-aef9cf5ee4e1/geely-ex5-tecnologia-06-gea-01.webp']
    }
  };
  const photoPlates = {
    ice: {
      title: '奔驰 W 196 R', kind: '整车爆炸展陈', src: 'assets/open-vehicles/ice.jpg',
      alt: '银色赛车的外壳悬在车架上方，前鼻罩和车轮也与车架分开陈列。',
      question: '把外壳吊起来后，哪些部件仍留在车架上？',
      note: '先找悬起的外壳和前方单独支起的鼻罩，再看下面的车架、座椅与轮端。哪些部件盖住了其他部件，哪些部件需要支承？',
      credit: 'Morio', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Mercedes-Benz_W196R_(exploded_view)_front-right_Mercedes-Benz_Museum.jpg'
    },
    hev: {
      title: '丰田 Prius PHEV', kind: '插电混动整车剖视', src: 'assets/open-vehicles/hev.jpg',
      alt: '黄色 Prius 切除了近侧覆盖件，可以从侧面看到座椅、地板和前舱。',
      question: '从车尾向车头看，乘员空间和前舱如何分开？',
      note: '以两只车轮为参照，先找后排、前排和地板，再看前轮上方露出的部件。要辨认燃油与电能怎样到达车轮，还需要哪种图？',
      credit: 'TTTNIS', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      source: 'https://commons.wikimedia.org/wiki/File:2023_Toyota_Prius_PHEV_cutaway.jpg'
    },
    bev: {
      title: '日产 LEAF', kind: '纯电整车剖视', src: 'assets/open-vehicles/bev.jpg',
      alt: '2016 年巴黎车展的日产 LEAF 侧面剖视，座椅下方露出橙色电池包，前轮上方露出电驱部件。',
      question: '用两只车轮当参照，动力电池和电驱各占了哪里？',
      note: '找到座椅下方的橙色电池包，再找前舱露出的电驱部件。切换到「拆总成」，追踪电池供能后，转矩怎样到达车轮。',
      credit: 'Thesupermat', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Nissan_Leaf_-_Mondial_de_l%27Automobile_de_Paris_2016_-_001.jpg'
    }
  };
  const systems = {
    body: ['车身与座舱','车门打开后，乘员舱靠什么保持形状？','找出承载结构与外覆盖件，沿门槛和立柱追踪承力路径。',[]],
    chassis: ['底盘与轮端','换一套底盘，同一条狭弯还走得通吗？','在图中找到前轮与转向节，再去狭弯试验区比较轴距和最大转角的影响。',['turning']],
    fuel: ['燃油供给','油箱里的燃料怎么到达发动机？','找到油泵和供油管路，沿管路追踪燃料；再找出传递驾驶请求的那条支路。',['structure']],
    engine: ['发动机','气缸里的直线运动怎么变成旋转？','从活塞沿连杆找到曲轴。沿曲轴输出端继续观察转矩经过的下一个总成。',['structure']],
    gearbox: ['变速器','同样的输入转速，为什么能得到不同的轮速？','比较不同大小的齿轮，追踪输入轴与输出端之间的传动关系。',['gearing']],
    battery: ['动力电池','车底的大电池里，什么储能，什么负责把热带走？','找到电芯和冷却板，再沿整车上的高压连接找到用电的部件。',['structure']],
    edrive: ['电驱总成','电机与车轮之间为什么还要有减速齿轮？','区分定子和转子，再沿输出轴找到减速机构。猜一猜，换一组齿轮会让轮端的哪些读数变化？',['gearing','electric-drive']],
    hybrid: ['混动驱动总成','发动机停转时，怎样让电机仍然驱动车轮？','分别追踪发动机介入和纯电驱动时的转矩路径，观察两条路径在哪里汇合。',['structure','electric-drive']],
    electronics: ['低压电气与控制','驾驶请求怎样到达执行机构？','分别沿供电线和信号线追踪踏板、控制器与执行机构之间的联系。',['structure','sensing']]
  };
  const trials = {
    chassis: ['design','试一试不同底盘的转弯轨迹'],
    gearbox: ['gearing-lab','实验：更换减速比'],
    edrive: ['gearing-lab','实验：更换减速比'],
    hybrid: ['gearing-lab','实验：更换减速比']
  };
  const $ = id => document.getElementById(id);
  const root = $('assembly-atlas');
  const figure = $('atlas-figure');
  let type = 'bev', moduleId = null, compareType = null, spread = .9;
  let firstPane = 'bev', sourceType = null, wholePlate = 'photo';
  function send(event, value) {
    root.dispatchEvent(new CustomEvent(event,{bubbles:true,detail:value}));
  }
  function createButton(label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    return button;
  }
  function externalLink(label, href) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function isPhoto() {
    return !moduleId && !compareType && wholePlate === 'photo';
  }
  function isCad() {
    return !moduleId && !compareType && type === 'ice' && wholePlate === 'cad';
  }
  const engineeringModels = {
    yaris: {
      title:'丰田 Yaris · 整车碰撞有限元模型', label:'Yaris 整车结构', page:'yaris.html',
      initialGroup:'整车总装', caption:'2010 款 Yaris 的碰撞结构网格来自美国乔治·华盛顿大学 NCAC。轻量视图聚焦车身与动力结构，转向几何与座舱内饰未完整呈现。',
      question:'前部吸收碰撞载荷的结构，怎样接到乘员舱？',
      note:'先观察车身的连续轮廓，再展开车身和前部结构。沿纵向追踪横梁与纵梁的连接，比较拆开前后才能看到哪些位置。'
    },
    wikispeed: {
      title:'WikiSpeed SGT01 · 原型底盘 CAD', label:'WikiSpeed 原型底盘', page:'wikispeed.html',
      initialGroup:'整套底盘', caption:'模型来自 Open Source Ecology 收录的 WikiSpeed SGT01 底盘 STEP 装配。',
      question:'轮端受到的力，怎样通过悬架传给车架？',
      note:'用装配视图确认车轮相对车架的位置，再展开悬架与轮端。从轮辋向内找连接件，哪一处决定它们能怎样相对运动？'
    }
  };
  let cadModel = 'yaris', cadGroup = engineeringModels.yaris.initialGroup;
  let groupRequest = null, groupRequestId = 0;
  const validGroup = value => typeof value === 'string' && /^[\u3400-\u9fff]{1,18}$/u.test(value);
  function sendGroupRequest(frame) {
    if (groupRequest && frame.dataset.ready && frame === figure.querySelector('.atlas-cad-frame')) {
      frame.contentWindow?.postMessage(groupRequest, '*');
    }
  }
  function restoreGroup(frame, group) {
    if (!validGroup(group) || group === cadGroup) return;
    cadGroup = group;
    groupRequest = {kind:'motorlab-cad-restore', group, requestId:++groupRequestId};
    sendGroupRequest(frame);
  }
  window.addEventListener('message', event => {
    const frame = figure.querySelector('.atlas-cad-frame');
    if (!frame || !frame.contentWindow || event.source !== frame.contentWindow) return;
    const message = event.data;
    if (message?.kind !== 'motorlab-cad-group' || !validGroup(message.group)) return;
    // While applying history, an earlier selection or the initial whole-car
    // announcement from this iframe may still be queued for delivery.
    if (message.requestId !== groupRequest?.requestId) return;
    groupRequest = null;
    cadGroup = message.group;
    window.dispatchEvent(new CustomEvent('motor-tutor-context'));
  });
  const plateSwitch = document.createElement('div');
  plateSwitch.className = 'atlas-plate-switch';
  plateSwitch.setAttribute('role','group');
  plateSwitch.setAttribute('aria-label','选择整车视图');
  const photoButton = createButton('看实车');
  photoButton.id = 'atlas-photo-mode';
  const diagramButton = createButton('拆总成');
  diagramButton.id = 'atlas-diagram-mode';
  const cadButton = createButton('看工程模型');
  cadButton.id = 'atlas-cad-mode';
  for (const [button, mode] of [[photoButton,'photo'],[diagramButton,'diagram'],[cadButton,'cad']]) {
    button.setAttribute('aria-controls','atlas-figure');
    button.addEventListener('click', () => {
      wholePlate = mode;
      render();
    });
    plateSwitch.append(button);
  }
  const compareButton = createButton('对照另一种车');
  compareButton.id = 'atlas-compare';
  compareButton.className = 'text-btn atlas-compare-button';
  compareButton.setAttribute('aria-pressed','false');
  const peerLabel = document.createElement('label');
  peerLabel.className = 'atlas-peer-label';
  peerLabel.textContent = '对照车型';
  const peerSelect = document.createElement('select');
  peerSelect.id = 'atlas-peer';
  peerLabel.append(peerSelect);
  $('atlas-back').before(plateSwitch, peerLabel, compareButton);
  const cad = document.createElement('details');
  cad.className = 'atlas-original atlas-cad';
  const cadLabel = document.createElement('summary');
  cadLabel.textContent = '开放工程模型及原始文件';
  const cadList = document.createElement('ul');
  const production = document.createElement('li');
  production.append(externalLink('2010 Toyota Yaris 碰撞仿真模型','https://www.nhtsa.gov/crash-simulation-vehicle-models'),
    '　美国公路交通安全管理局（NHTSA）公开模型，作者为乔治·华盛顿大学 NCAC。', externalLink('下载原始有限元网格','https://static.nhtsa.gov/nhtsa/downloads/NRD/Research/pre-2026/Yaris.tar.gz'));
  const prototype = document.createElement('li');
  prototype.append(externalLink('WikiSpeed SGT01 装配模型','https://wiki.opensourceecology.org/wiki/File:Wikispeed_SGT01_Assembled.stp'),
    '　Open Source Ecology 收录的原型底盘 STEP 包含车架、悬架及制动部件。源文件页列出 CC BY-SA 4.0。');
  const cadEntry = document.createElement('li');
  cadEntry.append(externalLink('TABBY EVO 电动平台','https://www.openmotors.co/download/'),
    '　Open Motors 在项目页列出两座与四座底盘的 STEP 文件，许可为 CC BY-SA 4.0。项目页可阅读，两条 STEP 下载链接当前失效。');
  const electric = document.createElement('li');
  electric.append(externalLink('OpenPodcar 低速电动平台','https://github.com/OpenPodcar/OpenPodcar/tree/master/catkin_ws/src/podcar/models/podcar'),
    '　这个代步车改造项目提供 SDF 与网格，可辨认车身、轮端和传感器接口。电池与电机的内部结构未提供详模，硬件采用 CERN-OHL-W v2。');
  cadList.append(production, prototype, electric, cadEntry);
  cad.append(cadLabel, cadList);
  $('atlas-original').after(cad);
  const sideHeading = root.querySelector('.atlas-side h3');
  const narratives = {
    'bev-hev': '两车都储存电能。混动车还有燃油支路，电机和机械输出件画在混动驱动总成内。',
    'bev-ice': '两车都要把转矩传给车轮。纯电车的电机和减速机构画在电驱总成内，燃油车单列发动机和变速器。',
    'hev-ice': '两车都有发动机与供油管路。混动车还可以用电池供能，靠混动驱动总成把两条路径接到轮端。'
  };
  function pairOrder() {
    return firstPane === compareType ? [compareType, type] : [type, compareType];
  }
  function makeOption(value,label,selected) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    if (selected) option.setAttribute('selected','');
    return option;
  }
  function drawEngineeringModel(group) {
    const model = engineeringModels[cadModel];
    let selector = figure.querySelector('#atlas-engineering-model');
    if (!selector) {
      const label = document.createElement('label');
      label.className = 'atlas-model-picker';
      label.textContent = '选择工程模型';
      selector = document.createElement('select');
      selector.id = 'atlas-engineering-model';
      selector.addEventListener('change', () => {
        if (!Object.hasOwn(engineeringModels, selector.value)) return;
        cadModel = selector.value;
        render();
      });
      label.append(selector);
      figure.replaceChildren(label);
    }
    if (selector.value !== cadModel) {
      selector.replaceChildren();
      for (const [id,record] of Object.entries(engineeringModels)) {
        selector.append(makeOption(id,record.label,id===cadModel));
      }
    }
    const current = figure.querySelector('.atlas-cad-frame');
    if (current?.dataset.model === cadModel) {
      restoreGroup(current, group);
      return;
    }
    groupRequest = null;
    cadGroup = model.initialGroup;
    const frame = document.createElement('iframe');
    frame.className = 'atlas-cad-frame';
    frame.title = '旋转和拆解' + model.title;
    frame.dataset.model = cadModel;
    frame.addEventListener('load', () => {
      frame.dataset.ready = 'true';
      sendGroupRequest(frame);
    }, {once:true});
    frame.src = model.page;
    if (current) current.replaceWith(frame);
    else figure.append(frame);
    restoreGroup(frame, group);
  }
  function draw(group) {
    if (isCad()) {
      drawEngineeringModel(group);
      return;
    }
    if (isPhoto()) {
      const photo = photoPlates[type];
      const plate = document.createElement('figure');
      plate.className = 'atlas-real-view';
      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.alt;
      const legend = document.createElement('figcaption');
      legend.append('摄影：' + photo.credit + ' · ', externalLink(photo.license, photo.licenseUrl),
        ' · 已等比缩放及 JPEG 压缩 · ', externalLink('照片来源与原图',photo.source));
      plate.append(img, legend);
      figure.replaceChildren(plate);
      return;
    }
    if (moduleId || !compareType) {
      figure.innerHTML = moduleId ? window.VehicleAtlasPart(moduleId,type) : window.VehicleAtlasCar(type,null,spread);
      return;
    }
    figure.replaceChildren();
    for (const key of pairOrder()) {
      const pane = document.createElement('figure');
      pane.className = 'atlas-compare-pane';
      pane.dataset.car = key;
      const header = document.createElement('figcaption');
      const title = document.createElement('strong');
      title.textContent = vehicles[key].name;
      const picker = document.createElement('select');
      picker.dataset.inspect = key;
      picker.setAttribute('aria-label','拆解' + title.textContent + '总成');
      picker.append(makeOption('','选择总成…',true));
      for (const id of vehicles[key].systems) picker.append(makeOption(id,systems[id][0],false));
      header.append(title,picker);
      pane.innerHTML = window.VehicleAtlasCar(key,null,spread);
      pane.prepend(header);
      figure.append(pane);
    }
  }
  function listSystems() {
    const list = $('atlas-system-list');
    list.replaceChildren();
    if (compareType && !moduleId) {
      sideHeading.textContent = '两种车怎样把动力送到轮端？';
      const [left,right] = pairOrder();
      const a = vehicles[left], b = vehicles[right];
      const details = document.createElement('details');
      details.className = 'atlas-findings';
      const summary = document.createElement('summary');
      summary.textContent = '核对观察：哪些总成相同，哪些有变化？';
      const table = document.createElement('dl');
      const rows = [
        ['两车共有',a.systems.filter(id=>b.systems.includes(id))],
        [a.name+'另列',a.systems.filter(id=>!b.systems.includes(id))],
        [b.name+'另列',b.systems.filter(id=>!a.systems.includes(id))]
      ];
      for (const [label,ids] of rows) {
        const term = document.createElement('dt');
        term.textContent = label;
        const value = document.createElement('dd');
        value.textContent = ids.map(id=>systems[id][0]).join('、');
        table.append(term,value);
      }
      const why = document.createElement('p');
      why.textContent = narratives[[type,compareType].sort().join('-')];
      details.append(summary,table,why);
      list.append(details);
      return;
    }
    sideHeading.textContent = isPhoto() || isCad() ? '选择要研究的总成' : '这辆车有哪些总成？';
    for (const id of vehicles[type].systems) {
      const button = createButton(systems[id][0]);
      button.dataset.system = id;
      button.setAttribute('aria-label','拆解' + systems[id][0]);
      button.setAttribute('aria-pressed',String(id===moduleId));
      list.append(button);
    }
  }
  function plateContent(system, comparing) {
    const car = vehicles[type];
    if (system) return {
      title:car.name + ' · ' + system[0] + '爆炸图',caption:'功能分解示意 · 图中标出主要部件',
      question:system[1],note:system[2]
    };
    if (comparing) return {
      title:'并排对照整车',caption:'同一视角与展开程度 · 点选任一侧总成可拆解',
      question:'试着沿两条路径分别找到驱动轮。',note:'先找储能部件，再找改变转速的齿轮。留意有些齿轮被集成在另一个总成内。图中按教学任务归并了主要总成。'
    };
    if (isCad()) return engineeringModels[cadModel];
    if (isPhoto()) {
      const photo = photoPlates[type];
      return {title:photo.title + ' · ' + photo.kind,caption:'观察实车空间位置，选择「拆总成」追踪同类车的功能连接。',question:photo.question,note:photo.note};
    }
    return {title:car.name + ' · 整车功能拆解',caption:'前驱教学示意 · 点选图中总成可继续拆解',question:car.question,note:car.note};
  }
  function render(group) {
    const system = systems[moduleId];
    const comparing = Boolean(compareType && !system);
    root.classList.toggle('atlas-comparing',comparing);
    root.classList.toggle('atlas-showing-cad',isCad());
    const copy = plateContent(system,comparing);
    for (const field of ['title','caption','question','note']) $('atlas-'+field).textContent = copy[field];
    plateSwitch.hidden = Boolean(system || comparing);
    photoButton.setAttribute('aria-pressed',String(wholePlate === 'photo'));
    diagramButton.setAttribute('aria-pressed',String(wholePlate === 'diagram'));
    cadButton.setAttribute('aria-pressed',String(isCad()));
    cadButton.hidden = type !== 'ice';
    $('atlas-back').hidden = !system;
    $('atlas-back').lastChild.textContent = compareType ? '返回两车对照' : '返回整车';
    compareButton.hidden = Boolean(system);
    compareButton.textContent = comparing ? '结束对照' : '对照另一种车';
    compareButton.setAttribute('aria-pressed',String(comparing));
    peerLabel.hidden = !comparing;
    if (comparing) {
      peerSelect.replaceChildren();
      for (const [key,vehicle] of Object.entries(vehicles)) {
        if (key !== type) peerSelect.append(makeOption(key,vehicle.name,key===compareType));
      }
    }
    $('atlas-spread-control').hidden = Boolean(system || isPhoto() || isCad());
    const links = $('atlas-courses');
    links.replaceChildren();
    if (isPhoto()) {
      const prototypeLink = createButton(type === 'ice' ? '旋转和拆看真实工程模型 →' : '换看燃油实车：拆解丰田 Yaris →');
      prototypeLink.addEventListener('click', () => {
        if (type !== 'ice') {
          cadModel = 'yaris';
          send('vehicle-type-request','ice');
        }
        cadButton.click();
        cadButton.focus();
      });
      prototypeLink.className = 'atlas-cad-link';
      links.append(prototypeLink);
    }
    if (system) {
      if (moduleId==='body') {
        const lookup = createButton('汽车构造的其他应用');
        lookup.addEventListener('click',()=>send('vehicle-course','汽车构造'));
        links.append(lookup);
      }
      const trial = trials[moduleId];
      if (trial) {
        const button = createButton(trial[1]);
        button.className = 'atlas-trial';
        button.addEventListener('click',()=>send('vehicle-investigate',trial[0]));
        links.append(button);
      }
      for (const id of system[3]) {
        const lesson = window.VehicleLearning?.items.find(item=>item.id===id);
        if (!lesson) continue;
        const link = createButton(lesson.title);
        link.dataset.lesson = id;
        link.title = '学习《' + lesson.name + '》中的这个知识点';
        link.addEventListener('click',()=>send('vehicle-learn',id));
        links.append(link);
      }
    }
    listSystems();
    showSources();
    draw(group);
    window.dispatchEvent(new CustomEvent('motor-tutor-context'));
  }
  function showSources() {
    if (sourceType===type) return;
    sourceType=type;
    const car = vehicles[type];
    $('atlas-original').open = false;
    $('atlas-original-figure').replaceChildren();
    $('atlas-original-name').textContent = '在线预览 · ' + car.photo[0];
    $('atlas-case-title').textContent = car.caseName;
    $('atlas-case-note').textContent = car.caseNote;
    const links = $('atlas-case-links');
    links.replaceChildren();
    for (const [name,href] of car.refs) {
      const a = document.createElement('a');
      a.textContent = name;
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      links.append(a);
    }
  }
  function showCar(nextType) {
    if (!Object.hasOwn(vehicles,nextType)) return;
    if (nextType!==type) {
      if (nextType===compareType) compareType=type;
      firstPane=nextType;
      type=nextType; moduleId=null;
      if (wholePlate==='cad' && type!=='ice') wholePlate='photo';
    }
    render();
  }
  function openModule(id,owner=type) {
    if (!vehicles[owner]?.systems.includes(id)) return;
    if (owner!==type) {
      const previousFirst=firstPane;
      send('vehicle-type-request',owner);
      if (type!==owner) showCar(owner);
      firstPane=previousFirst;
    }
    moduleId=id;
    render();
    $('atlas-title').focus({preventScroll:true});
  }
  function onSystemClick(event) {
    const target=event.target.closest('[data-system]');
    if(target) openModule(target.dataset.system,target.closest('[data-car]')?.dataset.car || type);
  }
  compareButton.addEventListener('click',()=>{
    compareType = compareType ? null : type==='ice'?'bev':'ice';
    firstPane = type;
    render();
    if(compareType) peerSelect.focus();
  });
  peerSelect.addEventListener('change',()=>{
    if (!vehicles[peerSelect.value] || peerSelect.value===type) return;
    const old=compareType;
    compareType=peerSelect.value;
    if(firstPane===old) firstPane=compareType;
    render();
  });
  figure.addEventListener('change',event=>{
    const picker=event.target.closest('select[data-inspect]');
    if(picker && picker.value) openModule(picker.value,picker.dataset.inspect);
  });
  figure.addEventListener('click',onSystemClick);
  $('atlas-system-list').addEventListener('click',onSystemClick);
  $('atlas-original').addEventListener('toggle', () => {
    const figure = $('atlas-original-figure');
    if (!$('atlas-original').open || figure.childElementCount) return;
    const [title, description, url] = vehicles[type].photo;
    const img = document.createElement('img');
    img.alt = title;
    img.referrerPolicy = 'no-referrer';
    const caption = document.createElement('figcaption');
    const link = document.createElement('a');
    link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = '打开来源原图';
    caption.append(description + ' ', link);
    img.addEventListener('error', () => {
      img.hidden = true; caption.prepend('原图未载入，可联网后打开来源。');
    }, {once:true});
    figure.append(img, caption);
    img.src = url;
  });
  $('atlas-back').addEventListener('click', () => {
    const previous=moduleId;
    moduleId = null;
    render();
    const selector = compareType ? '[data-inspect="'+type+'"]' : '#atlas-system-list [data-system="'+previous+'"]';
    root.querySelector(selector)?.focus();
  });
  $('atlas-spread').addEventListener('input', event => {
    spread = Number(event.target.value) / 100;
    $('atlas-percent').textContent = event.target.value + '%';
    draw();
  });
  function context() {
    return {type,moduleId,compareType,spread,firstPane,plateMode:isPhoto()?'photo':'diagram',
      returnPlateMode:wholePlate,photoTitle:isPhoto()?photoPlates[type].title+' · '+photoPlates[type].kind:'',
      cadTitle:isCad()?engineeringModels[cadModel].title:'',cadGroup:isCad()?cadGroup:'',returnCadModel:cadModel};
  }
  function restore(snapshot) {
    if (!snapshot || !Object.hasOwn(vehicles,snapshot.type)) return;
    type=snapshot.type;
    const mode = snapshot.returnPlateMode || snapshot.plateMode;
    const model = snapshot.returnCadModel || snapshot.cadModel;
    cadModel = Object.hasOwn(engineeringModels,model) ? model : 'yaris';
    wholePlate = mode === 'cad' && type === 'ice' ? 'cad' : mode === 'diagram' ? 'diagram' : 'photo';
    moduleId=vehicles[type].systems.includes(snapshot.moduleId) ? snapshot.moduleId : null;
    compareType=Object.hasOwn(vehicles,snapshot.compareType) && snapshot.compareType!==type ? snapshot.compareType : null;
    firstPane=snapshot.firstPane===compareType ? compareType : type;
    if(Number.isFinite(snapshot.spread)) spread=Math.max(0,Math.min(1,snapshot.spread));
    $('atlas-spread').value=String(Math.round(spread*100));
    $('atlas-percent').textContent=$('atlas-spread').value+'%';
    render(snapshot.cadGroup);
  }
  window.VehicleAtlas = {showCar,context,restore,referencePhoto:car=>photoPlates[car],hasSystem:(car,id)=>Boolean(vehicles[car]?.systems.includes(id))};
})();
