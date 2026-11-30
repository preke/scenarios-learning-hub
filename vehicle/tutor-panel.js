/* A session-only tutor. The student can keep working with the panel open. */
(() => {
  'use strict';
  if (document.getElementById('motor-tutor-panel')) return;

  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5H6a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h1v3l4-3h6a3 3 0 0 0 3-3v-3"/><path d="m16 2 1.35 3.65L21 7l-3.65 1.35L16 12l-1.35-3.65L11 7l3.65-1.35zM7 12h4M7 15h7"/></svg>';
  const launcher = document.createElement('button');
  launcher.id = 'motor-tutor-launch';
  launcher.type = 'button';
  launcher.className = 'mt-launch';
  launcher.setAttribute('aria-controls', 'motor-tutor-panel');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.innerHTML = icon + '<span>AI 导师</span>';

  const panel = document.createElement('aside');
  panel.id = 'motor-tutor-panel';
  panel.className = 'mt-panel';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'motor-tutor-heading');
  panel.innerHTML = `
    <header class="mt-header">
      <div class="mt-emblem">${icon}</div>
      <div><h2 id="motor-tutor-heading">AI 学习导师</h2><span id="motor-tutor-status" class="mt-status" role="status">离线提示</span></div>
      <button type="button" class="mt-close" id="motor-tutor-close" aria-label="关闭导师" title="关闭导师">×</button>
    </header>
    <div class="mt-body">
      <details class="mt-context"><summary><span>当前学习情境</span><strong id="motor-tutor-context-title"></strong></summary>
        <div class="mt-context-details"><p id="motor-tutor-summary"></p><ul id="motor-tutor-facts"></ul></div>
      </details>
      <div id="motor-tutor-log" class="mt-log" role="log" aria-label="导师对话" aria-live="polite" aria-relevant="additions"></div>
      <div class="mt-error" id="motor-tutor-error" hidden><p id="motor-tutor-error-text" role="status"></p>
        <div><button type="button" id="motor-tutor-retry">重试 AI 回答</button><button type="button" id="motor-tutor-use-guide">看离线提示</button></div>
      </div>
      <section class="mt-suggestions" aria-labelledby="motor-tutor-suggest-label">
        <h3 id="motor-tutor-suggest-label">从这里追问</h3><div id="motor-tutor-prompts"></div>
      </section>
      <details id="motor-tutor-setup" class="mt-setup"><summary>怎样启用 AI 对话？</summary>
        <p>本地启动需要 Node.js 20 或更新版本，并在启动终端配置 <code>OPENAI_API_KEY</code>。</p>
        <p>在项目根目录运行 <code>node vehicle/tutor-server.mjs</code>。使用单文件版时，将配套的 <code>tutor-server.mjs</code> 与 HTML 放在同一目录，运行 <code>node tutor-server.mjs MotorLab-Demo.html</code>。</p>
        <p>打开终端显示的本机地址，再点 AI 导师。</p>
        <button type="button" id="motor-tutor-recheck">重新检测本地服务</button>
      </details>
    </div>
    <form id="motor-tutor-form" class="mt-form">
      <label for="motor-tutor-input" class="sr-only">向导师提问</label>
      <textarea id="motor-tutor-input" rows="2" maxlength="1600" placeholder="写下你的问题、猜想或读数…"></textarea>
      <div class="mt-send-row"><span id="motor-tutor-send-hint"></span><button type="submit" id="motor-tutor-send" disabled>发送 <span aria-hidden="true">↑</span></button></div>
    </form>`;
  document.body.append(launcher, panel);

  const $ = id => document.getElementById('motor-tutor-' + id);
  const field = $('input'), log = $('log');
  const local = ['http:', 'https:'].includes(location.protocol) &&
    ['localhost', '127.0.0.1', '[::1]', '::1'].includes(location.hostname);
  const transcript = [];
  let open = false, mode = 'offline', probing = false, busy = false, pending = null;
  let contextSignature = '', refreshQueued = false, opener = launcher, modelName = '';

  function current() {
    const value = window.MotorTutorContext?.snapshot?.();
    return value || {stage:'explore',title:'认识整车',summary:'从车辆构型和轮端表现开始。',facts:[],prompts:['我可以先比较什么？']};
  }

  function textOf(fact) {
    if (typeof fact === 'string') return fact;
    return fact && [fact.label || fact.name, fact.value].filter(x => x != null).join(' · ');
  }

  function refresh(force = false) {
    if (!open) return;
    const ctx = current();
    const signature = JSON.stringify([ctx.title, ctx.summary, ctx.facts, ctx.prompts]);
    if (!force && signature === contextSignature) return;
    contextSignature = signature;
    $('context-title').textContent = ctx.title || '当前工程任务';
    $('summary').textContent = ctx.summary || '';
    const list = $('facts');
    list.replaceChildren();
    const facts = Array.isArray(ctx.facts) ? ctx.facts : [];
    for (const fact of facts.slice(0, 6)) {
      const value = textOf(fact);
      if (!value) continue;
      const li = document.createElement('li');
      li.textContent = value;
      list.append(li);
    }
    const prompts = $('prompts');
    prompts.replaceChildren();
    for (const prompt of (ctx.prompts || []).slice(0, 3)) {
      if (typeof prompt !== 'string' || !prompt.trim()) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = prompt;
      button.title = '填入提问框';
      button.addEventListener('click', () => {
        field.value = prompt;
        updateControls();
        field.focus();
      });
      prompts.append(button);
    }
    panel.querySelector('.mt-suggestions').hidden = !prompts.childElementCount;
  }

  function queueRefresh(event) {
    if (!open || refreshQueued || panel.contains(event.target)) return;
    refreshQueued = true;
    Promise.resolve().then(() => {
      refreshQueued = false;
      refresh();
    });
  }

  function updateControls() {
    $('status').textContent = probing ? '正在检测本地服务' : (mode === 'ai' ? 'AI 对话' : '离线提示');
    panel.dataset.mode = mode;
    if (modelName) $('status').title = modelName;
    else $('status').removeAttribute('title');
    $('setup').hidden = mode === 'ai' || probing;
    $('recheck').hidden = !local;
    $('send').disabled = busy || probing || !field.value.trim();
    $('send').firstChild.textContent = busy ? '回答中 ' : '发送 ';
    $('send-hint').textContent = mode === 'ai' ? '发送时附上当前情境与最近对话。' : '离线模式使用本页的教学提示。';
    $('retry').disabled = busy || probing;
    $('use-guide').disabled = busy || probing;
  }

  async function request(path, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(path, {...options, credentials:'omit', cache:'no-store', redirect:'error', signal:controller.signal});
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('没有收到本地导师服务的响应。');
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error.slice(0, 240) : '本地导师服务暂时无法回答。');
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  async function probe() {
    if (probing || busy) return;
    if (!local || typeof fetch !== 'function') { mode = 'offline'; updateControls(); return; }
    probing = true;
    updateControls();
    try {
      const result = await request('/api/tutor/status', {method:'GET'}, 3000);
      mode = result.available === true ? 'ai' : 'offline';
      modelName = mode === 'ai' && typeof result.model === 'string' ? result.model : '';
    } catch {
      mode = 'offline';
      modelName = '';
    } finally {
      probing = false;
      updateControls();
    }
  }

  function message(role, content, label) {
    const item = document.createElement('article');
    item.className = 'mt-message';
    item.dataset.role = role;
    const who = document.createElement('span');
    who.className = 'mt-byline';
    who.textContent = label;
    const text = document.createElement('p');
    text.className = 'mt-text';
    text.textContent = content;
    item.append(who, text);
    log.append(item);
    panel.querySelector('.mt-body').scrollTop = item.offsetTop;
  }

  async function answer(turn, source) {
    busy = true;
    pending = null;
    $('error').hidden = true;
    updateControls();
    try {
      let reply;
      if (source === 'ai') {
        const response = await request('/api/tutor', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({question:turn.question, context:turn.context, history:turn.history})
        }, 65000);
        reply = response.reply;
      } else {
        reply = window.MotorTutorGuide?.reply(turn.question, turn.context, turn.history);
      }
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('暂时没有得到回答。');
      message('assistant', reply, source === 'ai' ? 'AI 导师' : '离线提示');
      transcript.push({role:'user',content:turn.question},{role:'assistant',content:reply});
      if (transcript.length > 10) transcript.splice(0, transcript.length - 10);
    } catch (error) {
      pending = turn;
      $('error').hidden = false;
      $('error-text').textContent = source === 'ai'
        ? 'AI 对话未完成。' + (error.name === 'AbortError' ? '等待模型响应超时。' : error.message || '请检查本地服务。')
        : '此条离线提示暂时无法载入，请重新打开本页后再试。';
      $('retry').hidden = source !== 'ai';
      $('use-guide').hidden = source !== 'ai';
      panel.querySelector('.mt-body').scrollTop = $('error').offsetTop;
    } finally {
      busy = false;
      updateControls();
    }
  }

  function submit(event) {
    event?.preventDefault();
    const question = field.value.trim();
    if (!question || busy || probing) return;
    const context = current();
    const turn = {question, context, history:transcript.slice(-8)};
    message('user', question, '你 · ' + (context.title || '当前任务'));
    field.value = '';
    void answer(turn, mode);
  }

  function launch(draft) {
    const wasOpen = open;
    if (!wasOpen) opener = document.activeElement?.focus ? document.activeElement : launcher;
    open = true;
    panel.hidden = false;
    launcher.hidden = true;
    launcher.setAttribute('aria-expanded', 'true');
    document.body.classList.add('mt-has-panel');
    if (typeof draft === 'string') field.value = draft.slice(0, field.maxLength || 1600);
    refresh(true); updateControls();
    if (!wasOpen) void probe();
    field.focus({preventScroll:true});
  }

  function close() {
    if (!open) return;
    open = false;
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('mt-has-panel');
    const target = opener && opener !== document.body && document.contains(opener) ? opener : launcher;
    target.focus();
  }

  launcher.addEventListener('click', () => launch());
  $('close').addEventListener('click', close);
  $('form').addEventListener('submit', submit);
  field.addEventListener('input', updateControls);
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) submit(event);
  });
  document.addEventListener('keydown', event => {
    if (open && event.key === 'Escape' && !event.isComposing) { event.preventDefault(); close(); }
  });
  $('retry').addEventListener('click', () => { if (pending && !busy) void answer(pending, 'ai'); });
  $('use-guide').addEventListener('click', () => { if (pending && !busy) void answer(pending, 'offline'); });
  $('recheck').addEventListener('click', () => { void probe(); });
  for (const type of ['click','change','input']) document.addEventListener(type, queueRefresh);
  window.addEventListener('hashchange', () => refresh());
  window.addEventListener('motor-tutor-context', () => refresh());
  window.MotorTutor = {open:launch, close, refresh};
  updateControls();
})();
