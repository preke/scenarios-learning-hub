// Optional importer for the exact STEP edition credited in wikispeed.json.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { MeshoptSimplifier } = require("meshoptimizer");
const loadOCCT = require("occt-import-js");
const [stepPath, outputPath] = process.argv.slice(2);
if (!stepPath || !outputPath)
  throw Error("node import-wikispeed.cjs input.stp geometry.json");
function classify(group, slot) {
  if (group === "Frame_Assembly") return [0, 0];
  if (group.startsWith("Front_crush")) return [1, 0];
  if (group.startsWith("Rear_Crush")) return [1, 1];
  if (group.startsWith("Interior") || group.startsWith("body_module"))
    return [2, 0];
  if (group.startsWith("engine")) return [3, 0];
  if (group.startsWith("Brake_Pedal")) return [6, 1];
  if (group.startsWith("Suspension_")) {
    // The STEP importer emits the same local part order for both wheel corners.
    if (slot === 53 || slot === 58) return [6, 0]; // brake disc and caliper
    if (slot >= 55 && slot <= 57) return [4, slot === 57 ? 1 : 0]; // rim pieces, then tyre
    return [5, 0];
  }
  return null;
}
(async () => {
  const input = fs.readFileSync(stepPath);
  if (
    createHash("sha256").update(input).digest("hex") !==
    "3c2f65f9f66059f5178691f6efff4a0d0b9ed117a42208ae4f1f4cbfe7a6507a"
  )
    throw Error(
      "This importer requires the WikiSpeed STEP edition listed in README.md.",
    );
  const occt = await loadOCCT();
  const cad = occt.ReadStepFile(input, {
    linearUnit: "millimeter",
    linearDeflectionType: "absolute_value",
    linearDeflection: 4,
    angularDeflection: 0.65,
  });
  if (!cad.success || cad.meshes.length !== 271)
    throw Error("Unexpected CAD assembly structure.");
  await MeshoptSimplifier.ready;
  const sets = new Map();
  let tris = 0;
  for (const node of cad.root.children[0].children) {
    for (const [slot, i] of node.meshes.entries()) {
      const m = cad.meshes[i],
        tag = classify(node.name, slot);
      if (
        !tag ||
        /weld|HEX BOLT|McMaster_Carr|^8mm_mounting_studs|^Lugs$/i.test(m.name)
      )
        continue;
      const key = tag.join("-");
      if (!sets.has(key))
        sets.set(key, { g: tag[0], type: tag[1], p: [], idx: [] });
      const set = sets.get(key);
      const vs = m.attributes.position.array,
        unique = new Map(),
        coords = [],
        remap = [];
      for (let v = 0; v < vs.length; v += 3) {
        const p = vs.slice(v, v + 3).map((x) => Math.round(x * 16) / 16),
          k = p.join(":");
        if (!unique.has(k)) {
          unique.set(k, coords.length / 3);
          coords.push(...p);
        }
        remap.push(unique.get(k));
      }
      let ix = Uint32Array.from(m.index.array, (x) => remap[x]);
      if (ix.length > 240) {
        const result = MeshoptSimplifier.simplify(
          ix,
          new Float32Array(coords),
          3,
          Math.max(108, Math.floor((ix.length * 0.26) / 3) * 3),
          0.012,
        );
        ix = result[0];
      }
      const local = new Map();
      for (const n of ix) {
        if (!local.has(n)) {
          local.set(n, set.p.length / 3);
          set.p.push(...coords.slice(n * 3, n * 3 + 3).map(Math.round));
        }
        set.idx.push(local.get(n));
      }
      tris += ix.length / 3;
    }
  }
  const dst = [];
  for (const s of sets.values()) {
    console.log(s.g, s.type, s.p.length / 3, s.idx.length / 3);
    if (s.p.length / 3 >= 65535) throw Error("overflow");
    dst.push({
      g: s.g,
      type: s.type,
      p: Buffer.from(Int16Array.from(s.p).buffer).toString("base64"),
      i: Buffer.from(Uint16Array.from(s.idx).buffer).toString("base64"),
    });
  }
  fs.writeFileSync(outputPath, JSON.stringify(dst));
  console.log("triangles", tris);
})();
