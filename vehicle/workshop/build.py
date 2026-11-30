"""Build the modular site entry or a self-contained Motor Lab teaching page."""
from argparse import ArgumentParser
from html import escape
from pathlib import Path
import os
import re
import hashlib
import base64
import json

BASE = Path(__file__).resolve().parent
ACCENT_MIME = {".jpg": "image/jpeg", ".hdr": "application/octet-stream", ".glb": "model/gltf-binary"}


def accent_data_uri(path):
    payload = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{ACCENT_MIME[path.suffix]};base64,{payload}"


def write_offline_models():
    accent = BASE / "accent"
    output = accent / "offline"
    output.mkdir(exist_ok=True)
    for path in sorted(accent.iterdir()):
        if path.suffix in {".glb", ".hdr"}:
            script = ("window.AccentEmbedded = window.AccentEmbedded || {};\n"
                      f"window.AccentEmbedded[{json.dumps(path.name)}] = {json.dumps(accent_data_uri(path))};\n")
            (output / (path.name + ".js")).write_text(script, encoding="ascii")


def build(vehicle_dir, output, standalone):
    common = vehicle_dir.parent / "common"
    styles = [
        common / "page-layout.css", common / "site.css", common / "curriculum.css", *(vehicle_dir / f for f in (
            "activities.css", "investigation.css", "course-workbench.css", "project-studio.css",
            "process-lab.css", "experiment-bench.css", "trial-visual.css", "trial-feedback.css",
            "trial-compare.css", "build-view.css")),
        *(BASE / f for f in ("reference.css", "assembly-ref.css", "part-studio.css", "grade-mission.css",
                             "vehicle-trials.css", "legacy-course.css", "subsystem.css", "telemetry.css", "tutor-panel.css", "studio-columns.css")),
    ]
    scripts = [
        common / "curriculum.js", common / "curriculum-ui.js", common / "icons.js",
        *(vehicle_dir / f for f in (
            "learning-notes.js", "course-map.js", "project-model.js",
            "build-state.js", "workbench-drag.js", "experiment-engine.js", "trial-timeline.js",
            "trial-visual.js", "trial-feedback.js", "trial-compare.js", "experiment-bench.js",
            "activities.js", "exploration-lab.js", "course-workbench.js", "process-lab.js", "project-studio.js")),
        *(BASE / f for f in ("accent/three-viewer.min.js", "accent-atlas.js", "mhev-lab.js", "assembly-ref.js", "part-tasks.js", "task-topic.js", "tank-lesson.js", "part-principles.js", "part-studio.js",
                             "grade-mission.js", "road-workbench.js", "vehicle-trials.js", "legacy-course.js", "network-aero-model.js", "subsystem-model.js", "module-plans.js", "network-aero-ui.js", "subsystem-scenes.js", "subsystem-knowledge.js", "system-layout.js", "subsystem-learning-ui.js", "subsystem-studio.js",
                             "tutor-guide.js", "tutor-panel.js", "reference.js")),
    ]


    def asset(p):
        ref = escape(os.path.relpath(p, output.parent), quote=True)
        if not standalone:
            ref += "?v=" + hashlib.sha256(p.read_bytes()).hexdigest()[:12]
        if p.suffix == ".css":
            if standalone:
                return "<style>\n" + p.read_text(encoding="utf-8") + "\n</style>"
            return f'<link rel="stylesheet" href="{ref}">'
        if not standalone:
            return f'<script src="{ref}"></script>'
        data = p.read_text(encoding="utf-8")
        if p.name == "curriculum-ui.js":
            marks = {
                logo.stem.upper(): "data:image/png;base64," + base64.b64encode(logo.read_bytes()).decode()
                for logo in sorted((vehicle_dir.parent / "assets" / "departments").glob("*.png"))
            }
            data = "window.HubDepartmentMarks=" + json.dumps(marks) + ";\n" + data
        if p.name == "accent-atlas.js":
            assets = {f.name: accent_data_uri(f) for f in sorted((BASE / "accent").iterdir())
                      if f.suffix in ACCENT_MIME and not f.name.startswith(".")}
            data = "window.AccentEmbedded="+json.dumps(assets)+";\n"+data
        return "<script>\n" + re.sub(r"</script", lambda _: r"<\/script", data, flags=re.I) + "\n</script>"

    if not standalone:
        write_offline_models()
    template = (BASE / "reference.html").read_text(encoding="utf-8")
    if standalone:
        template = template.replace(' data-hub="../../index.html"', '')
        template = template.replace('class="hub-home" href="../../index.html"',
                                    'class="hub-home" href="https://preke.github.io/scenarios-learning-hub/"')
    page = re.sub(r"<style>/\*__BASE_STYLE__\*/</style>.*?<style>/\*__TUTOR_STYLE__\*/</style>",
                  lambda _: "\n".join(asset(p) for p in styles), template, flags=re.S)
    page = page.replace("<!--__SCRIPTS__-->", "\n".join(asset(p) for p in scripts))
    output.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--vehicle", type=Path, default=BASE.parent)
    parser.add_argument("--output", type=Path, default=BASE / "index.html")
    parser.add_argument("--standalone", action="store_true")
    args = parser.parse_args()
    build(args.vehicle.resolve(), args.output.resolve(), args.standalone)
