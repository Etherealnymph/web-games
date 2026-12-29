<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../../.github/readme/guanlan.svg" alt="迷你世界 · 游戏道具模型" width="96"></a>
</p>

<h1 align="center">迷你世界 · 游戏道具模型</h1>

<p align="center">
  <strong>查看游戏模型工坊使用的 JSON 示例与方块布局。</strong>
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

[查看目录](https://github.com/Etherealnymph/web-games/tree/main/mini-world/weapons)

<details>
<summary>工程文件 · 4</summary>

- [ak47.weapon.json](ak47.weapon.json)
- [awm.weapon.json](awm.weapon.json)
- [missile.weapon.json](missile.weapon.json)
- [rpg7.weapon.json](rpg7.weapon.json)

</details>

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

<p align="center">
</p>

内置武器定义在 `js/data.js` 的 `MW.WEAPONS`。这里放可直接导入模型工坊的示例：

- `ak47.weapon.json` — AK-47 突击步枪
- `awm.weapon.json` — AWM 狙击枪
- `rpg7.weapon.json` — RPG-7 火箭筒
- `missile.weapon.json` — FGM-148 标枪导弹（制导）

## 导入

游戏内按 `O` 打开模型工坊 → 导入武器 JSON。导入后可以立即装备到武器栏。

## 格式

```json
{
  "format": "miniworld-weapon",
  "id": "custom_laser",
  "name": "ZX-9 激光枪",
  "desc": "实验型定向能武器",
  "dmg": 58,
  "rpm": 170,
  "mag": 24,
  "spread": 0.0,
  "range": 150,
  "ammo": "light",
  "color": "#2b6f78",
  "view": [
    { "p": [0, 0, -0.3], "s": [0.1, 0.14, 0.6], "c": "#2d3f4a" },
    { "p": [0, 0.02, -0.76], "s": [0.02, 0.02, 0.28], "c": "#64f0ff", "glow": true }
  ],
  "muzzle": [0, 0.02, -0.92]
}
```

- 零件 `p`：相对握把的位置；枪口朝 `-Z`。
- `s`：长宽高（米）。
- `c`：颜色，支持 `#rrggbb` 或整数。
- `glow: true`：发光材质。
- `ammo`：`light` / `heavy` / `shell` / `rocket`。
- `muzzle`：枪口位置，用于生成曳光与枪口火光。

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
