"""Convert NCAC's 2010 Toyota Yaris LS-DYNA mesh to the teaching viewer format."""
import argparse
import base64
from array import array
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re

import fast_simplification
import numpy as np


KEY_SHA256 = "9eb0bda9a3299a6d07d2f19f8291e05cc7bb5b05d62c718897adc0ce9619f400"
SOLID_FACES = ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
               (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))


def read_key(path):
    # The name-to-system mapping and original orientation are specific to V2g.
    fingerprint = hashlib.sha256()
    with path.open("rb") as raw:
        for block in iter(lambda: raw.read(1048576), b""):
            fingerprint.update(block)
    if fingerprint.hexdigest() != KEY_SHA256:
        raise ValueError("Expected NCAC YarisD_V2g.key from the NHTSA Yaris archive.")

    nodes, node_ids = array("f"), array("i")
    shells, solids = array("i"), array("i")
    names = {}
    section, line_number, part_name = "", 0, ""
    with path.open(encoding="ascii") as file:
        for line in file:
            if line.startswith("$") or not line.strip():
                continue
            if line.startswith("*"):
                section, line_number = line.strip(), 0
                continue
            if section == "*NODE":
                node_ids.append(int(line[:8]))
                # Some reference nodes omit their zero-valued coordinates.
                nodes.extend(float(line[i:i+16].strip() or 0) for i in (8, 24, 40))
            elif section == "*ELEMENT_SHELL":
                shells.extend(map(int, line.split()[1:6]))
            elif section == "*ELEMENT_SOLID":
                solids.extend(map(int, line.split()[1:10]))
            elif section == "*PART":
                if line_number == 0:
                    part_name = line.strip()
                elif line_number == 1:
                    names[int(line.split()[0])] = part_name
            line_number += 1

    ids = np.asarray(node_ids)
    first = ids.min()
    points = np.zeros((ids.max() - first + 1, 3), dtype=np.float32)
    points[ids - first] = np.asarray(nodes).reshape(-1, 3)
    shells = np.asarray(shells).reshape(-1, 5)
    solids = np.asarray(solids).reshape(-1, 9)
    shells[:, 1:] -= first
    solids[:, 1:] -= first
    return points, shells, solids, names


def classify(name):
    # The source includes spelling variants. Match named systems before the
    # remaining structure (floor panels, rails, cross-members and brackets).
    text = name.lower()

    def has(pattern):
        return re.search(pattern, text) is not None

    if has(r"seat|headrest|airbag|steering|dash|ipbeam|dummy|spotweld|loadcell|acceler|"
           r"aircond|airclean|fusebox|washinger|battery|airfilter|carpet|mirror|pedal|"
           r"floorfoam|^_[0-9]+$|massnode"):
        return None
    if has(r"door|dooor|window|windshield"):
        glass = has(r"windshield|doorrearwindowr?$|doorrearwindowrearr?$|"
                    r"doorfrontwindowr?$|doorwindowfrontleft") and not has("brkt|washer")
        return 2, int(glass)
    if has("exhaust|gastank|fuel|muffl"):
        return 6, int(has("exhaust|muffl"))
    if has("radiator"):
        return 7, int(has("blade|fan"))
    if has("drum|tire|brake|_rim|wheelhub"):
        return 3, int(has("rim|drum|disk|disc|hub|brake"))
    if has("shock|susp|aarm|upright|axel|axle|knuckle|torsion|sway|stabili|strut"):
        return 4, 0
    if has("eng[ia]ne|engin|eninem|starter|alternator|beltwheel|driverod|intake|transmission"):
        return 5, int(has("mount|brkt|beltwheel"))
    if has(r"hood|fender|trunkouter|trunkinner|trunkhing|bumperplastic|headlight|"
           r"headlamp|tailligh|headligh|^\d+_roof$|^\d+_sidepanelr?$|roofouter|grill|fascia"):
        return 1, 0
    return 0, 0


def style_index(group, subtype, name, center):
    right = int(center[2] < 0)
    if group == 1:
        for index, label in enumerate(("roof", "hood", "trunk")):
            if label in name:
                return index
        if "bumper" in name:
            return 5 if center[0] < 0 else 6
        return 3 + right
    if group == 2:
        if "windshield" in name:
            return 5 if center[0] > 0 else 4
        return right + 2 * subtype
    if group == 3:
        return 4 if "booster" in name else right + 2 * subtype
    if group == 4:
        return 2 if abs(center[2]) < 300 else right
    return subtype


def elements_per_part(elements, selected):
    sorted_elements = elements[np.argsort(elements[:, 0], kind="stable")]
    changes = np.flatnonzero(sorted_elements[1:, 0] != sorted_elements[:-1, 0]) + 1
    for block in np.split(sorted_elements, changes):
        part_id = int(block[0, 0])
        if part_id in selected:
            yield part_id, block[:, 1:]


def triangulate(quads):
    return np.vstack((quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]))


def distinct_corners(triangles):
    a, b, c = triangles.T
    return triangles[(a != b) & (b != c) & (a != c)]


def exterior_surfaces(shells, solids, selected):
    surfaces = defaultdict(list)
    for part_id, quads in elements_per_part(shells, selected):
        surfaces[part_id].append(triangulate(quads))
    for part_id, cells in elements_per_part(solids, selected):
        faces = np.concatenate([cells[:, face] for face in SOLID_FACES])
        _, first, counts = np.unique(np.sort(faces, axis=1), axis=0,
                                     return_index=True, return_counts=True)
        surfaces[part_id].append(triangulate(faces[first[counts == 1]]))
    return surfaces


def simplify_part(points, faces, group):
    triangles = distinct_corners(np.concatenate(faces))
    triangles = triangles[np.all(triangles >= 0, axis=1)]
    if not len(triangles):
        return None
    used, local_indices = np.unique(triangles.ravel(), return_inverse=True)
    vertices = points[used].astype(np.float64)
    triangles = local_indices.reshape(-1, 3).astype(np.int32)
    fraction = 0.04 if group in (3, 4, 5, 6, 7) else 0.024
    target = max(20, round(len(triangles) * fraction))
    if len(triangles) > target:
        vertices, triangles = fast_simplification.simplify(
            vertices, triangles, target_count=target, agg=7.0
        )
    if not len(triangles):
        return None
    # Convert survey axes to X toward rear, Y up, Z toward vehicle left.
    vertices = np.column_stack((-vertices[:, 0] - 2110, vertices[:, 2], vertices[:, 1]))
    vertices, remap = np.unique(vertices.round().astype(np.int16), axis=0, return_inverse=True)
    triangles = distinct_corners(remap[triangles])
    return (vertices, triangles) if len(triangles) else None


def encoded(arrays, dtype):
    return base64.b64encode(np.concatenate(arrays).astype(dtype).tobytes()).decode("ascii")


def pack(groups):
    chunks = []
    for (group, style), meshes in sorted(groups.items()):
        positions, indices, offset = [], [], 0

        def chunk():
            return {"g": group, "type": style, "p": encoded(positions, "<i2"),
                    "i": encoded(indices, "<u2")}

        for vertices, triangles in meshes:
            if len(vertices) > 65535:
                raise ValueError("Individual simplified mesh exceeds 16-bit index range.")
            if offset + len(vertices) > 65535:
                chunks.append(chunk())
                positions, indices, offset = [], [], 0
            positions.append(vertices)
            indices.append(triangles + offset)
            offset += len(vertices)
        chunks.append(chunk())
    return chunks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("key", type=Path)
    parser.add_argument("geometry_json", type=Path)
    args = parser.parse_args()
    points, shells, solids, names = read_key(args.key)
    selected = {part: group for part, name in names.items() if (group := classify(name)) is not None}
    groups = defaultdict(list)
    part_count = triangle_count = 0
    for part_id, faces in exterior_surfaces(shells, solids, selected).items():
        group, subtype = selected[part_id]
        mesh = simplify_part(points, faces, group)
        if mesh is None:
            continue
        vertices, triangles = mesh
        style = style_index(group, subtype, names[part_id].lower(), vertices.mean(axis=0))
        groups[group, style].append(mesh)
        part_count += 1
        triangle_count += len(triangles)
    args.geometry_json.write_text(json.dumps(pack(groups), separators=(",", ":")), encoding="utf-8")
    print(f"{part_count} source parts, {triangle_count} triangles")


if __name__ == "__main__":
    main()
