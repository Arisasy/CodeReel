<p align="center">
  <img src="assets/social-preview.png" alt="CodeReel Banner" width="100%" />
</p>

<h1 align="center">CodeReel 🎬</h1>

<p align="center">
  <strong>Turn Any Idea, Repo, or Lesson into a 4K 60fps Video — With a Single Prompt.</strong>
</p>

<p align="center">
  English | <a href="README_ZH.md">简体中文</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Resolution-2K%20%2F%204K%2060fps-22C55E?style=flat-square" alt="4K 60fps" />
  <img src="https://img.shields.io/badge/Engine-Remotion%20Embedded-6366F1?style=flat-square" alt="Remotion" />
  <img src="https://img.shields.io/badge/Visuals-Real%20UI%20%2B%20Nano%20Banana%203-0EA5E9?style=flat-square" alt="Visuals" />
  <img src="https://img.shields.io/badge/License-MIT-F8FAFC?style=flat-square" alt="License" />
</p>

---

**CodeReel** is a self-contained **AI Agent Skill** that turns **software repositories, product launches, and technical courses** into studio-grade **2K / 4K 60fps** videos locally—with zero manual video editing and zero changes to your project's `package.json`.

---

### Live Demos

> **Note:** To fit GitHub's 10 MB README upload limit, the previews below are **compressed to 1080p 30fps (< 8 MB)**. CodeReel natively renders crisp **2K / 4K 60fps** high-bitrate videos locally.

#### 1. Promo Mode — Software Launch Trailer (Real UI + Spotlight Cursor + Neural Voiceover) *(Compressed 1080p Preview)*

https://github.com/user-attachments/assets/825c0f4d-aad1-4b61-96c7-20aeda7346b0

#### 2. Tutorial Mode — Induction Motor MMF Balance (Nano Banana 3 + Animated T-Circuit Schematic) *(Compressed 1080p Preview)*

https://github.com/user-attachments/assets/528ff31b-f31c-4f66-bd0f-6c751226270c

---

### Why CodeReel?

- **Built-in Auto-Capture Engine (`capture web` & `capture window`)**: Automatically capture **2x Retina web screenshots**, **60fps scripted action recordings** with animated spotlight cursor & click ripples (Playwright + CDP, works with `--cdp` on logged-in Chrome/Electron), and **clean Windows desktop window PNGs & 60fps FFmpeg recordings** (`ddagrab` → `gdigrab` → `printwindow` fallback, plus `capture start/stop` for agent-driven demos).
- **0-Credit Concept Art for Tutorials**: For educational explainers and lectures, CodeReel automatically calls Google Flow's **Nano Banana 3** (0 credits) to generate cohesive visual metaphors interleaved with code line spotlights and Mermaid diagrams.
- **10 Cinema Shot Components**: Includes Apple-style **Bento Grid** (`bento-grid`), animated **Metric Counter** (`metric-counter`), laser-divider **Before/After Split Compare** (`split-compare`), spotlight UI zoom (`image-showcase`), animated **T-Circuit Schematic** (`circuit-diagram`), code spotlight (`code-walkthrough`), terminal progress bar, Mermaid diagrams, kinetic hook, and radar-pulse CTA.
- **6 Curated Visual Themes + 3-Direction Style Board**: Choose from `saas-dark`, `blueprint` (engineering drafting), `whiteboard` (warm paper explainer), `swiss-bold` (high-contrast acid-lime editorial), `cyber-neon`, and `editorial-light`—or generate a side-by-side `directions-board.png` comparison before rendering.
- **Broadcast-Grade Audio Pipeline**: Free neural TTS (`edge-tts >= 7.3.0`, 3x retry), **frame-accurate BGM auto-ducking** during speech, **−14 LUFS loudness mastering**, 5 built-in BGM tracks, 120 BPM beat-sync cuts, and studio-refined SFX (`whoosh`, `click`, `pop`, `rise`, `impact`).
- **Built-in QA Gate (`peek` & `qa`)**: Export peak-frame PNG stills before rendering, and automatically verify decodability, exact resolution/FPS, audio presence, and zero black frames after export.
- **Dual Mode & Dual Aspect**: Fast-paced **Promo Trailers** (`promo`) and structured **Tutorials** (`tutorial`) in both `16:9` (YouTube / Bilibili / GitHub / X) and `9:16` (Shorts / Reels / Xiaohongshu / Douyin).

---

### One-Line Install

**Option 1 — Skills CLI (Recommended, works across Claude Code / Codex / Cursor / Antigravity):**
```bash
npx skills add Arisasy/CodeReel
```

**Option 2 — Git Clone (Windows PowerShell):**
```powershell
git clone https://github.com/Arisasy/CodeReel.git "$env:USERPROFILE\.agents\skills\CodeReel"
```

**Option 3 — Git Clone (macOS / Linux):**
```bash
git clone https://github.com/Arisasy/CodeReel.git ~/.agents/skills/CodeReel
```

> Works out of the box with **Antigravity**, **Claude Code**, **Cursor**, **Codex**, and any agent supporting `.agents/skills/` (`SKILL.md`).

#### Prerequisites
- **Node.js 18+** & local **Chrome / Edge** (reused automatically—no extra 150MB Chromium download)
- **FFmpeg** on `PATH` (for encoding & optional GIF export)
- **edge-tts >= 7.3.0** (free neural voiceover, no API key): `pip install -U edge-tts`
- *(Optional)* **Google Flow MCP** for 0-credit **Nano Banana 3** concept art & cover generation

---

### Usage

#### 1. Ask your AI Agent (Recommended)
Just talk to your agent in any workspace:
> *"Use CodeReel to create a 30s 4K 60fps launch trailer for this repo."*
> *"Use CodeReel to make a 2-minute tutorial explaining Induction Motor MMF balance with Nano Banana 3 diagrams."*

CodeReel will first confirm your target duration, mode, and resolution (`1440p` 2K or `4k`), render a fast `--draft` preview, and export the final high-bitrate MP4.

#### 2. Run CLI Directly
```bash
# Auto-capture Web 2x screenshots + 60fps scripted action recording (reuses local Chrome/Edge)
node bin/cli.mjs capture web https://your-app.com --dark --out out/assets/home.png
node bin/cli.mjs capture web --script examples/capture-web-flow.json --record --local --out out/assets

# Auto-capture native Windows app (clean DWM-cropped PNG + 60fps FFmpeg window recording)
node bin/cli.mjs capture list
node bin/cli.mjs capture window --title "MyApp" --resize 1600x900 --out out/assets/window.png
node bin/cli.mjs capture window --title "MyApp" --record 6 --fps 60 --out out/assets/demo.mp4

# Generate a 3-direction style comparison board before choosing a theme
node bin/cli.mjs peek examples/promo.storyboard.json --directions saas-dark,blueprint,swiss-bold --local --out out/directions

# Instant keyframe check (exports peak PNG per scene before rendering 4K)
node bin/cli.mjs peek examples/promo.storyboard.json --local --out out/peek

# Verify any rendered MP4 (resolution, FPS, audio, black frames)
node bin/cli.mjs qa out/trailer-4k.mp4

# Interactive Remotion Studio preview
node bin/cli.mjs preview examples/promo.storyboard.json --local

# Fast half-res draft (~20s) to check pacing & voiceover
node bin/cli.mjs render examples/promo.storyboard.json --draft --out out/draft.mp4

# Final 2K or 4K 60fps production render (GPU acceleration + 10x concurrency)
node bin/cli.mjs render examples/promo.storyboard.json --res 1440p --fps 60 --out out/trailer-2k.mp4
node bin/cli.mjs render examples/promo.storyboard.json --res 4k --fps 60 --out out/trailer-4k.mp4
```

---

### Built-in BGM Tracks

| Track | Vibe | Best For |
| :--- | :--- | :--- |
| `bgm/cyber-pulse.mp3` | 120 BPM punchy synth beat | Fast-paced 30s promo trailers |
| `bgm/upbeat-launch.mp3` | 116 BPM bright major groove | Product launches & social teasers |
| `bgm/ambient-tech.mp3` | Warm tech arpeggio | Versatile SaaS & dev tools |
| `bgm/lofi-coding.mp3` | 84 BPM mellow electric piano | Deep tutorials & code walkthroughs |
| `bgm/minimal-piano.mp3` | Airy Apple-Keynote piano | Minimalist & design-forward apps |

---

### A Note from the Author

Hi there! **CodeReel is the very first product I've built with AI.**

I created it hoping to make turning ideas, codebases, and technical lessons into polished videos much simpler for everyone. Since this is my first project, there are inevitably rough edges, missing features, or places that could be much better.

If you run into any bugs, have ideas for new templates/animations, or spot anything that feels clunky, please feel free to open an Issue or leave feedback. I truly appreciate every suggestion and will do my best to keep improving it. Thank you so much for checking out CodeReel!

---

### License & Commercial Use

- **CodeReel** (this skill, CLI, templates, built-in BGM & SFX): [MIT License](LICENSE) — free for personal and commercial use.
- **Embedded Remotion Engine**: Free for individuals, non-profits, and for-profit companies with up to 3 employees. For-profit companies with 4+ employees require a [Remotion Company License](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).
- *(Roadmap)* An optional Apache-2.0 rendering backend is planned for teams requiring zero third-party license restrictions at any company size.
