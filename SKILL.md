---
name: CodeReel
description: Turn any code repository, technical concept, or feature into a cinema-grade 2K/4K 60fps Promo Trailer or Tutorial Video using an embedded local Remotion engine, mandatory real software screenshots (for repos), and 0-credit Nano Banana 3 concept art (for tutorials).
---

# CodeReel Skill (Local Remotion 2K/4K 60fps + Real UI + Nano Banana 3)

Generate studio-grade **Launch Trailers (`promo`)** and **Educational Tutorials (`tutorial`)** locally with zero cloud setup and zero changes to the target repo's `package.json`.

## 1. Ask User Preferences First (Mandatory)

Before collecting assets or writing `storyboard.json`, **always ask the user** (unless already specified in their prompt):
1. **Target duration**: e.g., `20–30s` (fast promo), `45–60s` (detailed showcase), or `2–5 min` (deep tutorial). Strictly budget scene count and narration word count to hit this duration (~4.5–5.5 Chinese chars/sec or ~3 words/sec in fast `promo` mode).
2. **Mode**: `promo` (launch trailer) vs `tutorial` (educational / walkthrough).
3. **Output specs**: Resolution (`1440p` 2K recommended vs `4k`), FPS (`60` default), and aspect ratio (`16:9` vs `9:16`).

## 2. Asset Strategy by Mode (Strict Rules)

### Case A — Target is a Software / Code Repository (`promo` or repo demo)
**Mandatory hands-on rule**:
1. **Learn how to actually use the software**: Read `README.md`, installation instructions, CLI commands, and UI entry points.
2. **Download / build / run the real software** (or launch its real UI/dev server) and verify real outputs.
3. **Capture real usage screenshots or live recordings (Built-in `capture` CLI)**:
   - **Web apps / localhost / Electron (`--remote-debugging-port`)** → Use CodeReel's built-in Playwright engine (reuses local Chrome/Edge, 0 MB browser download, CDP 60fps recording + animated spotlight cursor):
     ```bash
     # Single 2x Retina screenshot
     node "<SKILL_DIR>/bin/cli.mjs" capture web https://your-app.com --dark --out ./.codereel/assets/home.png

     # Scripted clicks/typing/scrolling -> 2x PNGs + 60fps H.264 MP4 recording (supports --cdp http://127.0.0.1:9222 for logged-in Chrome/ego-browser)
     node "<SKILL_DIR>/bin/cli.mjs" capture web --script ./.codereel/flow.json --record --out ./.codereel/assets
     ```
   - **Native Windows desktop apps (`.exe` / WPF / Qt / WinForms / Tauri)** → Use CodeReel's built-in Win32 + FFmpeg capturer (auto-finds window, resizes to clean 16:9, crops invisible DWM shadows, records 60fps MP4 with `ddagrab` → `gdigrab` → `printwindow` auto-fallback):
     ```bash
     # Inspect visible windows
     node "<SKILL_DIR>/bin/cli.mjs" capture list

     # Launch/focus app -> resize to 16:9 -> clean window PNG
     node "<SKILL_DIR>/bin/cli.mjs" capture window --launch "app.exe" --title "MyApp" --resize 1600x900 --out ./.codereel/assets/main.png

     # Timed 60fps window recording (or start/stop around Agent UI actions)
     node "<SKILL_DIR>/bin/cli.mjs" capture window --title "MyApp" --record 6 --fps 60 --out ./.codereel/assets/demo.mp4
     node "<SKILL_DIR>/bin/cli.mjs" capture start --title "MyApp" --fps 60 --out ./.codereel/assets/demo.mp4
     node "<SKILL_DIR>/bin/cli.mjs" capture stop
     ```
   - **Logged-in SaaS** → Prefer **`ego-browser`** or `capture web --cdp http://127.0.0.1:9222` to reuse the user's real session.
   - **Never replace real software UI with generic AI-generated UI mockups.**

### Case B — Target is a Tutorial / Concept Explainer (`tutorial`)
**Proactively and generously use Nano Banana 3 (Google Flow MCP, 0 credits)** to keep the viewer visually engaged throughout the entire tutorial — **no artificial 3–6 image cap**:
1. Call `flow_status` first.
2. If `signedIn: true` and `inProject: false`, **automatically call `flow_new_project({ title: "<Topic>-Tutorial" })`** so the user never has to click manually.
3. **Scale visual richness freely with video duration** (since Nano Banana 3 is **0 credits**, generate as many cohesive illustrations as the script benefits from — e.g. a dedicated concept plate, visual metaphor, chapter card, or analogy illustration for every key teaching beat / every 10–20s of narration). Batch them cleanly using `flow_agent_images` or `flow_generate(type: "image", model: "Nano Banana 3", max_credits: 0)`.
4. Always prompt *"no text, no words, clean negative space, consistent minimalist studio visual style"* so Remotion overlays crisp typography, code blocks, and diagrams cleanly.
5. Interleave these Nano Banana 3 concept plates with `code-walkthrough` (line spotlights) and `mermaid` architecture diagrams so no slide ever feels visually repetitive.

## 3. Author `.codereel/storyboard.json`

Write `./.codereel/storyboard.json` conforming to `schema/storyboard.schema.json`:
- **Visual Themes (6 Distinct Presets — Pick or Compare with `peek --directions`)**:
  - `"saas-dark"` — Deep OLED indigo & emerald glow (classic SaaS / dev tools)
  - `"blueprint"` — Engineering drafting blueprint navy & cyan grid (ideal for hardware, electrical engineering, circuits, and system architecture)
  - `"whiteboard"` — Warm paper off-white with crisp marker blue/red accents (ideal for clean educational explainers & social tutorials)
  - `"swiss-bold"` — High-contrast jet black, paper white & acid-lime `#D7FF00` (editorial fast-paced showreels & launches)
  - `"cyber-neon"` — Emerald/cyan dark cyber aesthetic
  - `"editorial-light"` — Clean slate light mode
- **Built-in BGM** (pick the track matching the vibe from `engine/public/bgm/`):
  - `"bgm/cyber-pulse.mp3"` — 120 BPM punchy synth beat (fast **Promo** trailers)
  - `"bgm/upbeat-launch.mp3"` — 116 BPM bright major groove (energetic product launches)
  - `"bgm/ambient-tech.mp3"` — warm tech arpeggio (versatile SaaS / dev tools)
  - `"bgm/lofi-coding.mp3"` — 84 BPM mellow electric piano (**Tutorial** & code walkthroughs)
  - `"bgm/minimal-piano.mp3"` — Apple-Keynote airy piano (minimalist / light-mode apps)
  - Recommended `"volume": 0.14` (with voiceover) or `0.28` (music-only).
- **Micro-interaction SFX**: Keep `"sfx": true` (`whoosh` on transitions, `click` on cursor clicks, `pop` on terminal completion; when `"beatSync": true` / `"bpm": 120` is enabled for music-driven promos, cuts automatically snap to the beat grid with `rise` sweeps and `impact` drops).
- **Neural Voiceover**:
  - `"voice": { "provider": "edge-tts", "voiceId": "zh-CN-YunxiNeural", "rate": "+20%" }` (or `zh-CN-XiaoxiaoNeural` / English neural voices).
  - **Strict rule**: Never fall back to robotic local OS voices. `cli.mjs` retries `edge-tts` up to 3 times with backoff and aborts cleanly if unavailable.
- **Built-in Shot Library (10 Cinema Scene Types)**:
  - `hook`: Kinetic staggered headline + light shimmer + feature pills
  - `image-showcase`: Real UI screenshots (`spotlight-zoom`, animated cursor clicks, glass glare) or live recorded clips (`video`)
  - `bento-grid`: Apple-Keynote style 4–6 card feature grid (`cards: [{ title, value, subtitle, span, accent, icon }]`)
  - `metric-counter`: Animated numeric roll-up + benchmark progress bars (`metrics: [{ label, from, to, unit, delta }]`)
  - `split-compare`: Laser-divider Before/After image wipe (`leftImage`/`rightImage`) or side-by-side workflow cards (`leftPoints`/`rightPoints`)
  - `terminal`: 3D camera push-in + typewriter command + animated progress bar + `pop` SFX
  - `code-walkthrough`: Line-numbered code spotlight with progressive dimming & callout notes
  - `mermaid`: Animated flow/architecture diagrams
  - `circuit-diagram`: Bilingual animated T-type induction motor equivalent circuit schematic
  - `cta`: Pulsing radar ring + shimmer CTA button & repo address

## 4. Local Render & Quality Assurance Workflow

Never modify the user's `package.json`. Run locally with GPU acceleration, 10x concurrency, automatic BGM ducking during voiceover, broadcast `-14 LUFS` audio mastering, and post-render QA:

- **Step A — 3-Direction Style Board (optional, lets user pick a visual theme in ~15s)**:
  ```bash
  node "<SKILL_DIR>/bin/cli.mjs" peek ./.codereel/storyboard.json --directions saas-dark,blueprint,swiss-bold --out ./.codereel/directions
  ```
- **Step B — Instant Keyframe Peek (exports 1 peak PNG per scene to catch text clipping or layout issues early)**:
  ```bash
  node "<SKILL_DIR>/bin/cli.mjs" peek ./.codereel/storyboard.json --out ./.codereel/peek
  ```
- **Step C — Fast Draft (~20–30s, half-res & half-fps with full audio/motion)**:
  ```bash
  node "<SKILL_DIR>/bin/cli.mjs" render ./.codereel/storyboard.json --draft --out ./.codereel/draft.mp4
  ```
- **Step D — Final Production Render (auto `-14 LUFS` mastering + automated QA check)**:
  ```bash
  node "<SKILL_DIR>/bin/cli.mjs" render ./.codereel/storyboard.json --res 1440p --fps 60 --out ./.codereel/trailer-2k.mp4
  # Or 4K:
  node "<SKILL_DIR>/bin/cli.mjs" render ./.codereel/storyboard.json --res 4k --fps 60 --out ./.codereel/trailer-4k.mp4
  ```
- **Standalone QA Check**:
  ```bash
  node "<SKILL_DIR>/bin/cli.mjs" qa ./.codereel/trailer-4k.mp4
  ```
- **Interactive Studio Preview**:
  ```bash
  node "<SKILL_DIR>/bin/cli.mjs" preview ./.codereel/storyboard.json
  ```
