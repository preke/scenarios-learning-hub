"use strict";
const config = JSON.parse(document.getElementById("config").textContent);
const data = JSON.parse(document.getElementById("geometry").textContent);
const el = (id) => document.getElementById(id);
const groups = config.groups;
const initial = config.view || { yaw: 0.54, pitch: 0.43 };
const state = {
  yaw: initial.yaw,
  pitch: initial.pitch,
  zoom: 1,
  spread: 0,
  selected: -1,
  solo: false,
};
function typed(text, Type) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Type(bytes.buffer);
}
function material(part) {
  const style = groups[part.g].styles?.[part.type];
  return style?.color || groups[part.g].color;
}
function displacement(part) {
  return (
    groups[part.g].styles?.[part.type]?.delta ||
    groups[part.g].delta || [0, 0, 0]
  );
}
function rgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}
const parts = data.map((item) => {
  const p = typed(item.p, Int16Array),
    indices = typed(item.i, Uint16Array);
  const bounds = [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ];
  for (let i = 0; i < p.length; i++) {
    const a = i % 3;
    bounds[a] = Math.min(bounds[a], p[i]);
    bounds[a + 3] = Math.max(bounds[a + 3], p[i]);
  }
  return {
    g: item.g,
    points: p,
    indices,
    bounds,
    rgb: rgb(material(item)),
    delta: displacement(item),
  };
});
const swatch = (part) =>
  state.selected < 0 || part.g === state.selected
    ? part.rgb
    : part.rgb.map((n, i) => n * 0.12 + [0.68, 0.76, 0.77][i] * 0.88);
const visible = () =>
  parts.filter((p) => !state.solo || p.g === state.selected);
let canvas = el("model");
let ctx,
  gl,
  program,
  uniforms = {},
  scheduled = false;
function initGL() {
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return false;
    const compile = (kind, src) => {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const vs = compile(
      gl.VERTEX_SHADER,
      "attribute vec3 pt;attribute vec3 norm;uniform vec3 right,up,toward,delta;uniform vec2 offset,scale;varying float light;void main(){vec3 w=pt+delta; vec2 project=vec2(dot(w,right),dot(w,up));gl_Position=vec4((project-offset)*scale,-dot(w,toward)/18000.0,1.0); vec3 lightDir=normalize(vec3(-0.42,0.84,-0.32));light=0.61+0.30*abs(dot(norm,lightDir))+0.09*abs(dot(norm,toward));}",
    );
    const fs = compile(
      gl.FRAGMENT_SHADER,
      "precision mediump float;uniform vec3 color;varying float light;void main(){gl_FragColor=vec4(color*light,1.0);}",
    );
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    for (const name of [
      "right",
      "up",
      "toward",
      "delta",
      "offset",
      "scale",
      "color",
    ])
      uniforms[name] = gl.getUniformLocation(program, name);
    const posLoc = gl.getAttribLocation(program, "pt"),
      nLoc = gl.getAttribLocation(program, "norm");
    gl.enableVertexAttribArray(posLoc);
    gl.enableVertexAttribArray(nLoc);
    for (const part of parts) {
      const a = new Float32Array(part.indices.length * 6);
      const p = part.points;
      for (let i = 0; i < part.indices.length; i += 3) {
        const x = part.indices[i] * 3,
          y = part.indices[i + 1] * 3,
          z = part.indices[i + 2] * 3;
        const n = normal(p, x, y, z);
        for (let j = 0; j < 3; j++) {
          const k = part.indices[i + j] * 3,
            q = (i + j) * 6;
          a.set([p[k], p[k + 1], p[k + 2], ...n], q);
        }
      }
      part.bind = () => {
        gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
        gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(nLoc, 3, gl.FLOAT, false, 24, 12);
      };
      part.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    return true;
  } catch (err) {
    const replacement = canvas.cloneNode();
    canvas.replaceWith(replacement);
    canvas = replacement;
    gl = null;
    return false;
  }
}
function normal(p, a, b, c) {
  const x = p[b] - p[a],
    y = p[b + 1] - p[a + 1],
    z = p[b + 2] - p[a + 2],
    u = p[c] - p[a],
    v = p[c + 1] - p[a + 1],
    w = p[c + 2] - p[a + 2];
  const i = y * w - z * v,
    j = z * u - x * w,
    k = x * v - y * u,
    d = Math.hypot(i, j, k) || 1;
  return [i / d, j / d, k / d];
}
function camera() {
  const { yaw, pitch } = state,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    h = Math.cos(pitch),
    v = Math.sin(pitch),
    r = [c, 0, -s],
    u = [s * v, h, c * v],
    f = [-s * h, v, -c * h];
  let xmin = Infinity,
    xmax = -Infinity,
    ymin = Infinity,
    ymax = -Infinity;
  for (const part of visible()) {
    const b = part.bounds,
      d = part.delta.map((n) => n * state.spread);
    for (const x of [b[0], b[3]])
      for (const y of [b[1], b[4]])
        for (const z of [b[2], b[5]]) {
          const a = (x + d[0]) * r[0] + (z + d[2]) * r[2],
            t = (x + d[0]) * u[0] + (y + d[1]) * u[1] + (z + d[2]) * u[2];
          xmin = Math.min(xmin, a);
          xmax = Math.max(xmax, a);
          ymin = Math.min(ymin, t);
          ymax = Math.max(ymax, t);
        }
  }
  const width = canvas.clientWidth,
    height = canvas.clientHeight,
    scale =
      0.91 *
      Math.min(
        width / Math.max(xmax - xmin, 1),
        height / Math.max(ymax - ymin, 1),
      ) *
      state.zoom;
  return {
    r,
    u,
    f,
    cx: (xmin + xmax) / 2,
    cy: (ymin + ymax) / 2,
    width,
    height,
    scale,
  };
}
function project(part, k) {
  const p = part.points,
    d = part.delta.map((n) => n * state.spread),
    out = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] + d[0],
      y = p[i + 1] + d[1],
      z = p[i + 2] + d[2];
    out[i] = k.width / 2 + (x * k.r[0] + z * k.r[2] - k.cx) * k.scale;
    out[i + 1] =
      k.height / 2 - (x * k.u[0] + y * k.u[1] + z * k.u[2] - k.cy) * k.scale;
    out[i + 2] = x * k.f[0] + y * k.f[1] + z * k.f[2];
  }
  return out;
}
function drawCanvas(view, ratio) {
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, view.width, view.height);
  const faces = [];
  for (const part of visible()) {
    const coords = project(part, view),
      idx = part.indices,
      base = swatch(part);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3,
        b = idx[i + 1] * 3,
        c = idx[i + 2] * 3;
      const n = normal(part.points, a, b, c);
      const l =
        0.61 +
        0.3 * Math.abs(n[0] * -0.42 + n[1] * 0.84 + n[2] * -0.32) +
        0.09 * Math.abs(n[0] * view.f[0] + n[1] * view.f[1] + n[2] * view.f[2]);
      const color = base.map((x) => Math.min(255, Math.round(x * 255 * l)));
      faces.push({
        coords,
        a,
        b,
        c,
        z: (coords[a + 2] + coords[b + 2] + coords[c + 2]) / 3,
        color: "rgb(" + color.join(",") + ")",
      });
    }
  }
  faces.sort((a, b) => a.z - b.z);
  ctx.lineWidth = 0.4;
  ctx.lineJoin = "round";
  for (const { coords: p, a, b, c, color } of faces) {
    ctx.beginPath();
    ctx.moveTo(p[a], p[a + 1]);
    ctx.lineTo(p[b], p[b + 1]);
    ctx.lineTo(p[c], p[c + 1]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}
function render() {
  scheduled = false;
  const v = camera();
  if (!v.width || !v.height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
  if (
    canvas.width !== Math.round(v.width * ratio) ||
    canvas.height !== Math.round(v.height * ratio)
  ) {
    canvas.width = Math.round(v.width * ratio);
    canvas.height = Math.round(v.height * ratio);
  }
  if (!gl) {
    drawCanvas(v, ratio);
    return;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform3fv(uniforms.right, v.r);
  gl.uniform3fv(uniforms.up, v.u);
  gl.uniform3fv(uniforms.toward, v.f);
  gl.uniform2f(uniforms.offset, v.cx, v.cy);
  gl.uniform2f(
    uniforms.scale,
    (v.scale * 2) / v.width,
    (v.scale * 2) / v.height,
  );
  for (const part of visible()) {
    part.bind();
    gl.uniform3fv(
      uniforms.delta,
      part.delta.map((x) => x * state.spread),
    );
    gl.uniform3fv(uniforms.color, swatch(part));
    gl.drawArrays(gl.TRIANGLES, 0, part.indices.length);
  }
}
function repaint() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(render);
  }
}
function pick(x, y) {
  const k = camera();
  let group = -1,
    closest = -Infinity;
  for (const part of visible()) {
    const p = project(part, k),
      idx = part.indices;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3,
        b = idx[i + 1] * 3,
        c = idx[i + 2] * 3;
      const ax = p[a],
        ay = p[a + 1],
        bx = p[b],
        by = p[b + 1],
        cx = p[c],
        cy = p[c + 1];
      if (
        x < Math.min(ax, bx, cx) ||
        x > Math.max(ax, bx, cx) ||
        y < Math.min(ay, by, cy) ||
        y > Math.max(ay, by, cy)
      )
        continue;
      const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(den) < 0.001) continue;
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den,
        v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
      if (z > closest) {
        closest = z;
        group = part.g;
      }
    }
  }
  return group;
}
function activeGroup() {
  return state.selected < 0 ? config.whole : groups[state.selected];
}
function announce(requestId) {
  const group = activeGroup();
  el("selection").textContent = group.name;
  el("info").textContent = group.text;
  el("isolate").disabled = state.selected < 0;
  el("isolate").setAttribute("aria-pressed", String(state.solo));
  el("isolate").textContent = state.solo ? "回到总装" : "单独查看";
  el("viewname").textContent = state.solo
    ? "单独查看 · " + group.name
    : state.spread
      ? "分解视图"
      : "装配视图";
  for (const btn of el("groups").children)
    btn.setAttribute(
      "aria-pressed",
      String(Number(btn.dataset.group) === state.selected),
    );
  if (window.parent !== window)
    parent.postMessage({ kind: "motorlab-cad-group", group: group.name, requestId }, "*");
}
function select(index, requestId) {
  if (index < 0) state.solo = false;
  state.selected = index;
  announce(requestId);
  repaint();
}
window.addEventListener("message", (event) => {
  if (window.parent === window || event.source !== window.parent) return;
  const request = event.data;
  if (request?.kind !== "motorlab-cad-restore" || !Number.isSafeInteger(request.requestId)) return;
  const index = groups.findIndex((group) => group.name === request.group);
  select(index, request.requestId);
});
function zoom(factor) {
  state.zoom = Math.max(0.5, Math.min(3, state.zoom * factor));
  repaint();
}
function rotate(dx, dy) {
  state.yaw += dx;
  state.pitch = Math.max(-1.24, Math.min(1.24, state.pitch + dy));
  repaint();
}
function reset() {
  Object.assign(state, {
    yaw: initial.yaw,
    pitch: initial.pitch,
    zoom: 1,
    spread: 0,
    selected: -1,
    solo: false,
  });
  el("spread").value = 0;
  el("amount").textContent = "0%";
  announce();
  repaint();
}
el("title").textContent = config.title;
el("subtitle").textContent = config.subtitle;
el("attribution").innerHTML = config.attribution;
el("notes").textContent = config.notes;
for (const [idx, g] of [config.whole, ...groups].entries()) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.group = idx - 1;
  b.style.setProperty("--swatch", g.color || "#819495");
  const dot = document.createElement("span");
  b.append(dot, document.createTextNode(g.name));
  b.onclick = () => select(idx - 1);
  el("groups").append(b);
}
el("spread").oninput = (e) => {
  state.spread = Number(e.target.value) / 100;
  el("amount").textContent = e.target.value + "%";
  el("viewname").textContent = state.solo
    ? "单独查看 · " + activeGroup().name
    : state.spread
      ? "分解视图"
      : "装配视图";
  repaint();
};
el("isolate").onclick = () => {
  if (state.selected < 0) return;
  state.solo = !state.solo;
  state.zoom = 1;
  announce();
  repaint();
};
el("larger").onclick = () => zoom(1.18);
el("smaller").onclick = () => zoom(1 / 1.18);
el("reset").onclick = reset;
if (!initGL()) ctx = canvas.getContext("2d");
let pointer = null;
canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || pointer) return;
  canvas.focus({ preventScroll: true });
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    ox: e.clientX,
    oy: e.clientY,
    moved: false,
  };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!pointer || pointer.id !== e.pointerId) return;
  const p = pointer;
  if (Math.abs(e.clientX - p.ox) + Math.abs(e.clientY - p.oy) > 4)
    p.moved = true;
  if (p.moved) rotate((e.clientX - p.x) * 0.009, (e.clientY - p.y) * 0.007);
  p.x = e.clientX;
  p.y = e.clientY;
});
canvas.addEventListener("pointerup", (e) => {
  if (!pointer || pointer.id !== e.pointerId) return;
  if (!pointer.moved) {
    const r = canvas.getBoundingClientRect(),
      i = pick(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0) select(i);
  }
  pointer = null;
});
canvas.addEventListener("lostpointercapture", () => (pointer = null));
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.09 : 1 / 1.09);
  },
  { passive: false },
);
canvas.addEventListener("keydown", (e) => {
  const moves = {
    ArrowLeft: [-0.12, 0],
    ArrowRight: [0.12, 0],
    ArrowUp: [0, 0.12],
    ArrowDown: [0, -0.12],
  };
  if (moves[e.key]) {
    e.preventDefault();
    rotate(...moves[e.key]);
  } else if (["+", "=", "-", "Home"].includes(e.key)) {
    e.preventDefault();
    if (e.key === "Home") reset();
    else zoom(e.key === "-" ? 0.85 : 1.18);
  }
});
if (typeof ResizeObserver !== "undefined")
  new ResizeObserver(repaint).observe(canvas);
else window.addEventListener("resize", repaint);
announce();
repaint();
