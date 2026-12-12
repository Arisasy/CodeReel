#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');
const SOURCE_ENGINE = path.join(SKILL_ROOT, 'engine');
const CACHE_ENGINE = path.join(os.homedir(), '.cache', 'codereel', 'engine');

function parseArgs(argv) {
  const [command, storyboardArg, ...rest] = argv;
  const flags = { draft: false, gif: false, out: '', local: false, noWatermark: false, res: '', fps: 0, gpu: true, concurrency: 10 };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === '--draft') flags.draft = true;
    else if (arg === '--gif') flags.gif = true;
    else if (arg === '--local') flags.local = true;
    else if (arg === '--no-watermark') flags.noWatermark = true;
    else if (arg === '--no-gpu') flags.gpu = false;
    else if (arg === '--res' && rest[i + 1]) flags.res = rest[++i];
    else if (arg === '--fps' && rest[i + 1]) flags.fps = parseInt(rest[++i], 10) || 0;
    else if (arg === '--concurrency' && rest[i + 1]) flags.concurrency = parseInt(rest[++i], 10) || 10;
    else if (arg === '--out' && rest[i + 1]) flags.out = rest[++i];
  }
  return { command, storyboardArg, flags };
}

function findBrowserExecutable() {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          ]
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];

  return candidates.find((p) => fs.existsSync(p)) || null;
}

function syncEngineDir(useLocal) {
  const targetDir = useLocal ? SOURCE_ENGINE : CACHE_ENGINE;
  if (!useLocal) {
    fs.mkdirSync(targetDir, { recursive: true });
    for (const entry of ['package.json', 'tsconfig.json', 'remotion.config.ts', 'src', 'public']) {
      const src = path.join(SOURCE_ENGINE, entry);
      const dst = path.join(targetDir, entry);
      if (fs.existsSync(src)) {
        fs.cpSync(src, dst, { recursive: true, force: true });
      }
    }
  }

  const nodeModules = path.join(targetDir, 'node_modules');
  if (!fs.existsSync(nodeModules)) {
    console.log(`[CodeReel] Installing Remotion engine dependencies in ${targetDir}...`);
    const res = spawnSync('npm', ['install', '--no-audit', '--no-fund'], {
      cwd: targetDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (res.status !== 0) {
      throw new Error('Failed to install Remotion engine dependencies.');
    }
  }
  return targetDir;
}

function stageFile(filePath, baseDir, stagedDir) {
  if (!filePath) return undefined;
  const resolved = path.isAbsolute(filePath) ? filePath : path.resolve(baseDir, filePath);
  if (!fs.existsSync(resolved)) {
    console.warn(`[CodeReel] Warning: asset not found: ${resolved}`);
    return undefined;
  }
  const hash = crypto.createHash('md5').update(resolved).digest('hex').slice(0, 8);
  const ext = path.extname(resolved);
  const base = path.basename(resolved, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
  const destName = `${base}-${hash}${ext}`;
  fs.copyFileSync(resolved, path.join(stagedDir, destName));
  return `.staged/${destName}`;
}

function hasCommand(cmd) {
  const probe = spawnSync(cmd, [cmd === 'ffmpeg' ? '-version' : '--version'], {
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
  return probe.status === 0;
}

function getAudioDurationSec(filePath) {
  const res = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8', shell: process.platform === 'win32' }
  );
  const val = parseFloat((res.stdout || '').trim());
  return Number.isFinite(val) && val > 0 ? val : null;
}

function estimateNarrationSec(text = '', mode = 'promo') {
  const clean = text.trim();
  if (!clean) return mode === 'promo' ? 3.2 : 4.5;
  const cjkRate = mode === 'promo' ? 5.2 : 3.8;
  const wordRate = mode === 'promo' ? 3.4 : 2.6;
  const cjkCount = (clean.match(/[\u4e00-\u9fff]/g) || []).length;
  const wordCount = clean.replace(/[\u4e00-\u9fff]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2.5, Math.ceil((cjkCount / cjkRate + wordCount / wordRate + 0.35) * 10) / 10);
}

function snapToBeat(durationSec, bpm) {
  const secPerBeat = 60 / bpm;
  const minBeats = 4; // >= 2.0s at 120 BPM
  const beats = Math.max(minBeats, Math.ceil(durationSec / secPerBeat));
  return Math.round(beats * secPerBeat * 1000) / 1000;
}

function prepareStoryboard(storyboardPath, engineDir, flags, options = {}) {
  const { skipTts = false } = options;
  const absStoryboard = path.resolve(storyboardPath);
  const baseDir = path.dirname(absStoryboard);
  const raw = JSON.parse(fs.readFileSync(absStoryboard, 'utf8'));

  const stagedDir = path.join(engineDir, 'public', '.staged');
  fs.rmSync(stagedDir, { recursive: true, force: true });
  fs.mkdirSync(stagedDir, { recursive: true });

  if (flags.noWatermark) raw.watermark = false;
  if (flags.res && ['1080p', '1440p', '4k'].includes(flags.res)) raw.resolution = flags.res;
  if (flags.fps && flags.fps >= 15 && flags.fps <= 60) raw.fps = flags.fps;
  if (raw.bgm?.file && !raw.bgm.file.startsWith('bgm/')) {
    raw.bgm.file = stageFile(raw.bgm.file, baseDir, stagedDir);
  }

  const useEdgeTts = !skipTts && raw.voice?.provider === 'edge-tts';
  if (useEdgeTts && !hasCommand('edge-tts')) {
    throw new Error('[CodeReel] edge-tts CLI is not installed. Install/upgrade edge-tts (>=7.3.0) or set voice.provider to "none".');
  }
  const padSec = raw.mode === 'promo' ? 0.25 : 0.55;
  const beatBpm = raw.bpm || (raw.beatSync ? 120 : 0);

  raw.scenes = raw.scenes.map((scene, idx) => {
    const next = { ...scene };
    if (next.image) {
      next.image = stageFile(next.image, baseDir, stagedDir);
    }
    if (next.leftImage) {
      next.leftImage = stageFile(next.leftImage, baseDir, stagedDir);
    }
    if (next.rightImage) {
      next.rightImage = stageFile(next.rightImage, baseDir, stagedDir);
    }
    if (next.video) {
      next.video = stageFile(next.video, baseDir, stagedDir);
    }
    if (next.audioFile) {
      next.audioFile = stageFile(next.audioFile, baseDir, stagedDir);
    } else if (useEdgeTts && next.narration) {
      const mp3Name = `tts-scene-${idx}.mp3`;
      const mp3Path = path.join(stagedDir, mp3Name);
      let ok = false;

      const voiceId = raw.voice?.voiceId || 'zh-CN-YunxiNeural';
      const rate = raw.voice?.rate || '+15%';
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        if (attempt > 0) {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, attempt * 1500);
        }
        const tts = spawnSync(
          'edge-tts',
          ['--voice', voiceId, `--rate=${rate}`, '--text', next.narration, '--write-media', mp3Path],
          { stdio: 'pipe', shell: false }
        );
        ok = tts.status === 0 && fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 1024;
      }

      if (!ok) {
        throw new Error(`[CodeReel] edge-tts failed for scene ${idx} after 3 attempts. Aborting to avoid silent or robotic fallback audio.`);
      }

      next.audioFile = `.staged/${mp3Name}`;
      const dur = getAudioDurationSec(mp3Path);
      if (dur && !next.durationSec) {
        next.durationSec = Math.ceil((dur + padSec) * 10) / 10;
      }
    }

    if (!next.durationSec) {
      next.durationSec = next.narration ? estimateNarrationSec(next.narration, raw.mode) : 3.5;
    }
    if (beatBpm > 0) {
      next.durationSec = snapToBeat(next.durationSec, beatBpm);
    }
    return next;
  });

  if (beatBpm > 0) {
    raw.bpm = beatBpm;
    raw.beatSync = true;
    console.log(`[CodeReel] Beat-locked timing enabled (${beatBpm} BPM, ${(60 / beatBpm).toFixed(2)}s/beat).`);
  }

  const propsPath = path.join(stagedDir, 'props.json');
  fs.writeFileSync(propsPath, JSON.stringify(raw, null, 2), 'utf8');
  return { raw, propsPath };
}

function quoteWinArgs(args) {
  if (process.platform !== 'win32') return args;
  return args.map((a) => (/\s/.test(a) ? `"${a}"` : a));
}

function main() {
  const { command, storyboardArg, flags } = parseArgs(process.argv.slice(2));
  if (!command || !storyboardArg || !['preview', 'peek', 'render'].includes(command)) {
    console.log('Usage:');
    console.log('  node bin/cli.mjs preview <storyboard.json> [--local]');
    console.log('  node bin/cli.mjs peek    <storyboard.json> [--out out/peek] [--local]');
    console.log('  node bin/cli.mjs render  <storyboard.json> [--out video.mp4] [--res 1080p|1440p|4k] [--fps 30|60] [--concurrency 10] [--draft] [--gif] [--no-gpu] [--no-watermark] [--local]');
    process.exit(1);
  }

  const engineDir = syncEngineDir(flags.local);
  const { raw, propsPath } = prepareStoryboard(storyboardArg, engineDir, flags, {
    skipTts: command === 'peek',
  });
  const browserExec = findBrowserExecutable();
  const remotionBin = path.join(engineDir, 'node_modules', '.bin', process.platform === 'win32' ? 'remotion.cmd' : 'remotion');
  const compositionId = raw.aspectRatio === '9:16' ? 'CodeReelVertical' : 'CodeReel';

  if (command === 'preview') {
    const args = ['studio', 'src/index.ts', '--props', propsPath];
    if (browserExec) args.push('--browser-executable', browserExec);
    spawnSync(remotionBin, quoteWinArgs(args), { cwd: engineDir, stdio: 'inherit', shell: process.platform === 'win32' });
    return;
  }

  if (command === 'peek') {
    const outDir = path.resolve(flags.out || 'out/peek');
    fs.mkdirSync(outDir, { recursive: true });
    const fps = raw.fps || 60;
    let cursorFrame = 0;
    console.log(`[CodeReel] Capturing peak keyframe stills for ${raw.scenes.length} scenes -> ${outDir}`);
    for (let idx = 0; idx < raw.scenes.length; idx++) {
      const scene = raw.scenes[idx];
      const durFrames = Math.max(15, Math.round((scene.durationSec || 5) * fps));
      const peakFrame = cursorFrame + Math.round(durFrames * 0.55);
      cursorFrame += durFrames;
      const num = String(idx + 1).padStart(2, '0');
      const stillOut = path.join(outDir, `scene-${num}-${scene.type}.png`);
      const stillArgs = [
        'still',
        'src/index.ts',
        compositionId,
        stillOut,
        '--frame',
        String(peakFrame),
        '--scale',
        '0.5',
        '--props',
        propsPath,
      ];
      if (browserExec) stillArgs.push('--browser-executable', browserExec);
      const res = spawnSync(remotionBin, quoteWinArgs(stillArgs), {
        cwd: engineDir,
        stdio: 'inherit',
        shell: process.platform === 'win32',
      });
      if (res.status !== 0) process.exit(res.status || 1);
    }
    console.log(`[CodeReel] Peek complete! Inspect PNGs in ${outDir} before rendering 4K.`);
    return;
  }

  const outFile = path.resolve(flags.out || (flags.draft ? 'draft.mp4' : 'trailer.mp4'));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });

  const renderArgs = ['render', 'src/index.ts', compositionId, outFile, '--props', propsPath, '--concurrency', String(flags.concurrency)];
  if (browserExec) renderArgs.push('--browser-executable', browserExec);
  if (flags.gpu) {
    renderArgs.push('--gl', 'angle', '--hardware-acceleration', 'if-possible');
  }
  if (flags.draft) {
    renderArgs.push('--scale', '0.5', '--every-nth-frame', '2');
  } else {
    renderArgs.push('--crf', '16', '--jpeg-quality', '92');
  }

  console.log(`[CodeReel] Rendering ${compositionId} -> ${outFile}`);
  const res = spawnSync(remotionBin, quoteWinArgs(renderArgs), {
    cwd: engineDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0) process.exit(res.status || 1);

  if (flags.gif && hasCommand('ffmpeg')) {
    const gifOut = outFile.replace(/\.mp4$/i, '.gif');
    console.log(`[CodeReel] Exporting lightweight GIF -> ${gifOut}`);
    spawnSync(
      'ffmpeg',
      ['-y', '-i', outFile, '-vf', 'fps=12,scale=800:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse', gifOut],
      { stdio: 'inherit', shell: process.platform === 'win32' }
    );
  }
}

main();
