# PocketArcade 远征系列

[雾港行动](../mistport/README_cn.md) · [烬雪行](../frostblade/README_cn.md) · [云海战旗](../cloudbanner/README_cn.md)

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
