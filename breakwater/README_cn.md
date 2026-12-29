<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/breakwater/"><img src="assets/icon.svg" alt="潮汐战线 · Breakwater" width="106"></a>
</p>

<h1 align="center">潮汐战线 · Breakwater</h1>

<p align="center">
  <strong>从海岸推进到五处据点，带领小队完成一局突破。</strong>
</p>

<p align="center">
  <a href="README_cn.md"><img src="../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_en.md"><img src="../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/breakwater/"><img src="../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/breakwater/"><img src="https://img.shields.io/badge/%E5%8F%91%E5%B8%83%E7%89%88-v1.2.0-296bd7" alt="1.2.0"></a>
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/breakwater/"><img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-Web%20%2B%20Node.js-067998" alt="Web + Node.js"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[本仓目录](../README_CN.md) &nbsp;·&nbsp; [四站总览](https://github.com/Etherealnymph/web-projects/blob/main/README_CN.md) &nbsp;·&nbsp; [下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [工程文件](https://github.com/Etherealnymph/web-games/tree/main/breakwater) &nbsp;·&nbsp; [子项目](#children) · [⭐ Star](#stars)

</div>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/breakwater/"><img src="assets/preview.jpg" alt="潮汐战线 · Breakwater · 界面预览" width="860"></a><br>
  <sub>潮汐战线 · Breakwater · 界面预览</sub>
</p>

## 从这里开始

选择三段突破，按 N 集合队员，在战术地图上查看绿色队标。单机可直接打开，25 对 25 房间需要独立 Node.js 服务。

[原项目说明](#reference)

在工程目录中运行

```sh
npm ci
npm start
```

<a name="children"></a>

## 子项目与独立入口

| 项目 | 用途 | README | 入口 |
| --- | --- | --- | --- |
| **Breakwater · 验证与回归<br>`tests`** | 按文件名查找界面、交互或数据验证用例，结合所属工程的运行说明查看测试前提。 | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/breakwater/tests) |

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

[直接进入](index.html) · [三段突破](index.html#push) · [战术地图](assets/map.jpg) · [版本记录](release.js)

在 1944 年背景的虚构战区内争夺五个据点。这是独立设计的网页射击游戏，使用自制场景、载具、人物、规则和界面。插画用于部署页，实战画面由 WebGL 实时绘制。

![白崖海岸的步兵突击与齐射](assets/preview.jpg)

实机画面　[夜间抢滩](assets/beach.jpg) · [炮车齐射](assets/barrage.jpg) · [航母起飞](assets/carrier.jpg) · [试验飞碟](assets/saucer.jpg) · [步兵越肩视角](assets/shoulder.jpg)

## 1.2.0 · 集结与突破

选 [三段突破](index.html#push)，按 N 叫上四名附近队员。绿色方块标出你的队员，战术地图也会同步位置。按 C 蹲行，借路旁的沙袋压低身形。蓝方从 C 一路突破到 E，红方可以守到超时。占下一处目标获得 250 分，在平坦安全的空地按 T 调来一辆坦克，再用 2 切换主炮与同轴机枪。

[四人随行小队](assets/squad.jpg) · [三段突破实机](assets/push.jpg)

## 先玩一局

用支持 WebGL 的现代浏览器打开 `index.html`。单机不需要安装客户端或联网。游戏内设置可切换深浅色、跟随系统、画质、音量和减弱动效，战绩保存在当前浏览器中。

### 难度和恢复

[部署页的难度选择](assets/difficulty.jpg) 会记住上一次选择。第一次出战默认选中 **轻松**。单人战斗中按 Esc 或点暂停就能随时切换，保留当前战况。

| 难度 | 实际效果 |
| --- | --- |
| 训练 | 电脑攻击不扣你的生命或载具耐久，可以安心试用兵种和载具 |
| 轻松 | 敌军反应较慢，射击辅助更宽松。脱战 3 秒后，每秒恢复约 10.5% 的生命或耐久 |
| 标准 | 沿用原先的默认强度，联机双方固定用这一档 |
| 挑战 | 敌军开火更积极，受到的伤害更高 |

### 战术预设

也可在主界面「操作指南」选择预设，或从这里预填 [夜间抢滩](index.html#beach)、[航母起飞](index.html#carrier)、[炮车齐射](index.html#barrage)、[雪地飞碟](index.html#saucer)，再点「进入战场」。突破预设还会选定战局和蓝方，其余预设只调整单人地图、部署方式与昼夜。

- **抢滩**　选「白崖海岸」和「登陆艇抢滩」，在战场参数中切换夜间。按 W 接近海岸，登陆后获得 12 秒加速。按 M 选 C，呼叫 16 发火箭弹并冲向灯塔。
- **航母起飞**　选「珊瑚水道」和「螺旋桨战机」，离舰后拉高视角。按 F 可跳伞改为步战。
- **炮车齐射**　选「火箭炮车」。按 V 切换侧后视角，按 M 点选旗帜，按 Q 发射 16 发火箭。炮车的基础冷却为 23 秒。中途下车或阵亡会取消尚未离架的火箭。用车载机枪防御近处的敌军。
- **峡谷争夺**　选「雪杉谷地」和「中型坦克」。掩体、木箱与房屋可以被炸毁。也可以换成试验飞碟从空中支援队友。

三个战区的边长均约 2.4 公里。单机每方 12、25、50 或 100 席，包含本机玩家，其余由 AI 操控。首次步兵部署靠近交战区，后续可以在战术地图选友军旗点重生。该点失守后回到前线。步兵、坦克和火箭炮车进入旗帜周围 32 米可争夺控制权。

| 战局 | 取胜方式 |
| --- | --- |
| 据点争夺 | 多占旗点并击破敌军，消耗对方兵力 |
| 全境控制 | 可通过同时控制五面旗帜提前获胜 |
| 团队歼灭 | 依靠击破消耗敌方兵力，旗点用于部署 |
| 三段突破 | 15 分钟内蓝军依次占领 C、D、E，前两次突破各增援初始兵力的 28%，不超过初始量。红军守到超时或耗尽蓝军兵力即胜 |

## 操作

| 动作 | 键鼠 |
| --- | --- |
| 移动与转向 | WASD，Shift 冲刺，空格跳跃。鼠标或方向键调整视角 |
| 射击 | 左键或 Enter 开火，右键切换瞄准，R 换弹，G 投手雷 |
| 兵种能力 | E 使用尖兵突进、猎手侦测、军医急救或工兵爆破 |
| 指挥 | M 打开战术地图，选旗点集结队友，再选一次取消。Q 向该旗点齐射，未选定时按视线呼叫 |
| 视角 | V 或「视角」按钮切换步兵越肩和载具侧后视角，瞄准时回到射击视角 |
| 载具 | F 接管 18 米内的友军 AI 坦克或火箭炮车、离车或跳伞。战机自动前进，A/D 转弯，抬头爬升 |
| 小队 | N 呼叫至多四名可用的友军步兵跟随、再按归建。C 蹲行，下调视点和命中范围，减小射击散布。摇杆推到底可冲刺 |
| 支援 | 步行在开阔处按 T 或进入地图，消耗本局 250 战功换一辆坦克。拒绝时不扣战功，计分榜保留总分 |
| 装甲 | 2 在坦克主炮和同轴机枪之间切换，机枪过热后冷却至 15% 恢复。H 停车维修，移动、开火、挨打都会中断 |
| 菜单 | Esc 解除鼠标锁定或暂停。联机时房间仍会运行 |

触屏使用左摇杆、右侧动作键与画面拖动。可在小屏设备上横屏游玩。自动画质按实际帧率调整绘制分辨率。

## 局域网 25 对 25

前端静态页面仅支持单机。联机由一台主机运行此目录的 Node.js 服务，浏览器访问同一服务提供的游戏网页。需要 Node.js 20 或更新版本。首次安装依赖时需要 npm 能访问软件源。

```powershell
cd breakwater
npm ci
npm start
```

默认在 [本机 8194 端口](http://127.0.0.1:8194/) 提供服务。要在信任的局域网与其他设备一起玩，先用 Ctrl+C 停止本机进程，再在同一个项目目录运行以下命令。

```powershell
npm run lan
```

终端会列出各网卡对应的地址。主机玩家请从所用局域网地址进入，加入房间并在暂停菜单复制邀请链接。同一网络的队友打开链接后会预填房间号，仍需自行点击加入。`127.0.0.1` 开头的链接只适用于主机本身。

其他设备也可以在同一局域网打开主机地址，例如主机地址为 `192.168.1.20` 时访问 `http://192.168.1.20:8194/`。选择「联机房间」，输入相同房间号。首位玩家决定地图与战局，后加入者自动平衡阵营。房间号支持 1–16 位英文字母、数字和短横线，忽略大小写。

- 每方 25 席，加入时替换 AI，离开后交回 AI。最后一名玩家离开时清空房间。
- 服务端计算命中、建筑损坏、旗帜与结算，客户端平滑显示同步位置。网络延迟会影响体验。
- 这是信任网络内的临时房间服务，没有账户、持久战绩服务器或公网配对。未部署公网服务。用 Ctrl+C 停止后关闭该终端即可。

## 维护与验证

[试玩对照和新版测试](https://github.com/Etherealnymph/web-projects/blob/main/portal/docs/sections/games/scenery-test.md) · [1.1 难度与性能实测](https://github.com/Etherealnymph/web-projects/blob/main/portal/docs/sections/games/field-test.md) · [初版实测](https://github.com/Etherealnymph/web-projects/blob/main/portal/docs/sections/games/verification.md)

`battle.js` 负责战斗与地形碰撞，`wire.js` 定义同步数据，`server.cjs` 负责房间。近景步兵骨骼动作在 `platoon.js`，路边植被在 `verges.js`。模型、地形、粒子与镜头分别在 `models.js`、`landscape.js`、`effects.js` 与 `view.js`。本地 Three.js 许可见 [THREE-LICENSE.txt](assets/THREE-LICENSE.txt)。

在已安装依赖的项目目录运行 `npm test`。规则测试覆盖三张地图、200 个单位、载具、登陆和空降、破坏与重生。房间测试以 50 个 WebSocket 客户端验证席位、超员拒绝和离线补位。安装 Python Playwright 与 Chromium 后运行 `python tests/browser.py`，可用两个浏览器页面验证同一对局。连接测试不等同于 50 台真机的网络压测。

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
