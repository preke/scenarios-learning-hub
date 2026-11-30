/* A session-local tutor surface for the vehicle layout reference. */
(() => {
  'use strict';
  const instances=new WeakMap();
  const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5H6a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h1v3l4-3h6a3 3 0 0 0 3-3v-3"/><path d="m16 2 1.35 3.65L21 7l-3.65 1.35L16 12l-1.35-3.65L11 7l3.65-1.35zM7 12h4m-4 3h7"/></svg>';
  const stageNames={overview:'整车总览',assembly:'整车装配台',parts:'部件任务',grade:'满载爬坡',experiment:'模块组合试验',project:'工程项目',systems:'子系统设计',telemetry:'通信与测量',road:'整车试车'};
  let nextId=0;
  function mount(host=document.body,{context=null}={}) {
    instances.get(host)?.dispose();
    const guide=window.LayoutTutorGuide;
    if (!guide) throw new Error('AI 导师所需的课程引导尚未加载。');
    const root=document.createElement('div');
    root.className='lt-root';
    const id='layout-tutor-'+(++nextId);
    root.innerHTML='<button type="button" class="lt-launch" aria-expanded="false" aria-controls="'+id+'">'+icon+'<span>AI 导师</span></button>'+
      '<div class="lt-backdrop" hidden></div><aside class="lt-panel" id="'+id+'" aria-labelledby="'+id+'-title" hidden>'+
      '<header class="lt-header"><div class="lt-icon">'+icon+'</div><div><h2 id="'+id+'-title">AI 导师</h2><span class="lt-status" role="status"></span></div><button class="lt-close" type="button" aria-label="关闭 AI 导师" title="关闭 AI 导师">×</button></header>'+
      '<div class="lt-context"><div class="lt-meta"><span>当前学习情境</span><button class="lt-settings" type="button" aria-expanded="false" aria-controls="'+id+'-settings">连接设置</button></div><strong class="lt-title"></strong><p class="lt-context-line"></p></div>'+
      '<div class="lt-config" id="'+id+'-settings" hidden><div class="lt-config-row"><strong>本地 AI 服务</strong><button class="lt-config-close" type="button" aria-label="收起连接设置">收起</button></div><p class="lt-service-info"></p><div class="lt-service-actions"><button class="lt-connect" type="button">连接本地 AI</button><button class="lt-offline" type="button" hidden>使用离线引导</button></div><div class="lt-probe-info" role="status"></div></div>'+
      '<div class="lt-flow"><div class="lt-log" role="log" aria-label="本次导师对话" aria-live="polite" aria-relevant="additions"></div><section class="lt-suggestions"><h3>可以这样问</h3><div class="lt-prompts"></div></section></div>'+
      '<div class="lt-composer"><label class="lt-vh" for="'+id+'-input">向 AI 导师提问</label><textarea id="'+id+'-input" rows="2" maxlength="1600" placeholder="写下你的问题或观察…"></textarea><div class="lt-send-row"><span class="lt-composer-info"></span><button class="lt-send" type="button" aria-label="发送问题">发送 <span aria-hidden="true">↑</span></button></div></div></aside>';
    host.append(root);
    const $=sel=>root.querySelector(sel);
    const launcher=$('.lt-launch'), panel=$('.lt-panel'), closeButton=$('.lt-close'), field=$('textarea');
    const flow=$('.lt-flow'), log=$('.lt-log'), prompts=$('.lt-prompts'), settings=$('.lt-config');
    const settingsToggle=$('.lt-settings'), send=$('.lt-send'), status=$('.lt-status'), backdrop=$('.lt-backdrop');
    const media=matchMedia('(max-width: 979px)');
    const transcript=[], inertSiblings=new Map();
    let ctx=context||{}, shown=false, disposed=false, opener=launcher, mode='offline', model='';
    let sending=null, probing=null;
    function contextMeta(snapshot) {
      return [snapshot.car,stageNames[snapshot.stage],snapshot.course?.name].filter(Boolean).join(' · ');
    }
    let lastSuggestions=null;
    function syncSuggestions() {
      const current=guide.suggestions(ctx).filter(q=>typeof q==='string'&&q.trim()).slice(0,3);
      if(lastSuggestions&&current.length===lastSuggestions.length&&current.every((q,i)=>q===lastSuggestions[i]))return;
      lastSuggestions=current;
      prompts.replaceChildren();
      const more=document.createElement('details'),label=document.createElement('summary');
      label.textContent='更多提问';more.className='lt-more-prompts';more.append(label);
      for (const [i,q] of current.entries()) {
        const button=document.createElement('button');button.type='button';button.className='lt-question';
        button.textContent=q;button.disabled=Boolean(sending);button.title='发送这个问题';
        button.addEventListener('click',()=>ask(q));(i===0?prompts:more).append(button);
      }
      if(current.length>1)prompts.append(more);
      $('.lt-suggestions').hidden=current.length===0;
    }
    function update(next) {
      if (disposed || !next) return;
      ctx=next;
      $('.lt-title').textContent=ctx.title||ctx.course?.name||stageNames[ctx.stage]||'探索整车总成';
      $('.lt-context-line').textContent=contextMeta(ctx);
      syncSuggestions();
    }
    function controls() {
      const online=mode==='ai', wait=Boolean(sending||probing), local=guide.localServiceEligible();
      root.dataset.mode=mode;
      status.textContent=online?'已连接 AI'+(model?' · '+model:''):'离线课程引导';
      status.title=status.textContent;
      $('.lt-composer-info').textContent=online?'发送时附上当前情境和最近对话。':'回答来自课程内置提示。';
      send.disabled=wait||!field.value.trim();
      send.firstChild.textContent=sending?'回答中 ':'发送 ';
      $('.lt-connect').hidden=online||!local;
      $('.lt-connect').disabled=wait;
      $('.lt-connect').textContent=probing?'正在连接…':'连接本地 AI';
      $('.lt-offline').hidden=!online;
      $('.lt-offline').disabled=wait;
      $('.lt-service-info').textContent=online?'问题由本机服务转发至已配置的在线模型。可以随时切回课程内置提示。':local?'连接后，发送问题时会一并附上当前学习情境与最近对话。':'本页可离线提问。如需模型回答，请用课包中的 tutor-server.mjs 启动此 HTML，并从终端显示的本机地址打开。服务使用终端配置的 OPENAI_API_KEY。';
      for (const button of prompts.querySelectorAll('button')) button.disabled=wait;
    }
    function restoreSiblings() {
      for (const [el,wasInert] of inertSiblings) el.inert=wasInert;
      inertSiblings.clear();
    }
    function viewport() {
      const narrow=shown&&media.matches;

      document.body.classList.toggle('lt-drawer-open',narrow);
      backdrop.hidden=!narrow;
      restoreSiblings();
      if (narrow) {
        panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
        for (let child=root;child&&child!==document.body;child=child.parentElement) {
          for (const sibling of child.parentElement?.children||[]) {
            if (sibling===child||!('inert' in sibling)||/^(SCRIPT|STYLE|LINK)$/.test(sibling.tagName)) continue;
            inertSiblings.set(sibling,sibling.inert);sibling.inert=true;
          }
        }
        if (!panel.contains(document.activeElement)) closeButton.focus({preventScroll:true});
      } else {
        panel.removeAttribute('role');panel.removeAttribute('aria-modal');
      }
    }
    function layout() {
      shown=!media.matches;
      panel.hidden=!shown;
      launcher.hidden=shown;
      closeButton.hidden=shown;
      launcher.setAttribute('aria-expanded',String(shown));
      viewport();
    }
    function open(next,opts={}) {
      if (disposed) return;
      if (next) update(next);
      const trigger=opts.trigger||(!shown?document.activeElement:null);
      if (trigger?.focus&&trigger!==document.body&&!panel.contains(trigger)) opener=trigger;
      if (!shown) {
        shown=true;panel.hidden=false;launcher.hidden=true;launcher.setAttribute('aria-expanded','true');
        viewport();
      }
      if(opts.guidance){
        const {kind}=opts.guidance;
        const question=kind==='start'?'给我一个起点':'帮我分析这次结果';
        panel.tabIndex=-1;
        panel.focus({preventScroll:true});
        ask(question,opts.guidance);
        return;
      }
      const question=opts.question??opts.seed;
      if (typeof question==='string') field.value=question.slice(0,field.maxLength);
      controls();field.focus({preventScroll:true});
    }
    function close() {
      if (!shown||!media.matches) return;
      shown=false;panel.hidden=true;launcher.hidden=false;launcher.setAttribute('aria-expanded','false');
      viewport();let target=opener?.isConnected&&opener!==document.body?opener:launcher;
      if (target.hidden||!target.getClientRects().length) target=launcher;
      target.focus({preventScroll:true});
    }
    function showSettings(show) {
      settingsToggle.setAttribute('aria-expanded',String(show));
      settings.hidden=!show;
      if (!show) settingsToggle.focus({preventScroll:true});
      controls();
    }
    function appendMessage(role,content,byline,note='') {
      const bubble=document.createElement('article');bubble.className='lt-message';bubble.dataset.role=role;
      const label=document.createElement('div');label.className='lt-byline';label.textContent=byline;
      const text=document.createElement('p');text.className='lt-message-text';text.textContent=content;
      bubble.append(label,text);
      if (note) {const n=document.createElement('small');n.className='lt-message-note';n.textContent=note;bubble.append(n);}
      log.append(bubble);
      if (shown) flow.scrollTop=bubble.offsetTop-8;
    }
    async function ask(question,guidance) {
      question=String(question||'').trim();
      if (disposed||!question) return;
      if (sending||probing) {
        if(!guidance)return;
        sending?.abort();
        probing?.abort();
      }
      const snapshot=JSON.parse(JSON.stringify(ctx));
      const scope=JSON.stringify([snapshot.type,snapshot.stage,snapshot.title]);
      const history=transcript.filter(entry=>entry.scope===scope).slice(-8);
      const askedMode=mode;
      const controller=new AbortController();sending=controller;
      if (!guidance&&field.value.trim()===question) field.value='';
      appendMessage('user',question,'你 · '+(snapshot.title||stageNames[snapshot.stage]||'当前任务'));
      controls();
      try {
        const response=await guide.reply({question,context:snapshot,guidance,history,mode:askedMode,signal:controller.signal});
        if (disposed||controller.signal.aborted) return;
        const online=response.mode==='ai';
        if (askedMode==='ai'&&!online) {mode='offline';model='';}
        appendMessage('assistant',response.text,online?'AI 导师 · 模型回答':'AI 导师 · 离线引导',response.notice);
        transcript.push({scope,role:'user',content:question},{scope,role:'assistant',content:response.text});
        if (transcript.length>12) transcript.splice(0,transcript.length-12);
      } catch (err) {
        if (!disposed&&!controller.signal.aborted){
          appendMessage('system','暂时无法完成这次回答。问题已放回输入框，可再次发送。','回答未完成');
          if(!field.value.trim()) field.value=question;
        }
      } finally {
        if (!disposed&&sending===controller) {sending=null;controls();}
      }
    }
    async function connect() {
      if (disposed||sending||probing||!guide.localServiceEligible()) return;
      const controller=new AbortController();probing=controller;
      const info=$('.lt-probe-info');info.textContent='正在检测本机的导师服务。';controls();
      try {
        const result=await guide.probe({signal:controller.signal});
        if (disposed||controller.signal.aborted) return;
        mode=result.available?'ai':'offline';model=result.available?result.model||'':'';
        info.textContent=result.available?'本地 AI 服务已连接。':(result.reason||'本地 AI 服务尚未就绪，可以继续使用离线引导。');
      } catch (err) {
        if (!disposed&&!controller.signal.aborted) {mode='offline';model='';info.textContent='本地服务暂时无法连接，当前可使用离线课程引导。';}
      } finally {
        if (!disposed) {probing=null;controls();}
      }
    }
    function onKey(event) {
      if (!shown||!media.matches||event.defaultPrevented||event.isComposing||event.keyCode===229||document.querySelector('dialog:modal')) return;
      if (event.key==='Escape') {event.preventDefault();close();}
      else if (event.key==='Tab'&&media.matches) {
        const focusables=[...panel.querySelectorAll('button:not(:disabled),textarea:not(:disabled),summary,[href]')].filter(el=>el.getClientRects().length);
        const first=focusables[0],last=focusables.at(-1);
        if (event.shiftKey&&document.activeElement===first) {event.preventDefault();last?.focus();}
        else if (!event.shiftKey&&document.activeElement===last) {event.preventDefault();first?.focus();}
      }
    }
    function dispose() {
      if (disposed) return;
      close();disposed=true;sending?.abort();probing?.abort();
      media.removeEventListener('change',layout);document.removeEventListener('keydown',onKey);
      root.remove();instances.delete(host);
    }
    launcher.addEventListener('click',()=>open(undefined,{trigger:launcher}));closeButton.addEventListener('click',close);backdrop.addEventListener('click',close);
    settingsToggle.addEventListener('click',()=>showSettings(settings.hidden));$('.lt-config-close').addEventListener('click',()=>showSettings(false));
    $('.lt-connect').addEventListener('click',connect);$('.lt-offline').addEventListener('click',()=>{mode='offline';model='';$('.lt-probe-info').textContent='已切换到离线课程引导。';controls();});
    send.addEventListener('click',()=>ask(field.value));field.addEventListener('input',controls);
    field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!e.shiftKey){e.preventDefault();ask(field.value);}});
    media.addEventListener('change',layout);document.addEventListener('keydown',onKey);
    const api={open,close,update,dispose};instances.set(host,api);update(ctx);controls();layout();return api;
  }
  window.LayoutTutor={mount};
})();
