<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="../.github/readme/guanlan.svg" alt="逐潮 · Tide Rush" width="106"></a>
</p>

<h1 align="center">逐潮 · Tide Rush</h1>

<p align="center">
  <strong>驾驶喷射艇穿过峡湾，在下一座跳台练一次空翻。</strong>
</p>

<p align="center">
  <a href="README_CN.md"><img src="../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_EN.md"><img src="../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[本仓目录](../README_CN.md) &nbsp;·&nbsp; [四站总览](https://github.com/Etherealnymph/web-projects/blob/main/README_CN.md) &nbsp;·&nbsp; [下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [工程文件](https://github.com/Etherealnymph/web-games/tree/main/tide-rush) &nbsp;·&nbsp; [子项目](#children) · [⭐ Star](#stars)

</div>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="previews/race.jpg" alt="逐潮 · Tide Rush · 界面预览" width="860"></a><br>
  <sub>逐潮 · Tide Rush · 界面预览</sub>
</p>

## 从这里开始

在自由航行里熟悉转向与落水角度，再到三条航线之一和五名电脑选手比赛。请开启 WebGL 2。

[原项目说明](#reference)

<details>
<summary>详细说明、操作与工程结构</summary>

一款单人 3D 喷射艇竞速游戏。双击 [index.html](./index.html) 即可用支持 WebGL 2 的 Chrome 或 Edge 打开。文件引入的是项目内的脚本、矢量图和 Three.js，游玩时可断网，无须安装或启动服务器。

![逐潮主菜单](./previews/menu.jpg)

## 先跑一圈

选「落日峡湾」开始竞速。喷射艇会沿河道向前，按住 **W** 加油，左右调整路线。起步后贴近前艇正后方积攒能量，找到空隙，按住 **空格** 冲刺超车。通过第一道青色拱门后，提前向左准备第二道门。

| 操作 | 键盘 |
| --- | --- |
| 左右转向 | A、D 或 ←、→ |
| 加速 / 刹车 | W、S 或 ↑、↓ |
| 消耗能量冲刺 | 按住空格或 Shift |
| 空翻 | 带着冲刺起跳，或腾空后立即按冲刺 |
| 暂停 / 继续 | Esc |
| 切换赛道 / 开始竞速 | 主菜单用 ←、→ 选择，按 Enter 出发 |

触屏设备自动加油。左下方按钮转向，右下方按钮刹车或冲刺，可以双指同时操作。小屏建议横屏。

![落日峡湾比赛实况](./previews/race.jpg)

## 玩法

- **竞速**。和五名电脑选手争夺第一。胜负取决于冲线顺序。穿门蓄能，贴近门心得到更高奖励，连续通过还有额外加成。漏门不会淘汰，但会中断连击。
- **自由航行**。同一条线路上没有其他选手，可以练习拐弯和跳台。按住刹车可停船。到达终点后可以重玩或前往下一条航线。
- **跳台**。青色箭头指向跳台出口。对准跳台飞越后面的礁石，普通落水获得 18 点能量，完成一次空翻后落水获得 32 点，并有更长加速时间。红色叉号标记的是礁石。
- **个人纪录**。同一浏览器保留各赛道的竞速最佳用时和分段时间。再次竞速时，穿门后可看到与个人最佳的时间差。无痕窗口、清理浏览器数据或移动游戏目录可能使纪录无法读取。

| 航线 | 长度 | 拱门 | 跳台 | 特点 |
| --- | ---: | ---: | ---: | --- |
| 落日峡湾 | 3.2 km | 16 | 4 | 宽水道，适合掌握冲刺和跟船 |
| 冰川海峡 | 4.1 km | 22 | 8 | 浮冰、雪山和更紧的连续弯 |
| 紫暮群岛 | 5.0 km | 29 | 11 | 窄水道和密集礁石，需要提前选线 |

## 声音

[试听一段实机录音](previews/sound.wav) · 48 kHz 双声道。首次点击或按键后激活声音。右上角的扬声器控制总开关，在设置中可分别调整配乐、事件音效、环境和引擎。拖动滑杆松开后能试听，设置保存在本机。

引擎随艇速、冲刺和离水状态变化。转向改变左右水花的强度，最近的对手经过时能听见方向和音高变化。三条赛道的配乐旋律不同，冲刺时加入额外的节奏，穿门时环境声短暂降低。暂停时持续声淡出，切到后台时音频挂起。

## 画质与性能

右上角的齿轮可以调画质，也可以在暂停时调整。打开「显示帧率」可以看到当前帧率和内部渲染尺寸。

- **自动**根据近期帧率调整内部尺寸。性能充足时，比赛中每帧更新水面倒影。
- **精细**提高内部采样分辨率，每帧刷新倒影。1080p、系统缩放 100% 时使用 2496 × 1404 的内部画面，再缩小显示。
- **流畅**限制内部画面尺寸，并降低倒影的刷新频率。

渲染器请求多重采样抗锯齿，实际采样数取决于设备。水面采用镜像相机、动态法线和视角相关的反射。地形分段载入，松树和岩石使用实例化绘制。驾驶模拟以每秒 120 步运行，在显示帧之间插值。驾驶手感采用街机式弯道辅助、惯性与抛体运动。

如果出现黑屏或帧率很低，请检查浏览器硬件加速，切换到「流畅」，并确保保留了整个项目目录。

### 本机基准测试

在 NVIDIA GeForce RTX 5060 Laptop GPU 上，以无头 Chrome、1920 × 1080 视口、关闭音频运行「落日峡湾」。测试自动转向、持续加油和冲刺，从起跑 0.3 秒后采样至冲线，约 59.4 秒。统计值来自浏览器动画帧回调间隔，未测显示器实际呈现时刻。

| 档位 | 内部渲染尺寸 | 平均 FPS | 第 99 百分位帧间隔 | 最长帧间隔 |
| --- | --- | ---: | ---: | ---: |
| 自动 | 1920 × 1080 | 164.5 | 7.2 ms | 67.5 ms |
| 精细 | 2496 × 1404 | 164.4 | 7.2 ms | 59.2 ms |

平均值不能反映每次短暂停顿，实际表现取决于显卡、屏幕刷新率、浏览器和电源模式。仅使用软件渲染时帧率会显著降低。

## 开发与验证

在项目目录内运行以下命令。只有测试需要额外工具，正常游玩用不到这些依赖。

| 命令 | 用途 |
| --- | --- |
| `node --test tests/race.test.js` | 检查路线可达性、跳台、冲刺、碰撞和结算 |
| `python tests/smoke.py` | 在本机 Chrome 中自动检查菜单、驾驶、暂停、触屏和设置保存 |
| `python tests/drive.py` | 在 1920 × 1080 的浏览器视口中跑完首条赛道，报告帧间隔及平均帧率，刷新验证纪录 |
| `python tests/drive.py --high` | 用精细画质重复测试 |

Python 测试使用 Playwright 和已安装的 Chrome，在临时浏览器配置中运行。为 `tests/smoke.py` 加上 `--preview` 可以重新截取预览图。

`race.js` 负责物理、航线与规则。`view.js` 管理镜头和渲染。`shaders.js`、`fjords.js`、`boats.js` 与 `effects.js` 构建场景、艇身和特效。`mix.js` 负责 Web Audio 混音和节拍调度，`audio.js` 定义配乐与声效。`main.js` 处理输入、界面和存档。

渲染依赖为 Three.js r152，许可见 [MIT License](./vendor/three-LICENSE.txt)。

[Three.js 许可证](vendor/three-LICENSE.txt)

</details>

<a name="children"></a>

## 子项目与独立入口

| 项目 | 用途 | README | 入口 |
| --- | --- | --- | --- |
| **Tide Rush · 验证与回归<br>`tests`** | 按文件名查找界面、交互或数据验证用例，结合所属工程的运行说明查看测试前提。 | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/tide-rush/tests) |

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

驾驶喷射艇穿过三条峡湾航线，与五名电脑选手竞速，或在自由航行中练习跳台空翻。

Race five computer-controlled boats across three courses, or practice jumps and rolls in free ride.

[![落日峡湾 · Solfjord](previews/race.jpg)](https://etherealnymph.github.io/web-games/tide-rush/)

## 开始游戏 · Play

保留整个目录，在支持 WebGL 2 的浏览器中打开 `index.html`。按 **W** 加速、**A / D** 转向、**空格** 冲刺。

Keep the folder intact and open `index.html` in a WebGL 2 browser. Hold **W** to accelerate, **A / D** to steer and **Space** to boost.

[页面源码 / Source](index.html) · [实机录音 / Audio](previews/sound.wav) · [主菜单 / Menu](previews/menu.jpg)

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
