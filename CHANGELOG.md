# Changelog / 更新日志

> All notable updates to **CodeReel** are documented here in **English & 简体中文**.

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
