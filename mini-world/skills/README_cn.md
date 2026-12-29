<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../../.github/readme/guanlan.svg" alt="迷你世界 · 创作提示" width="96"></a>
</p>

<h1 align="center">迷你世界 · 创作提示</h1>

<p align="center">
  <strong>查阅场景建造、模型工坊和物件切换的说明文件。</strong>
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

[查看目录](https://github.com/Etherealnymph/web-games/tree/main/mini-world/skills)

<details>
<summary>工程文件 · 3</summary>

- [model-craft.md](model-craft.md)
- [weapon-switch.md](weapon-switch.md)
- [world-build.md](world-build.md)

</details>

<a name="reference"></a>

<details>
<summary>工程详解与使用记录</summary>

<p align="center">
</p>

这些技能文档同时会作为大模型系统提示词（`skills/world-build.md` 在游戏启动时载入）。

- [world-build.md](world-build.md) — 把自然语言需求翻译成方块建造指令（fill / ring / tree / lamp / clear）。
- [weapon-switch.md](weapon-switch.md) — 武器栏、口径、换弹与载具武器的数据规则。
- [model-craft.md](model-craft.md) — 武器与人物模型的 JSON 结构、导入导出与 AI 生成约束。

## 本地结构图谱

不配置 API Key 时，`js/architect.js` 会使用内置模板即时生成建筑：

宝塔 · 宫殿 · 城堡 · 石拱桥 · 金字塔 · 小屋 · 喷泉 · 体育场 · 现代楼 · 摩天楼 · 城墙 · 公园 · 雕像 · 战舰 · 园林

## 提示词建议

- 说明风格：“中式 / 现代 / 赛博 / 木屋”。
- 说明位置：“在我前面的广场中央” —— 系统会自动把地基放在玩家前方 20 格。
- 说明用途：“带门、窗、屋顶，可以走进去”。
- 不要要求超过 3500 个方块，否则模型输出会被截断。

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
