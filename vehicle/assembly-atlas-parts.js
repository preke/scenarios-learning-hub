/* Original exploded schematics. Only the components relevant to each lesson are drawn. */
(() => {
  'use strict';

  const ink = '#304e60', metal = '#bdccd2', dark = '#78909b', light = '#e1eaec';
  const teal = '#80c6b4', deepTeal = '#49897e', copper = '#cb885b', warm = '#ebc39e';
  const path = (d, fill = 'none', stroke = ink, width = 2) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const oval = (x, y, rx, ry, fill, stroke = ink, width = 2) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const rect = (x, y, w, h, r, fill, stroke = ink, width = 2) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const group = (x, y, content) => `<g transform="translate(${x} ${y})">${content}</g>`;
  const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');
  const guide = d => `<path d="${d}" fill="none" stroke="#afbec8" stroke-width="1.5" stroke-dasharray="4 7"/>`;

  // Flat part with a shallow oblique extrusion. Local coordinates are measured on its top face.
  function tray(x, y, w, depth, h, top, face = dark) {
    const rise = depth * 0.47;
    return group(x, y,
      path(`M0 0 l${depth} ${-rise} h${w} l${-depth} ${rise} Z`, top) +
      path(`M0 0 h${w} v${h} H0 Z`, face) +
      path(`M${w} 0 l${depth} ${-rise} v${h} l${-depth} ${rise} Z`, face));
  }
  function gear(x, y, radius, teeth, fill = metal) {
    // Draw the teeth on the actual outline; the minor radius is the root circle.
    const points = [];
    for (let tooth = 0; tooth < teeth; tooth++) {
      [0, 0.22, 0.52, 0.76].forEach((phase, j) => {
        const angle = ((tooth + phase) / teeth) * 2 * Math.PI;
        const r = j === 1 || j === 2 ? radius : radius * 0.83;
        points.push(`${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle) * 0.85).toFixed(1)}`);
      });
    }
    const shape = 'M' + points.join(' L') + ' Z';
    return group(x, y, group(4, 4, path(shape, dark)) +
      path(shape, fill) + oval(0,0,radius * 0.48,radius * 0.4,light) +
      oval(0,0,radius * 0.19,radius * 0.16,dark));
  }
  function shaft(x, y, length) {
    return group(x,y,path(`M0 -5 h${length} v10 H0 Z`,metal) +
      oval(length,0,3,5,light) + oval(0,0,3,5,light));
  }
  function stator(x, y, r, winding) {
    const front = oval(0,0,r,r * 0.70,metal) + oval(0,0,r*0.82,r*0.56,winding) +
      repeat(14,i => {
        const a=i*Math.PI/7;
        const line=(s,h) => `${(Math.cos(a)*r*s).toFixed(1)} ${(Math.sin(a)*r*h).toFixed(1)}`;
        return path('M'+line(.62,.41)+' L'+line(.80,.55),'none','#845a45',2);
      }) + oval(0,0,r*0.59,r*0.39,'#f2f6f8');
    return group(x,y,oval(9,-5,r,r * 0.70,dark) + front);
  }
  function rotor(x, y) {
    return group(x,y,shaft(-55,0,113) +
      path('M-25 -15 H24 Q34 -2 24 15 H-25 Q-32 0 -25 -15 Z',dark) +
      repeat(6,i => path(`M${-22+i*8} -13 q9 13 0 26`,'none',light,2)) +
      oval(-25,0,7,15,metal) + shaft(-52,0,27));
  }

  function body() {
    const roof = path('M138 65 Q152 48 207 37 L302 34 Q335 35 350 46 L327 59 Q232 57 167 75 Z',metal) +
      path('M138 65 L167 75 Q232 57 327 59 L350 46 v5 L329 65 Q235 63 167 80 L138 70 Z',dark) +
      path('M172 64 Q233 44 315 43 M191 65 Q246 50 313 49','none',light,2);
    const side = path('M144 170 L162 142 L203 111 Q212 104 227 103 L289 103 Q303 104 317 119 L337 141 L363 151 L365 165 L349 169 Q343 154 329 154 Q316 155 309 174 L201 178 Q194 161 180 162 Q168 162 160 176 L142 177 Z',metal) +
      path('M174 143 L208 114 L232 113 L225 142 Z M239 113 L284 113 Q292 114 307 137 L238 141 Z','#f6f9fa') +
      path('M208 150 L293 147 M207 157 L291 155','none',dark,2);
    const door = path('M218 222 L224 197 L254 171 L283 171 L287 219 L280 237 L220 240 Z',teal) +
      path('M229 200 L256 179 L276 179 L278 199 Z','#edf6f4') +
      path('M222 211 L283 207 M265 214 h9','none',deepTeal,2.5);
    const floor = tray(145,288,174,44,7,light) +
      repeat(4,i => path(`M${159+i*38} 284 l33 -15`,'none',dark,3)) +
      path('M163 282 h132 l17 -8 H182 Z',metal);
    return {art:guide('M244 54 V283')+roof+side+door+floor,
      labels:[[333,55,49,'车顶外板'],[322,130,121,'车身侧围骨架'],[278,214,203,'车门总成'],[344,278,282,'地板与横梁']]};
  }
  function chassis() {
    const strut = group(177,65,
      path('M-12 -33 h28 v8 h-28 Z',metal) + path('M0 -25 v70','none',dark,7) +
      repeat(5,i=>path(`M-11 ${-18+i*8} q-8 4 2 6 l20 -5 q8 -3 0 -5`,'none',ink,3)) +
      rect(-6,16,12,32,3,metal)+path('M-7 48 l-4 9 h19 l-3 -9 Z',dark));
    const hub = group(248,146,
      path('M-16 -27 Q-6 -33 -3 -21 L3 -12 L18 -8 L29 9 L8 20 L-3 30 L-12 23 L-8 10 L-23 -3 Z',dark) +
      oval(1,2,20,16,metal) + oval(1,2,7,5,dark) +
      repeat(4,i=>{const a=(i+.5)*Math.PI/2;return oval(1+13*Math.cos(a),2+10*Math.sin(a),2,2,light);}));
    const disc = group(332,211,oval(5,2,40,33,dark)+oval(0,0,40,33,light)+
      oval(0,0,32,26,'none',dark,1.5)+oval(0,0,15,12,metal)+oval(0,0,5,4,dark)+
      repeat(12,i=>{const a=i*Math.PI/6;return oval(26*Math.cos(a),21*Math.sin(a),1.4,1.4,dark,'none');}));
    const arm = group(233,278,
      path('M-52 1 L-44 -7 L8 2 L49 -18 L56 -9 L12 15 L4 18 Z',metal) +
      oval(-47,-3,8,6,dark)+oval(52,-14,8,6,dark)+oval(7,12,8,6,light));
    return {art:guide('M177 103 L248 146 L332 211 M248 146 L233 278')+strut+hub+disc+arm,
      labels:[[190,64,52,'弹簧与减振器'],[270,143,132,'转向节与轮毂'],[371,207,207,'制动盘'],[290,265,280,'下控制臂']]};
  }
  function engine() {
    const head = tray(180,68,128,35,15,metal) +
      repeat(4,i=>oval(205+i*28,57,7,3,dark)) +
      repeat(4,i=>path(`M${193+i*29} 76 h13`,'none',ink,3));
    const piston = x => group(x,110,
      path('M-14 0 h28 v15 q-14 6 -28 0Z',metal) + oval(0,0,14,5,light) +
      path('M-13 7 q13 5 26 0 M-13 11 q13 5 26 0','none',dark,1.8) +
      path('M-4 19 L6 43 L13 40 L2 18 Z',metal)+oval(10,43,7,6,metal)+oval(10,43,3,2,light));
    const block = tray(176,208,121,43,28,metal) +
      repeat(3,i=>oval(209+i*34,198,13,6.5,'#687e88')) +
      repeat(3,i=>path(`M${184+i*36} 215 l6 14 h15 l5 -14`,'none',dark,2.3));
    const crank = group(246,282,shaft(-67,0,139) +
      repeat(3,i=>group(-40+i*36,0,
        path('M-6 -4 q-7 -13 2 -18 q9 -5 14 5 l2 22 q-2 10 -12 8 Z',dark)+
        oval(2,-15,5,4,light)+shaft(4,-14,14))) +oval(70,0,6,11,metal));
    return {art:guide('M249 70 V285')+head+piston(209)+piston(244)+piston(279)+block+crank,
      labels:[[333,61,49,'气缸盖'],[291,139,128,'活塞与连杆'],[335,199,205,'气缸体'],[316,281,282,'曲轴']]};
  }
  function fuel() {
    const inlet = group(182,66,path('M-44 -15 l17 3 l14 13 l40 5 l20 14','none',ink,13)+
      path('M-44 -15 l17 3 l14 13 l40 5 l20 14','none',metal,8)+oval(-44,-15,5,8,metal));
    const pump = group(286,119,oval(0,-16,20,7,metal)+rect(-6,-12,12,22,2,light)+
      path('M-10 9 h19 v23 q-8 7 -19 0 Z',teal)+oval(0,9,10,4,light)+
      path('M-11 31 l-20 5 l4 7 l21 -6 Z',metal));
    const tank = group(170,202,
      path('M-18 -4 L3 -21 L54 -26 L84 -17 L115 -24 L157 -15 L171 -2 L158 16 L98 21 L76 13 L26 25 L-14 13 Z','#d4c6a7') +
      path('M-18 -4 L-14 13 L26 25 L76 13 L98 21 L158 16 L171 -2 v9 L160 23 L98 29 L76 21 L25 33 L-16 19 Z','#a99778')+
      oval(115,-7,16,6,light)+path('M11 -8 l29 -6 M1 0 l45 -11 M18 5 l38 -9','none','#9b8d75',2.5));
    const straps = repeat(2,i=>group(192+i*76,279,
      path('M-21 -5 L-15 7 L20 16 L49 0 L51 -9 L44 -9 L40 -4 L20 7 L-9 0 L-13 -7 Z',metal)));
    return {art:guide('M225 84 L223 179 M286 134 V192 M214 232 V276 M293 229 V276')+inlet+pump+tank+straps,
      labels:[[226,86,54,'加油管'],[304,104,124,'燃油泵总成'],[336,202,205,'燃油箱'],[316,274,283,'油箱固定带']]};
  }
  function gearbox(type) {
    const single = type === 'bev' || type === 'ev';
    const input = shaft(159,76,144)+gear(221,73,17,11);
    const cluster = shaft(167,133,155)+(single
      ? gear(253,131,28,15)
      : gear(208,131,18,12)+gear(250,130,25,15)+gear(293,127,32,17));
    const diff = group(252,212,shaft(-58,0,122)+gear(-7,0,35,19)+
      path('M-3 -14 Q18 -20 32 -8 L38 1 L30 10 Q13 18 -3 14 Q6 0 -3 -14 Z',dark) +
      path('M11 -10 l14 8 l-15 7 Z',metal));
    const housing = group(234,277,
      path('M-62 8 L-45 -8 Q-35 -21 -15 -15 L9 -20 Q21 -21 31 -11 L55 -13 Q73 -8 72 2 L54 12 L25 10 L6 17 L-35 19 Z',metal) +
      path('M-48 8 L-31 -5 L-13 -6 L2 -1 L17 -9 L44 -6 L51 1 L29 6 L5 9 L-18 13 Z','#eef3f4') +
      oval(-47,8,3.5,2,dark)+oval(62,0,3.5,2,dark));
    return {art:guide('M243 68 V284')+input+cluster+diff+housing,
      labels:[[303,76,51,single?'电机输入轴':'变速器输入轴'],[318,133,128,single?'固定速比减速齿轮':'多挡齿轮组'],[311,213,209,'主减速齿轮与差速器'],[303,275,284,'传动壳体']]};
  }
  function battery() {
    const lid = tray(146,63,177,37,5,light,metal)+
      repeat(5,i=>path(`M${169+i*30} 58 l17 -8`,'none',dark,2.2));
    const cells = repeat(2,row=>repeat(5,i=>{
      const x=153+i*35+(1-row)*17, y=124+row*10;
      return tray(x,y,30,14,17,teal,deepTeal)+path(`M${x+8} ${y-2} h4 M${x+23} ${y-4} h4`,'none',copper,2.4);
    }));
    const cold = tray(146,202,177,37,5,'#c8e1e8','#79a5b1')+
      repeat(3,i=>path(`M${164+i*4} ${199-i*3} h133 q7 -1 11 -3 h-127`,'none','#5b9baf',1.5))+
      path('M143 199 l-12 4 M147 205 l-12 4','none','#5b9baf',3);
    const base = tray(144,278,181,40,11,metal)+
      path('M154 275 l29 -13 h143 l-29 13 Z',dark) +
      repeat(3,i=>path(`M${170+i*40} 274 l27 -12`,'none',light,2));
    return {art:guide('M169 78 V270 M328 69 V260')+lid+cells+cold+base,
      labels:[[351,54,49,'电池包上盖'],[328,136,128,'电芯组'],[354,191,203,'冷却板'],[355,275,281,'下箱体与加强梁']]};
  }
  function edrive() {
    const inverter=tray(183,43,98,24,9,metal)+
      repeat(4,i=>path(`M${199+i*16} 39 l11 -5`,'none',dark,2))+
      repeat(3,i=>rect(199+i*17,49,8,6,1,copper));
    const reduction=group(242,219,
      shaft(-62,5,128)+gear(-18,-4,13,10)+gear(16,3,25,17));
    const differential=group(246,285,shaft(-69,0,137)+gear(-13,0,28,18)+
      path('M-14 -17 Q10 -24 29 -12 L38 0 L28 12 Q9 22 -14 16 Q-3 0 -14 -17 Z',metal)+
      path('M-1 -11 L20 -6 L26 0 L17 9 L-1 10 Q4 -1 -1 -11 Z',dark)+
      path('M4 -5 l12 5 l-12 6 Z',light));
    return {art:guide('M241 58 V287')+inverter+stator(236,102,32,copper)+rotor(238,162)+reduction+differential,
      labels:[[301,41,41,'逆变器功率模块'],[271,98,102,'电机定子与绕组'],[295,162,163,'转子与输出轴'],
        [304,224,224,'固定速比减速齿轮'],[312,285,285,'差速器与半轴输出端']]};
  }
  function hybrid() {
    const generator=stator(212,63,31,copper)+group(273,64,oval(0,0,14,11,dark)+shaft(-10,0,32));
    const drive=stator(221,136,39,copper)+group(290,137,oval(0,0,17,13,dark)+shaft(-13,0,37));
    const clutch=group(244,211,shaft(-59,0,115)+
      repeat(6,i=>oval(-23+i*8,0,6,21-i*.5,i%2?warm:metal)));
    const gears=group(244,277,shaft(-62,0,127)+gear(-27,1,19,12)+gear(11,0,27,15)+
      path('M13 -12 Q29 -15 39 -7 L46 0 L38 7 Q29 14 13 11 Q21 0 13 -12 Z',metal)+
      path('M22 -6 l11 6 l-11 6 Z',dark));
    return {art:generator+drive+clutch+gears,
      labels:[[294,64,52,'起动／发电电机'],[313,136,128,'牵引电机'],[297,210,208,'发动机接合离合器'],[306,277,281,'输出齿轮与差速器']]};
  }
  function electronics() {
    const batt=tray(185,62,91,20,22,'#bfcdd3',dark)+
      repeat(2,i=>group(209+i*53,56,rect(-4,-6,8,7,2,i?copper:dark)+oval(0,-6,4,2,light))) +
      path('M215 74 h12 M254 74 h9 M259 70 v8','none',light,1.7);
    const fuse=tray(186,145,105,22,10,metal)+
      repeat(5,i=>group(197+i*18,130,rect(0,-6,11,15,2,[copper,teal,metal][i%3])+
        path('M3 -2 v6 h5 v-6','none',light,1.5)));
    const ecu=tray(180,218,102,21,9,metal)+
      repeat(6,i=>path(`M${199+i*12} 213 l10 -5`,'none',dark,2.5))+
      group(200,223,rect(0,0,28,8,1,dark)+rect(34,0,28,8,1,dark));
    const harness=group(185,283,
      path('M0 -5 q36 24 63 8 l30 -16 M56 6 q17 4 39 9','none',ink,6) +
      path('M0 -6 q36 24 63 8 l30 -16 M56 5 q17 4 39 9','none','#91a4b4',2.2)+
      rect(-10,-11,16,12,2,dark)+rect(87,-21,20,12,2,teal)+rect(91,9,22,12,2,metal));
    return {art:batt+fuse+ecu+harness,labels:[[293,61,53,'低压蓄电池'],[309,145,131,'熔断器与配电盒'],
      [299,212,209,'电子控制单元'],[297,281,282,'低压线束与接插件']]};
  }

  const modules = {body, chassis, engine, fuel, gearbox, battery, edrive, hybrid, electronics};
  window.VehicleAtlasPart = (id, type) => {
    if (!Object.hasOwn(modules,id)) return '';
    const {art,labels} = modules[id](type);
    const notes = labels.map(([x,y,row,name]) => {
      const elbow = Math.max(x+18,416);
      return `<g>${path(`M${x} ${y} H${elbow} L446 ${row} H469`,'none','#8196a4',1.4)}
        ${oval(x,y,3.2,3.2,'#476c7a','none')}
        <text x="484" y="${row+6}" fill="#263d4d" font-size="19" font-weight="560">${name}</text></g>`;
    }).join('');
    const summary = labels.map(item => item[3]).join('、');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 340" role="img" aria-label="${summary}"
      preserveAspectRatio="xMidYMid meet" font-family="system-ui, sans-serif" stroke-linejoin="round" stroke-linecap="round">
      <title>${summary}</title>${art}${notes}</svg>`;
  };
})();
