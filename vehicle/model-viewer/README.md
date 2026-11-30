# 真实车辆模型查看器

`vehicle/wikispeed.html` 等生成页面可以直接双击，也可作为汽车课程的本地 iframe。每个导出的 HTML 包含该车型的几何数据和查看器，无需联网或本地服务。

## 改界面或教学内容

从项目根目录运行以下命令即可重新生成所有模型页。常规构建只需 Node.js。

```sh
node vehicle/model-viewer/build.mjs
```

在 `template.html`、`viewer.css` 和 `viewer.js` 中维护共用布局、样式和交互。每个车型的 JSON 配置保存其来源、许可、分组名称、观察提示、颜色和分解方向。仅重新生成单一车型时，在命令后添加车型名称，例如 `wikispeed`。生成器从现有模型页的 `#geometry` 读取已转换几何，因此仓库只保留每套网格的一份副本。

## 添加或更换网格

将车型的配置保存成与页面同名的 JSON，然后指定网格文件。使用毫米坐标，X 朝车尾，Y 朝上，Z 朝驾驶员侧（以左舵为例）。网格 JSON 是数组，每个元素包含 `g`（配置中总成的零起始索引）、`type`（同组子类）、`p`（小端有符号 16 位 XYZ 顶点，以 Base64 表示）和 `i`（小端无符号 16 位三角形索引，以 Base64 表示）。一个总成可以有多个网格，每个网格允许最多 65,535 个顶点。`delta` 的三个分量是滑块到达 100% 时的平移距离。

```sh
node vehicle/model-viewer/build.mjs wikispeed /path/to/geometry.json
```

从原始 WikiSpeed 设计重新派生教学网格时，可使用附带转换器。脚本检查 STEP 版本以确保分组仍与源装配结构一致。两项依赖只用于这项转换，安装在临时目录。

```sh
converter_dir="$(mktemp -d)"
npm install --prefix "$converter_dir" occt-import-js@0.0.23 meshoptimizer@0.24.0
curl -fL https://wiki.opensourceecology.org/images/6/65/Wikispeed_SGT01_Assembled.stp -o "$converter_dir/SGT01.stp"
NODE_PATH="$converter_dir/node_modules" node vehicle/model-viewer/import-wikispeed.cjs "$converter_dir/SGT01.stp" "$converter_dir/geometry.json"
node vehicle/model-viewer/build.mjs wikispeed "$converter_dir/geometry.json"
```

每个车型的原作者、来源、授权及教学版改动都随导出的模型页提供。WikiSpeed 模型衍生网格采用 CC BY-SA 4.0。[WikiSpeed 原始装配](https://wiki.opensourceecology.org/wiki/File:Wikispeed_SGT01_Assembled.stp) · [来源授权说明](https://wiki.opensourceecology.org/wiki/Copyright)。

## 从 Yaris 原始有限元模型生成网格

在项目根目录用 Python 3.11 或更高版本运行以下命令。两项 Python 依赖只用于重新转换原始文件。转换器核对原档版本，提取壳单元和实体单元的外表面，按零件独立简化，并保留左右侧的分解方向。

```sh
work="$(mktemp -d)"
python3 -m venv "$work/env"
"$work/env/bin/pip" install numpy==2.4.3 fast-simplification==0.2.0
curl -fL https://static.nhtsa.gov/nhtsa/downloads/NRD/Research/pre-2026/Yaris.tar.gz -o "$work/yaris.tar.gz"
tar -xzf "$work/yaris.tar.gz" -C "$work" Yaris/YarisD_V2g.key
"$work/env/bin/python" vehicle/model-viewer/import-yaris.py "$work/Yaris/YarisD_V2g.key" "$work/yaris.json"
node vehicle/model-viewer/build.mjs yaris "$work/yaris.json"
```

2010 款 Toyota Yaris 的原始整车碰撞模型由 George Washington University National Crash Analysis Center（NCAC）开发。教学版取其中 650 个零件的表面几何，形成 8 个可分解总成、61,467 个三角面。碰撞求解所需的材料、约束、载荷不随教学版导出。[NHTSA 原档目录](https://www.nhtsa.gov/crash-simulation-vehicle-models) · [NHTSA 对 NCAC 系列模型的公开领域说明，表 3-6](https://downloads.regulations.gov/NHTSA-2017-0069-0170/attachment_1.pdf)。
