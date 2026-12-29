<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/island-command/"><img src="../.github/readme/guanlan.svg" alt="Island Command" width="106"></a>
</p>

<h1 align="center">Island Command</h1>

<p align="center">
  <strong>Manage formations and supplies across three archipelago maps.</strong>
</p>

<p align="center">
  <a href="README_CN.md"><img src="../.github/readme/cn-off.svg" alt="简体中文"></a> &nbsp; <a href="README_EN.md"><img src="../.github/readme/en-on.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/island-command/"><img src="../.github/readme/open-en.svg" alt="Open website"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://github.com/Etherealnymph/web-projects/releases"><img src="https://img.shields.io/github/downloads/Etherealnymph/web-projects/total?color=13866f" alt="All main repository release downloads"></a>
  <a href="https://etherealnymph.github.io/web-games/island-command/"><img src="https://img.shields.io/badge/Platform-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/License-See%20notes-8653a4" alt="See notes"></a>
</p>

<div align="center">

[Site index](../README_EN.md) &nbsp;·&nbsp; [All sites](https://github.com/Etherealnymph/web-projects/blob/main/README_EN.md) &nbsp;·&nbsp; [Download center](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [Files](https://github.com/Etherealnymph/web-games/tree/main/island-command) &nbsp;·&nbsp; [Get files](#packages) &nbsp;·&nbsp; [Subprojects](#children) · [⭐ Star](#stars)

</div>

<a name="packages"></a>

## Downloads

[GLB ZIP](https://etherealnymph.github.io/web-games/island-command/models.zip)

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/island-command/"><img src="previews/islands.jpg" alt="Island Command · Preview" width="860"></a><br>
  <sub>Island Command · Preview</sub>
</p>

## Start here

Start at the blue base and watch the capture and supply indicators. Open the model library to inspect the same formation from every angle.

[Model viewer](https://etherealnymph.github.io/web-games/island-command/models/) · [Asset notes](models/README_EN.md) · [Project notes](README_CN.md#reference)

<details>
<summary>Detailed guide and project structure</summary>

Command the blue team in a fictional capture-the-flag exercise. Six categories cover land, air, sea, unmanned formations, engineering support and soldiers. Choose from **36 formations and facilities**. Each side has 30 formation slots. The map contains three scoring objectives and two protected bases.

Open [index.html](index.html) in Chrome or Edge with WebGL 2 and hardware acceleration. Keep the whole folder, including `models/`. The game runs offline with local scripts, procedural models and synthesized sound.

![Deployment view](previews/islands.jpg)

## First exercise

1. Select the blue base and click A or B to assign the starting mobile formations.
2. Pick a card and click an island. The game sends the formation from the nearest friendly base or objective and deducts its supply cost.
3. Start the exercise with **Space**. Planning has no timer. You can issue orders while paused and switch between half, normal and double speed.
4. Select a blue formation and choose another island to redirect it. Use the eye icon to follow the formation and **R** to return to the overview.
5. Each controlled objective earns a point per second. Reach 300 on 翡翠群岛, 360 on 赤沙港湾 or 420 on 霜峰列岛. The map menu and settings let you change the map and difficulty.

| Input | Action |
| --- | --- |
| Left click or tap | Select, deploy or assign a destination |
| Drag a box, Shift-click or double-click | Select a group, add to a selection or select mobile units on one island |
| WASD, middle drag or touch drag | Pan |
| Right drag, wheel or pinch | Rotate and tilt, or zoom |
| Tab and 1–6 | Cycle categories and select a card |
| Q / E | Select rally or airdrop, then choose an objective |
| Space / Esc / R | Start or pause, cancel, or reset the view |

## Objectives and supplies

Formations contribute to control after arrival. Contested objectives drain stamina. Exhausted formations leave the exercise. Medical teams restore stamina and command formations increase local control. Friendly territory can host supply stations, medical tents, command towers and camps. Recalling a formation refunds up to 60% of its cost based on stamina.

When a crate timer expires, the team controlling that objective receives 115 supplies. Rally raises blue control by 60% for 14 seconds. Airdrop restores stamina and adds up to two temporary drone teams if slots are available.

![Following a squad](previews/squad.png)

## Sound

[Listen to the exercise](previews/sound.wav) in 48 kHz stereo. Activate sound with a click or key press. Settings store separate levels for music, event cues, ambience and movement. Release a slider to preview it.

Planning uses wind and waves. Strings, keys and percussion follow the score and contested objectives. Camera movement changes the position and loudness of footsteps, vehicles, aircraft, drones and boats. Distinct cues signal deployment, changes of control, supplies and results. Opening settings fades continuous audio. Hiding the tab suspends the audio context.

## Reusable models

Use the [viewer](models/index.html) to browse, rotate, filter and download models. The [asset guide](models/README_EN.md) describes import settings, editable sources and export commands. The [manifest](models/manifest.json) covers 145 GLB files, including team colors, individual assets and combined formations. The [ZIP archive](models.zip) contains the complete standalone library.

## Rendering and tests

Water shading uses depth, animated ripples, shoreline foam and highlights. Static shadows, instancing, merged geometry and resolution scaling reduce draw cost. The simulation runs at 60 fixed steps per second with display interpolation. Use the gear menu to show FPS or switch between Auto, Performance and Fine.

An earlier Fine-mode run in headless Chrome used a 1920 × 1080 viewport, a 2572 × 1447 render surface and an NVIDIA GeForce RTX 5060 Laptop GPU. The first map at double speed averaged 164.8 FPS over 12,695 animation intervals in about 77 seconds. The 99th percentile was 6.3 ms and the longest interval was 24.3 ms. Results vary by device and browser.

Run these commands from `island-command/`. Browser checks use Python, Playwright and Chrome.

| Command | Coverage |
| --- | --- |
| `node --test tests/simulation.test.js` | Deployment, routes, cooldowns, resources and all three maps |
| `node models/check.cjs` | GLB geometry, hierarchy, animation and hashes |
| `python tests/browser.py --fine` | Full exercise, performance, restart and map switching |
| `python tests/controls.py` | Camera follow, group selection, settings and touch input |
| `python tests/library.py` | Viewer filters, scene changes and downloads |

[Simulation](sim.js) · [Controls](command.js) · [Rendering](view.js) · [Mixer](mix.js) · [Score and cues](audio.js) · [Three.js license](models/vendor/three-LICENSE.txt)

</details>

<a name="children"></a>

## Subprojects and entry points

| Project | Description | README | Entry |
| --- | --- | --- | --- |
| **Island Command · Checks and regressions<br>`tests`** | Use the file list to locate interface, interaction and data checks. The parent guide describes the required environment. | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [Files](https://github.com/Etherealnymph/web-games/tree/main/island-command/tests) |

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
