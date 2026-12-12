<p align="center">
  <img src="assets/social-preview.png" alt="CodeReel 封面" width="100%" />
</p>

<h1 align="center">CodeReel 🎬</h1>

<p align="center">
  <strong>一句话，把任何创意、代码仓库或知识点变成 4K 60fps 电影级视频。</strong>
</p>

<p align="center">
  <a href="README.md">English</a> | 简体中文
</p>

<p align="center">
  <img src="https://img.shields.io/badge/画质-2K%20%2F%204K%2060fps-22C55E?style=flat-square" alt="4K 60fps" />
  <img src="https://img.shields.io/badge/引擎-内嵌%20Remotion-6366F1?style=flat-square" alt="Remotion" />
  <img src="https://img.shields.io/badge/视觉-真实UI%20%2B%20Nano%20Banana%203-0EA5E9?style=flat-square" alt="视觉" />
  <img src="https://img.shields.io/badge/协议-MIT-F8FAFC?style=flat-square" alt="License" />
</p>

---

**CodeReel** 是一个开箱即用的 **AI Agent Skill**，无需手动剪辑、不污染业务仓库的 `package.json`，在本地即可将**开源项目、软件产品或课程知识点**自动渲染为 **2K / 4K 60fps** 高级宣传片或教学视频。

---

### 成片演示

> **说明**：受 GitHub 单个附件 10 MB 体积限制，下方演示为**压缩后的 1080p 30fps 预览版（< 8 MB）**；CodeReel 本地默认支持原生导出 **2K / 4K 60fps** 高码率无损质感成片。

#### 1. 宣传片模式（Promo）— 开源软件发布预告（真实界面截图 + 鼠标特写 + 云希播音）*（压缩后预览版）*

https://github.com/user-attachments/assets/f18d83c7-47d1-431f-80a8-aaab024dd7cc

#### 2. 教学模式（Tutorial）— 异步电机磁动势平衡精讲（Nano Banana 3 + 动态 T 型等效电路）*（压缩后预览版）*

https://github.com/user-attachments/assets/0670195d-5639-4f52-afd7-980d70558427

---

### 核心亮点

- **内置全自动截图与 60fps 录屏引擎（`capture web` & `capture window`）**：一行命令自动采集 **Web 2x 高清截图**与**带光标点击波纹的 60fps 动作录屏**（Playwright + CDP，复用本机 Chrome/Edge 零额外下载，支持 `--cdp` 接管已登录浏览器/Electron）；同时支持 **Windows 原生桌面软件净窗截图（自动裁去隐形阴影）与 FFmpeg 60fps 窗口录屏**（`ddagrab` → `gdigrab` → `printwindow` 三级容错 + `capture start/stop` 后台录屏）。
- **教学科普 0 积分无限配图**：面对知识点讲解或课程视频，自动调用 Google Flow 的 **Nano Banana 3**（0 积分）按时长批量生成风格统一的概念插画，与代码逐行聚光灯、Mermaid 流程图穿插呈现。
- **10 套电影级高颜值镜头组件库**：内置苹果发布会风 **Bento 多卡片网格（`bento-grid`）**、**性能数字跳动对比（`metric-counter`）**、**激光拉帘左右分屏对比（`split-compare`）**、真实 UI 镜头特写（`image-showcase`）、中英双语**动态电路原理图（`circuit-diagram`）**、代码逐行聚光灯、终端进度条、Mermaid 流程图、动能开场与雷达波纹结尾。
- **6 套差异化视觉主题 + 三方向风格选片板**：内置 `saas-dark`、**`blueprint`（工程蓝图风）**、**`whiteboard`（极简白板科普风）**、**`swiss-bold`（瑞士平面高对比风）**、`cyber-neon` 与 `editorial-light`；支持一行命令输出三方向并排对比图 `directions-board.png` 先选片再渲染。
- **广播级音频混音管线**：免费神经播音（`edge-tts >= 7.3.0` 3 次退避重试）、**口播期间 BGM 帧级自动避让（Auto-Ducking）**、导出自动 **−14 LUFS 响度标准化**、5 首免版权 BGM、120 BPM 拍点卡点与丝滑重制版转场音效（`whoosh` / `click` / `pop` / `rise` / `impact`）。
- **全流程自动化质检（`peek` & `qa`）**：渲染前秒级导出每幕峰值静图排错，渲染后自动执行技术体检（解码、分辨率、帧率、音轨与黑帧检测）。
- **双模式 + 横竖屏一键切换**：同时支持快节奏 **宣传片（`promo`）** 与 **教学讲解（`tutorial`）**，一套剧本无缝导出 `16:9`（B站/YouTube/GitHub/X）与 `9:16`（小红书/抖音/Shorts）。

---

### 1 行命令抄作业安装

**方式 1 — Skills CLI 一键安装（最推荐，兼容 Claude Code / Codex / Cursor / Antigravity）：**
```bash
npx skills add Arisasy/CodeReel
```

**方式 2 — Git Clone（Windows PowerShell）：**
```powershell
git clone https://github.com/Arisasy/CodeReel.git "$env:USERPROFILE\.agents\skills\CodeReel"
```

**方式 3 — Git Clone（macOS / Linux）：**
```bash
git clone https://github.com/Arisasy/CodeReel.git ~/.agents/skills/CodeReel
```

> 兼容 **Antigravity**、**Claude Code**、**Cursor**、**Codex** 等所有支持 `.agents/skills/`（`SKILL.md`）规范的 AI Agent。

#### 本地前置依赖
- **Node.js 18+** 与本机 **Chrome / Edge**（自动复用，无需重复下载 150MB 浏览器）
- **FFmpeg**（用于视频封装与可选 GIF 导出）
- **edge-tts >= 7.3.0**（免费免 Key 神经播音）：`pip install -U edge-tts`
- *（可选）* **Google Flow MCP**：用于 0 积分调用 **Nano Banana 3** 生成教学概念图与封面

---

### 使用方式

#### 1. 直接用自然语言指挥 Agent（推荐）
在任意项目或空白对话中直接提问：
> *“使用 CodeReel 给当前仓库做一个 30 秒的 4K 60fps 发布宣传片。”*
> *“使用 CodeReel 做一个 1 分钟的电机学教学视频，讲解异步电机磁动势平衡与励磁电流。”*

Agent 会先向你确认目标时长、分辨率（2K / 4K）和画幅，先出 `--draft` 草稿核对节奏，再渲染终版成片。

#### 2. 命令行直接调用
```bash
# 自动采集 Web 2x 高清截图与 60fps 脚本化动作录屏（复用本机 Chrome/Edge）
node bin/cli.mjs capture web https://your-app.com --dark --out out/assets/home.png
node bin/cli.mjs capture web --script examples/capture-web-flow.json --record --local --out out/assets

# 自动采集 Windows 原生桌面软件（自动去阴影净窗 PNG + 60fps FFmpeg 窗口录屏）
node bin/cli.mjs capture list
node bin/cli.mjs capture window --title "MyApp" --resize 1600x900 --out out/assets/window.png
node bin/cli.mjs capture window --title "MyApp" --record 6 --fps 60 --out out/assets/demo.mp4

# 三方向风格选片板（一次导出 3 套主题并排对比图）
node bin/cli.mjs peek examples/promo.storyboard.json --directions saas-dark,blueprint,swiss-bold --local --out out/directions

# 秒级关键帧抽检（渲染 4K 前先导出每幕峰值截图检查排版）
node bin/cli.mjs peek examples/promo.storyboard.json --local --out out/peek

# 独立执行成片技术体检（查分辨率、帧率、音轨与黑帧）
node bin/cli.mjs qa out/trailer-4k.mp4

# 打开 Remotion Studio 实时预览
node bin/cli.mjs preview examples/promo.storyboard.json --local

# 快速草稿（~20 秒出片，含完整音频与动效，用于核对节奏与文案）
node bin/cli.mjs render examples/promo.storyboard.json --draft --out out/draft.mp4

# 导出 2K 或 4K 60fps 正式成片（默认 GPU 加速 + 10 并发）
node bin/cli.mjs render examples/promo.storyboard.json --res 1440p --fps 60 --out out/trailer-2k.mp4
node bin/cli.mjs render examples/promo.storyboard.json --res 4k --fps 60 --out out/trailer-4k.mp4
```

---

### 内置 5 首免版权 BGM

| 路径 | 曲风 | 推荐场景 |
| :--- | :--- | :--- |
| `bgm/cyber-pulse.mp3` | 120 BPM 赛博脉冲电子 | 快节奏 30 秒高燃发版宣传片 |
| `bgm/upbeat-launch.mp3` | 116 BPM 轻快活力发布 | 开源新作上线、社交媒体首发 |
| `bgm/ambient-tech.mp3` | 温暖科技合成器 | 通用 SaaS / 开发者工具百搭 |
| `bgm/lofi-coding.mp3` | 84 BPM 沉浸 Lo-Fi 电钢 | 源码解析、知识科普与教学视频 |
| `bgm/minimal-piano.mp3` | 极简清透钢琴 | 极简效率工具、浅色设计类软件 |

---

### 作者寄语

你好！**CodeReel 是我借助 AI 做出来的第一个产品。**

做它的初衷很简单，就是希望能帮大家更轻松地把自己的代码、想法或知识点变成精致的视频。因为是我的第一个项目，体验和细节上肯定还有很多不成熟的地方。

如果你在使用过程中遇到任何问题，或者觉得哪些动效、功能还可以做得更好，非常欢迎提 Issue 或留言告诉我。每一条建议我都会认真看，也会尽我所能去一步步改进和完善。由衷感谢你的关注与支持！

---

### 开源协议与商用说明

- **CodeReel 本体**（Skill、CLI、动画模板、内置 BGM 与 SFX 音效）：采用 [MIT 协议](LICENSE)，个人与商业项目均可免费使用与修改。
- **内嵌 Remotion 渲染引擎**：根据 Remotion 官方协议，对个人、非营利组织及 **3 人及以下的小微营利团队完全免费**；4 人及以上的营利性企业商用需遵循 [Remotion Company License](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md)。
- *（后续规划）* 未来版本计划支持可选的 Apache-2.0 渲染后端，方便各类企业无限制商用。
