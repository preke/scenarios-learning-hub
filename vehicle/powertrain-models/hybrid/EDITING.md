# P4 分轴混动教学样车

`model.glb` 是可编辑的 glTF 2.0 总装模型。模型使用米制，Y 轴向上、X 轴正向朝车尾、Z 轴正向朝车辆左侧。导入 Blender 后，根节点下可见 15 个总成。每个零件有独立节点、局部中心和网格。内置动画的 0 秒为装配位置，1 秒为教学展开位置。

## 驱动与储能布置

前置汽油机经原有变速器向前轮输出动力。新增电池包由行李厢内的跨梁托架支撑，原车油箱和排气保留。电池经两个直流接点连到逆变器。三相动力线经过行李厢地板上的密封孔，下接后电机端子。后电机与差速器输出轴线相互错开，动力通过固定减速器、差速器和两根等速半轴到达后轮端。车头和车尾之间没有机械传动轴。

该非插电教学构型可用于沿相反方向追踪后轮再生制动的能量路径。模型没有外接充电接口。额定功率、电池容量、回收控制、悬架运动包络、连接强度和碰撞性能均需另行建模或验证。改变部件尺寸时，尤其要复查右侧排气管、车架横梁、行李厢底板与两侧后轮载体之间的间隙。

## 修改原创件

`p4-geometry.py` 包含本教学设计的 65 个封闭网格。可以直接在 GLB 中编辑，也可以改脚本中的尺寸、轮端坐标、交流线走向和另外两处电气接口。脚本仅生成原创件，其装配坐标与本文件夹的 GLB 相同。

需要 Python 3、NumPy、opencv-python。从本目录运行以下命令。

```shell
python -m pip install numpy opencv-python
python p4-geometry.py ./new-parts
```

输出的 `p4-new-parts.json` 列出零件名、所属总成、着色和连接界面。`p4-new-parts.npz` 以每件的 key 加 `_vertices`、`_triangles` 保存坐标和三角形索引。Python 读取示例：

```python
import json
import numpy as np

with open("new-parts/p4-new-parts.json", encoding="utf-8") as fd:
    index = json.load(fd)
with np.load("new-parts/p4-new-parts.npz") as arrays:
    first = index["parts"][0]
    vertices = arrays[first["key"] + "_vertices"]
    triangles = arrays[first["key"] + "_triangles"]
```

## 几何来源与修改

基础数据为美国乔治·华盛顿大学 National Crash Analysis Center（NCAC）的 2010 Toyota Yaris 详细有限元模型 v2g，由 NHTSA 公开分发。部件的 glTF 节点附有原始 `partId` 和 `sourceName`。原文件 `YarisD_V2g.key` 的 SHA-256 为 `9eb0bda9a3299a6d07d2f19f8291e05cc7bb5b05d62c718897adc0ce9619f400`。[原始模型](https://www.nhtsa.gov/crash-simulation-vehicle-models) · [NHTSA 公有领域来源说明，表 3-6](https://downloads.regulations.gov/NHTSA-2017-0069-0170/attachment_1.pdf)

教学版保留 664 个原始零件编号。后轮左右载体和相应支架按半轴包络开孔，后制动件的中心开孔与驱动轴颈、法兰配合，行李厢地板新增三相线密封穿孔。11 个改造零件在节点名后标有“教学改型”，原编号保存在节点元数据中。车身、车架、发动机、变速器、燃油箱、排气、散热器及四轮的基础几何均可回溯到燃油供体。源模型属于公有领域。教学新增几何和脚本使用 MIT 许可，著作权归 2026 MotorLab contributors，许可全文亦保存在 GLB 的 `asset.extras` 中。

本样车表达一种分轴油电混动教学方案。造型援引燃油供体，混动构型及其附加部件由教学项目设计。丰田量产混动车型的具体构造请以相应车型的公开工程资料为准。
