<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/island-command/models/"><img src="../../.github/readme/guanlan.svg" alt="群岛前线 · 三维模型库" width="106"></a>
</p>

<h1 align="center">群岛前线 · 三维模型库</h1>

<p align="center">
  <strong>逐件查看 145 个 GLB 模型，其中 50 个包含动画。</strong>
</p>

<p align="center">
  <a href="README_CN.md"><img src="../../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_EN.md"><img src="../../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/island-command/models/"><img src="../../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://github.com/Etherealnymph/web-projects/releases"><img src="https://img.shields.io/github/downloads/Etherealnymph/web-projects/total?color=13866f" alt="主站 Releases 总下载量"></a>
  <a href="https://etherealnymph.github.io/web-games/island-command/models/"><img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[本仓目录](../../README_CN.md) &nbsp;·&nbsp; [四站总览](https://github.com/Etherealnymph/web-projects/blob/main/README_CN.md) &nbsp;·&nbsp; [下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [工程文件](https://github.com/Etherealnymph/web-games/tree/main/island-command/models) &nbsp;·&nbsp; [下载文件](#packages) &nbsp;·&nbsp; [子项目](#children) · [⭐ Star](#stars)

</div>

<a name="packages"></a>

## 下载

[GLB ZIP](https://etherealnymph.github.io/web-games/island-command/models.zip)

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/island-command/models/"><img src="../../.github/readme/view-island-command.jpg" alt="群岛前线 · 三维模型库 · 界面预览" width="860"></a><br>
  <sub>群岛前线 · 三维模型库 · 界面预览</sub>
</p>

## 从这里开始

按阵营或分类筛选，拖动旋转，滚轮缩放。选中一个模型后可下载对应 GLB，属性与校验值记录在清单里。

[模型清单](manifest.json) · [原项目说明](#reference)

<details>
<summary>详细说明、操作与工程结构</summary>

这个目录可以单独复制给其他项目。双击 [index.html](./index.html) 预览，拖动旋转，滚轮缩放。列表可按中文名、文件名、分类或阵营筛选。下载按钮指向对应的本地 GLB。

## 在其他项目中读取清单

机器可读清单为 [manifest.json](./manifest.json)。`items` 中每个对象包含 `id`、同类模型共用的 `key`、中文名 `name`、分类 `category`、阵营 `side`、相对路径 `file`、说明 `notes`、动画标识 `animated`、节点数 `nodes`、轴对齐包围盒 `min/max`、文件字节数 `bytes` 和摘要 `sha256`。阵营 1 为蓝方，-1 为红方，0 为通用。清单内的文件路径以本目录为起点。

| 目录 | GLB 数 | 可复用内容 |
| --- | ---: | --- |
| [soldiers](./soldiers/) | 14 | 步兵、山地步兵、空降兵、野战军医、工程兵、旗手、通信兵各有两种阵营配色 |
| [units](./units/) | 64 | 32 种机动单位对应红蓝双方，含完整步兵班、机械犬小队、航空编队、无人机群和舰船 |
| [formations](./formations/) | 14 | 双方各 7 套完整编组，保留各单位的位置和父子层级 |
| [facilities](./facilities/) | 23 | 双方基地、3 个据点、可部署设施、机库、控制塔、油库、停机坪及其他分拆部件 |
| [props](./props/) | 13 | 四旋翼单机、单体机械犬、伞具、物资箱、集装箱、旗面、灯柱等 |
| [environment](./environment/) | 14 | 8 种桥体、棕榈、常青松、积雪松树、岸礁 |
| [maps](./maps/) | 3 | 翡翠群岛、赤沙港湾、霜峰列岛，含地形、海面、基地、桥梁及植被 |

共 **145 个 GLB**，包含红蓝配色和组合版本，50 个文件包含动画。示例可直接取用 [单兵](./soldiers/person_squad_blue.glb)、[完整步兵班](./units/squad_blue.glb)、[无人编组](./formations/automata_blue.glb)、[蓝方基地](./facilities/island_0_blue.glb)、[机库](./facilities/hangar.glb) 和 [整张海岛场景](./maps/archipelago_0.glb)。

## 导入约定

- 所有 GLB 均为自包含的 glTF 2.0 二进制文件。颜色使用 PBR 材质和顶点色 `COLOR_0`，无外部贴图。导入时保留顶点色，预览时打开材质显示。
- Y 轴向上，多数移动单位的正面朝向局部 −Z。比例采用游戏世界单位，单兵约高 2.5 个单位。不同平台为远视角下的辨识度做了比例调整。需要真实尺度时请根据清单包围盒缩放。
- 单兵在脚底附近有局部原点，飞行器和舰船使用自身局部原点。组合编队保留队形，地图以世界中心为原点。独立桥体的长轴沿 Z 方向。
- 单兵有独立的头部、肩部、髋部、膝部和躯干节点，使用刚性分件旋转动画。没有蒙皮、面部表情或通用人形骨架。旋翼机型带旋转动画。动画可循环，行进动画为原地步态，位移由游戏控制。
- GLB 中的地图为静态场景。为控制体积，导出地形采用 256 × 256 分段，游戏内为 448 × 448。海面使用静态材质，动态水纹、泡沫、风中旗面和据点状态由运行时代码提供。浏览器模型库用同源生成代码预览模型。
- 每个 GLB 可以独立导入。若要重建、修改或批量调整，请复制整个 `models` 文件夹。

## 可编辑源码与再导出

| 文件 | 用途 |
| --- | --- |
| [src/catalog.js](./src/catalog.js) | 兵种配置、地图布局与共享数学函数 |
| [src/units.js](./src/units.js) | 几何合批、车辆、机甲、航空、舰船、无人平台和保障设施 |
| [src/soldiers.js](./src/soldiers.js) | 单兵造型、编队、伞具和步态 |
| [src/bases.js](./src/bases.js) | 基地与据点的分件、旗帜、停机坪和物资 |
| [src/terrain.js](./src/terrain.js) | 地形、植被、桥梁、水面着色器 |
| [src/library.js](./src/library.js) | 单件与联合编组的资产目录和组装方式 |
| [glb.cjs](./glb.cjs) | GLB 序列化、顶点色和动画通道 |
| [export.cjs](./export.cjs) | 批量生成 GLB 和清单 |
| [check.cjs](./check.cjs) | 校验二进制结构、数据范围、层级、动画和文件摘要 |

在本目录运行 `node check.cjs` 即可校验现有文件。修改生成源码后，可使用 Node.js 重新导出并校验。导出会覆盖清单及同名 GLB，手工编辑过的二进制文件请先另存。

```powershell
node export.cjs
node check.cjs
```

无需在线安装依赖。Three.js r152 位于 [vendor](./vendor/)，许可证见 [three-LICENSE.txt](./vendor/three-LICENSE.txt)。

</details>

<a name="children"></a>

## 子项目与独立入口

| 项目 | 用途 | README | 入口 |
| --- | --- | --- | --- |
| **群岛前线 · 模型构建<br>`models/src`** | 查看 GLB 模型构建和清单生成所用的脚本。 | [中文](src/README_cn.md) · [EN](src/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/island-command/models/src) |

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

**145 个 GLB，其中 50 个带动画。** 从[模型预览](./index.html)挑选单兵、编队、设施和整张地图。可单独导入一个 GLB，也可复制整个目录进行编辑。

**145 GLBs, including 50 animated assets.** Open the [viewer](./index.html) to browse soldiers, formations, facilities and maps. Import a single file or copy this directory to edit the source.

| 用途 · Task | 入口 · File |
| --- | --- |
| 读取清单 · Read metadata | [manifest.json](./manifest.json) |
| 查看步态 · Inspect a walking cycle | [person_squad_blue.glb](./soldiers/person_squad_blue.glb) |
| 复用编队 · Import a formation | [automata_blue.glb](./formations/automata_blue.glb) |
| 导入建筑 · Import a building | [hangar.glb](./facilities/hangar.glb) |
| 查看场景 · Open a map | [archipelago_0.glb](./maps/archipelago_0.glb) |
| 校验文件 · Validate files | [check.cjs](./check.cjs) |

```bash
node check.cjs
```

[Three.js license](./vendor/three-LICENSE.txt)

</details>

<a name="stars"></a>

## ⭐ Star 趋势与认可

如果这个项目对你有用，欢迎[⭐ 给 web-games 点 Star](https://github.com/Etherealnymph/web-games)。

下图和头像来自主站 web-projects，统计范围为整个仓库。 [本仓库趋势](https://www.star-history.com/#Etherealnymph/web-games&Date) · [本仓库贡献者](https://github.com/Etherealnymph/web-games/graphs/contributors)

<p align="center">
  <a href="https://www.star-history.com/#Etherealnymph/web-projects&amp;Date">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Etherealnymph/web-projects&amp;type=Date&amp;theme=dark">
      <img src="https://api.star-history.com/svg?repos=Etherealnymph/web-projects&amp;type=Date" width="660" alt="主站仓库 Star 历史">
    </picture>
  </a>
</p>

### 感谢贡献者

<p align="center">
  <a href="https://github.com/Etherealnymph/web-projects/graphs/contributors"><img src="https://contrib.rocks/image?repo=Etherealnymph/web-projects" alt="观澜主站贡献者"></a>
</p>

[贡献记录](https://github.com/Etherealnymph/web-projects/graphs/contributors) · [提交反馈](https://github.com/Etherealnymph/web-games/issues) · [项目维护者](https://github.com/Etherealnymph)

<a name="license"></a>

## 📄 许可证

本目录未声明统一的开源许可证。复用前请核对各文件的授权，未注明的部分请先联系作者。

[vendor/three-LICENSE.txt](vendor/three-LICENSE.txt)

[↑ 回到顶部](#top)
