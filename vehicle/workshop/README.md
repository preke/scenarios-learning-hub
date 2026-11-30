# 车辆工程任务工作室

从项目根目录打开 `index.html` 的车辆工程场景，或直接打开 `vehicle/workshop/index.html`。原有课程入口在 `vehicle/index.html`。

## 修改与本地运行

在本目录运行 `python3 build.py` 生成模块化入口。在项目根目录运行 `node vehicle/workshop/tutor-server.mjs`，浏览 `http://127.0.0.1:4173/vehicle/workshop/`。本地课程与离线导师可直接使用。三款 Accent GLB 及查看器依赖随本地工程提供。几何资源的来源与再发布条件见 `accent/UPSTREAM.md`。

双击项目首页也可以进入整车爆炸图。构建脚本从原始 GLB 和 HDR 生成 `accent/offline/`，本地文件入口按需读取当前车型和光照，HTTP 入口直接读取原始文件。更新模型时，重新运行构建并一并提交对应的离线资源。

混动版采用 48 V P0 前驱架构。坡道助力与回收试验使用 `mhev-lab.js`。0.50 kWh 为源模型容量，助力、回收和 SOC 限值为教学参数。

- `reference.html` 和 `reference.js` 管理工作区布局、跨任务定位和样车状态。
- `part-tasks.js` 定义各构型的部件任务、台架参数、判据和测量量；`part-studio.js` 负责台架操作及记录。
- `grade-mission.js` 和 `vehicle-trials.js` 把满载爬坡与组合试验接入当前样车；`legacy-course.js` 衔接原有制造、联调、校准与验收活动。

生成一份可双击离线打开的 HTML：

```sh
python3 build.py --standalone --output MotorLab-Layout-Reference.html
```

要在本机启用在线导师，使用 Node.js 20 或以上版本，在启动终端设置 `OPENAI_API_KEY` 后运行：

```sh
node tutor-server.mjs MotorLab-Layout-Reference.html
```

打开终端显示的网址。在「AI 导师」的「连接设置」中选择「连接本地 AI」。该模式将提问、当前任务和最近对话发送到配置的在线模型。直接双击 HTML 可使用离线课程提示。
