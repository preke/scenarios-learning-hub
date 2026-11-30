#!/usr/bin/env python3
"""Rebuild the three-vehicle offline viewer; uses Python 3's standard library."""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import struct
from urllib.parse import urlparse


def read_glb(path):
    data = path.read_bytes()
    if len(data) < 28 or struct.unpack_from('<4sII', data) != (b'glTF', 2, len(data)):
        raise ValueError(f'{path} is not a glTF 2.0 binary')
    json_size, chunk = struct.unpack_from('<I4s', data, 12)
    if chunk != b'JSON':
        raise ValueError(f'Missing GLB JSON in {path}')
    model = json.loads(data[20:20 + json_size])
    if any('uri' in item for key in ('buffers', 'images') for item in model.get(key, [])):
        raise ValueError(f'{path} contains an external asset')
    return data, model


def embed(entry, root, topics, common_notice):
    info = dict(entry)
    data, model = read_glb(root / info.pop('file'))
    nodes = model['nodes']
    roots = model['scenes'][model.get('scene', 0)]['nodes']
    group_nodes = nodes[roots[0]]['children'] if len(roots) == 1 else roots
    parts = {nodes[i]['extras'].get('assemblyId', nodes[i]['extras'].get('groupId')) for i in group_nodes}
    expected = set(info.pop('expectedGroups'))
    if len(parts) != len(group_nodes) or parts != expected:
        raise ValueError(f'{entry["id"]} geometry mismatch: expected {sorted(expected)}; read {sorted(parts)}')
    if not model.get('animations') or not parts.issubset(topics):
        raise ValueError(f'{entry["id"]} lacks an assembly animation or course mapping')
    credits = model['asset'].get('copyright', '')
    extra = model['asset'].get('extras', {})
    if not all(term.casefold() in json.dumps(model['asset'],ensure_ascii=False).casefold()
               for term in info.pop('provenanceTerms')):
        raise ValueError(f'{entry["id"]} does not match the expected model provenance')
    for _, url in info['links']:
        if urlparse(url).scheme != 'https':
            raise ValueError(f'Expected an HTTPS source link: {url}')
    license_blocks = []
    for field in info.pop('noticeFields'):
        value = extra[field]
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f'{entry["id"]} lacks license text {field}')
        if value not in license_blocks:
            license_blocks.append(value)
    info['notice'] = '\n\n'.join([credits, *license_blocks, common_notice])
    info['glb'] = base64.b64encode(data).decode('ascii')
    info['sha256'] = hashlib.sha256(data).hexdigest()
    info['topics'] = {key: topics[key] for key in sorted(parts)}
    return info


def build(manifest, output):
    here = Path(__file__).resolve().parent
    records = json.loads(manifest.read_text(encoding='utf-8'))
    if sorted(item['id'] for item in records) != ['bev', 'hybrid', 'ice']:
        raise ValueError('Expected exactly three unique vehicle configurations')
    template = (here / 'viewer-template.html').read_text(encoding='utf-8')
    topics = json.loads((here / 'topics.json').read_text(encoding='utf-8'))
    common_notice = (here / 'LICENSE.txt').read_text(encoding='utf-8').strip()
    built = [embed(item, manifest.parent, topics, common_notice) for item in records]
    if len({item['sha256'] for item in built}) != len(built):
        raise ValueError('The three models must be distinct')
    runtime = (here / 'viewer.js').read_text(encoding='utf-8').rstrip()
    for marker in ('__MODELS_SCRIPT__', '__VIEWER_SCRIPT__'):
        if template.count(marker) != 1:
            raise ValueError(f'Missing or repeated template marker {marker}')
    payload = json.dumps(built, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    model_script = '/* Generated from models.json and the three licensed GLBs. */\nwindow.MotorPowertrainModelData=' + payload + ';\n'
    (here / 'models-data.js').write_text(model_script, encoding='utf-8')
    if '</script' in runtime.lower():
        raise ValueError('The viewer code contains an HTML script closing tag')
    layout = (here.parents[2] / 'common' / 'page-layout.css').read_text(encoding='utf-8').strip()
    page = template.replace('__PAGE_LAYOUT__', layout).replace('__VIEWER_SCRIPT__', runtime).replace('__MODELS_SCRIPT__', model_script)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding='utf-8')
    print('Embedded ' + ', '.join(f'{i["id"]}: {len(i["topics"])} assemblies ({i["sha256"][:12]})' for i in built))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.manifest.resolve(), args.output.resolve())
