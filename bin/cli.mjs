#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runCapture, runCaptureDaemon } from './capture.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');
const SOURCE_ENGINE = path.join(SKILL_ROOT, 'engine');
const CACHE_ENGINE = path.join(os.homedir(), '.cache', 'codereel', 'engine');

function parseArgs(argv) {
  const [command, storyboardArg, ...rest] = argv;
  const flags = {
    draft: false,
    gif: false,
    out: '',
    local: false,
    noWatermark: false,
    res: '',
    fps: 0,
    gpu: true,
    concurrency: 10,
    directions: '',
    loudnorm: true,
    qa: true,
  };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === '--draft') flags.draft = true;
    else if (arg === '--gif') flags.gif = true;
    else if (arg === '--local') flags.local = true;
    else if (arg === '--no-watermark') flags.noWatermark = true;
    else if (arg === '--no-gpu') flags.gpu = false;
    else if (arg === '--no-loudnorm') flags.loudnorm = false;
    else if (arg === '--no-qa') flags.qa = false;
    else if (arg === '--directions') {
      flags.directions = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : 'saas-dark,blueprint,swiss-bold';
    }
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
  const playwrightPkg = path.join(nodeModules, 'playwright-core', 'package.json');
  if (!fs.existsSync(nodeModules) || !fs.existsSync(playwrightPkg)) {
    console.log(`[CodeReel] Installing engine dependencies in ${targetDir}...`);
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
  const probe = spawnSync(cmd, [cmd === 'ffmpeg' || cmd === 'ffprobe' ? '-version' : '--version'], {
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

function normalizeAudioLoudness(mp4Path) {
  if (!hasCommand('ffmpeg') || !hasCommand('ffprobe')) return;
  const probe = spawnSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', mp4Path],
    { encoding: 'utf8', shell: false }
  );
  if (!(probe.stdout || '').includes('audio')) return;

  const tmpOut = mp4Path.replace(/\.mp4$/i, '.norm.mp4');
  console.log('[CodeReel] Mastering audio track to broadcast standard (-14 LUFS, TP -1.5 dB)...');
  const norm = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-i',
      mp4Path,
      '-c:v',
      'copy',
      '-af',
      'loudnorm=I=-14:TP=-1.5:LRA=11',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      tmpOut,
    ],
    { stdio: 'pipe', shell: false }
  );
  if (norm.status === 0 && fs.existsSync(tmpOut) && fs.statSync(tmpOut).size > 1024) {
    fs.renameSync(tmpOut, mp4Path);
    console.log('[CodeReel] Audio loudness normalized to -14 LUFS.');
  } else {
    try { fs.unlinkSync(tmpOut); } catch {}
  }
}

function runQaCheck(mp4Path) {
  const absMp4 = path.resolve(mp4Path);
  if (!fs.existsSync(absMp4)) {
    console.error(`[CodeReel QA] FAIL: File not found: ${absMp4}`);
    return false;
  }
  if (!hasCommand('ffprobe') || !hasCommand('ffmpeg')) {
    console.warn('[CodeReel QA] SKIP: ffprobe/ffmpeg not found on PATH.');
    return true;
  }

  const probe = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', absMp4],
    { encoding: 'utf8', shell: false }
  );
  if (probe.status !== 0) {
    console.error('[CodeReel QA] FAIL: Video file could not be decoded by ffprobe.');
    return false;
  }

  const meta = JSON.parse(probe.stdout || '{}');
  const vStream = (meta.streams || []).find((s) => s.codec_type === 'video');
  const aStream = (meta.streams || []).find((s) => s.codec_type === 'audio');
  if (!vStream) {
    console.error('[CodeReel QA] FAIL: No video stream found.');
    return false;
  }

  const duration = parseFloat(meta.format?.duration || '0');
  const sizeMB = (fs.statSync(absMp4).size / (1024 * 1024)).toFixed(2);
  const fpsParts = String(vStream.r_frame_rate || '30/1').split('/');
  const fpsVal = fpsParts.length === 2 ? Math.round((Number(fpsParts[0]) / Math.max(1, Number(fpsParts[1]))) * 10) / 10 : Number(fpsParts[0]);

  const blackScan = spawnSync(
    'ffmpeg',
    ['-i', absMp4, '-vf', 'blackdetect=d=0.4:pix_th=0.05', '-an', '-f', 'null', '-'],
    { encoding: 'utf8', shell: false }
  );
  const blackHits = ((blackScan.stderr || '').match(/black_start:/g) || []).length;

  console.log('\n[CodeReel QA] Automated Verification Report');
  console.log(`  File       : ${absMp4} (${sizeMB} MB)`);
  console.log(`  Video      : PASS (${vStream.width}x${vStream.height} @ ${fpsVal} fps, ${duration.toFixed(2)}s)`);
  console.log(`  Audio      : ${aStream ? `PASS (${aStream.codec_name}, ${aStream.sample_rate} Hz)` : 'INFO (silent / no audio track)'}`);
  console.log(`  BlackFrame : ${blackHits === 0 ? 'PASS (0 black stretches >= 0.4s)' : `WARN (${blackHits} dark stretch(es) detected)`}`);
  return true;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '_capture-daemon' && argv[1]) {
    await runCaptureDaemon(argv[1]);
    return;
  }
  if (argv[0] === 'capture') {
    await runCapture(argv.slice(1), {
      findBrowserExecutable,
      syncEngineDir,
      hasCommand,
      runQaCheck,
    });
    return;
  }

  const { command, storyboardArg, flags } = parseArgs(argv);
  if (!command || !storyboardArg || !['preview', 'peek', 'render', 'qa'].includes(command)) {
    console.log('Usage:');
    console.log('  node bin/cli.mjs capture <web|window|start|stop|list> [options]');
    console.log('  node bin/cli.mjs preview <storyboard.json> [--local]');
    console.log('  node bin/cli.mjs peek    <storyboard.json> [--directions saas-dark,blueprint,swiss-bold] [--out out/peek] [--local]');
    console.log('  node bin/cli.mjs render  <storyboard.json> [--out video.mp4] [--res 1080p|1440p|4k] [--fps 30|60] [--concurrency 10] [--draft] [--gif] [--no-gpu] [--no-loudnorm] [--no-qa] [--no-watermark] [--local]');
    console.log('  node bin/cli.mjs qa      <video.mp4>');
    process.exit(1);
  }

  if (command === 'qa') {
    const ok = runQaCheck(storyboardArg);
    process.exit(ok ? 0 : 1);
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

    if (flags.directions) {
      const themes = flags.directions.split(',').map((t) => t.trim()).filter(Boolean);
      const firstDur = Math.max(15, Math.round((raw.scenes[0]?.durationSec || 4) * fps));
      const peakFrame = Math.round(firstDur * 0.55);
      const dirFiles = [];
      console.log(`[CodeReel] Generating ${themes.length}-direction style board (${themes.join(', ')}) -> ${outDir}`);

      for (const themeName of themes) {
        const themedProps = { ...raw, theme: themeName };
        const themedPropsPath = path.join(path.dirname(propsPath), `props-${themeName}.json`);
        fs.writeFileSync(themedPropsPath, JSON.stringify(themedProps, null, 2), 'utf8');
        const stillOut = path.join(outDir, `dir-${themeName}.png`);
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
          themedPropsPath,
        ];
        if (browserExec) stillArgs.push('--browser-executable', browserExec);
        const res = spawnSync(remotionBin, quoteWinArgs(stillArgs), {
          cwd: engineDir,
          stdio: 'inherit',
          shell: process.platform === 'win32',
        });
        if (res.status !== 0) process.exit(res.status || 1);
        dirFiles.push(stillOut);
      }

      if (dirFiles.length >= 2 && hasCommand('ffmpeg')) {
        const boardOut = path.join(outDir, 'directions-board.png');
        const ffArgs = ['-y', '-loglevel', 'error'];
        for (const f of dirFiles) ffArgs.push('-i', f);
        ffArgs.push('-filter_complex', `hstack=inputs=${dirFiles.length}`, boardOut);
        const stitch = spawnSync('ffmpeg', ffArgs, { stdio: 'pipe', shell: false });
        if (stitch.status === 0) {
          console.log(`[CodeReel] Side-by-side style board saved -> ${boardOut}`);
        }
      }
      return;
    }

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

  if (!flags.draft && flags.loudnorm) {
    normalizeAudioLoudness(outFile);
  }

  if (flags.qa) {
    runQaCheck(outFile);
  }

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

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
