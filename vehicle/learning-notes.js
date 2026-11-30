(() => {
  'use strict';

  const lessons = [
    {
      id: 'structure', name: window.polyuCourseLabel('ME32002'), title: '动力和控制信号各走哪条路？',
      concept: '追踪路径时，看接口上传递的量。电池端子传递电能，转轴传递机械功率，踏板传感器输出驾驶请求。这些量最终在动力控制中发生联系。',
      example: '在前驱纯电车上，踏板请求增大转矩，控制器据此调整逆变器。牵引所用的电能来自动力电池。',
      columns: ['追踪对象', '沿途经过', '到哪里'],
      rows: [['牵引能量', '动力电池 → 逆变器 → 电机', '减速器与驱动轮'], ['驾驶请求', '踏板传感器 → 控制器', '逆变器的控制输入']],
      cases: [
        {name:'换成燃油车', question:'把纯电驱动换成燃油驱动。以下哪一段仍会将机械功率送到驱动轮？',
          options:[['动力电池到逆变器','这段位于纯电牵引的供电支路。燃油车从油箱取能。'],['传动装置到驱动轮','两车都要将轴上的转矩传给轮胎，轮胎与路面的作用力推动车辆。'],['踏板到控制器','这条连接传递驾驶请求，不能把车辆推向前方。']], answer:1},
        {name:'断开高压供电', question:'一辆纯电车静止在台架上，高压接触器断开，低压控制与踏板传感器工作正常。踩下踏板会记录到什么？',
          options:[['踏板请求变化，牵引电机没有持续的驱动功率','信号支路还能传递请求，高压供能支路已经断开。'],['踏板请求和电机功率同步增长','收到请求还需要高压牵引供电才能持续输出机械功率。'],['踏板请求也一定消失','题中低压供电仍然正常，可继续采集踏板信号。']], answer:0}
      ]
    },
    {
      id: 'gearing', name: window.polyuCourseLabel('ME42013'), title: '增大减速比，轮端得到什么？',
      concept: '减速比 i = 输入转速 ÷ 输出转速。固定电机工作点与传动效率时，输出转速为 n入 ÷ i，输出转矩为 T入 × i × η。较大的减速比会提高转矩，同时降低转速。',
      example: '把电机固定在 2,400 r/min、80 N·m，传动效率 η 取 0.90。下表给的是传动系统总输出，轮胎尺寸保持相同。',
      columns: ['减速比', '输出转速', '输出转矩'],
      rows: [['6','400 r/min','432 N·m'],['9','约 267 r/min','648 N·m']],
      cases: [
        {name:'负载需要更大转矩', question:'负载要求输出至少 500 N·m，暂时没有最低转速要求。在上表两种齿比中，哪一种够用？',
          options:[['减速比 6','80 × 6 × 0.90 = 432 N·m，距离负载要求还差 68 N·m。'],['减速比 9','80 × 9 × 0.90 = 648 N·m，同时输出转速降到了约 267 r/min。'],['两种都够','用同一效率分别计算，减速比 6 的转矩低于要求。']], answer:1},
        {name:'同时约束转速与转矩', question:'现在要求输出至少 360 r/min 和 450 N·m。保持同一电机工作点，以下三个候选齿比中哪个同时满足？',
          options:[['减速比 6','输出 400 r/min，但转矩只有 432 N·m。'],['减速比 8','转矩可达 576 N·m，但转速降到 300 r/min。'],['减速比 6.4','2,400 ÷ 6.4 = 375 r/min。80 × 6.4 × 0.90 ≈ 461 N·m。两项要求同时满足。']], answer:2}
      ]
    },
    {
      id: 'turning', name: '底盘转向几何', title: '轴距与转角怎样改变转弯半径？',
      concept: '低速、平面、车轮无侧滑时，可以把左右前轮合成一个等效转向轮。后轴中点的圆弧半径 R = L ÷ tan(δ)，其中 L 是轴距，δ 是等效前轮转角。',
      example: '把后轴中点看成画弧的笔尖。使用相同的前轮转角，长轴距车辆画出的弧更开阔。车身外侧的扫掠范围还要另外计算。',
      columns: ['轴距 L', '前轮转角 δ', '后轴轨迹半径 R'],
      rows: [['2.40 m','30°','4.16 m'],['2.70 m','30°','4.68 m']],
      cases: [
        {name:'保持轴距', question:'同一辆轴距 2.40 m 的车，等效前轮转角从 30° 加大到 35°。后轴轨迹怎样变化？',
          options:[['收紧到约 3.43 m','2.40 ÷ tan(35°) ≈ 3.43 m。转角变大使曲线收紧。'],['扩大到约 4.84 m','在这个模型里 tan(δ) 在分母，增大转角会缩小半径。'],['维持 4.16 m','轴距相同只固定了分子，转角仍会改变半径。']], answer:0},
        {name:'保持转角', question:'保持等效前轮转角 30°，将轴距从 2.40 m 缩短到 2.20 m。现在能达到 3.50 m 的后轴半径上限吗？',
          options:[['能，仅靠缩短轴距就足够','半径虽然变小，2.20 ÷ tan(30°) 仍约为 3.81 m。'],['还差约 0.31 m','新半径约 3.81 m。还需要进一步缩短轴距或增大有效转角。'],['轴距不影响半径','相同转角下，后轴半径随轴距按比例变化。']], answer:1}
      ]
    },
    {
      id: 'sensing', name: '转角响应与测量', title: '怎样分辨转角响应慢和测量偏差？',
      concept: '用相同时间戳对齐指令、传感器反馈和独立量角装置的读数。指令与实际轮角不同，既可能来自执行过程，也可能涉及测量误差。独立读数能帮助区分两者。',
      example: '台架发送 12° 阶跃指令。下表三列在同一时刻采样，独立量角装置已校准，读数精度足以区分 2° 的差异。',
      columns: ['发指令后', '轮角传感器', '独立量角装置'],
      rows: [['0.1 s','6°','6°'],['1.0 s','12°','12°']],
      cases: [
        {name:'观察瞬态', question:'根据上表，哪种解释最符合这次观测？',
          options:[['传感器一直少报 6°','在两个时刻，传感器与独立读数都相符。'],['车轮在 0.1 s 就已到 12°','当时独立量角装置读到 6°。'],['轮角需要一段时间才达到指令','两个测量通道一起从 6° 变到 12°，支持实际轮角有响应过程。']], answer:2},
        {name:'观察稳态', question:'换一组教学记录。稳定后，独立量角装置依次读到 6°、12°、18°，传感器同期读到 4°、10°、16°。先尝试哪项校准？',
          options:[['把反馈读数加 2°','三组反馈值都比独立读数小 2°。可先试常量修正，再用另一组独立记录检验。'],['把反馈读数乘 2','比例修正会把三项变成 8°、20°、32°，误差也随转角变化。'],['把指令发送时间提前','这些数据取自稳态，提前发送不能消除已观察到的恒定偏差。']], answer:0}
      ]
    },
    {
      id: 'electric-drive', name: '电机转速与转矩', title: '电机怎样分别改变转速和转矩？',
      concept: '逆变器向定子绕组供电，形成旋转磁场。在永磁同步电机稳定同步运行时，转速 n = 60f ÷ p，f 是电频率，p 是极对数。在磁通近似不变的教学模型中，转矩取决于转矩电流分量。',
      example: '四对极电机每机械转一圈，磁场经历四个电周期。固定电机结构，比较两个稳态工作点。',
      columns: ['电频率 f', '极对数 p', '转子转速 n'],
      rows: [['100 Hz','4','1,500 r/min'],['120 Hz','4','1,800 r/min']],
      cases: [
        {name:'比较转速', question:'同一电机在 150 Hz 稳定同步运行。转速传感器应接近哪个值？',
          options:[['2,250 r/min','60 × 150 ÷ 4 = 2,250 r/min。该值是电机轴转速，轮速还受传动比影响。'],['9,000 r/min','把电频率乘 60 得到每分钟电周期数，还要除以极对数。'],['1,500 r/min','这一转速对应表中的 100 Hz 工况。']], answer:0},
        {name:'维持转速', question:'台架保持 1,500 r/min，负载阻力矩增加。忽略损耗变化，驱动器有足够余量。要在新稳态平衡负载，应观察到什么？',
          options:[['只增大电频率，保持转矩','稳态转速保持不变，所需电频率仍为 100 Hz。'],['转矩电流增大，电频率仍约 100 Hz','电机需输出更大转矩以平衡负载，转矩电流随之增大，同转速对应同一电频率。'],['转矩电流降为零','无转矩电流时，这个简化模型不能提供平衡负载所需的转矩。']], answer:1}
      ]
    }
  ];

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(text, action) {
    const node = element('button', '', text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function exampleTable(lesson) {
    const table = element('table', 'ln-table');
    table.setAttribute('aria-label', lesson.name + '教学示例');
    const head = element('thead');
    const headRow = element('tr');
    head.append(headRow);
    for (const title of lesson.columns) {
      const th = element('th', '', title);
      th.scope = 'col';
      headRow.append(th);
    }
    const body = element('tbody');
    for (const values of lesson.rows) {
      const tr = element('tr');
      for (const value of values) tr.append(element('td', '', value));
      body.append(tr);
    }
    table.append(head, body);
    return table;
  }
  function mount(container, id, {state = {}, commit = () => {}, onReturn, returnLabel} = {}) {
    const lesson = lessons.find(item => item.id === id);
    if (!lesson) return;
    const notes = state.learningNotes && typeof state.learningNotes === 'object' ? state.learningNotes : {};
    const saved = notes[id] || {};
    let current = Number.isInteger(saved.current) && lesson.cases[saved.current] ? saved.current : 0;
    const answers = lesson.cases.map((item, i) => {
      const selected = saved.answers?.[i];
      return Number.isInteger(selected) && item.options[selected] ? selected : null;
    });
    const solved = lesson.cases.map((item, i) => saved.solved?.[i] === true || answers[i] === item.answer);
    function save() {
      state.learningNotes = {...state.learningNotes, [id]: {current, answers: [...answers], solved: [...solved]}};
      commit();
    }
    const root = element('article', 'ln-lesson');
    root.dataset.lesson = id;
    root.append(element('h2', 'ln-title', lesson.title), element('p', 'ln-intro', lesson.concept));
    const example = element('div', 'ln-example');
    example.append(element('p', '', lesson.example), exampleTable(lesson));
    root.append(example);
    const lab = element('section', 'ln-lab');
    lab.setAttribute('aria-label', '更换工况并作出预测');
    const variants = element('div', 'ln-variants');
    variants.setAttribute('role', 'group');
    variants.setAttribute('aria-label', '选择工况');
    const prompt = element('h3', 'ln-prompt');
    const options = element('div', 'ln-options');
    options.setAttribute('role', 'group');
    options.setAttribute('aria-label', '选择预测');
    const feedback = element('p', 'ln-feedback');
    feedback.setAttribute('role', 'status');
    function markAnswer() {
      const choice = answers[current];
      const item = lesson.cases[current];
      Array.from(options.children).forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === choice)));
      feedback.hidden = choice === null;
      feedback.textContent = choice === null ? '' : item.options[choice][1];
      feedback.dataset.outcome = choice === null ? '' : (choice === item.answer ? 'correct' : 'revisit');
    }
    function drawCase() {
      const item = lesson.cases[current];
      Array.from(variants.children).forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === current)));
      prompt.textContent = item.question;
      options.replaceChildren();
      item.options.forEach(([label], i) => options.append(button(label, () => {
        answers[current] = i;
        if (i === item.answer) solved[current] = true;
        save();
        markAnswer();
      })));
      markAnswer();
    }
    lesson.cases.forEach((item, i) => variants.append(button(item.name, () => {
      current = i;
      save();
      drawCase();
    })));
    lab.append(variants, prompt, options, feedback);
    root.append(lab);
    if (onReturn) {
      const back = button(returnLabel || '返回工程任务', onReturn);
      back.className = 'ln-return outline-btn';
      root.append(back);
    }
    container.replaceChildren(root);
    drawCase();
  }
  window.VehicleLearning = {items: lessons.map(({id, name, title}) => ({id, name, title})), mount};
})();
