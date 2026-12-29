<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../.github/readme/guanlan.svg" alt="迷你世界 · 像素宇宙" width="106"></a>
</p>

<h1 align="center">迷你世界 · 像素宇宙</h1>

<p align="center">
  <strong>在方块搭成的城市里坐电梯、登楼和建造。</strong>
</p>

<p align="center">
  <a href="README_CN.md"><img src="../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_EN.md"><img src="../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[本仓目录](../README_CN.md) &nbsp;·&nbsp; [四站总览](https://github.com/Etherealnymph/web-projects/blob/main/README_CN.md) &nbsp;·&nbsp; [下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [工程文件](https://github.com/Etherealnymph/web-games/tree/main/mini-world) &nbsp;·&nbsp; [子项目](#children) · [⭐ Star](#stars)

</div>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="docs/windward.jpg" alt="方块世界实景" width="860"></a><br>
  <sub>方块世界实景</sub>
</p>

## 从这里开始

从示例场景走进一座多层建筑，换到建造模式改动一个角落。另一个入口可以直接进入洛神主题场景。

[洛神场景](https://etherealnymph.github.io/web-games/mini-world/luoshen.html) · [原项目说明](README.md)

<details>
<summary>详细说明、操作与工程结构</summary>

**驾驶水上飞机挑战三条航线、穿越 49 个光环，也可以在十个沙盒世界里旅行和建造。**

<a href="docs/windward.jpg"><img src="docs/windward.jpg" alt="迷你世界 · 逐风群岛 截图" width="880"></a>

## 开始游玩

直接打开 [index.html](index.html)，或者在本目录运行 `python serve.py`，访问 [本地游戏](http://127.0.0.1:8123/)。示例世界读取与联网功能使用 HTTP。地图、主场景、飞机和配乐都可离线运行。

- **[洛神世界](luoshen.html)**　从主菜单或沙盒选单进入。长卷从右向左展开，拖动移卷，滚轮缩放，点“适窗”切到 1∶1。空格自动展卷，V 切换到 3D 漫游。用 WASD 或触屏摇杆移动，拖动环视，按 E 钤印，在水边留下一句赋文。P 打开集句册，H 隐藏界面和题签，Esc 返回。十二景的位置和印记在本机单独保存。[原卷模式](docs/luo-scroll.jpg) · [洛水漫游](docs/luo-river.jpg) · [水边题签](docs/luo-verse.jpg) · [集句册](docs/luo-book.jpg)
- **计时挑战**　用左右箭头选择三条航线。A / D 转向，W / S 爬升和俯冲，空格加速，Shift 减速，R 返回检查点并罚时 3 秒，Esc 暂停。触屏可用虚拟摇杆。靠近海面回充能量，穿环中心获得连击。自由飞行有八处风景可收集。
- **沙盒世界**　从主菜单底部打开，默认选择“地理布局与历史复原”。按 P 查看北向地图、缩放和快速旅行。老地图和原来的商店、列车、关卡等内容可从“经典沙盒 · 旧存档”进入。相同世界的两种布局分别保存，继续游戏会自动选择上次使用的布局。用 H 查看操作。
- **地图覆盖**　三座城市的核心区、故宫与两所校园按公开街区和建筑轮廓重建，外围精度较低。日本、台湾展示缩尺地貌，世界大陆展示全球高程，唐长安按史料复原街坊关系。楼层、室内与小型装饰按游戏需求设计。[俯视预览](docs/atlas.jpg) · [清水河地图](docs/atlas-campus.jpg) · [资料和精度说明](DATA_SOURCES.md)
- **画面与声音**　高画质开启超采样和沙盒柔和阴影。自动档会根据负载调节分辨率、阴影、地形和森林距离。均衡与节能档关闭动态阴影。音量分为总音量、动作、环境、配乐和引擎五项。第一次点击后启动 Web Audio。
- **校园探索**　在电子科技大学或珠海一中按 P，选择“主教学楼 · 互动课堂”。靠近入口和教室的感应门会自动开门。左侧候梯区按 E 选层，右侧为折返楼梯。抵达讲台按 E 答题，每个教室首次答对奖励 15 金币。旧版导出的完整地图保留原建筑布局。
- **模型工坊**　按 O 查看人物、载具与装备，拖动旋转。按 V 切换到第三人称，查看不同背包和护甲的穿戴效果。
- [模型一览](docs/expedition-models.jpg) · [主楼入口](docs/campus-hall.jpg) · [教室](docs/classroom.jpg) · [楼梯](docs/stairs.jpg) · [电梯](docs/lift.jpg)
- **世界规模**　地理布局的十张地图共生成 110,754 件场景物件，另有按地理轮廓生成的外墙和屋顶。十张经典沙盒地图共生成 159,597 件场景物件。这里按完整实例计数，同款物品重复摆放也计入。建筑、家具等采用近似碰撞，小型陈列品只作装饰。独立飞行地图另有 11,975 棵树。可编辑结构仍按网格保存，拆改时局部会恢复方块外观。
- **验证**　在项目目录运行 `node --test tests/*.test.cjs`。参见 [数据来源和精度范围](DATA_SOURCES.md)。

## 项目简介

迷你世界是一个无需构建的 Three.js 沙盒。你可以走过北京、Washington、Tokyo、紫禁城等场景，用 0.25–1 米的小构件建造，再开出载具、环线列车、无人机与航母——全部在一个静态页面里。

## 功能

- 探索 / 建造 / 战斗，可走进多层建筑，含 20 厘米踏步楼梯与逐层呼叫电梯。
- 十个世界包括北京、华盛顿、东京、紫禁城、唐长安、电子科大、珠海一中、台湾、日本和世界大陆。
- 0.25 / 0.5 / 1 米精细建造，含路灯、长椅、花园、市集与海港鱼市等微型构件。
- 载具、环线列车、无人机编队、防空拦截与航母甲板起飞。
- AI 对话建造、世界便签与留言板、天气与季节、士兵小队与海战。
- 世界 / 武器 / 人物模型可导入导出；仅依赖本地 Three.js r150，无构建步骤。

## 项目结构

```text
mini-world/
├─ index.html
├─ css/ / js/                 # engine, world, player, combat, UI
├─ assets/                    # textures, menu art, screenshots source
├─ characters/ / weapons/     # model definitions
├─ worlds/                    # ten world definitions
├─ prompt/ / skills/          # AI builder prompts and rules
├─ tests/                     # node:test + model gallery
├─ vendor/three.min.js
├─ serve.py                   # tiny local server
├─ DATA_SOURCES.md
└─ docs/windward.jpg
```

原详细说明：[工程参考 · Implementation notes](README.md#reference)。

## 边界与说明

- 世界与地标经过艺术化处理，数据精度和局限见地理数据说明。WebGL 帧率取决于设备。

</details>

<a name="children"></a>

## 子项目与独立入口

| 项目 | 用途 | README | 入口 |
| --- | --- | --- | --- |
| **洛神主题场景** | 走进方块构成的河岸场景，从不同视角查看建筑和水面。 | [中文](guides/luoshen/README_cn.md) · [EN](guides/luoshen/README_en.md) | [打开](https://etherealnymph.github.io/web-games/mini-world/luoshen.html) |
| **迷你世界 · 载具几何预览** | 直接查看游戏中的载具模型，对照不同角度的几何细节。 | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [打开](https://etherealnymph.github.io/web-games/mini-world/) |
| **迷你世界 · 人物模型** | 比较旅行者和士兵的方块配色与模型配置。 | [中文](characters/README_cn.md) · [EN](characters/README_en.md) | [打开](https://etherealnymph.github.io/web-games/mini-world/) |
| **迷你世界 · 岛屿存档** | 查看示例岛屿存档，了解世界数据和生成场景的关系。 | [中文](worlds/README_cn.md) · [EN](worlds/README_en.md) | [打开](https://etherealnymph.github.io/web-games/mini-world/) |
| **迷你世界 · 创作提示** | 查阅场景建造、模型工坊和物件切换的说明文件。 | [中文](skills/README_cn.md) · [EN](skills/README_en.md) | [打开](https://etherealnymph.github.io/web-games/mini-world/) |
| **迷你世界 · 游戏道具模型** | 查看游戏模型工坊使用的 JSON 示例与方块布局。 | [中文](weapons/README_cn.md) · [EN](weapons/README_en.md) | [打开](https://etherealnymph.github.io/web-games/mini-world/) |
| **Mini World · 工程工具<br>`tools`** | 根据脚本名称找到资源准备、构建与检查入口。运行前核对输入文件和输出目录。 | [中文](tools/README_cn.md) · [EN](tools/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/mini-world/tools) |
| **迷你世界 · 像素宇宙 · 世界生成与探索** | 从地形生成开始，追踪岛屿、街区、交通和玩家移动的实现。 | [中文](js/README_cn.md) · [EN](js/README_en.md) | [打开](https://etherealnymph.github.io/web-games/mini-world/) |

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

[↑ 回到顶部](#top)
