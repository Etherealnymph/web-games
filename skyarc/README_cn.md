<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/skyarc/"><img src="assets/icon.svg" alt="远空航线 · SkyArc" width="106"></a>
</p>

<h1 align="center">远空航线 · SkyArc</h1>

<p align="center">
  <strong>从跑道起飞，飞过城市地标，再回看整条航迹。</strong>
</p>

<p align="center">
  <a href="README_cn.md"><img src="../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_en.md"><img src="../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/skyarc/"><img src="../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/skyarc/"><img src="https://img.shields.io/badge/%E5%8F%91%E5%B8%83%E7%89%88-v1.2.0-296bd7" alt="1.2.0"></a>
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/skyarc/"><img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[本仓目录](../README_CN.md) &nbsp;·&nbsp; [四站总览](https://github.com/Etherealnymph/web-projects/blob/main/README_CN.md) &nbsp;·&nbsp; [下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [工程文件](https://github.com/Etherealnymph/web-games/tree/main/skyarc) &nbsp;·&nbsp; [子项目](#children) · [⭐ Star](#stars)

</div>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/skyarc/"><img src="assets/manhattan.jpg" alt="纽约上空的巡航视角" width="860"></a><br>
  <sub>纽约上空的巡航视角</sub>
</p>

## 从这里开始

先选一条城市航线熟悉座舱与外部视角。完成一段航程后打开回放，找出自己开始转弯的位置。

[原项目说明](#reference)

<a name="children"></a>

## 子项目与独立入口

| 项目 | 用途 | README | 入口 |
| --- | --- | --- | --- |
| **SkyArc · 验证与回归<br>`tests`** | 按文件名查找界面、交互或数据验证用例，结合所属工程的运行说明查看测试前提。 | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/skyarc/tests) |
| **远空航线 · SkyArc · 机场与陆地数据** | 用机场记录与陆地轮廓对照飞行场景中的起降地点。 | [中文](assets/README_cn.md) · [EN](assets/README_en.md) | [打开](https://etherealnymph.github.io/web-games/skyarc/) |

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

[直接进入](index.html) · [城市突围](index.html#escape) · [敌机拦截](index.html#intercept) · [靶场投弹](index.html#strike) · [纽约巡航实机图](assets/manhattan.jpg) · [航迹回放](assets/playback.jpg) · [座舱视图](assets/cockpit.jpg) · [进近训练](assets/approach.jpg) · [版本记录](release.js)

选择一条环球航线，从跑道滑跑起飞，或直接进入城市上空。飞机外形、机库、飞行界面、城市轮廓和关卡均为本项目的独立设计。支持键鼠和触屏。保留完整目录，在启用 WebGL 的浏览器里打开 `index.html` 即可单机离线游玩。

![晚霞中的陆家嘴航线](assets/preview.jpg)

## 1.2.0 · 城市突围与地标巡航

- [城市突围](index.html#escape) 从纽约上空出发。按 M 看近地搜索扇区，红色表示已发现你，橙色表示正在扫描。W 加油门，Shift 加力，X 暂时解除追踪。离开视野 3 秒后，敌机会搜索你最后出现的区域。继续隐蔽 18 秒通关，开火或被再次发现会重置倒计时。
- [自由探索](index.html#manhattan) 按 M 打开航图，选择地标巡航目标，点「领航飞越地标」或按 P。飞越后自动回到手动，目的机场保留。地标布局和高度是按游戏场景设计的近似值。
- 按 V 进入驾驶舱。仪表增加油门、轮架、机体、机枪热量和状态灯。宽屏中控开关可直接操作。B 投弹后点击[实时画中画](assets/inset.jpg)或按 Z 放大，再点「返回飞机」。
- [搜索扇区](assets/search.jpg) · [纽约突围](assets/breakout.jpg) · [座舱视野](assets/cockpit.jpg)

## 第一次试飞

在「飞行手册」点一个预设，或从这里预填 [纽约巡航](index.html#manhattan)、[上海晚霞](index.html#sunset)、[跨洋速递](index.html#pacific) 或 [羽田着陆](index.html#haneda)。可以继续调整天气和机型。打开预设时保留上次的飞行存档。

1. 选择「上海浦东 → 上海虹桥」「海燕 21」「洲际速递」，点「跑道起飞」。滑跑时默认全油门，到离地速度会辅助抬头。
2. 按 G 收轮。按 V 进入座舱，查看空速、高度和姿态。按 P 让领航系统飞向目的地，操作油门或方向可接回手动控制。
3. 自动巡航时按 T 逐级加速。接近目的地时速度倍率自动降低。落地停稳后查看成绩，再去机库升级发动机、机体或抗侧风能力。
4. 如只想练最后一段，在「飞行任务」选择「进近训练」。从目的地跑道以南 4.75 公里开始，起落架已放下。观察中线偏差和下滑道提示，轻点方向键微调，接地后自动刹车。

| 任务 | 目标 |
| --- | --- |
| 自由探索 | 选择机场和天气，自由飞行，在游戏跑道上停稳 |
| 穿环挑战 | 按顺序穿过六个光环。自动示范不计分 |
| 洲际速递 | 把样本运到指定机场。允许自动驾驶 |
| 空域救援 | 锁定并解除五架失控无人机的威胁，保护自己的机体 |
| 进近训练 | 在目标机场着陆，按下沉速度、偏离中线和接地点评分。自动示范不计分 |
| 敌机拦截 | 迎击三波共六架敌机。保护本机并利用干扰弹躲避追踪 |
| 靶场投弹 | 观察预测落点，命中四次。支持重排靶标与跟弹镜头 |
| 城市突围 | 135 秒内摆脱三架追踪机，完成脱离与隐蔽两阶段 |

## 拦截与投弹

首页的「敌机拦截」和「靶场投弹」会设置空中起点。拦截默认选中银梭 39，投弹可用当前机型。再点主按钮即可进入。也可选其他机场、机型和天气。训练采用虚构目标与简化飞行规则。

- **[敌机拦截](index.html#intercept)**　按 P 让机头跟随敌机，再按住空格、J 或鼠标右键使用机枪。机枪过热会暂停射击，松开可加快冷却。对准目标并等锁定条充满，按 F 发射追踪弹。看见来袭警告按 X 释放干扰弹。E 切换目标，手动转向可接管。
- **[靶场投弹](index.html#strike)**　落点圆环取决于当前速度、高度、航向与地面高度。看到绿色「现在投弹」时按 B 释放，按 Z 可跟随炸弹到落地，再按一次返回飞机。训练需命中四个目标。飞过目标后按 E 可沿当前航向重排剩下的靶标。
- **自由探索**　起飞后按 E 可以开关敌机演练。按 C 展开落点瞄具，按 B 投弹。机枪、投弹与追踪弹是独立操纵。首批炸弹和追踪弹各六枚，用完分别需要 6 秒和 7 秒补充。

| 拦截机与目标 | 落点与投弹窗口 |
| --- | --- |
| ![拦截机与空中目标](assets/interception.jpg) | ![准星与目标重合](assets/range.jpg) |

[加力与机枪连射](assets/gun.jpg) · [手机投弹追踪视角](assets/follow.jpg) · [浦东机场上空](assets/takeoff.jpg)

## 操作

| 键位 | 用途 |
| --- | --- |
| ↑ / ↓，← / → | 压低机头 / 拉起，左 / 右滚转 |
| A / D，W / S | 偏航，增 / 减油门。Shift 加力 |
| G，R | 收放起落架，机翼改平 |
| V，鼠标拖动 | 轮换追尾、座舱、侧后和俯视视角，拖动画面环视 |
| M | 打开航图，拖动平移、滚轮或双指缩放。「全航线」居中显示计划航线和已飞航迹。按中文机场名或三字码搜索 |
| P，T | 切换自动驾驶，满足巡航条件时循环 1、4、16、64、256、1024 倍时间 |
| 空格 / J / 鼠标右键 | 按住机枪连射，松开停止 |
| B / K，C，Z | 投弹，开关瞄具，切换跟弹视角。靶场内也可按 P 跟弹 |
| E，P | 自由飞行开关拦截，拦截与救援时 E 切换目标、P 跟踪。靶场内 E 重排 |
| F / L，X | 发射已锁定的追踪弹，释放干扰弹 |
| H | 切换电脑按键提示 |
| Esc | 暂停，保存并返回机场，或重新起飞 |

触屏用左摇杆操纵俯仰和滚转。长按右侧按钮可转向、调油门、加力与连射。可以边压住转向键边按键盘。连续点击不会选中文字，切到其他窗口后会释放按键。相机按钮可下载不带仪表的实机画面。

设置中的「飞行操纵」可按设备自动显示、常驻或隐藏摇杆和转向键。三种布局都支持实体键盘。灵敏度有 55%、80%、100% 与 125% 四档。默认按 ↓ 或下拉摇杆抬头，也能改用 ↑。还可调整画质、动效、音量、字体、窗口宽度和主题。日志、最近一次未完成的飞行与机库进度保存在当前浏览器中。

## 航迹回放

飞行中按 M 打开航图，橙色虚线是计划航线，实线是已经飞过的轨迹。在暂停或结算时点「航迹回放」，可以播放整段记录，也可以点按高度剖面或拖动进度条，查看当时的位置、航向、高度和空速。回放显示模拟飞行时间。

「飞行日志」保留最近 30 次完成或中断的记录。长途飞行合并直线段的相邻采样，单次最多保存 360 个采样点，回放位置采用插值。回放不会改变任务进度。

## 场景范围和数据

- 149 座机场的参考点和标高取自 [OurAirports 公共数据](https://ourairports.com/data/)。数据已筛选和取整，低于海平面的跑道在游戏内按海平面处理。
- 海岸线使用 [Natural Earth](https://www.naturalearthdata.com/) 的公共领域矢量数据，取自其[矢量数据仓库](https://github.com/nvkelso/natural-earth-vector)，在本地压缩坐标后绘制。
- `flight.js` 计算球面距离、航向和简化飞行运动。`geography.js`、`terrain.js`、`scenery.js` 与 `metro.js` 在飞机附近生成地形、机场、停机坪和城市。建筑、河道、地标、山体、统一南北朝向的跑道与进近引导均为游戏化近似。游戏不提供真实导航、航空训练或实时天气服务。
- 菜单先绑定操作，再按需载入本地 Three.js 和海岸线。海岸线以差分坐标保存，按纬度定位。地形启用对数深度，并按观察距离控制水面、田野细节。可在浦东低空观察机库、货运区和沿线楼群，城市外还有村镇、风机和船只。
- 美术插画仅用于菜单，三维模型由代码生成。Three.js 已随包提供，见 [许可](assets/THREE-LICENSE.txt)。

## 验证

[试玩对照与新版测试](https://github.com/Etherealnymph/web-projects/blob/main/portal/docs/sections/games/scenery-test.md) 记录本轮变更和限制。运行 `python tests/avionics.py` 复测地标巡航、桌面和手机跟弹、城市突围。`instruments.js` 负责航图、仪表和辅助镜头，`city-detail.js` 负责建筑附属物和桥面车流。

[1.1 性能与操作实测](https://github.com/Etherealnymph/web-projects/blob/main/portal/docs/sections/games/field-test.md) 包括机场低空采样、连按、拦截与投弹。运行 `python tests/pilot.py` 可复测首页和操纵。`python tests/sorties.py` 从两个预设链接进入，核对打完三波拦截和四次投弹后的积分与日志。

[前版实测报告](https://github.com/Etherealnymph/web-projects/blob/main/portal/docs/sections/games/verification.md)记录了画质、分辨率、帧间隔和交互测试条件。在项目目录运行 `python tests/interaction.py` 可测纽约巡航中键盘和模拟触屏各 64 次视角切换。从页面收到输入事件到游戏第一次画完新视角的计时不包含显示器延迟。`python tests/cruise.py` 从旧金山出发，切换到 1024 倍自动巡航，记录到羽田进近点前的帧间隔和地形切换耗时。

在本目录运行 `node --test tests/*.test.cjs`，检查全球机场航向与距离、起飞与失速、自动巡航、四种机型进近接地和任务判定。安装 Python Playwright 和 Chromium 后运行 `python tests/browser.py`，可检查航图选点、机库切换、截图、存档恢复、手动接管、空中改降和 12 组航线与穿环任务。加上 `--all-airports` 会再用游戏内地形逐站检查 149 座机场的手动与自动进近。手动测试从预设的稳定下滑状态开始，保留初始操纵量。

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
