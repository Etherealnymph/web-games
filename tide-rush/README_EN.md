<a name="top"></a>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="../.github/readme/guanlan.svg" alt="Tide Rush" width="106"></a>
</p>

<h1 align="center">Tide Rush</h1>

<p align="center">
  <strong>Race a jet boat through fjords or practice a flip off the next ramp.</strong>
</p>

<p align="center">
  <a href="README_CN.md"><img src="../.github/readme/cn-off.svg" alt="简体中文"></a> &nbsp; <a href="README_EN.md"><img src="../.github/readme/en-on.svg" alt="English"></a>
</p>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="../.github/readme/open-en.svg" alt="Open website"></a>
</p>

<p align="center">
  <a href="https://github.com/Etherealnymph/web-games"><img src="https://img.shields.io/github/stars/Etherealnymph/web-games?style=flat" alt="GitHub Stars"></a>
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="https://img.shields.io/badge/Platform-WebGL-067998" alt="WebGL"></a>
  <a href="#license"><img src="https://img.shields.io/badge/License-See%20notes-8653a4" alt="See notes"></a>
</p>

<div align="center">

[Site index](../README_EN.md) &nbsp;·&nbsp; [All sites](https://github.com/Etherealnymph/web-projects/blob/main/README_EN.md) &nbsp;·&nbsp; [Download center](https://etherealnymph.github.io/web-projects/portal/downloads.html) &nbsp;·&nbsp; [Files](https://github.com/Etherealnymph/web-games/tree/main/tide-rush) &nbsp;·&nbsp; [Subprojects](#children) · [⭐ Star](#stars)

</div>

<p align="center">
  <a href="https://etherealnymph.github.io/web-games/tide-rush/"><img src="previews/race.jpg" alt="Tide Rush · Preview" width="860"></a><br>
  <sub>Tide Rush · Preview</sub>
</p>

## Start here

Practice steering and landings in free ride, then race five computer-controlled boats on one of three courses. Enable WebGL 2.

[Project notes](README_CN.md#reference)

<details>
<summary>Detailed guide and project structure</summary>

A single-player jet-boat racer with three courses, five computer-controlled rivals and a free-ride mode. Keep the project folder intact and open [index.html](index.html) in Chrome or Edge with WebGL 2 and hardware acceleration. All scripts, art and sound generation are local.

![Tide Rush main menu](previews/menu.jpg)

## First race

Choose **Solfjord** (落日峡湾) and start a race. The boat advances automatically. Hold **W** and line up behind another boat to build energy in its slipstream. Move into open water and hold **Space** to pass. After the first cyan gate, steer left for the next one.

| Action | Keyboard |
| --- | --- |
| Steer | A / D or ← / → |
| Accelerate or brake | W / S or ↑ / ↓ |
| Boost | Hold Space or Shift |
| Roll | Boost on a ramp or just after takeoff |
| Pause or resume | Esc |
| Choose a course and start | ← / → and Enter on the menu |

On touch devices, throttle is automatic. Use the left controls to steer and the right controls to brake or boost. The buttons accept simultaneous touches. Landscape orientation works best on small screens.

![A race on Solfjord](previews/race.jpg)

## Courses and scoring

| Course | Distance | Gates | Ramps | What to watch |
| --- | ---: | ---: | ---: | --- |
| Solfjord | 3.2 km | 16 | 4 | Wide turns for learning boosts and drafting |
| Glacier Strait | 4.1 km | 22 | 8 | Ice, snow and tighter consecutive turns |
| Violet Sound | 5.0 km | 29 | 11 | Narrow channels and closely spaced rocks |

- **Race** against five rivals. Finish order determines the result. Crossing near the middle of a gate earns more energy. Missing a gate breaks the combo and lets you keep racing.
- **Free ride** removes the rivals. Hold the brake to stop, then accelerate again. At the finish, retry or choose another course.
- **Jumps** start at the cyan ramps. Red crosses mark rocks. A normal landing restores 18 energy. Landing a roll restores 32 and extends the speed bonus.
- **Records** include best race times and splits per course. Clearing browser data, using private browsing or moving the folder can make records unavailable.

## Sound

[Listen to gameplay](previews/sound.wav) in 48 kHz stereo. Click or press a key to activate audio. The speaker button toggles all sound. Settings let you preview and save separate levels for music, cues, ambience and engine noise.

The motor responds to speed, boost and airtime. Steering shifts spray between channels. A nearby rival changes pitch and position as it passes. Course-specific melodies gain percussion during boosts. The mixer lowers ambient sound during key events. Pausing fades continuous audio and hiding the tab suspends the audio context.

## Rendering and performance

Open the gear menu or pause to change quality. The frame counter shows the internal render dimensions. **Auto** adapts to recent frame times. **Fine** renders at a higher resolution and updates reflections every frame. **Performance** reduces resolution and reflection frequency. If the screen stays black, check hardware acceleration and the local asset folders.

The renderer requests multisampling and uses a mirrored camera, animated surface normals and view-dependent reflections. Terrain streams in sections. Trees and rocks use instancing. Boat motion advances in 120 fixed steps per second and is interpolated for display.

### Recorded benchmark

An earlier run used headless Chrome, an NVIDIA GeForce RTX 5060 Laptop GPU, a 1920 × 1080 viewport and muted audio. Automated steering, throttle and boost covered Solfjord in about 59.4 seconds. Sampling began 0.3 seconds after the start. These numbers measure animation callbacks and depend on the machine and power settings.

| Quality | Render size | Mean FPS | 99th percentile interval | Longest interval |
| --- | --- | ---: | ---: | ---: |
| Auto | 1920 × 1080 | 164.5 | 7.2 ms | 67.5 ms |
| Fine | 2496 × 1404 | 164.4 | 7.2 ms | 59.2 ms |

## Development

Run these from `tide-rush/`. Browser checks use Python, Playwright and an installed Chrome browser.

| Command | Coverage |
| --- | --- |
| `node --test tests/race.test.js` | Courses, jumps, collisions, boosts and results |
| `python tests/smoke.py` | Menu, driving, pause, touch controls and saved settings |
| `python tests/drive.py` | Full 1080p run and saved record |
| `python tests/drive.py --high` | Repeat in Fine mode |

Use `python tests/smoke.py --preview` to refresh the screenshots. [race.js](race.js) handles the rules and physics. [view.js](view.js), [shaders.js](shaders.js), [fjords.js](fjords.js), [boats.js](boats.js) and [effects.js](effects.js) draw the scene. [mix.js](mix.js) and [audio.js](audio.js) schedule music and synthesize audio. [main.js](main.js) coordinates controls, UI and records.

[Three.js license](vendor/three-LICENSE.txt)

</details>

<a name="children"></a>

## Subprojects and entry points

| Project | Description | README | Entry |
| --- | --- | --- | --- |
| **Tide Rush · Checks and regressions<br>`tests`** | Use the file list to locate interface, interaction and data checks. The parent guide describes the required environment. | [中文](tests/README_cn.md) · [EN](tests/README_en.md) | [Files](https://github.com/Etherealnymph/web-games/tree/main/tide-rush/tests) |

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

[vendor/three-LICENSE.txt](vendor/three-LICENSE.txt)

[↑ Back to top](#top)
