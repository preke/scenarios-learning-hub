/* Each bench draws its mechanism in engineering coordinates. data-slot identifies a clickable part. */
window.MotorDesign.scenes=(()=>{
  const ink='#214c47',accent='#147c68',orange='#c97331',muted='#68817a',steel='#c5d9d3';
  const text=(x,y,t,size=13,color=ink)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'">'+t+'</text>';
  const line=(x,y,x2,y2,stroke=ink,w=2)=>'<path d="M'+x+' '+y+' L'+x2+' '+y2+'" stroke="'+stroke+'" stroke-width="'+w+'" fill="none"/>';
  const rect=(x,y,w,h,color,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>';
  const dot=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  const click=(s,content,label)=>'<g class="ds-hot" data-slot="'+s+'" role="button" tabindex="0" aria-label="'+label+'">'+content+'</g>';
  const drag=(id,content,label)=>'<g class="ds-hot ds-grab" data-drag="'+id+'" role="slider" tabindex="0" aria-label="'+label+'">'+content+'</g>';
  const gauge=(x,y,w,p,color=accent)=>rect(x,y,w,7,'#d4e3dc')+rect(x,y,Math.max(0,Math.min(w,w*p)),7,color);
  function gear(cx,cy,r,t){
    let s=dot(0,0,r-3,steel);
    for(let i=0;i<12;i++)s+='<rect x="-3.5" y="'+(-r-2)+'" width="7" height="9" rx="1" transform="rotate('+i*30+')" fill="'+steel+'"/>';
    s+=dot(0,0,r*.59,accent)+dot(0,0,4,ink)+line(0,0,0,-r*.46,'#d5eee6',3);
    return '<g transform="translate('+cx+' '+cy+') rotate('+t+')">'+s+'</g>';
  }
  function wheel(x,y,r,t){
    return '<g transform="translate('+x+' '+y+') rotate('+t+')">'+dot(0,0,r,ink)+dot(0,0,r*.68,steel)+[0,60,120].map(a=>'<g transform="rotate('+a+')">'+line(0,-r*.53,0,r*.53,ink,2)+'</g>').join('')+dot(0,0,r*.2,accent)+'</g>';
  }
  function drive(c,m,s,t,o){
    const rot=t*1080, engine=o.type==='bev'?'驱动电机':o.type==='hev'?'发动机曲轴':'发动机';
    let a=text(26,31,m?'高挡 · 直道巡航':'低挡 · 满载坡起',15)+line(65,126,446,126,muted,7);
    a+=click(0,rect(34,99,91,58,ink,9)+rect(46,88,46,14,steel)+text(43,134,engine,14,'white'),'更换动力源');
    a+=click(1,gear(193,126,22,rot)+gear(250,126,35,-rot*22/35)+text(174,190,'齿比 '+s.ratio.toFixed(1)+' ∶ 1'),'换一套齿组');
    a+=click(2,rect(306,118,92,16,c[2]===0?'#aab9af':accent)+text(309,160,'驱动轴'),'切换驱动轴');
    a+=wheel(449,126,43,rot/s.ratio)+text(399,192,'轮端');
    a+=text(26,215,m?'理论车速上限':'可用轮端力')+gauge(145,205,220,m?s.speed/130:s.force/6000)+text(382,214,m?Math.round(s.speed)+' km/h':Math.round(s.force)+' N');
    return a;
  }
  function spring(c,m,s,t,o){
    const index=Math.min(120,Math.floor(t*120)),f=s.front.samples[index],r=s.back.samples[index],road=f.road*690;
    const points=[{x:122,z:r.z},{x:380,z:f.z}];
    let a=text(26,30,m?'满载 · 凸起路面':'空载 · 路面接缝',15)+line(50,193-road,472,193-road,muted,3);
    const bottom=points.map((p,j)=>95+((j?s.front:s.back).sag-100)*.27-p.z*650);
    a+='<path d="M61 '+bottom[0]+' L94 '+(bottom[0]-20)+' L183 '+(bottom[0]-21)+' L218 '+(bottom[1]-47)+' L304 '+(bottom[1]-48)+' L346 '+(bottom[1]-25)+' L430 '+(bottom[1]-14)+' L447 '+bottom[1]+' Z" fill="#ccdfd5" stroke="'+ink+'" stroke-width="2"/>';
    points.forEach((p,j)=>{const y=bottom[j],wheelY=166-road,span=wheelY-y-8;let d='M'+p.x+' '+y;
      for(let n=1;n<9;n++)d+=' L'+(p.x+(n%2?9:-9))+' '+(y+n*span/9);d+=' L'+p.x+' '+(wheelY-7);
      a+=click(j===0?1:0,'<path d="'+d+'" fill="none" stroke="'+accent+'" stroke-width="4"/>'+rect(p.x-18,y,36,Math.max(10,span),'transparent')+text(p.x-24,220,j===0?'后弹簧':'前弹簧'),'更换弹簧')+wheel(p.x,wheelY,24,0);
      a+=click(2,line(p.x+17,y,p.x+23,wheelY-10,orange,6),'更换减振器');
    });
    const x=[310,229,142][o.cargo];if(m)a+=drag('cargo',rect(x-18,60,36,25,orange)+line(x,60,x,85,'#fcd3aa',3)+text(x-22,51,'配重位置',11),'调整载荷位置');
    a+=text(42,245,'车尾',11,muted)+text(426,245,'车头 →',11,muted);
    return a;
  }
  function brake(c,m,s,t){
    const travel=Math.min(1,t*(2-t)),x=73+s.dist*11*travel,stop=73+(m?23:18)*11;
    let a=text(26,30,m?'湿路 · 50 km/h':'干路 · 50 km/h',15)+rect(21,77,468,53,m?'#b7d4d4':'#cdd5c9')+line(stop,65,stop,137,orange,4)+text(stop-20,58,'停车线',12);
    a+=rect(x-55,87,55,26,accent,9)+rect(x-39,90,21,20,'#d6ebe4',5);
    const v=Math.max(0,1-t),delta=s.a*t;
    a+=text(26,166,'车身速度')+gauge(106,156,216,v)+text(336,166,Math.round(50*v)+' km/h');
    a+=text(26,192,'前轮轮速')+gauge(106,182,216,Math.max(0,v-(s.lockF?delta:0)),s.lockF?orange:accent);
    a+=text(26,246,'制动时前轴承重 '+Math.round(s.frontLoad*100)+'%（静止 53%）',12,muted);
    a+=text(26,217,'后轮轮速')+gauge(106,207,216,Math.max(0,v-(s.lockR?delta:0)),s.lockR?orange:accent);
    a+=click(2,rect(366,174,109,51,'#e3eee4')+text(377,195,'前轴分配')+text(389,214,Math.round(s.share*100)+'%',16),'转动制动力分配阀');
    return a;
  }
  function fuel(c,m,s,t){
    const g=s.slope*Math.min(1,t*3),p=window.FuelTankLesson.profile(g),x=s.pos*260;
    const flow=p.depth(x)>4?'#23816b':orange;
    let a=text(26,30,m?'下坡 · 高负荷':'低油量 · 上坡',15);
    a+='<g transform="translate(43 151) rotate('+(-Math.atan(g)*180/Math.PI)+' 130 -34)">'+rect(0,-76,260,76,'#e4eee6')+'<rect y="-76" width="260" height="76" rx="6" stroke="'+ink+'" fill="none" stroke-width="2"/><path d="'+p.path+'" fill="#70bdab"/><path d="M130 -80V-54H'+x+'V-4" fill="none" stroke="'+flow+'" stroke-width="4"/>'+drag('pickup',dot(x,-4,13,'#e5b98d')+dot(x,-4,6,orange),'移动取油口')+'</g>';
    a+=text(40,202,'车尾',11)+text(264,202,'车头 →',11)+click(1,rect(353,65,114,43,accent)+text(365,90,'泵 '+[32,48,60][c[1]]+' L/h',15,'white'),'更换油泵');
    a+=click(2,line(410,110,410,145,flow,6)+rect(352,147,116,34,'#dcebe1')+text(375,169,['紧弯管路','缓弯管路','直通管路'][c[2]]),'更换管路');
    a+=text(42,231,'取油口、油泵和管路均可直接操作',12,muted);return a;
  }
  function battery(c,m,s,t){
    let a=text(25,30,m?'持续负载 · 10 分钟':'加速脉冲 · 8 秒',15);
    const width=264/s.series;for(let row=0;row<s.parallel;row++){let y=58+row*31;a+=line(27,y+9,307,y+9,muted,2);
      for(let i=0;i<s.series;i++)a+=rect(33+i*width,y,width-5,18,row%2?'#68a68a':accent,3); }
    a+=click(0,rect(24,44,286,127,'transparent')+text(33,196,s.series+' 串 × '+s.parallel+' 并 · 24 个模块'),'重新连接串并联母线');
    a+=click(1,rect(333,53,140,45,ink)+text(347,81,'控制器 '+[100,140,190][c[1]]+' A',15,'white'),'更换控制器');
    a+=click(2,rect(333,112,140,39,'#d1e5df')+text(346,137,['自然散热','强制风冷','液冷回路'][c[2]]),'更换冷却回路');
    const temp=25+s.heat/s.h*(1-Math.exp(-s.h*s.time*t/23000));
    a+=text(33,230,'电池温度')+gauge(119,220,193,(temp-25)/70,temp>55?orange:accent)+text(327,230,temp.toFixed(1)+' °C');return a;
  }
  function door(c,m,s,t,o){
    const sample=Math.min(s.rows.length-1,o.sample),row=s.rows[sample],gap=row[o.probe];
    let a=text(26,30,m?'换批检验 · 样件 '+(sample+1)+' / 6':'首件试装 · 样件 1',15);
    a+='<path d="M72 183V86L115 46H245L291 94V183Z" fill="#dce8dd" stroke="'+ink+'" stroke-width="4"/>';
    const shift=(1-t)*36;a+='<g transform="translate('+(-shift)+' 0)"><path d="M86 174V90L122 56H238L273 97L'+(280-row[0]*2)+' 99 L'+(280-row[1]*2)+' 123 L'+(280-row[2]*2)+' 174Z" fill="#94bdad" stroke="'+ink+'" stroke-width="2"/><path d="M105 96L131 66H231L255 96Z" fill="#e9f5f0"/>'+rect(231,111,22,4,ink)+'</g>';
    [72,117,164].forEach((y,i)=>{const bad=row[i]<2.5||row[i]>4.2;a+='<g class="ds-hot" role="button" tabindex="0" aria-label="读'+['上','中','下'][i]+'测点" data-probe="'+i+'">'+dot(285,y,12,i===o.probe?ink:steel)+text(279,y+4,['上','中','下'][i],11,i===o.probe?'white':ink)+line(300,y,322,y,bad?orange:muted,2)+'</g>';});
    a+=text(337,93,['上端','中部','下端'][o.probe]+'间隙')+text(332,127,t>=.95?gap.toFixed(2)+' mm':'关门中…',22,gap<2.5||gap>4.2?orange:accent);
    const offset=160+(c[1]-1)*37;
    a+=line(111,201,208,201,muted,3)+drag('shim',rect(offset-9,194,18,15,orange)+rect(offset-12,187,24,30,'transparent'),'拖动铰链垫片')+text(62,225,'铰链垫片 · 左右拖动',12,muted)+text(306,211,'检具覆盖 '+s.points+' 个测点',12,muted);return a;
  }
  return {drive,spring,brake,fuel,battery,door};
})();
