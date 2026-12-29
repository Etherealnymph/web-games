<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../../.github/readme/guanlan.svg" alt="迷你世界 · 岛屿存档" width="96"></a>
</p>

<h1 align="center">迷你世界 · 岛屿存档</h1>

<p align="center">
  <strong>查看示例岛屿存档，了解世界数据和生成场景的关系。</strong>
</p>

<p align="center">
  <a href="README_cn.md"><img src="../../.github/readme/cn-on.svg" alt="简体中文"></a> &nbsp; <a href="README_en.md"><img src="../../.github/readme/en-off.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../../.github/readme/open-cn.svg" alt="打开网站"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="https://img.shields.io/badge/%E7%B1%BB%E5%9E%8B-Web-067998" alt="Web"></a>
  <a href="#license"><img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-%E8%A7%81%E8%AF%B4%E6%98%8E-8653a4" alt="见说明"></a>
</p>

<div align="center">

[上级 · 迷你世界 · 像素宇宙](../README_CN.md) &nbsp;·&nbsp; [站内目录](../../README_CN.md) &nbsp;·&nbsp; [观澜首页](https://etherealnymph.github.io/web-projects/) &nbsp;·&nbsp; [⭐ Star](#stars)

</div>

[查看目录](https://github.com/Etherealnymph/web-games/tree/main/mini-world/worlds)

<details>
<summary>工程文件 · 1</summary>

- [sample-island.miniworld.json](sample-island.miniworld.json)

</details>

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

<p align="center">
</p>

## 案例世界

五个案例世界由 `js/worldgen.js` 程序化生成，不在这里存放大文件：

- 紫禁城 `forbidden`
- 唐长安 · 不夜城 `changan`
- 电子科大 · 清水河 `uestc`
- 珠海一中 `zh1z`
- 台湾 · 海峡战线 `taiwan`

## 示例文件

- `sample-island.miniworld.json`：8700 个方块的像素小岛，含小屋、树、码头与据点。可在主菜单点击「示例世界」加载。

## 格式

```json
{
  "format": "miniworld-world",
  "version": 1,
  "name": "世界名",
  "meta": {
    "bounds": 80,
    "spawn": [0, 5, 10],
    "waterLevel": 4,
    "sky": "day",
    "weather": "clear",
    "season": "summer",
    "objective": "目标文本",
    "killTarget": 12,
    "zones": [{ "name": "据点", "x": 0, "z": 0, "r": 10, "enemy": true }],
    "vehicles": [{ "type": "tank", "x": 5, "z": 5, "name": "坦克" }],
    "enemyShips": [{ "x": 30, "z": 30 }],
    "pickups": [{ "item": "rifle", "x": 2, "z": 2 }]
  },
  "blocks": [[x, y, z, color, type], "..."],
  "notes": []
}
```

- `color`：24 位整数（例如 `0xd8a531` = 14198065）。
- `type`：`0` 实心、`1` 发光、`2` 装饰（可穿过）、`3` 水、`4` 树叶（实心，季节切换时自动换色）。
- 坐标原点为世界中心，方块占据 `[x, x+1]`；玩家脚底站在方块顶部 `y+1`。
- `waterLevel` 为水面高度；有海的世界会自动创建动态水面。

## 导入 / 导出

- 游戏内：`Esc` → 设置 → 导出当前世界 / 导入世界文件。
- 导出文件会包含全部方块、元数据与当前世界的便签。
- 导入后在浏览器中重建，并作为 `custom` 世界继续游玩；导出的文件可以再次导入。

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
