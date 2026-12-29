<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../../.github/readme/guanlan.svg" alt="迷你世界 · 人物模型" width="96"></a>
</p>

<h1 align="center">迷你世界 · 人物模型</h1>

<p align="center">
  <strong>比较旅行者和士兵的方块配色与模型配置。</strong>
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

[查看目录](https://github.com/Etherealnymph/web-games/tree/main/mini-world/characters)

<details>
<summary>工程文件 · 2</summary>

- [soldier.character.json](soldier.character.json)
- [traveler.character.json](traveler.character.json)

</details>

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

<p align="center">
</p>

人物由方块组件构成，可通过调色 JSON 自定义，并在第三人称模式生效。

- `traveler.character.json` — 默认旅行者
- `soldier.character.json` — 联合士兵外观

## 格式

```json
{
  "format": "miniworld-character",
  "version": 1,
  "name": "霓虹旅人",
  "skin": "#e0b48a",
  "shirt": "#1d3f4a",
  "pants": "#14232b",
  "hair": "#0f2b33",
  "accent": "#5eead4",
  "helmet": "#50603c"
}
```

- `skin` 皮肤、`shirt` 上衣、`pants` 裤子、`hair` 头发、`accent` 围巾/细节。
- `helmet` 可选；不填则不戴头盔。
- 颜色支持 `#rrggbb`。

## 使用

按 `O` → 人物建模 → 导入人物 JSON → 应用此皮肤。皮肤会保存到浏览器，下次进入游戏仍然生效。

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
