<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/starbloom/"><img src="art/icon.svg" alt="Starbloom · 星海漫游" width="106"></a>
</p>

<h1 align="center">Starbloom · 星海漫游</h1>

<p align="center">
  <strong>骑上青龙穿过花海，到月宫听一个故事。</strong>
</p>

<p align="center">
  <a href="README_cn.md"><img src="../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_en.md"><img src="../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/starbloom/"><img src="../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/starbloom/"><img src="https://img.shields.io/badge/%E5%8F%91%E5%B8%83%E7%89%88-v2.2.1-296bd7" alt="2.2.1"></a>
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://github.com/Etherealnymph/web-projects/releases"><img src="https://img.shields.io/github/downloads/Etherealnymph/web-projects/total?color=13866f" alt="主站 Releases 总下载量"></a>
  <a href="https://etherealnymph.github.io/web-games/starbloom/"><img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-Web%20%2B%20Windows-067998" alt="Web + Windows"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[本仓目录](../README_CN.md) &nbsp;·&nbsp; [四站总览](https://github.com/Etherealnymph/web-projects/blob/main/README_CN.md) &nbsp;·&nbsp; [下载中心](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [工程文件](https://github.com/Etherealnymph/web-games/tree/main/starbloom) &nbsp;·&nbsp; [下载文件](#packages) &nbsp;·&nbsp; [子项目](#children) · [⭐ Star](#stars)

</div>

<a name="packages"></a>

## 下载

[ZIP](https://github.com/Etherealnymph/web-projects/releases/download/downloads-20261228/Starbloom-2.2.1.zip)

[ZIP SHA-256](https://etherealnymph.github.io/web-projects/tools/SHA256SUMS) · [APK / MSI SHA-256](https://etherealnymph.github.io/web-projects/portal/assets/downloads/SHA256SUMS)

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/starbloom/"><img src="preview.png" alt="星环与花海" width="860"></a><br>
  <sub>星环与花海</sub>
</p>

## 从这里开始

按 **M** 打开星图，**F** 骑乘或阅读故事，**V** 切换视角。按 **T** 打开地球全图，选落点、缩放街区，沿公路、铁路或水路出发。步行和驾驶都能直接进入沿途玩法。可在设置中把进度导出为 JSON 文件。

到伦敦眼或埃菲尔铁塔旁按 **5** 登高，在西湖畔按 **5** 乘船环游。驾驶列车时按 **N** 申请停站，在岔路按 **← / →** 选线，停车后按 **E** 下到站台。桌面发布版 2.2.1 尚未包含这些工作区改动。

[原项目说明](#reference)

<a name="children"></a>

## 子项目与独立入口

| 项目 | 用途 | README | 入口 |
| --- | --- | --- | --- |
| **Starbloom · 验证与回归<br>`tests`** | 按文件名查找界面、交互或数据验证用例，结合所属工程的运行说明查看测试前提。 | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/starbloom/tests) |
| **Starbloom · 工程工具<br>`tools`** | 根据脚本名称找到资源准备、构建与检查入口。运行前核对输入文件和输出目录。 | [中文](tools/README_cn.md) · [EN](tools/README_en.md) | [文件](https://github.com/Etherealnymph/web-games/tree/main/starbloom/tools) |

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

当前发布版为 2.2.1，更新日期为 2026-12-26。下文的连续地表是工作区中的改动，尚未发布到下载包。桌面和浏览器使用 JSON 文件互通进度。PocketArcade 安卓版从系统文档窗口选择存档位置，每份存档不超过 1 MB。

作者 [Etherealnymph](https://etherealnymph.github.io/web-projects/index.html)

[打开花园](index.html) · [部署后的网页](https://etherealnymph.github.io/web-games/starbloom/index.html) · [Windows 与离线网页 2.2.1](https://github.com/Etherealnymph/web-projects/releases/download/downloads-20261228/Starbloom-2.2.1.zip) · [PocketArcade](https://github.com/Etherealnymph/web-projects/blob/main/PocketArcade/README_cn.md)

在悬浮的花海中自由飞行。抬头看鲸群穿过行星环，或打开**星图**，骑上青龙、跟随凤凰，飞到月宫看玉兔捣药。

![星云花潮](preview.png)

## 第一趟旅行

1. 在画面下方打开**星图 → 坐骑**，选择青龙。点「靠近骑乘」或按 `F` 会自动飞到它身旁，首次骑乘时会跟随它飞行。也可在花海中直接点选鲸、飞鸟和鱼。
2. 点「第一人称」或按 `V`，从坐骑背上看星空。再次切换可看见骑手。拖动可环视，滚轮调整跟随距离。点「下骑」或按 `F` 回到自由飞行。
3. 按 `M` 打开**星图 → 全局地图**。点名称或下方的目的地即可瞬移。拖动「公转预览」，绿点显示八大行星未来的位置，松手后仍可看图。预览不会改变游戏时间。
4. 前往**广寒月宫**，靠近嫦娥、吴刚或玉兔读故事。在月宫点「环月」可远望月球，点「登月」返回。也可在**星图 → 神话**选择夸父逐日、后羿射日、女娲补天和月宫三篇。
5. 点右上角的**设置**，分别调整第一人称前进速度（0.25–8 倍）、动物与跟随速度（0–4 倍）、人物动作速度（0–4 倍）。动物与人物可以分别暂停。选择「还原三项速度」恢复初始值。

## 在地球上旅行

从 [index.html](index.html) 打开本地版。所有地表玩法都在同一个地球场景中运行。走进或开进附近的街区时，任务栏会显示可以做的事。离开街区即可继续旅行。只需保留 Starbloom 自带的文件，无需另行打开原游戏。

### 先选一个落点

- 在太空中按 **T** 或点 **地球图**。拖动平移，滚轮、双指、加减键或图上按钮缩放。点地图上的地标、公路或任意位置，再点 **在此降落**。也可以在星图中选 **地球全图**。
- 靠近地球时，拖动球面可以绕到另一面。轻点球面会锁定标记和经纬度，按 **L** 或点 **降落到选点**。未点选时沿当前星下点下降。在地面按 **L** 升空，可重新选址。离开地球后通过星图返回，会先回到上一次离开的经纬度。
- 试着分别搜索 **苏州市**、**哈尔滨市**、**拉萨市**，落地后看石拱桥、冰塔和经幡。想看不同的自然地形，选 **自然** 图层，可以直接点青藏高原、撒哈拉沙漠、亚马孙雨林或南海珊瑚礁，也可以自行选择任意位置。大洋落点会放下快艇。落到障碍物上会就近寻找安全位置。

| 点球面后锁定落点 | 从画卷云轨看汴河和街巷 |
| --- | --- |
| ![选中地球经纬度](art/landing.jpg) | ![清明上河图上空的云轨](art/cloudrail.jpg) |

| 苏州水巷 | 拉萨台地 |
| --- | --- |
| ![落在苏州市](art/suzhou.jpg) | ![落在拉萨市](art/lhasa.jpg) |

| 自然图层 | 北冰洋落点 |
| --- | --- |
| ![选取不同地貌的落点](art/nature.jpg) | ![乘快艇穿过浮冰](art/arctic.jpg) |

### 沿地面路线旅行

可以先在星落村落地，再按 **T** 搜索“成都市”，选 **公路导航**。顺着车道上的绿色箭头驶过路口，到市中心按 **F** 下车游览，或者继续沿街道开出城。全图和小地图都以北为上。小地图按地面高度和附近实物显示坡地、树木、岩石、珊瑚礁和浮冰。箭头代表朝向，路口提示会给出下一处转弯的距离。金色菱形表示当前任务目标，超出视野时会显示方向。

点地图左上角的 **公路**、**河流** 或 **铁路** 可以突出显示相应线路，再点一次可回到全部图层。右上角的图层菜单也能切换。公路图在全球视图中显示黄色主干道。点在公路旁会自动选中路面，长桥中段也能降落。选 **景点** 可以找到实际坐标上的地标、待取景的机位和已收录的印记。试着从星落村导航去清水河的“主楼广场”，到校门后会根据已经载入的道路、建筑和水面继续规划，虚线换成可行驶的实线。院内或湖畔的最后一段路可能只容步行，导航会尽量停在附近并显示剩余距离。

| 全球公路图 | 从金门大桥南引桥开向北引桥 |
| --- | --- |
| ![地球全图和公路图层](art/world.jpg) | ![手动驾驶并跟随小地图过桥](art/crossing.jpg) |

| 操作 | 玩法 |
| --- | --- |
| 全图 | 按 **T** 或点小地图。按住拖动，滚轮、双指、加减键或图上按钮缩放。点 **全球** 查看整张地球图，点定位图标回到身边。方向键平移，回车选取地图中心。搜索可用城市、景点、机场码或游戏名。 |
| 步行 | 地球和其他可落地星球上都能用 **WASD** 或方向键移动。默认每秒 5.6 米，按住 **Shift** 快跑可达每秒 13 米，设置中可调步速。路人会沿街行走和避让。 |
| 驾车 | **F** 上下车。**W / S** 前进、减速及倒车，**A / D** 转向，**Shift** 加速，空格刹车。弯道和路口加宽，汽车遇到障碍或过陡的坡会停下。 |
| 定速 | 按 **Z** 或点 **定速** 保持当前前进速度，静止时默认 50 km/h。方向仍由你控制。**S**、空格、再次按 **Z** 或碰到障碍都会解除定速。 |
| 固定翼飞机 | 在机场按 **X** 进入跑道，按住 **W** 滑跑起飞。**A / D** 转向，**E / Q** 升降。按 **T** 选另一座机场可自动进近，按 **X** 可返航。落地减速停稳后按 **X** 下机。也可以在两座机场间选 **跑道起飞**，自动完成全程。 |
| 直升机 | 机场外按 **X** 登机。**W / S** 前后，**A / D** 转向，**E / Q** 升降，空格悬停，**X** 就近垂直降落。用 **T** 选任意地点，可乘直升机前往。屋顶、高架和树冠挡住落点时会寻找附近空地，短途可步行接驳。 |
| 列车 | 在车站按 **5** 搭电梯。在站台按 **E** 上车，**W / S** 推拉手柄，**A** 切换自动行车，**N** 预约下一站，**L** 选停站。开门后按 **E** 下到轨道旁的站台。 |
| 自动驾驶 | 汽车和快艇选好路线后按 **R** 开启或接管，飞机选定目的地后自动飞行。自动巡航时按 **G** 在 1、4、16、64、256、1,024 和 4,096 倍之间切换，弯道和进站段会减速。方向键可随时接管。按 **V** 切换视角，拖动环视，按 **C** 回正。触屏用摇杆和画面按钮。 |
| 航行 | 快艇用 **W / S** 进退、**A / D** 转向，近岸按 **E** 上下船。三条逐潮赛道另有码头，按 **E** 登艇后沿水道巡航，回到起点可下船。 |
| 观光与挑战 | 校园轨道旁按 **E** 乘坐或就近下车。群岛、战场、穿环航线及实验区按 **Y** 开始或退出计时。驾车经过光柱，或依次穿过高亮圆环。多条路线共用一个区域时从最近的起点开始。 |
| 实地操作 | **I** 执行任务栏第一项操作，**1–6** 对应其余操作，也可直接点按钮。**Esc** 退出接管视角，标题旁的减号可收起任务。 |
| 星晶与攻城 | 步行按 **J** 守护地点，点击星晶或瞄准按空格。击退 6 枚星晶可获得印记。山河城市按 **K** 全军推进，**Q** 支援，**G** 俯瞰，步行靠近城门按 **E** 登梯。 |
| 建设 | 星落村和其他可登陆星球按 **B**，拖动视角选择空地，绿色时按 **F** 放置。菜单可撤销最后一件。每颗星最多 100 件。地球以外的河道和石路每格 6 米，木桥可自动跨河。 |

**设置 → 导出进度** 下载 JSON，之后用 **导入进度** 恢复。保存内容包括所在星球、经纬度、载具、公路、水路、飞行及换乘路线、列车与观光轨道位置、计时进度、任务纪录、地标印记、建设、实验步骤和攻城成果。旧版坐标会按原地点换算。水上环游会保留下一处航标，乘坐伦敦眼或升降梯时保存会记住登乘点。独立游戏的存档不与 Starbloom 互通。未结束的战斗、驾驶接管、设备动画和对话不保留，读档后可重新操作。

地球按经度显示地方时。游玩 1 秒经过 1 分钟，约 24 分钟完成一昼夜。打开地球图时暂停。夜间自动打开前照灯，跑道边灯和路旁反光标识帮助辨认方向。导出进度会保存时钟。

| 苏州夜行 | 纽约肯尼迪机场夜间待飞 |
| --- | --- |
| ![夜间行车、定速按钮和前照灯](art/night-drive.jpg) | ![JFK 跑道边灯、中心线和航站楼](art/runway.jpg) |

### 选路、换乘与航行

地图上点一个目的地，会列出从当前位置可以使用的交通方式。点路线条上的 **公路、铁路、水路、航空** 可比较里程和走向，点底部按钮出发。箭头指示行进方向，紫色虚线表示航段，金色菱形表示换乘点。路线里程包含前往车站或码头的接驳段。中途再打开全图，能看到余下各段和换乘地点。地图放大后，铁轨和水面旁会显示线路名和河名。车站或码头离选点有一段距离时，地图会标出剩余距离。

- **五条徒步路线**　到八达岭长城、桌山、里约山顶雕像、钻石头山或好莱坞山后，按 **5** 开始步行。沿光圈前进，转弯时会自动对准下一处标记。按 **I** 重新对准，按 **5** 结束。抵达终点可收入徒步印记，原来的三个摄影机位仍可单独完成。
- **六条水上环线**　在地球图搜索“颐和园”“西湖”“维港天际线”“悉尼歌剧院”“荷兰风车”或“环礁水屋”，落地后按 **5** 前往码头。车会停到岸边，再沿栈桥步行登船，回到出发点按 **E** 下船。昆明湖和西湖使用画舫，昆明湖航线穿过十七孔桥中孔。环礁航线穿过南侧进岛桥，也可以沿西岸栈道走到水屋。可以接管驾驶，再按 **R** 续航。
- **从锦江出发**　在轨道上按 **T**，搜索“星落村渡口”，点 **降落并登艇**。按 **E** 可上栈桥，再按一次回到船上。
- **沿河进城**　登艇后搜索“成都码头”，选 **航道导航**。按 **R** 沿蓝色航线行驶，或按 **W / S** 调速、**A / D** 掌舵。看小地图下方的左舵、右舵提示，从桥下通过。部分城内窄桥会自动抬升。
- **从海上驶入内河**　在全图点长江口以东的海面，落到水面后再搜“外滩”“苏州水巷”或“南京港”，选 **航道导航**。放大看蓝色箭头和河名，沿途可从船上看铁路桥。在宽江面或外海可直接点选水面作为目的地。接管转向后再按 **R**，会从当前船位重新规划到原选点。
- **开车去码头**　在陆地搜索“星落村渡口”或“武汉港”，选 **驾车到码头**。18 座码头通往岸边停车区，放大地图可见 **P** 和栈桥。车停稳后按 **F** 沿栈桥步行，走到水边按 **E** 登艇。转向可随时接管。
- **水陆换乘**　在车里选水路目的地，附近有公路通往同一水系的码头时，选 **驾车转快艇**，按 **R** 自动开到停车区，沿栈桥步行，换艇后继续原航程。试试从星落村按 **F** 上车，选“成都码头”。在陆地步行时也可选 **飞往码头换艇**，到水面后会继续走水路。两地没有连通航道时，可另选航空。独立湖泊、校园水景和逐潮比赛航道各自保留原来的通行范围。
- **开车转火车**　在星落村按 **T** 搜索“上海虹桥站”，选 **驾车转列车**，按 **R** 自动前往附近车站。到站自动上车，沿途可以接管驾驶。公路弯道提前减速，狭窄路口允许倒车调整方向。

| 开车到星落村渡口 | 前往上海虹桥站的换乘线路 |
| --- | --- |
| ![停车区、栈桥和登船点](art/quay-map.jpg) | ![公路接驳、铁路和沿线换乘点](art/rail-transfer.jpg) |

| 从星落村栈桥上岸 | 沿锦江驶向铁路桥 |
| --- | --- |
| ![锦江星落村渡口](art/jetty.jpg) | ![锦江水面、航向和转舵距离](art/jinjiang.jpg) |

| 驾车转快艇，到成都码头 | 从长江口沿水路开到外滩 |
| --- | --- |
| ![星落村公路、停车和换艇路线](art/boat-transfer.jpg) | ![外海至黄浦江的行驶方向和转弯点](art/estuary.jpg) |

在设置里可调整声音开关和音量。河边、城内和郊野的环境声随位置渐变。步行、汽车、飞机和快艇使用本地项目的音效代码，列车复用云岫列车的行驶、车门和鸣笛声。路边能听到经过的列车。浏览器首次播放需要一次按键或点击。

### 驾驶云岫列车

点 **铁路** 查看金色双轨线和站点。20 条原线路和 23 条联络线连接 258 座车站。试试从“上海虹桥站”去“黄山北站”。点 **乘列车** 后跟随地图路线出发，或者到站按 **I** 接管驾驶。

- **候车与换乘**　从站前步行上楼，或按 **5** 乘电梯。在有经停班车的站台，车门打开后走近车门，按 **E** 或 **2** 乘到下一站。下车仍在站台上，可换车、下楼或沿出站路驾车。
- **指定停站**　自动行车默认通过中间站，终点和需要折返的车站会停车。在驾驶视角按 **N** 预约或取消下一站，也可按 **L** 点选后续车站。手动驾驶可自行制动停车。客室视角保留 **N** 换座和 **Shift + N** 换侧，可用 **L** 选停站。站序表会更新各站的距离，按 **/** 打开驾驶指南。
- **选择岔路**　停车时或到达分岔站前约 5 公里内，用 **← / →** 或驾驶台的方向按钮选择线路。方向按当前列车的行进方向排列。

在站前按 **1** 切换可用线路或方向，按 **3 / 4** 选车型，按 **2** 上车观景。上车后沿用本地[云岫列车](../railvista/)的手柄、驾驶台、车型、轮组、站台、接触网和沿线景物。轨道、平行公路、车流和建筑在同一个地球场景内，行驶里程按游戏线路的地理轨迹累计。沿线保留了原项目的村落、长城、灯塔、粮仓、驼队等风景。各码头旁可见原版木船或帆船。可在“南京南站”和“镇江南站”之间的沿线公路看列车，再到站换乘。纹理来源见[原版纹理署名](vendor/RAIL-TEXTURES.md)。

| 列车操作 | 按键 |
| --- | --- |
| 牵引和制动 | **W / S** 逐档推拉手柄，**X** 回中惰行，**V** 常用制动，**B** 紧急制动或解除，空格鸣笛。也能拖动驾驶台右侧的手柄。 |
| 自动与定速 | **A** 自动行车或接管。行车时 **E** 定速，乘客视角可用 **Shift + E**。**O** 操作车门，开门后 **E** 下车。 |
| 驾驶视角 | **1–0、Q、U** 切换 12 个原版机位，**C** 驾驶室和外景，**D** 导演，**F4** 到站台散步。 |
| 行程与设备 | **R** 或 **T** 打开地球图，**L** 查看站序，**Shift + L** 升空。**F2** 行车仪，**F3** 蒸汽司炉，**J** 设备，**G** 时间倍率（0.5 到 1,024 倍），**P** 暂停，**Shift + T** 天气。 |

| 地球铁路网 | 公路上的列车视角 |
| --- | --- |
| ![连接各地的铁路和主要车站](art/rail-network.jpg) | ![驾车沿铁路前往镇江南站，列车从旁边驶过](art/rail-road.jpg) |

| 驾驶室看前方站台 | 外景看同一条铁路和公路 |
| --- | --- |
| ![云岫列车原版驾驶室、站台和操作手柄](art/rail-cab.jpg) | ![列车外景中的汽车、公路和城市](art/rail-corridor.jpg) |

| 上海虹桥站前广场 | 和谐号 CRH2A 驶往上海松江 |
| --- | --- |
| ![步行可到达的高架站台和旅客](art/concourse.jpg) | ![沪苏湖高铁的原版列车和沿线景物](art/railvista.jpg) |

### 从发射场到轨道

按 **T** 选 **航天**，开车或降落到发射场，下车后按 **U** 或点 **发射火箭**。可以观看撤臂、点火与爬升，带助推器的型号还有分离过程。按 **Esc** 回到发射场，按 **U** 跳过发射过程。进入伴飞视角后，拖动环视，滚轮或加减按钮缩放，左右方括号或箭头按钮切换目标。按 **U** 回到自由飞行。在地球上空也能直接按 **U** 观测。

| 地图搜索 | 火箭 | 观察目标 |
| --- | --- | --- |
| 文昌航天发射场 | [长征五号 B](https://www.cmse.gov.cn/fxrw/czwhbyzhj/zhxw/202005/t20200503_46338.html) | [天宫三舱组合体](https://www.cmse.gov.cn/fxrw/mengtian/mtjj/202211/t20221106_51285.html) |
| 酒泉卫星发射中心 | [长征二号 F](https://www.cmse.gov.cn/art/2015/9/11/art_948_20851.html) | 神舟与天宫 |
| 西昌卫星发射中心 | [长征三号乙](https://www.cnsa.gov.cn/n6758824/n6759008/n6759011/c6794048/content.html) | 北斗导航卫星 |
| 肯尼迪航天中心 39A | [猎鹰九号与载人龙飞船](https://www.nasa.gov/blogs/spacestation/2025/08/01/all-aboard-astronauts-climb-into-dragon-for-nasa-crewed-mission-2/) | [国际空间站与桁架](https://www.nasa.gov/international-space-station/integrated-truss-structure/) |
| 肯尼迪航天中心 39B | [太空发射系统](https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-the-space-launch-system/) 与[移动发射塔](https://www.nasa.gov/humans-in-space/exploration-ground-systems/mobile-launcher/) | 月球上空 |
| 圭亚那航天中心 | [织女星](https://www.esa.int/ESA_Multimedia/Images/2015/06/Sentinel-2_on_Vega) | [哨兵二号](https://www.esa.int/articles/about-us/directorates/operations/sentinel-2-operations) |

还可观察[哈勃空间望远镜的双翼结构](https://science.nasa.gov/mission/hubble/observatory/design/electrical-power/)。模型按公开外形资料在游戏中搭建。发射场布局、升空用时和在轨物体相对地球的大小按游览需要调整。发射结束后镜头切到目的地，轨道仅作演示。

| 文昌发射场 | 近地轨道 |
| --- | --- |
| ![长征五号 B 点火升空](art/wenchang.jpg) | ![天宫空间站伴飞视角](art/tiangong.jpg) |

### 走进场景后可以做什么

| 全图搜索示例 | 现场玩法 |
| --- | --- |
| 地标取景 | 在 42 个景点的 126 个机位附近按 **I** 收录风景。**1** 选择机位，**2** 驾车前往，**3** 空中环视，**4** 转向地标。按 **P** 保存截图。支持市区接驳的机场可按 **6** 出发。 |
| 伦敦眼、大本钟、埃菲尔铁塔、哈利法塔 | 从伦敦眼驾车经过威斯敏斯特桥前往大本钟。在伦敦眼、埃菲尔铁塔和哈利法塔旁按 **5** 导航到入口，到达后再按 **5** 登舱或登塔。**A / D** 环视，**I** 暂停，**1** 换视角，**2** 调速，**Esc** 返回登乘点。 |
| 吉隆坡双子塔 | 按 **5** 到入口，再按 **5** 升到空中连廊。**W / S** 步行，**A / D** 环视，**3** 沿连廊自动行走，**4** 返回西塔下楼。 |
| 悉尼歌剧院、金门大桥 | 歌剧院前可走上台阶、按 **5** 乘船，或按 **6** 开过悉尼海港大桥。在金门大桥可驾车穿过主跨，也能从桥下开船。 |
| 雾港行动 | 从任一港区南门按 **I** 开始。按 **E** 搜箱和呼叫撤离，空格翻滚，**Q** 脉冲，**F** 治疗，**R** 换弹，**J** 辅助开火。**M** 俯瞰并点地标记。取得两把密钥后守住信标 10 秒，选择返航或带着改装沿联络道进入下一港区。 |
| 紫禁城、唐长安、富士山、台湾海峡 | 收集地标材料，用工坊放置建筑、回收和预览。按 **B** 快速建造。沿富士山鸟居步道登顶可领取材料。 |
| 电子科大、华中科技大学、浙江大学、珠海一中 | 六个校园有观光轨道、130 处地标和 36 处课堂。选择「去上课」跟随路线，抵达后作答。 |
| 澄江双城、千里江山图、富春山居图、洛神赋图、清明上河图 | 登云台俯瞰双城。在画卷里乘船、集句和进屋，按 **E** 乘云轨，车上可预约下站或选站。四条环线共有 33 站、8 个渡口和 10 处可进建筑。 |
| 落日峡湾、冰川海峡、紫暮群岛 | 在码头按 **I** 与五艘快艇竞速，过门、跃坡、蓄能和冲刺。 |
| 上海虹桥站、JFK、旧金山机场 | 在铁路站前选线路驾驶列车。在机场切换机型、飞行科目、航线和天气。远空飞行中 **W / S** 俯仰，**A / D** 滚转，**E / Q** 油门，**G** 起落架，**R** 自动驾驶。 |
| 逐风群岛、霓虹疾驰、星际机库、近月点 | 逐风三线共 49 环，穿过圆心可连击蓄能。另有三圈换道赛、Riftwing 太空战与升级、月面着陆训练。着陆时按 **6** 可回退 5 秒，失利后按 **3** 搜索接管方案，橙线显示上一次的轨迹。按 **4** 回放。 |
| 西安市、翡翠群岛、白崖海岸 | 四路攻城、海岛编队争夺或潮汐战线据点攻防。车辆和队伍都在地表活动。 |
| 信号之旅、芯片漫游、场海、生态穹顶 | 调整信号判决、修复电路板、驾车到各信标采样、观察食物网随时间变化。 |
| 芯片漫游 · 片内检修 | 按 **3** 操作探针，**4** 在主板和 U1 之间切换。在存储任务中可以直接点选单元。再按 **3** 巡线，**I** 换走线，**1** 换层，**2** 跟随，**W / S** 手动沿线移动。按 **5** 查看热成像或金属分层，靠近断点时可直接修复。**6** 或 **Esc** 回到原地。 |
| 晶圆工坊 | 从南门步行进入，合闸、穿戴、风淋、调参、加工、探针测试和数据判读。可在四条器件流程间切换，选择单步操作或全程旁观。 |

| 城门攻防 | 现场操作分析电脑 |
| --- | --- |
| ![苏州城门战斗](art/siege.jpg) | ![晶圆的输出特性曲线](art/cleanroom.jpg) |

| 从公路驶入芯片漫游 | 跟着探针检查 U1 的时钟走线 |
| --- | --- |
| ![地球街区里的电路板](art/board.jpg) | ![片内沿线跟随镜头](art/probe.jpg) |

### 地图尺度和内容

地球图上有 1,733 个位置，包括 763 个街区、222 座铁路中间站、15 处自然地貌和 733 个水路选点。水路图层还显示 3 条逐潮赛道。建筑、街道与碰撞随玩家移动分区载入，关闭任务或换乘不会打开独立游戏。

地球投影以 6,371,008.8 米为平均半径，纬度每度约 111.2 公里。全球距离按经纬度计算，线路里程按沿途经过的点累加。近距离行走和碰撞使用各地模型的米制坐标，东西向比例会受纬度影响。实际车站、城市和地标按地理锚点布置，城际公路、铁路曲线、桥隧、引河、虚构挑战和换乘位置经过游戏化处理。里程用于游戏内行程估计。

以下是制作地表时使用的本地源码和模型。游戏中所有地区都共用 Starbloom 的画面、角色和存档。各项目的地图和核心规则已经适配为现场活动，独立项目的菜单、关卡编辑器和独立存档保留在各自的项目中。

- [烽火山河](../emberfall/) 提供 493 个城镇、40 套地区风格和攻城规则。道路穿过城门与街心，部分城镇有本地景观。苏州的拱桥、拉萨的台地、哈尔滨的冰塔都能直接走到。
- [迷你世界](../mini-world/) 提供 10 个子世界、建造素材和逐风群岛的三条航线。其中清水河和珠海一中并入校园导览。六座校园使用本地平面或网格和原有观光轨迹。地表共设 17 条计时路线。
- [澜港与画卷](../../web-assets/virworld/) 提供双城和四幅画卷的模型、地形、云轨、站点和房屋。[逐潮](../tide-rush/) 提供三条水道、竞赛物理和快艇。
- [云岫列车](../railvista/) 的 20 条线路连接 36 座起终点站和 222 座中间站，可选 40 款列车、12 个视角。[远空航线](../skyarc/) 提供 149 座机场的跑道、塔台、停机坪、机型和飞行任务。城市地标独立布置在城区，包括埃菲尔铁塔、吉萨金字塔、罗马斗兽场和长城烽火台。
- [群岛前线](../island-command/) 和 [潮汐战线](../breakwater/) 提供岛屿、战场、部队和据点规则。[近月点](../lunar-descent/) 提供地形、着陆器、飞行动力学与故障救援。[Riftwing](../riftwing/) 提供小行星带和太空战斗。[霓虹疾驰](../neon-rush-3d/) 的赛道设在东京湾。 [雾港行动](../mistport/) 提供三个港区、货柜、角色、寻路、战斗、试炼和改装系统。
- [信号之旅](../signal-journey/)、[芯片漫游](../simquest/)、[场海](../../web-education/field-drift/)、[生态穹顶](../../web-education/ecosystem-simulator/) 和 [晶圆工坊](../../web-education/hemt/) 提供实验数据、模型和仿真逻辑。晶圆工坊的四条器件流程合计有 141 步机台操作。

### 地理数据和署名

城市、车站和地标使用 [Wikidata 地理坐标](https://www.wikidata.org/wiki/Property:P625)（[CC0](https://www.wikidata.org/wiki/Wikidata:Licensing)）和本地项目坐标。城际干线按照 [Natural Earth 1:10m Roads](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/roads/) 的道路走向简化，用游戏接驳线连到本地街区，海岛和部分跨洲行程保留虚构跨海桥。河流使用 [Natural Earth 1:10m Rivers + Lake Centerlines](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/) 的[公共领域数据](https://www.naturalearthdata.com/about/terms-of-use/)。内河、运河和水巷按城区调整，21 段水路采用开放地图的中心线，14 个滨水区域保留沿河道路和 20,012 座建筑的轮廓。18 处栈桥连接水陆，其中 8 处在宽江面另设进港航线。游戏地图不能用于现实导航。

街区和景点地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。景点和沿江街区来自 [OpenFreeMap](https://openfreemap.org/) 的 [OpenMapTiles](https://openmaptiles.org/) 图层。离线数据包 `mini-data.js`、`surroundings-data.js`、`rivers-data.js` 和 `riverbanks-data.js` 对建筑轮廓、道路、水域和绿地做了裁切、简化、量化与压缩。场景另设可通行的进出车道和步道。高程使用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)。

维港两岸的高楼基座以[环球贸易广场](https://www.wikidata.org/wiki/Q317034)和[国际金融中心](https://www.wikidata.org/wiki/Q15246)的坐标及楼宇轮廓定位，楼身使用本地 SkyArc 香港模型。赞河沿岸参考[桑斯安斯风车村](https://www.dezaanseschans.nl/molens)、[锯木风车](https://www.wikidata.org/wiki/Q2020965)、[颜料风车](https://www.wikidata.org/wiki/Q1848078)与[榨油风车](https://www.dezaanseschans.nl/molens/de-zoeker)。水屋、徒步路线、登乘设施和游船环线是游戏内游览设计。

吉隆坡的双层连廊、八角形楼层和迪拜的三翼塔身分别参照[双子塔的设计](https://www.petronastwintowers.com.my/the-towers/design-structure/)和[哈利法塔的设计](https://www.burjkhalifa.ae/the-tower/architecture-design/)。

在[吉萨高原](https://egymonuments.gov.eg/archaeological-sites/giza-plateau/)可以从胡夫金字塔驾车到全景机位，再沿旁路前往[狮身人面像](https://egymonuments.gov.eg/monuments/the-great-sphinx/)。[哈夫拉](https://www.wikidata.org/wiki/Q208358)、[孟卡拉](https://www.wikidata.org/wiki/Q238623)和[狮身人面像的坐标](https://commons.wikimedia.org/wiki/Category:Great_Sphinx_of_Giza)用于定位同一片街区的不同景点。还可以穿过[勃兰登堡门](https://www.visitberlin.de/en/brandenburg-gate)的五个门洞、沿[帕特农神庙](https://www.ysma.gr/wp-content/uploads/2018/07/ParthenonSculpture_ENG.pdf)的柱廊散步、进入[蓝色清真寺](https://goturkiye.com/istanbul/blue-mosque)的庭院，或从不同侧面观察[圣瓦西里大教堂](https://en.shm.ru/museum/hvb/)的穹顶。模型采用游戏化复原。

部分地标的形制与尺度参考[金门大桥](https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/)、[悉尼歌剧院](https://www.sydneyoperahouse.com/sites/default/files/collaborodam_assets/utzon-design-principles.pdf)、[悉尼海港大桥](https://www.transport.nsw.gov.au/system/files/media/documents/2023/harbour-bridge-history.pdf)、[埃菲尔铁塔](https://www.toureiffel.paris/fr/le-monument/chiffres-cle)、[伦敦眼](https://www.londoneye.com/about-us/history/)、[伊丽莎白塔](https://www.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures/)、[威斯敏斯特桥](https://historicengland.org.uk/listing/the-list/list-entry/1066172?section=official-listing)、[佛香阁](https://gygl.beijing.gov.cn/whgy/whgy_wsgc/201912/t20191206_885777.html)、[十七孔桥](https://gygl.beijing.gov.cn/mlgy/mlgy_gyjg01/201912/t20191211_1048145.html)和[雷峰塔](https://ywhz.hangzhou.com.cn/yjls/content/content_6218549.htm)的介绍。

校园地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。本地 [校园派生数据](campus-data.js) 的建筑轮廓、道路、水域和压缩坐标按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。轨道与场景来自各校园项目。华科模型与轨道 © 2026 [WangXizhe-dev](https://github.com/WangXizhe-dev/HUST-Campus-Coaster)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本版将屋顶网格转换为分区体块，缩放和重采样了观光路线，调整材质和光照。详见[原作说明](../../web-assets/hust-coaster/NOTICE.md)。

海岸和机场分别使用随项目附带的 [Natural Earth](https://www.naturalearthdata.com/) 与 [OurAirports](https://ourairports.com/data/) 公共领域数据，已简化和取整。Elevation data from Mapzen, including USGS 3DEP (formerly NED), GMTED2010 and SRTM, and NOAA ETOPO1. 详见 [Tilezen 数据来源](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

## 探索同一片星空

- 在星图选择**地球**或**火星**，松开方向键，观察引力把你拉向地表。地球以外可先停驻或登陆，也可以按住 `Shift` 或手机右侧的 ⇧ 向外加速。点天体或「近看」进入环绕观测，点「自由飞行」退出。巨行星展示云顶，恒星展示光球层，黑洞的观测点留在视界外。飞入夜渊会从白洞晨曦飞出，附近的动物和粒子也能穿越。固定天体、地标与已建成的设施会保留。
- 左下角显示速度，接近天体时显示名称和距模型表面的高度。地标、天体、月宫和神话角色共用世界坐标，瞬移会保留公转进度。地图按距离压缩显示，列表按当前到目的地中心的直线距离排序。
- 飞行途中会遇见雾、小雨、大雨、雪和冰雹。天气的位置在打开页面时随机决定。十五种坐骑都可能在旅途中出现。远空的 Etherealnymph 沿球面环绕一周，与星空保持相同朝向。转头时能沿着文字环看向不同方向，向前飞行也不会靠近它。可在设置中关闭「远空星光署名」。
- 每次打开页面，漫游时都有机会遇到一座逐渐显现的鹊桥。走近牛郎织女按 `F` 阅读故事。首次发现后可从星图或「神话」重访同一座桥，也可通过进度文件恢复。旅途中还会随机遇到宫阙，场景诗词会避开上次出现的句子。

### 距离、时间与资料

1 个场景单位对应 1,000 km。自由飞行速度按相对附近天体的移动速度换算，默认巡航 5,200 km/s。游戏将自由飞行与自由骑乘的光速上限设为 29,979 km/s。飞行引力随距离平方衰减，并加入阻尼、近地限位和辅助脱离。自动骑乘与环绕观测由各自的路线控制。

太阳、八大行星、18 颗选取的卫星及 14 个近邻天体可在星图中找到。行星使用平均轨道半径和简化圆轨道，每 300 秒推进一个模拟日。初始相位、部分轨道倾角、双星内距、自转速度、天体外观尺寸和表面地形为游览效果做了调整。远景星点为程序绘制，黑洞、白洞的位置与天气为幻想设定。

轨道和距离数据参考 [NASA 行星表](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)、[JPL 卫星轨道表](https://ssd.jpl.nasa.gov/sats/elem/) 和 [OpenStax 近邻天体表](https://openstax.org/books/astronomy-2e/pages/i-the-nearest-stars-brown-dwarfs-and-white-dwarfs)。

## 跟随动物与自由操控

骑上后点顶部的**跟随动物**或**自由操控**，也可按 `R` 切换。第一次骑乘默认跟随。下次骑乘会记住上次的模式和速度。切回跟随或下骑时，动物从当前位置继续飞。

| 自由操控 | 电脑 | 手机 |
| --- | --- | --- |
| 转向 | A / D 或左右方向键 | 左滑杆左右推 |
| 爬升、俯冲 | E 爬升，Q 俯冲 | 左滑杆上推爬升，下拉俯冲 |
| 调速 | W / S 或上下方向键，按住 Shift 临时加速 | 右滑杆上快下慢，可以和左滑杆同时拖动 |
| 悬停、继续 | 空格 | 点右下方「悬停」或「继续」 |
| 环视、回正 | 拖动画面，C 回正 | 拖动画面，点顶栏准星回正 |

松开方向滑杆后，坐骑会沿新的航向平飞。右侧显示飞行速度，实际速度限制在 0–29,979 km/s。选择「跟随动物」时由动物带路，速度受设置里的动物速度影响。自由操控时即使动物动作暂停也能飞。两种模式都能切换第一和第三人称。

| 自由操控青龙 | 月宫故事 |
| --- | --- |
| ![转向、升降、调速与悬停](art/ride.jpg) | ![广寒月宫](art/moon.jpg) |

星图可直达十五种坐骑，包括应龙、青龙、麒麟、独角兽、熊猫、鲲鹏、玄武、凤凰、朱雀、丹顶鹤、锦鱼、星鲸、九尾狐、灵鹿和雪兔。离开初始花园后，远方还会有新的相遇。

## 常规飞行与互动

| 操作 | 电脑 | 触屏 |
| --- | --- | --- |
| 环视与移动 | 拖动环视，WASD 或方向键移动，Shift 加速 | 拖动画面环视，左侧滑杆移动 |
| 升降 | Q 下降，E 上升 | 右侧 − / ＋，按住 ⇧ 加速 |
| 星图与互动 | M 打开星图，F 互动，V 切换视角，Esc 退出当前互动 | 点星图或画面中的目标，再点提示按钮 |
| 漫游与拍照 | 空格切换自动漫游，H 隐藏界面，P 拍照 | 点顶栏按钮，双击隐藏或恢复界面 |
| 回到起点 | Home 或左上角标识 | 点左上角标识 |

点悬浮花簇会激起花浪。设置保存在本机。PocketArcade 内置模式通过「返回游戏库」退出，拍照功能请在独立窗口使用。

## 离线运行与部署

- 要把当前工作区版复制到另一台电脑，可在本目录运行 `python tools/portable.py`，复制生成的 `.work/Starbloom-Earth.html`，直接用现代浏览器打开。所有模型、脚本、图标、地图与图鉴均已内嵌。
- Windows 版解压后运行 `Starbloom.exe`，需要 Microsoft Edge WebView2。浏览器可以直接打开 `index.html`。Android 可在 PocketArcade 的「在线游戏 → 漫游 → Starbloom」卡片点「本机玩」。
- 使用本地 [Three.js r160](vendor/LICENSE.txt) 和程序生成的三维模型，需要 WebGL。性能不足可把渲染画质设为「流畅」。天体大小与轨道按游览体验设计。故事根据神话传说改写。
- 发布到 GitHub Pages 时保留整个 `starbloom/` 的目录结构、文件大小写与站点的 `.nojekyll`。资源使用相对路径。设置中的版本检查只在点击时请求官方发布清单，确认前往更新会另开页面。

## 维护与验证

生成好的地理、模型和校园文件随游戏提供，正常启动无需构建。需要同步相邻项目时，在 `web-games/starbloom` 目录运行以下命令。生成器只写本目录，读取同一工作区下的兄弟项目。需要 Node.js、Python、Playwright 和本机 Chrome。首次构建模型时 npx 会查找 esbuild 0.28.2。

```sh
python tools/earth.py
python tools/scrolls.py
node tools/precincts.cjs
node tools/native.cjs
node tools/airfield.cjs
node tools/railvista.cjs
node tools/vehicle-sound.cjs
node tools/wafer.cjs
node tools/globe.cjs
node tools/campuses.cjs
node tools/release.cjs
```

重新生成景点街区需要 Python 3.11 或更新版本、`mapbox-vector-tile`、Shapely 2、requests、Pillow、NumPy 和 SciPy。先生成项目中的基础数据，依次运行 `python tools/highways.py ne_10m_roads.geojson` 和 `python tools/rivers.py ne_10m_rivers_lake_centerlines.geojson`（输入为上述 Natural Earth 数据）。运行 `python tools/surroundings.py 地图缓存目录 --fetch` 构建景点，再加 `--banks` 构建沿江街区，后续可复用同一缓存并省略 `--fetch`。输出仅包含离线地图数据，游戏运行不使用缓存或在线瓦片。新增或调整街区边界后需要同步公路和水系。

更新城际公路时运行 `python tools/highways.py`，可在命令末尾指定 `ne_10m_roads.geojson` 的本地路径。脚本使用 Python 3.11 以上版本、Node.js、NumPy、SciPy 和 Shapely 2，生成 `highways-data.js`。

重新生成水系需要 Python 与 Shapely 2。运行 `python tools/rivers.py`，或在命令末尾提供 Natural Earth 河流 GeoJSON 的本地路径。重做环境声时，用 `python tools/ambience.py 源文件.wav ffmpeg路径`，输入依次为河岸、郊野、城市三段各 18 秒的声音，需安装 NumPy、SciPy。现有离线环境声已在 `ambience-data.js` 中。

测试使用 Python Playwright 和本机 Chrome。以下命令从 `web-games` 运行。版本检查使用模拟的官方响应，不会访问发布站点。
- `python starbloom/tests/waters.py` 逐座开车进码头、沿栈桥登艇，检查 733 个水上落点的船身空间、桥下通行、七条外海航路及广州至外滩的往返航程、8 条宽水面进港路线、任意水面选点与接管续航、手机路线预览、自动航行和换艇读档。
- `python starbloom/tests/continuity.py` 在 20 条云岫列车原线上逐条开车到站再反向乘车，核对 43 段铁路的风景与车流、跨线停靠、立交净空和汽车让行。可通过环境变量 `STARBLOOM_LINES` 指定线路，例如 `sea,city,delta`。
- `python starbloom/tests/expeditions.py` 验证候车、预约停站、道岔、站台、126 个取景机位、登山与登楼、五条徒步路线、六条游船、存档续航、跨水公路桥、四处登高观景和雾港三关。
- `python starbloom/tests/driver.py` 和 `python starbloom/tests/audio.py` 验证原版驾驶台、键盘、触控、环境声和音量开关。
- [回归测试](tests/journey.py) 运行命令为 `python starbloom/tests/journey.py`，覆盖全局星图、引力与逃逸、天气、鹊桥、十五种星图坐骑、野外鲸鱼与鱼鸟、模式交接、平飞、悬停、双指触控和视角切换。
- [地球测试](tests/earth.py) 运行命令为 `python starbloom/tests/earth.py`，检查城市生成、落脚点、桥面通行、地表限速、画卷、水路、作战、河道建设和存档恢复。
- [攻城测试](tests/siege.py) 运行命令为 `python starbloom/tests/siege.py`，检查城市匹配、交战、触屏、返回街区和胜利记录。
- `python starbloom/tests/navigation.py` 验证轨道落点、公路图层、跨区景点导航、跨海、铁路、校园环线与旧存档。
- `python starbloom/tests/transport.py` 验证步速、昼夜、行人、定速、轮轴、车身碰撞、跑道起降与净空。
- `python starbloom/tests/railvista.py` 验证本地列车源码、驾驶视角、站台散步、读档、停靠与换乘。
- `python starbloom/tests/spaceflight.py` 验证六个发射场、升空过程、五件在轨模型和伴飞观察。
- `python starbloom/tests/streaming.py` 重复跨区驾驶、临时返航、跨洋往返和升空，检查场景连续性、分批加载和模型释放。
- `python starbloom/tests/touch.py` 验证手机横竖屏的地图手势、载具操控和按钮位置。
- `python starbloom/tests/trials.py` 驾驶通过 17 条计时赛道，核对途中读档与成绩。
- `python starbloom/tests/landings.py` 用鼠标在真实球面上选点，核对四组经纬度、海陆落点、绕球拖动与跨星球返回。
- `python starbloom/tests/activities.py` 验证各街区直接操作、开车进场、步行离场和场景释放。
- `python starbloom/tests/biomes.py` 用地图选取全部 15 个自然落点，核对当地地形、海陆载具、障碍与北冰洋到撒哈拉的跨区航行。
- `python starbloom/tests/roadtrip.py` 从星落村连续开车到信号之旅、清水河、成都市与双流机场，逐站执行当地操作。设置环境变量 `STARBLOOM_ALL_DRIVES=1` 会试驾伦敦眼至乌鲁木齐机场、双流机场至浦东机场，遍历城外通往中间站的沿线公路，并改变出发时间重复检查清水河路口的让行。
- `python starbloom/tests/waypoints.py` 核对街区与校园内部的公路导航和最后一段步行距离。
- `python starbloom/tests/vehicles.py` 跑完飞行任务、快艇比赛和训练场，测试回退、故障接管与回放计分。
- `python starbloom/tests/paintings.py` 验证四幅画卷的云轨、选站、读档、渡口和建筑进出。
- `python starbloom/tests/circuit.py` 检查主板 11 条和片内 5 条走线，用鼠标与触屏修复 SRAM，驾探针修复三处断线。
- `python starbloom/tests/labs.py` 和 `python starbloom/tests/wafer.py` 验证实验、机台流程、测试数据和进度恢复。
- `python starbloom/tests/offline.py` 将运行文件复制到独立目录，用浏览器直接打开，检查只有一张游戏画布、一个页面，且无外部游戏请求。
- 设置环境变量 `STARBLOOM_PORTABLE=1` 再运行 `offline.py`，可以用完全相同的按键与点击检查单文件版。
- `python starbloom/tests/releases.py` 验证更新提示、失败重试与游戏进度保留。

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

[vendor/LICENSE.txt](vendor/LICENSE.txt)

[↑ 回到顶部](#top)
