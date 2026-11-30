/* Simulated wheel sensor, ECU and CAN instrument cluster. */
window.MotorTelemetry=(()=>{
  const PERIOD=100,TIMEOUT=350,PPR=48,TAU=2*Math.PI;
  const vehicles={ice:{label:'燃油',radius:290,loaded:283},hev:{label:'混动',radius:293,loaded:284},bev:{label:'纯电',radius:300,loaded:291}};
  const fmt=(v,k=1)=>Number(v).toFixed(k);
  const hex=v=>v.toString(16).padStart(2,'0').toUpperCase();
  const speed=(delta,ppr,r)=>delta/ppr*TAU*r/1000*36;
  function frame(time,count,velocity){
    const v=Math.round(velocity*100);
    const data=[v&255,(v>>>8)&255,count&255,(count>>>8)&255];
    return {time,id:'0x180',data};
  }
  function decode(f){return {v:(f.data[0]+256*f.data[1])*.01,count:f.data[2]+256*f.data[3]};}
  const signature=s=>JSON.stringify([s.motorBuild?.config||{},[...(s.motorBuild?.installed||[])].sort(),Object.entries(s.subsystemStudio?.fitted||{}).sort().map(([id,f])=>[id,f.key])]);
  const configKey=(s,settings)=>signature(s)+JSON.stringify([settings.radius,settings.ppr]);
  function mount(host,{getState,persist,update}){
    let type,store,timer=null,t=0,pulse=0,angle=0,v=0,tx=true,rpm=150,frames=[],latest=null;
    const $=s=>host.querySelector(s);
    function stop(){clearInterval(timer);timer=null;}
    function resetBench(){stop();t=0;pulse=0;angle=0;v=0;tx=true;latest=null;frames=[];rpm=150;}
    function open(next){
      resetBench();type=next;
      const s=getState();store=s.wheelTelemetry??={radius:vehicles[next].radius,ppr:PPR,revision:0};
      const key=configKey(s,store);
      if(key!==store.signature){store.signature=key;store.revision++;persist();}
      render();
    }
    const shot=()=>type+' · 配置 v'+store.revision;
    function send(){const f=frame(t,pulse,v);latest=f;frames.unshift(f);frames.length=Math.min(6,frames.length);}
    function tick(dt=PERIOD){
      const prev=pulse;angle+=rpm/60*dt/1000;pulse=Math.floor(angle*PPR+1e-8);t+=dt;v=speed(pulse-prev,store.ppr,store.radius);
      if(tx)send();live();update();
    }
    function state(f,age){return !f?'等待首帧':age>TIMEOUT?'数据过期':decode(f).v===0?'有效零速':'有效';}
    function header(){return '<div class="ds-head"><div><span class="ds-eyebrow">'+vehicles[type].label+'样车 · 配置 v'+store.revision+' · 教学模拟记录</span><h2>车轮在转，仪表为什么没有车速？</h2></div></div>';}
    const select=(key,items,chosen)=>'<select aria-label="'+({ppr:'ECU 每转脉冲数',radius:'车轮名义半径',rpm:'滚筒转速'}[key])+'" data-set="'+key+'">'+items.map(n=>'<option '+(n===chosen?'selected':'')+' value="'+n+'">'+n+'</option>').join('')+'</select>';
    function render(){
      host.innerHTML='<article class="ds tm">'+header()+
        '<div class="tm-pad"><p>启动滚筒，再暂停 ECU 发报。沿信号链找到最后一个仍有新数据的位置。</p><div class="tm-chain">'+
        ['轮速传感器','制动 ECU','CAN 监视器','仪表 / 记录器'].map((x,i)=>'<section><small>'+['本地脉冲','本地换算','周期广播','接收并解码'][i]+'</small><h3>'+x+'</h3><div class="tm-val" data-val="'+i+'"></div></section>').join('')+'</div>'+
        '<div class="tm-tools"><button class="ds-primary" data-act="run">启动滚筒</button><button data-act="step">单步 100 ms</button><button data-act="tx">暂停 ECU 发报</button><label>滚筒 '+select('rpm',[0,75,150,240],rpm)+' rpm</label><label>ECU 标定 '+select('ppr',[24,48,96],store.ppr)+' 脉冲/转</label><label>名义半径 '+select('radius',[vehicles[type].radius,310,320],store.radius)+' mm</label></div><div class="tm-status" role="status"></div><table><thead><tr><th>接收时间</th><th>CAN ID</th><th>4 字节数据</th><th>仪表解码</th></tr></thead><tbody></tbody></table>'+
        '<details><summary>查看信号定义与课程</summary><p>教学自定义标准帧 ID 0x180，每 100 ms 发送一次。字节 0–1 为无符号小端车速，分辨率 0.01 km/h；字节 2–3 为累计脉冲数，16 位循环。时间由记录器标记。传感器每转输出 48 个脉冲。此工作台模拟报文收发与解码。课程：传感器技术、汽车电子、嵌入式通信。</p><a href="https://www.can-cia.org/can-knowledge/can-cc" target="_blank" rel="noopener">CAN in Automation · 经典 CAN 帧格式 ↗</a></details></div></article>';
      live();
    }
    function waveform(){
      const points=[];const hz=rpm*PPR/60;
      for(let x=0;x<=160;x++){const phase=angle*PPR-(160-x)*0.04/160*hz;points.push(x+','+(hz&&Math.floor(2*phase)%2===0?4:19));}
      return '<svg class="tm-wave" viewBox="0 0 160 24" aria-label="传感器近 40 ms 理想脉冲示意"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="'+points.join(' ')+'"/></svg>';
    }
    function live(){if(!$('[data-val="0"]'))return;
      const age=latest?t-latest.time:null,status=state(latest,age);
      const rotor='<svg viewBox="0 0 48 48" width="32" height="32"><g transform="rotate('+angle*360+' 24 24)"><circle cx="24" cy="24" r="17" stroke="#2c6654" stroke-width="6" fill="none"/><path d="M24 7v34M8 24h32" stroke="#44907c" stroke-width="3"/></g></svg>';
      $('[data-val="0"]').innerHTML=rotor+'<b>'+pulse+' 脉冲</b>'+waveform();
      $('[data-val="1"]').textContent=fmt(v)+' km/h';
      $('[data-val="2"]').textContent=tx?'发送已启用':'发送暂停';
      $('[data-val="3"]').textContent=(status==='有效'||status==='有效零速'?fmt(decode(latest).v)+' km/h':'—')+' · '+status;
      $('.tm-status').textContent='仿真时间 '+t+' ms · 最新报文年龄 '+(age===null?'—':age+' ms')+' · 超时阈值 '+TIMEOUT+' ms';
      $('[data-act="run"]').textContent=timer?'暂停时钟':'启动滚筒';$('[data-act="tx"]').textContent=tx?'暂停 ECU 发报':'恢复 ECU 发报';
      $('tbody').innerHTML=frames.length?frames.map(f=>'<tr><td>'+f.time+' ms</td><td>'+f.id+'</td><td><code>'+f.data.map(hex).join(' ')+'</code></td><td>'+fmt(decode(f).v,2)+' km/h · '+decode(f).count+' 脉冲</td></tr>').join(''):'<tr><td colspan="4">等待第一条轮速报文</td></tr>';
    }
    host.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      switch(b.dataset.act){
        case 'run':if(timer)stop();else timer=setInterval(tick,PERIOD);live();break;
        case 'step':stop();tick();break;
        case 'tx':tx=!tx;live();break;
      }update();
    };
    host.onchange=e=>{
      const key=e.target.dataset.set;if(!key)return;
      if(key==='rpm'){rpm=+e.target.value;return;}
      store[key]=+e.target.value;open(type);update();
    };
    function context(){if(!store)return null;return {title:'轮速与 CAN 通信',question:'车轮在转，仪表为什么没有车速？',controls:[shot(),'ECU '+store.ppr+' 脉冲/转'],metrics:['ECU '+fmt(v)+' km/h','仪表 '+state(latest,latest?t-latest.time:0)],feedback:'沿本地脉冲、ECU、报文年龄和仪表依次检查。',course:window.vehicleTaskCourseNames('telemetry')};}
    return {open,stop,context};
  }
  return {mount,decode,frame,configKey};
})();
