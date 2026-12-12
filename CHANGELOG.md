# Changelog / 更新日志

> All notable updates to **CodeReel** are documented here in **English & 简体中文**.

---

## [v1.4.0] - 2026-12-12

### English
- **Built-in Web Auto-Capture & Scripted 60fps Recording (`capture web`)**:
  - Powered by `playwright-core` reusing your local Chrome/Edge (0 MB browser download) + live **CDP `Page.startScreencast` → FFmpeg 60fps H.264 MP4** pipeline (no separate Playwright ffmpeg download required, and works even when attached via `--cdp` to logged-in Chrome / `ego-browser` / Electron apps).
  - Supports JSON action scripts (`--script flow.json` with `goto`, `click`, `fill`, `hover`, `press`, `scroll`, `wait`, `waitFor`, `shot`), automatic **2x Retina PNG screenshots**, and an injected **smooth spotlight cursor + click ripple overlay** during recording.
- **Built-in Native Windows Window Screenshot & 60fps Recording (`capture window`, `capture start/stop`, `capture list`)**:
  - Automatically discovers visible windows (`--title` / `--process` / `--launch`), restores minimized apps, optionally resizes & centers to crisp `16:9` (`--resize 1600x900`), and trims invisible Windows DWM shadow borders (`DWMWA_EXTENDED_FRAME_BOUNDS`) for clean window-only PNGs.
  - Records clean window-only MP4s with a 3-tier resilient Windows pipeline (**`ddagrab` DXGI hardware capture → `gdigrab` → `PrintWindow` raw BGRA pipe**) that never fails even on occluded windows or isolated desktop sessions.
  - Adds background **`capture start` / `capture stop`** commands so Agents can drive UI automation while recording, then cleanly finalize and run automated QA verification (`qa`).
- **New Example**: Added `examples/capture-web-flow.json` demonstrating scripted web capture.

### 简体中文
- **内置 Web 自动截图与 60fps 脚本化动作录屏（`capture web`）**：
  - 基于 `playwright-core` 复用本机 Chrome/Edge（零额外浏览器下载），并通过 **CDP `Page.startScreencast` 直连系统 FFmpeg 管道导出 60fps H.264 MP4**（无需下载 Playwright 私有 ffmpeg，且支持 `--cdp` 直接接管已登录 Chrome / `ego-browser` / Electron 应用录屏）。
  - 支持 JSON 动作脚本（`--script flow.json`，支持 `goto`/`click`/`fill`/`hover`/`press`/`scroll`/`wait`/`waitFor`/`shot`），自动输出 **2x 视网膜高清 PNG**，录屏时自动注入**丝滑聚光灯虚拟光标 + 点击扩散波纹**。
- **内置 Windows 原生桌面软件净窗截图与 60fps 窗口录屏（`capture window`、`capture start/stop`、`capture list`）**：
  - 支持按窗口标题、进程名查找或自动启动软件（`--title` / `--process` / `--launch`），自动恢复最小化窗口、按需居中缩放为标准 `16:9`（`--resize 1600x900`），并通过 `DWMWA_EXTENDED_FRAME_BOUNDS` 精准裁去 Windows 隐形阴影边框，输出干净净窗 PNG。
  - 窗口录屏内置三级容错管线（**`ddagrab` DXGI 硬件抓屏 → `gdigrab` → `PrintWindow` 后台无遮挡管道**），即使窗口被遮挡或运行在隔离桌面会话下也能稳定产出清晰 MP4。
  - 新增 **`capture start` / `capture stop`** 后台启停录屏命令，方便 Agent 在录屏期间自由操作软件界面，结束时优雅封装 MP4 并自动运行 `qa` 体检。
- **新增脚本示例**：新增 `examples/capture-web-flow.json` 演示 Web 自动化采图与录屏流程。

---

## [v1.3.0] - 2026-12-12

### English
- **3 New Distinct Visual Themes (Now 6 Themes Total)**:
  - **`blueprint`**: Engineering drafting navy & cyan grid tailored for hardware, electrical engineering, circuits, and system architecture.
  - **`whiteboard`**: Warm off-white paper canvas with cobalt/coral marker accents for clean educational explainers.
  - **`swiss-bold`**: High-contrast jet black, paper white & acid-lime (`#D7FF00`) editorial showreel style.
- **3-Direction Style Comparison Board (`peek --directions`)**: Run `node bin/cli.mjs peek <storyboard.json> --directions saas-dark,blueprint,swiss-bold` to generate individual previews plus a stitched side-by-side `directions-board.png` before rendering.
- **Broadcast-Grade Audio Pipeline & Refined Transition SFX**:
  - Added deterministic **frame-accurate BGM auto-ducking** in `MainComposition.tsx` (smoothly dips BGM during voiceover segments and restores in gaps).
  - Added automatic **−14 LUFS loudness normalization** (`TP -1.5 dB`) on final MP4 exports via lossless video stream copy.
  - Remastered `sfx/whoosh.mp3`, `sfx/rise.mp3`, and `sfx/impact.mp3` with smooth bandpass-swept pink noise and subtle warm glass harmonics.
- **Automated Post-Render QA Gate (`qa` command)**: Automatically checks video decodability, exact resolution/FPS, audio stream presence, and unintended black frames (`blackdetect`) after every render, plus standalone `node bin/cli.mjs qa <video.mp4>`.

### 简体中文
- **新增 3 套高辨识度视觉主题（内置主题扩至 6 套）**：
  - **`blueprint`（工程蓝图风）**：深蓝工程制图网格 + 青色/琥珀高亮，专为电机学、电路原理、硬件与系统架构讲解打造。
  - **`whiteboard`（极简白板科普风）**：暖白纸面底色 + 钴蓝/珊瑚红马克笔强调色，适合小红书/B站知识科普。
  - **`swiss-bold`（瑞士平面高对比风）**：极黑底色 + 纸白文字 + 荧光酸橙（`#D7FF00`）视觉冲击，适合高燃发版快剪。
- **新增三方向风格选片板（`peek --directions`）**：一行命令 `node bin/cli.mjs peek <storyboard.json> --directions saas-dark,blueprint,swiss-bold` 自动导出 3 套主题预览并拼接为并排对比图 `directions-board.png`，先挑风格再出整片。
- **广播级音频混音管线 + 丝滑重制版转场音效**：
  - 在 `MainComposition.tsx` 中实现**口播期间 BGM 帧级自动避让（Auto-Ducking）**，人声响起自动柔和压低配乐，停顿处自然回升。
  - 终版导出自动执行 **−14 LUFS 响度标准化**（`TP -1.5 dB`，视频流无损直拷贝），音量统一不爆音。
  - 全面重制 `sfx/whoosh.mp3`、`sfx/rise.mp3`、`sfx/impact.mp3`，采用柔和带通粉红噪声扫频 + 玻璃泛音，消除刺耳白噪感。
- **新增导出后自动化技术体检（`qa` 命令）**：每次渲染结束自动校验解码完整性、分辨率/帧率、音轨与黑帧检测（`blackdetect`），并支持独立执行 `node bin/cli.mjs qa <video.mp4>`。

---

## [v1.2.0] - 2026-12-12

### English
- **Expanded Cinema Shot Library (3 New Components)**:
  - **`bento-grid`**: Apple-Keynote style 4–6 card Bento feature grid with staggered spring entrances, crisp SVG icons, and specular glass glare sweep on highlighted cards.
  - **`metric-counter`**: Animated numeric roll-up counters with glowing comparison progress bars and frame-synced completion `pop` SFX.
  - **`split-compare`**: Before/After comparison supporting both glowing laser-divider image curtain wipes (`leftImage`/`rightImage`) and side-by-side workflow cards (`leftPoints`/`rightPoints`).
- **One-Command Skills CLI Installation**: Added `npx skills add Arisasy/CodeReel` to both `README.md` and `README_ZH.md`.
- **New Showcase Example**: Added `examples/v12-shots.storyboard.json` demonstrating all 3 new scene types.

### 简体中文
- **扩充高颜值镜头组件库（新增 3 套核心组件）**：
  - **`bento-grid`（苹果发布会风 Bento 多卡片网格）**：支持 4~6 格响应式网格（16:9 三列 / 9:16 双列）、错峰弹性入场、纯 SVG 矢量图标与重点卡片玻璃扫光。
  - **`metric-counter`（性能与跑分数字飙升对比）**：支持平滑缓动数字滚动、流光对比进度条以及数值定格瞬间的 `pop` 音效卡点。
  - **`split-compare`（左右分屏对比）**：同时支持 Before/After **激光拉帘滑屏对比图**（`leftImage`/`rightImage`）与**双栏工作流对比卡片**（`leftPoints`/`rightPoints`）。
- **新增 Skills CLI 一键安装**：在中英文 `README` 顶部新增 `npx skills add Arisasy/CodeReel` 一行安装命令。
- **新增组件示例剧本**：新增 `examples/v12-shots.storyboard.json` 完整演示三套新镜头。

---

## [v1.1.0] - 2026-12-11

### English
- **Instant Keyframe QA (`peek` command)**: Added `node bin/cli.mjs peek <storyboard.json> --out out/peek` to export peak-frame PNG stills for every scene in seconds before committing to a full 2K/4K 60fps render.
- **120 BPM Beat-Locked Cuts & Cinema SFX**: Added `bpm` and `beatSync` storyboard options to snap scene durations onto musical beat grids (`0.50s/beat` at 120 BPM), plus two new built-in royalty-free SFX tracks (`sfx/rise.mp3` and `sfx/impact.mp3`) with beat-kick scale transitions.
- **Transparent Licensing & Commercial Use Docs**: Clarified MIT licensing for CodeReel and Remotion's license boundary in both `README.md` and `README_ZH.md`.

### 简体中文
- **新增 `peek` 秒级关键帧预检命令**：支持运行 `node bin/cli.mjs peek <storyboard.json> --out out/peek`，在正式渲染 2K/4K 60fps 前几秒内导出每一幕峰值时刻的 PNG 截图，提前排查文字截断、对比度或排版问题。
- **新增 120 BPM 拍点卡点转场与电影音效**：剧本新增 `bpm` 与 `beatSync` 参数，开启后各幕时长自动对齐音乐拍点网格（120 BPM 为 0.50 秒/拍），同时内置两款新免版权音效（转场前扫频 `sfx/rise.mp3` 与重拍低音冲击 `sfx/impact.mp3`）及缩放脉冲动效。
- **完善开源与商用授权说明**：在中英文 `README` 中清晰说明 CodeReel 本体的 MIT 开源协议及内嵌 Remotion 引擎的商用边界。

---

## [v1.0.0] - 2026-12-11

### English
- Initial public release of **CodeReel**: embedded Remotion 2K/4K 60fps engine, dual mode (`promo` & `tutorial`), `16:9` & `9:16` layouts, real UI capture (`ego-browser` / Playwright), 0-credit Nano Banana 3 concept art, bilingual animated T-type induction motor circuit schematic, free neural TTS (`edge-tts >= 7.3.0`), 5 built-in BGM tracks, and micro-interaction SFX (`whoosh`, `click`, `pop`).

### 简体中文
- **CodeReel** 首个公开版本发布：内嵌本地 Remotion 2K/4K 60fps 渲染引擎、支持宣传片（`promo`）与教学（`tutorial`）双模式及 `16:9` / `9:16` 横竖屏、软件强制真实 UI 采集（`ego-browser` / Playwright）、教学 0 积分 Nano Banana 3 概念插画、中英双语动态异步电机等效电路组件、免费神经语音播音（`edge-tts >= 7.3.0`）、5 首内置 BGM 与微交互音效（`whoosh` / `click` / `pop`）。
