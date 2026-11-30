/* One vehicle draft supplies both the sequence bench and the full-load climb. */
(() => {
  'use strict';
  const build = () => window.MotorBuildState;
  const model = () => window.VehicleProjectModel;
  const program = () => window.MotorExperimentBench;
  const showReading = row => `${row.label} ${row.value} ${row.unit}`.trim();

  function experimentEvidence() {
    const view = program().context();
    if (!view) return null;
    const run = view.activeRun;
    const same = Boolean(run && run.signature === view.currentSignature);
    const currentStep = run?.trace[view.cursor];
    const selection = view.selected;
    const controls = [view.car.label, view.car.mode, `总成 ${view.car.installedCount}/7`];
    controls.push(`序列 ${view.sequence.map((step, index) => `${index + 1}. ${step.name}`).join(' → ') || '空'}`);
    if (selection) {
      for (const field of selection.fields) {
        controls.push(`${selection.name} · ${field.label} ${selection.params[field.key]} ${field.unit}`);
      }
    }
    const titleOf = entry => `${entry.title} · ${entry.vehicle.label} · ${entry.summary}`;
    const previous = view.runs.filter(entry => !same || entry.id !== run?.id).slice(0, 3).map(titleOf);
    if (view.comparison && !previous.includes(titleOf(view.comparison))) previous.push(titleOf(view.comparison));
    const checks = [];
    if (same && currentStep) checks.push(`回放第 ${view.cursor + 1} 步「${currentStep.name}」：${currentStep.message}`);
    if (same && view.frame?.diagnostic) checks.push(view.frame.diagnostic.message);
    return {
      stage: 'experiment', title: '模块组合试验台',
      question: '如何编排载荷、坡度、动力和测量动作，并用路段读数验证这辆样车？',
      criterion: '按序执行到至少一个成功路段；检查轮端余量，再比较参考车速和仪表读数。',
      controls, metrics: same ? run.outputs.map(showReading) : [], checks, previous,
      feedback: same ? run.summary : run ? '正在回看早期试验；该次样车或动作参数与当前方案不同。按当前方案重跑可得到对应读数。' : '当前方案尚无试验记录。',
      passed: same ? run.ok : null
    };
  }

  function mount({experimentHost, gradeHost}, hooks) {
    const {getState, commit, refreshAssembly, onPart, onRun, onAsk} = hooks;
    let disposed = false;
    const experimentRoot = document.createElement('div');
    const footer = document.createElement('div');
    footer.className = 'experiment-links';
    const caption = document.createElement('p');
    const ask = document.createElement('button');
    ask.type = 'button';
    ask.className = 'context-tutor';
    ask.dataset.askExperiment = '';
    ask.textContent = '问 AI 导师 ↗';
    footer.append(caption, ask);
    experimentHost.replaceChildren(experimentRoot, footer);

    function getBaseVehicle() {
      const state = getState();
      const vehicle = build().view(state);
      const specs = model().builderPreview(state, vehicle);
      return {type: vehicle.type, frame: vehicle.frame, ratio: Number(vehicle.ratio), energy: vehicle.energy,
        curb: specs.curb, payloadCapacity: specs.predicted.payload, ...specs.bench,
        capacity: parseFloat(specs.capacity), capacityLabel: specs.capacity, installed: vehicle.installed};
    }

    const getVehicle=()=>window.VehicleRoadLab.configuration(getBaseVehicle(),getState());
    function renderExperiment() {
      const state = getState();
      program().render(experimentRoot, state, () => commit?.(), {
        onPart, onRun: record => onRun?.(record, 'experiment')
      });
      caption.textContent = build().view(state).type === 'hev'
        ? '此序列使用发动机经变速器传至前轮的基础转矩。短时电助力可在满载坡道试验中单独对照。'
        : '读数取自当前样车的教学仿真。可修改配置或调整模块参数，再用两次记录对照。';
    }

    function patchVehicle(patch) {
      const state = getState();
      const vehicle = build().view(state);
      const options = model().builderPreview(state, vehicle).options;
      const entries = Object.entries(patch || {});
      if (!entries.length || entries.some(([key, value]) => !['ratio', 'frame', 'energy'].includes(key) ||
          !options[key]?.options.some(choice => choice.value === String(value)))) {
        return {ok: false, message: '该参数不在当前样车的可选配置内。'};
      }
      const changed = entries.filter(([key, value]) => String(vehicle[key]) !== String(value));
      if (!changed.length) return {ok: true, message: '样车已经采用此配置。'};
      const updates = changed.map(([key, value]) => build().choose(state, key, String(value)));
      commit?.();
      refreshAssembly?.();
      renderExperiment();
      return {ok: true, message: updates.map(update => update.message).join(' ')};
    }

    const history = () => getState().gradeMissionRuns || [];
    function recordGrade(record) {
      const state = getState();
      if (record?.kind !== 'grade' || record.type !== build().view(state).type) return;
      state.gradeMissionRuns = [record, ...history().filter(previous => previous.id !== record.id)].slice(0, 16);
      commit?.();
      onRun?.(record, 'grade');
    }

    const grade = window.MotorGradeMission.mount(gradeHost, {
      getVehicle, patchVehicle, getHistory: history, commitRun: recordGrade,
      onAsk: (question, record, trigger) => onAsk?.(question, {...context('grade'), stage: 'grade'}, trigger)
    });
    function context(stage = 'experiment') {
      if (disposed) return null;
      if (stage === 'grade') return {stage: 'grade', ...grade.context()};
      return experimentEvidence();
    }
    function askExperiment() {
      const evidence = context();
      const question = evidence.passed === null ? '如何安排这辆样车的动作序列，验证路段和轮速读数？'
        : evidence.passed ? '这次试验的牵引力余量和轮速读数说明了什么？下次应只改变哪个参数？'
          : '这次试验在哪个动作中止？如何只改一个条件再做对照？';
      onAsk?.(question, evidence, ask);
    }
    ask.addEventListener('click', askExperiment);
    function refresh() {
      if (disposed) return;
      renderExperiment();
      grade.refresh();
    }
    function dispose() {
      disposed = true;
      ask.removeEventListener('click', askExperiment);
      program().leave();
      grade.dispose();
      experimentHost.replaceChildren();
    }
    refresh();
    return {refresh, context, getVehicle, getBaseVehicle, selectGradeRecord:grade.selectRecord, dispose};
  }
  window.VehicleTrials = {mount};
})();
