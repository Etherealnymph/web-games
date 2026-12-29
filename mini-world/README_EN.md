<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../.github/readme/guanlan.svg" alt="Mini World" width="106"></a>
</p>

<h1 align="center">Mini World</h1>

<p align="center">
  <strong>Build in a block city, climb its stairs and ride its elevators.</strong>
</p>

<p align="center">
  <a href="README_CN.md"><img src="../.github/readme/cn-off.svg" alt="简体中文"></a> &nbsp; <a href="README_EN.md"><img src="../.github/readme/en-on.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="../.github/readme/open-en.svg" alt="Open website"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="https://img.shields.io/badge/Platform-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/License-See%20notes-8653a4" alt="See notes"></a>
</p>

<div align="center">

[Site index](../README_EN.md) &nbsp;·&nbsp; [All sites](https://github.com/Etherealnymph/web-projects/blob/main/README_EN.md) &nbsp;·&nbsp; [Download center](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [Files](https://github.com/Etherealnymph/web-games/tree/main/mini-world) &nbsp;·&nbsp; [Subprojects](#children) · [⭐ Star](#stars)

</div>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/mini-world/"><img src="docs/windward.jpg" alt="An in-game view of the block world" width="860"></a><br>
  <sub>An in-game view of the block world</sub>
</p>

## Start here

Enter a multistory building in a sample world and switch to build mode to change one corner. A separate entry opens the Luo River scene.

[Luo River](https://etherealnymph.github.io/web-games/mini-world/luoshen.html) · [Project notes](README_CN.md#reference)

<details>
<summary>Detailed guide and project structure</summary>

**Fly a seaplane through 49 rings across three island courses, then explore and build in ten sandboxes.**

<a href="docs/windward.jpg"><img src="docs/windward.jpg" alt="Mini World screenshot" width="880"></a>

## Getting started

Open [index.html](index.html) or run `python serve.py` in this directory and visit [localhost](http://127.0.0.1:8123/). Use HTTP for sample imports and online features.

- **Flight** — Choose a course, then use A/D to turn, W/S to climb or dive, Space to boost and Shift to brake. R returns to a checkpoint with a three-second penalty. Esc pauses the run. Touch controls are available. Fly through ring centres for combos or find eight sights in free flight.
- **[Luo River](luoshen.html)** — Drag the original scroll from right to left, use the wheel to zoom and press Space for automatic travel. V toggles a separate 3D interpretation. Move with WASD or the touch joystick and drag to turn. E collects a verse and hangs it over the river. P opens the twelve-stop album, H hides the controls and hanging verses, Esc returns. Progress is local and separate from sandbox saves. See the [scroll](docs/luo-scroll.jpg), [river](docs/luo-river.jpg) and [verse album](docs/luo-book.jpg).
- **Sandboxes** — Choose 沙盒世界 on the main menu to continue, import or start a world. Geographic layouts are selected by default. Press P to open the map and fast travel. Select 经典沙盒 · 旧存档 for earlier saves and classic features such as shops and trains. Each layout saves separately.
- **Maps** — The three city cores, the Forbidden City and two campuses use public street and footprint data. The islands use regional relief, Earth uses a global elevation grid and Tang Chang'an is an approximate historical reconstruction. Interiors and props are designed for play. See the [aerial views](docs/atlas.jpg) and [campus map](docs/atlas-campus.jpg).
- **Settings** — High quality enables supersampling and soft sandbox shadows. Auto adjusts detail and resolution. The five audio sliders control master level, effects, ambience, adaptive music and engine sound.
- **Campus** — Press P on either school map and choose the first teaching building destination. Walk through the automatic doors. The lift is on the left and the stairs are on the right. Press E by the lectern for a quiz. Each classroom awards 15 coins on the first correct answer. Previously exported maps keep their original layout.
- **Workshop** — Press O to rotate the models. Press V on foot to see the equipped backpack and armor in third person.
- [Models](docs/expedition-models.jpg) · [Entrance](docs/campus-hall.jpg) · [Classroom](docs/classroom.jpg) · [Stairs](docs/stairs.jpg) · [Lift](docs/lift.jpg)
- **Scope** — The ten geographic maps contain 110,754 placed props in total, excluding mapped building shells. The ten classic maps have 159,597 props. Counts include repeated models. Small decorations are visual. Intact terrain and structures use smooth meshes over an editable grid. Editing can expose the grid. See [data credits](DATA_SOURCES.md).
- Run `node --test tests/*.test.cjs` for the regression suite.

## Overview

Mini World is a no-build Three.js sandbox. Walk through Beijing, Washington, Tokyo, the Forbidden City and more, build at 0.25–1 m scale, and take vehicles, trains, drones and carriers out for a run — all in one static page.

## Features

- Explore / build / fight with walkable multi-storey buildings, 20 cm staircases and per-floor elevators.
- Ten worlds including Beijing, Washington, Tokyo, the Forbidden City, Chang'an by night, UESTC campus and a global expedition mode.
- Fine construction at 0.25 / 0.5 / 1 m, city props, gardens, markets and a harbour fish market.
- Vehicles, loop trains, drone swarms, anti-air interception and carrier deck take-off.
- AI dialogue building, world notes and a guestbook, weather and seasons, soldier squads and naval combat.
- Import/export for worlds, weapons and characters; only local Three.js r150, no build step.

## Project structure

```text
mini-world/
├─ index.html
├─ css/ / js/                 # engine, world, player, combat, UI
├─ assets/                    # textures, menu art, screenshots source
├─ characters/ / weapons/     # model definitions
├─ worlds/                    # ten world definitions
├─ prompt/ / skills/          # AI builder prompts and rules
├─ tests/                     # node:test + model gallery
├─ vendor/three.min.js
├─ serve.py                   # tiny local server
├─ DATA_SOURCES.md
└─ docs/windward.jpg
```

Original detailed notes (Chinese): [工程参考 · Implementation notes](README_CN.md#reference).

## Boundaries and notes

- Worlds and landmarks are artistic approximations, not surveyed replicas. WebGL frame rate depends on the device.

</details>

<a name="children"></a>

## Subprojects and entry points

| Project | Description | README | Entry |
| --- | --- | --- | --- |
| **Luo River World** | Explore the block-built riverbank and view the architecture and water from different angles. | [中文](guides/luoshen/README_cn.md) · [EN](guides/luoshen/README_en.md) | [Open](https://etherealnymph.github.io/web-games/mini-world/luoshen.html) |
| **Vehicle Geometry Gallery** | Compare vehicle geometry from several angles using the models from the game. | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [Open](https://etherealnymph.github.io/web-games/mini-world/) |
| **Mini World Characters** | Compare the block palettes and character settings for the traveler and soldier. | [中文](characters/README_cn.md) · [EN](characters/README_en.md) | [Open](https://etherealnymph.github.io/web-games/mini-world/) |
| **Mini World Island Save** | Inspect the island save and compare its data with procedurally generated worlds. | [中文](worlds/README_cn.md) · [EN](worlds/README_en.md) | [Open](https://etherealnymph.github.io/web-games/mini-world/) |
| **Mini World Creation Guides** | Read the reference material for scene building, model editing and object selection. | [中文](skills/README_cn.md) · [EN](skills/README_en.md) | [Open](https://etherealnymph.github.io/web-games/mini-world/) |
| **Mini World Prop Models** | Inspect the example JSON files and block layouts used by the in-game model editor. | [中文](weapons/README_cn.md) · [EN](weapons/README_en.md) | [Open](https://etherealnymph.github.io/web-games/mini-world/) |
| **Mini World · Project tools<br>`tools`** | Locate the scripts for resource preparation, builds and checks. Review input and output paths before running them. | [中文](tools/README_cn.md) · [EN](tools/README_en.md) | [Files](https://github.com/Etherealnymph/web-games/tree/main/mini-world/tools) |
| **Mini World · World generation and exploration** | Start with terrain generation and follow islands, districts, transport and player motion. | [中文](js/README_cn.md) · [EN](js/README_en.md) | [Open](https://etherealnymph.github.io/web-games/mini-world/) |

<a name="stars"></a>

## ⭐ Star history & acknowledgements

If this project helped you, [⭐ Star web-games on GitHub](https://github.com/Etherealnymph/web-games).

The chart and portraits below cover the main web-projects repository. [This repository’s history](https://www.star-history.com/#Etherealnymph/web-games&Date) · [Local contributors](https://github.com/Etherealnymph/web-games/graphs/contributors)

<p align="center">
  <a href="https://www.star-history.com/#Etherealnymph/web-projects&amp;Date">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Etherealnymph/web-projects&amp;type=Date&amp;theme=dark">
      <img src="https://api.star-history.com/svg?repos=Etherealnymph/web-projects&amp;type=Date" width="660" alt="Star history of the main repository">
    </picture>
  </a>
</p>

### Thanks to the contributors

<p align="center">
  <a href="https://github.com/Etherealnymph/web-projects/graphs/contributors"><img src="https://contrib.rocks/image?repo=Etherealnymph/web-projects" alt="Guanlan contributors"></a>
</p>

[Contributors](https://github.com/Etherealnymph/web-projects/graphs/contributors) · [Report an issue](https://github.com/Etherealnymph/web-games/issues) · [Maintainer](https://github.com/Etherealnymph)

<a name="license"></a>

## 📄 License

This directory has no blanket open-source license. Check individual file notices and ask the author before reusing material without stated terms.

[↑ Back to top](#top)
