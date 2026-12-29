<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/lunar-descent/"><img src="assets/mark.svg" alt="近月点 · Perilune" width="106"></a>
</p>

<h1 align="center">近月点 · Perilune</h1>

<p align="center">
  <strong>回到发动机故障前的那一秒，再试一次月球着陆。</strong>
</p>

<p align="center">
  <a href="README_cn.md"><img src="../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_en.md"><img src="../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/lunar-descent/"><img src="../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/lunar-descent/"><img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[本仓目录](../README_CN.md) &nbsp;·&nbsp; [四站总览](https://github.com/Etherealnymph/web-projects/blob/main/README_CN.md) &nbsp;·&nbsp; [下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [工程文件](https://github.com/Etherealnymph/web-games/tree/main/lunar-descent) &nbsp;·&nbsp; [子项目](#children) · [⭐ Star](#stars)

</div>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/lunar-descent/"><img src="media/preview.png" alt="静海基地进场画面" width="860"></a><br>
  <sub>静海基地进场画面</sub>
</p>

## 从这里开始

选择「04 危海救援」，让自动驾驶完成第一次降落。执行救援时观察橙色旧航迹，对比两次触地速度。

[36 秒救援短片](media/rescue.mp4) · [离线单文件](%E8%BF%91%E6%9C%88%E7%82%B9.html) · [原项目说明](#reference)

<a name="children"></a>

## 子项目与独立入口

| 项目 | 用途 | README | 入口 |
| --- | --- | --- | --- |
| **近月点 · 单文件版** | 离线重试危海救援，回放并对照两次落地轨迹。 | [中文](guides/portable/README_cn.md) · [EN](guides/portable/README_en.md) | [打开](https://etherealnymph.github.io/web-games/lunar-descent/%E8%BF%91%E6%9C%88%E7%82%B9.html) |
| **危海救援回放** | 在救援回放中对照高度、垂直速度和水平速度。 | [中文](tools/README_cn.md) · [EN](tools/README_en.md) | [打开](https://etherealnymph.github.io/web-games/lunar-descent/tools/reel.html) |
| **近月点 · 飞行仿真** | 将轨迹回放与着陆仿真的状态更新代码对照阅读。 | [中文](src/README_cn.md) · [EN](src/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/lunar-descent/src) |
| **Perilune · 验证与回归<br>`tests`** | 按文件名查找界面、交互或数据验证用例，结合所属工程的运行说明查看测试前提。 | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/lunar-descent/tests) |
| **近月点 · Perilune · 地球场景** | 查阅地球背景的渲染代码，在下降过程中观察地平线的变化。 | [中文](assets/README_cn.md) · [EN](assets/README_en.md) | [打开](https://etherealnymph.github.io/web-games/lunar-descent/) |

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

一台可以回到故障前、改变操纵并重新试飞的 3D 月球着陆模拟器。

[打开离线单文件](./近月点.html)　·　[观看 36 秒救援短片](./media/rescue.mp4)　·　[打开源码版](./index.html)

![静海基地进场画面](./media/preview.png)

## 先试一次危海救援

1. 用启用了 WebGL 图形加速的桌面浏览器打开 [近月点.html](./近月点.html)。只复制这一个文件也能运行。音效默认关闭。
2. 点左上角的「静海基地」，改选「04 危海救援」。保留自动驾驶并开始降落。点击下方的「1×」可加速，也可把时间轴直接拖到最右端。
3. 第 22 秒，主发动机停推 2 秒，侧推器卡滞 2.4 秒。观察第一次触地的数据。
4. 在硬着陆面板选择「执行救援」。橙色线框表示原来的飞行器。留意主机再次停推时，新航迹比原来高出多少。
5. 打开底部的曲线图标，对照两次飞行。点选曲线可跳转到相应时刻，改动控制会从那里重新推演。

### 任务 04 的可复验结果

在预设条件下保持自动驾驶，随后执行程序找到的方案。下表记录第一只着陆脚接触地面的瞬间。

| 指标 | 常规制导 | 救援制导 |
| --- | ---: | ---: |
| 接地时刻 | 25.08 s | 32.59 s |
| 垂直速率 | 2.47 m/s | 0.64 m/s |
| 水平速度 | 5.10 m/s | 0.10 m/s |
| 距离目标中心 | 6.729 m | 0.046 m |
| 剩余推进剂 | 38.6 kg | 22.8 kg |
| 结果 | 硬着陆 | 软着陆 |

程序从触地前 0.25 秒开始倒查，最远回到 12 秒前。每隔 0.25 秒，各自测试直接接管，以及 0.9、1.6、2.5、3.8 秒的抬升制导。每次都重新积分到任务结束。第 83 个候选方案在 T+20.83 秒切入抬升制导，持续 1.6 秒。两次飞行的故障时刻和持续时间相同。搜索返回采样范围内首条成功航迹，无法保证全局最优，也可能找不到可行方案。

另外三项任务各有 50 次固定种子的扰动测试。初始东、南方向位移分别变化 ±10 m，高度变化 ±5 m，两个水平速度分量分别变化 ±1.5 m/s，垂直速度变化 ±1 m/s。本轮 150 次均软着陆，最大落点偏差约 2.44 cm。该结果只覆盖这组采样条件。

## 飞行指南

前三个任务从开阔着陆区、有限燃料到定时侧推异常逐步增加难度。着陆要求机身中心位于目标半径内，垂直速率 ≤ 2 m/s，水平速度 ≤ 1.35 m/s，倾角 ≤ 9°。以过高速度或过大倾角触地判为硬着陆。满足姿态和速度要求但落在圈外，会单独判为偏离。

| 操作 | 按键或手势 |
| --- | --- |
| 开始、暂停、继续 | 空格 |
| 自动与手动驾驶切换 | F |
| 向北、西、南、东倾转 | W、A、S、D，方向与雷达一致 |
| 增减主推力 | ↑、↓ |
| 刹停并尝试悬停 | 按住 Z，消耗推进剂 |
| 注入 2.4 秒侧推故障 | X |
| 回退 5 秒并清除之后的操作 | R |
| 预演或回看 | 拖时间轴，或用 ←、→ 跳转 5 秒 |
| 切换跟随、俯视、地面机位 | C |
| 旋转、缩放、复位 | 跟随模式拖动，滚轮或双指缩放，双击复位 |
| 打开说明 | ? |

手机点「自动驾驶」切换到手动，按住屏幕上的按钮操纵。松开方向键会回正机身，惯性速度依然存在。白色刻度标出当前姿态下的悬停推力。离地较近时，速度和倾角的颜色反映能否满足触地条件。

雷达上方为北，箭头指示水平运动方向，圆心是落区，显示范围随距离改变。飞行曲线的实线是已到达过的时间段，虚线是从当前模式松开控制后的预测。拖动时间轴可跨过未播放的时段，这些时段按模拟结果记入记录。改变控制或按 R 会截断后续记录。刷新页面会清空记录。

CSV 按每秒 10 个样本导出已记录时段，并保留最后一个计算步。坐标轴依次为东、上、南，位置原点在目标中心地面。垂直速度为负代表下降。离地高度取质心下方的局部地面为基准，再减去直立时的支腿高度。倾斜触地时读数可能大于零。末行保留接触瞬间的速度、倾角与推力，画面随后表现关机和支腿落稳。

## 模型与边界

- 采用固定 1/120 秒步长，积分三个位置、三个速度分量与推进剂质量。俯仰和滚转由有限转速的姿态控制器近似，发动机有推力响应延迟。
- 场景参数取重力加速度 1.62 m/s²、干质量 2,840 kg、最大主推力 12,900 N、等效排气速度 2,960 m/s。侧推器同样消耗推进剂。自动与手动控制使用同一个动力学模型。
- 制导器根据当前高度估计剩余下降时间，计算满足水平位置与终端速度约束的三次曲线，每一步重算目标加速度。垂直速度包线兼顾刹车距离、横漂和前方地形。
- 四只着陆脚逐一与地形三角网格检测接触。岩石、灯标为视觉元素。地名用于区分虚拟任务，月面为固定种子生成的虚构地貌。触控设备默认降低网格密度，局部地形可能与桌面略有差别。
- 飞出水平 1,800 m、高度 1,400 m 或飞行时间达到 210 秒时终止试验。地球视大小、灯光、喷焰和音效做了艺术处理。未模拟完整六自由度刚体力矩、真实姿态喷气系统、传感器误差或碰撞形变。结果仅用于交互演示。

## 源码与验证

打开源码版无需构建和本地服务器。修改 [源码入口](./index.html)、[飞行核心](./src/flight.js)、[时间轴与救援](./src/tape.js)、[地形](./src/terrain.js)、[表面着色](./src/surface.js)、[着陆器](./src/lander.js)、[场景](./src/world.js)、[仪表](./src/instruments.js)、[交互](./src/app.js) 或 [界面样式](./src/style.css) 后，可在工程根目录执行以下命令。

```sh
node --test ./tests/flight.test.cjs
node ./tools/build.cjs
python ./tests/browser.py
```

前两条命令使用 Node.js 内置模块。浏览器测试需 Python、Playwright 和本机 Chrome。可通过环境变量 `BROWSER` 指定浏览器通道。脚本将临时产物放在工程内的 `.work` 目录。

[短片实时版](./tools/reel.html) 在浏览器中直接重演两次模拟，建议横屏观看。要重新渲染带配乐的 MP4，需额外准备 NumPy、SciPy 和带 H.264 编码器的 FFmpeg。可用 `FFMPEG` 环境变量指定程序位置。运行 `python ./tools/render.py --replace` 会重新采样 1,080 帧并覆盖工程内的演示视频。短片包含加速、回溯和特写镜头。

## 资源来源

- 地球影像取自 NASA Johnson Space Center 和 Apollo 17 宇航员拍摄的 [The Blue Marble，AS17-148-22727](https://science.nasa.gov/svs/the-blue-marble-from-apollo-17-101/)。[原始 JPEG](https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a030600/a030613/blue_marble_apollo_17_19721207_print.jpg) 嵌入 [earth.js](./assets/earth.js)，光照由着色器计算。
- Three.js 0.160.1 使用 [MIT 许可](./assets/THREE-LICENSE.txt)。Space Grotesk 拉丁可变字体使用 [SIL OFL 1.1](./assets/OFL.txt)。
- 着陆器模型、月面、标志与界面图标由工程代码绘制。[配乐与音效](./tools/score.py) 由程序合成。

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

[↑ 回到顶部](#top)
