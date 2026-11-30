import { readFile, writeFile, rename, readdir, unlink } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const directory = dirname(fileURLToPath(import.meta.url));
const [model, meshFile, ...extra] = process.argv.slice(2);
if (
  model === "--help" ||
  extra.length ||
  (model && !/^[a-z][a-z0-9-]*$/.test(model))
) {
  console.log("node vehicle/model-viewer/build.mjs [车型名 [网格 JSON]]");
  process.exit(model === "--help" ? 0 : 1);
}
const names = model
  ? [model]
  : (await readdir(directory))
      .filter((n) => /^[a-z][a-z0-9-]*\.json$/.test(n))
      .map((n) => n.slice(0, -5))
      .sort();
const [template, layout, css, js] = await Promise.all(
  ["template.html", "../../common/page-layout.css", "viewer.css", "viewer.js"].map((f) =>
    readFile(join(directory, f), "utf8"),
  ),
);
const stringify = (obj) => JSON.stringify(obj).replaceAll("<", "\\u003c");
function escapeHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
for (const name of names) {
  const cfg = JSON.parse(
    await readFile(join(directory, name + ".json"), "utf8"),
  );
  const output = join(directory, "..", name + ".html");
  // Existing portable HTML stores the only checked-in copy of the geometry.
  const source = meshFile
    ? await readFile(resolve(meshFile), "utf8")
    : (await readFile(output, "utf8")).match(
        /<script\b[^>]*\bid=["']geometry["'][^>]*>([\s\S]*?)<\/script>/i,
      )?.[1];
  if (!source) throw Error("找不到 " + name + " 网格，请传入网格 JSON。");
  const geometry = JSON.parse(source);
  if (
    !Array.isArray(geometry) ||
    !geometry.length ||
    geometry.some(
      (p) => !Number.isInteger(p.g) || !cfg.groups[p.g] || !p.p || !p.i,
    )
  )
    throw Error("车型分组与网格不匹配：" + name);
  const substitutions = {
    TITLE: escapeHtml(cfg.title),
    STYLE: [layout.trim(), css.trim()].join("\n"),
    SCRIPT: js.trim(),
    CONFIG: stringify(cfg),
    GEOMETRY: stringify(geometry),
  };
  const html = template.replace(
    /__(TITLE|STYLE|SCRIPT|CONFIG|GEOMETRY)__/g,
    (_, key) => substitutions[key],
  );
  const temp = output + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, html);
    await rename(temp, output);
  } finally {
    await unlink(temp).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
  }
  console.log(
    `${name}.html (${Math.round(Buffer.byteLength(html) / 1024)} KiB)`,
  );
}
