<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-projects/PocketArcade/web/index.html"><img src="../mistport/keyart.webp" alt="远征系列 · 共用引擎" width="320"></a>
</p>

<h1 align="center">远征系列 · 共用引擎</h1>

<p align="center">
  <strong>雾港、雪山与空岛共用的运行模块，负责存档、暂停、音频和固定步长更新。</strong>
</p>

<p align="center">
  <a href="README_cn.md"><img src="../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_en.md"><img src="../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-projects/PocketArcade/web/index.html"><img src="../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games" alt="GitHub Stars"></a> <a href="https://etherealnymph.github.io/web-projects/PocketArcade/web/index.html"><img src="https://img.shields.io/badge/PocketArcade-3.0.0-147b86" alt="PocketArcade 3.0.0"></a> <a href="#license"><img src="https://img.shields.io/badge/License-Notes-805098" alt="License"></a>
</p>

[上级目录](../README_CN.md) · [下载](#packages) · [⭐ Star](#stars)

每款游戏由独立页面和游戏库共用同一套规则与绘制代码。网页入口使用 site.js，游戏库通过 Session 管理暂停、结算和存档。core.js 以每秒 60 步更新状态。切后台会暂停游戏，音频随之挂起。sound.js 管理三首原创配乐、场景过渡和音效。雾港的 3D 渲染复用 SimQuest 的本地 Three.js，WebGL 不可用时改用 Canvas 2D。

在四站工作区进入 web-projects/PocketArcade，运行以下命令同步和检查离线资源。打包后运行最后一条验证 APK 中的操作和音频。

~~~powershell
python -B tools/sync-frontiers.py
python -B tools/links.py --check
node tests/frontier-runs.cjs
node tests/frontier-runs.cjs --trials
python -B tests/expeditions.py
~~~

独立页面的版本、更新日期与 release.json 一起维护。只发游戏库安装包时不改变独立页面的版本。


**雾港行动 · Mistport** · [中文](../mistport/README_cn.md) · [EN](../mistport/README_en.md)
潜入三个港区，搜索密钥，守住信标。带着改装装备继续接高危合约，或在风暴前撤离。

**烬雪行 · Frostblade** · [中文](../frostblade/README_cn.md) · [EN](../frostblade/README_en.md)
选剑派闯五重山门。看准敌人出招的瞬间弹反，接回风斩穿过敌阵，再叠加心法迎战灯主。

**云海战旗 · Cloudbanner** · [中文](../cloudbanner/README_cn.md) · [EN](../cloudbanner/README_en.md)
从 14 张牌中挑选 8 张，率军争夺三路风井。拖动小队换路支援，突破敌堡。

<a name="packages"></a>

## 下载 · PocketArcade 3.0.0

[APK](https://github.com/Etherealnymph/web-projects/releases/download/packages-068cfcdd8d2e33b5/PocketArcade-3-0-0-aa3026de225e1c9d.apk) · [平板APK](https://github.com/Etherealnymph/web-projects/releases/download/packages-068cfcdd8d2e33b5/PocketArcadeTablet-3-0-0-b087f888e495d75c.apk) · [ZIP](https://github.com/Etherealnymph/web-projects/releases/download/packages-068cfcdd8d2e33b5/PocketArcade-3-0-0-046ddd320f07e6cf.zip) · [平板ZIP](https://github.com/Etherealnymph/web-projects/releases/download/packages-068cfcdd8d2e33b5/PocketArcadeTablet-3-0-0-01a0a9e41fca96c0.zip)

[下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html#pocketarcade)

<a name="stars"></a>

## ⭐ Star 趋势与认可

如果观澜对你有用，欢迎[⭐ 给 web-games 点 Star](https://github.com/Etherealnymph/web-games)。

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

本目录未声明统一许可。使用代码、插图和音频前，请分别核对授权。

[↑ 回到顶部](#top)
