// Equivalent teaching fixtures. Each body profile has an assigned drag coefficient.
window.VehicleFixtures=(()=>{
  const roofChange=[0,-45,25],tailCd=[.35,.30,.28],floorCd=[0,-.018];
  const pulses=[24,48,52,60,96],periods=[100,200,500],timeouts=[150,350,700];
  const wheels={ice:{teeth:48,radius:.290},hev:{teeth:52,radius:.293},bev:{teeth:60,radius:.300}};
  const check=(name,value,limit,pass)=>({name,value,limit,pass});
  function aero(kit,type,speed){
    const [roof,tail,floor]=kit;
    const area={ice:2.18,hev:2.22,bev:2.25}[type]+roofChange[roof]*.0016;
    const cd=tailCd[tail]+floorCd[floor],headroom=103+roofChange[roof]-[0,12,38][tail];
    const dragFactor=.5*1.20*area*cd,v=speed/3.6,force=dragFactor*v*v;
    return {area,cd,headroom,dragFactor,force,power:force*v/1000,speed};
  }
  function aeroTest(kit,mode,type){
    const s=aero(kit,type,mode?80:40),reference=aero([0,0,0],type,s.speed),saving=100*(1-s.force/reference.force);
    const checks=mode?[check('巡航风阻功率',s.power.toFixed(2)+' kW','较原车降低 ≥ 10%',saving>=10)]:
      [check('后排头部余量',s.headroom+' mm','≥ 75 mm',s.headroom>=75)];
    return {signal:{...s,referencePower:reference.power,saving},checks,pass:checks.every(c=>c.pass),diagnosis:mode?'固定风速对照原车，改变车尾轮廓或底部护板。':'查看后排头部空间线，抬高车顶或减小车尾收束。'};
  }
  function canSettings(kit,type){
    const [sensor,bus,ends,ppr,cycle,timeout]=kit;
    return {...wheels[type],sensor:!!sensor,bus:bus===1,terminated:ends===3,ppr:pulses[ppr],period:periods[cycle],timeout:timeouts[timeout]};
  }
  function newReceiver(){return {time:0,count:0,sampleCount:0,rotation:0,local:0,latest:null,frames:[]};}
  function frame(time,count,speed){
    const v=Math.round(speed*100);
    return {time,id:'0x180',data:[v&255,(v>>>8)&255,count&255,(count>>>8)&255]};
  }
  const decode=f=>({v:(f.data[0]+256*f.data[1])*.01,count:f.data[2]+256*f.data[3]});
  // Sampling is fixed at 100 ms. The receiver retains an independent timestamp for its last frame.
  function advance(rec,c,velocity,send=true,dt=100){
    rec.time+=dt;
    rec.rotation+=velocity/3.6*(dt/1000)/(2*Math.PI*c.radius);
    rec.count=c.sensor?Math.floor(rec.rotation*c.teeth+1e-7):0;
    if(rec.time%100===0){
      rec.local=Math.max(0,rec.count-rec.sampleCount)/c.ppr*(2*Math.PI*c.radius)*36;
      rec.sampleCount=rec.count;
    }
    if(send&&c.bus&&c.terminated&&rec.time%c.period===0){
      rec.latest=frame(rec.time,rec.count,rec.local);
      rec.frames.unshift(rec.latest);rec.frames.length=Math.min(6,rec.frames.length);
    }
    return read(rec,c);
  }
  function read(rec,c){
    const age=rec.latest?rec.time-rec.latest.time:null;
    const value=age===null||age>c.timeout?null:decode(rec.latest).v;
    const status=age===null?'等待首帧':age>c.timeout?'数据过期':value===0?'有效零速':'有效';
    return {age,value,status};
  }
  function canTest(kit,mode,type){
    const c=canSettings(kit,type),r=newReceiver(),ref=2*Math.PI*c.radius*5*3.6;
    let rolling,rollingSample,stopped,firstStale=null,premature=0;
    let previousStatus=null;
    for(let time=10;time<=2400;time+=10){
      const velocity=time<500?ref*time/500:!mode&&time>1500?0:ref;
      const s=advance(r,c,velocity,!mode||time<=1500,10);
      if(time===1400){
        rolling=s;
        rollingSample={time,count:r.count,local:r.local,reference:velocity,latestTime:r.latest?.time??null};
      }
      if(time>=600&&time<=1500&&s.status==='数据过期'&&previousStatus!==s.status)premature++;
      previousStatus=s.status;
      if(mode&&time>1500&&s.status==='数据过期'&&firstStale===null)firstStale=time-1500;
      stopped=s;
    }
    const error=rolling.value==null?Infinity:Math.abs(rolling.value-ref);
    const checks=mode?[
      check('连续发报期间误报过期',premature+' 次','0 次',rolling.value!==null&&!premature),
      check('停发后首次提示过期',firstStale===null?'未检出':firstStale+' ms','≤ 400 ms',rolling.status==='有效'&&firstStale!==null&&firstStale<=400)]
      :[check('匀速时仪表 / 滚筒',(rolling.value?.toFixed(1)??'—')+' / '+ref.toFixed(1)+' km/h','误差 ≤ 1 km/h',error<=1),
        check('停车后仪表',stopped.status,'有效零速',stopped.status==='有效零速')];
    return {signal:{rolling,rollingSample,stopped,firstStale,premature},checks,pass:checks.every(x=>x.pass),diagnosis:!c.sensor?'沿传感器信号线检查，车轮转动时应有脉冲。':!c.bus||!c.terminated?'沿 CAN 双线检查连接方向和两端终接。':!mode?'对照齿圈每转脉冲数，再检查 ECU 换算。':'比较报文周期和超时窗口：正常帧间不应误报，停发后又要及时提示。'};
  }
  return {aero,aeroTest,canSettings,newReceiver,advance,read,frame,decode,canTest,wheels};
})();
