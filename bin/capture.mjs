import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIN_PS_SCRIPT = path.join(__dirname, 'win-capture.ps1');

function getShellExe() {
  if (process.platform !== 'win32') return null;
  const pwsh = spawnSync('pwsh', ['-Version'], { stdio: 'ignore', shell: false });
  return pwsh.status === 0 ? 'pwsh' : 'powershell';
}

function parseCaptureFlags(args) {
  const positionals = [];
  const flags = {
    out: '',
    script: '',
    record: '',
    viewport: '',
    scale: 2,
    fullPage: false,
    wait: '',
    dark: false,
    cdp: '',
    cursor: true,
    local: false,
    title: '',
    process: '',
    launch: '',
    resize: '',
    fps: 60,
    method: 'auto',
    session: '',
  };

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--out' && args[i + 1]) flags.out = args[++i];
    else if (a === '--script' && args[i + 1]) flags.script = args[++i];
    else if (a === '--record') {
      flags.record = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : 'true';
    } else if (a === '--viewport' && args[i + 1]) flags.viewport = args[++i];
    else if (a === '--scale' && args[i + 1]) flags.scale = Number(args[++i]) || 2;
    else if (a === '--full-page') flags.fullPage = true;
    else if (a === '--wait' && args[i + 1]) flags.wait = args[++i];
    else if (a === '--dark') flags.dark = true;
    else if (a === '--cdp' && args[i + 1]) flags.cdp = args[++i];
    else if (a === '--no-cursor') flags.cursor = false;
    else if (a === '--cursor') flags.cursor = true;
    else if (a === '--local') flags.local = true;
    else if (a === '--title' && args[i + 1]) flags.title = args[++i];
    else if (a === '--process' && args[i + 1]) flags.process = args[++i];
    else if (a === '--launch' && args[i + 1]) flags.launch = args[++i];
    else if (a === '--resize' && args[i + 1]) flags.resize = args[++i];
    else if (a === '--fps' && args[i + 1]) flags.fps = parseInt(args[++i], 10) || 60;
    else if (a === '--method' && args[i + 1]) flags.method = args[++i];
    else if (a === '--session' && args[i + 1]) flags.session = args[++i];
    else if (!a.startsWith('--')) positionals.push(a);
  }
  return { positionals, flags };
}

function parseDimensions(spec, fallbackW, fallbackH) {
  const m = String(spec || '').match(/^(\d+)x(\d+)$/i);
  if (!m) return { width: fallbackW, height: fallbackH };
  return { width: parseInt(m[1], 10), height: parseInt(m[2], 10) };
}

function runWinPs(psArgs) {
  const shell = getShellExe();
  const res = spawnSync(
    shell,
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', WIN_PS_SCRIPT, ...psArgs],
    { encoding: 'utf8', shell: false }
  );
  if (res.status !== 0) {
    throw new Error((res.stderr || res.stdout || `win-capture.ps1 failed (exit ${res.status})`).trim());
  }
  const lines = (res.stdout || '').trim().split(/\r?\n/).filter(Boolean);
  const lastLine = lines[lines.length - 1] || '{}';
  return JSON.parse(lastLine);
}

const VIRTUAL_CURSOR_SCRIPT = `(() => {
  if (window.__codereelCursorInit) return;
  window.__codereelCursorInit = true;
  const style = document.createElement('style');
  style.textContent = \`
    #__cr_cursor {
      position: fixed; z-index: 2147483647; pointer-events: none;
      width: 24px; height: 24px; border-radius: 9999px;
      border: 2.5px solid #22C55E; background: rgba(34, 197, 94, 0.22);
      box-shadow: 0 0 0 4px rgba(15, 23, 42, 0.35), 0 8px 22px rgba(0, 0, 0, 0.35);
      transform: translate(-50%, -50%); transition: transform 120ms ease-out;
      left: -100px; top: -100px;
    }
    #__cr_cursor.clicking { transform: translate(-50%, -50%) scale(0.75); background: rgba(34, 197, 94, 0.48); }
    .__cr_ripple {
      position: fixed; z-index: 2147483646; pointer-events: none;
      width: 18px; height: 18px; border-radius: 9999px;
      border: 2px solid #22C55E; transform: translate(-50%, -50%) scale(0.5);
      opacity: 0.9; transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out;
    }
  \`;
  const mount = () => {
    if (!document.head || !document.body) return;
    if (!document.getElementById('__cr_cursor')) {
      document.head.appendChild(style);
      const el = document.createElement('div');
      el.id = '__cr_cursor';
      document.body.appendChild(el);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.__codereelMoveCursor = (x, y) => {
    mount();
    const el = document.getElementById('__cr_cursor');
    if (el) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
  };
  window.__codereelClickCursor = (x, y) => {
    mount();
    const el = document.getElementById('__cr_cursor');
    if (el) {
      el.style.left = x + 'px'; el.style.top = y + 'px';
      el.classList.add('clicking');
      setTimeout(() => el.classList.remove('clicking'), 160);
    }
    const r = document.createElement('div');
    r.className = '__cr_ripple';
    r.style.left = x + 'px'; r.style.top = y + 'px';
    document.body.appendChild(r);
    requestAnimationFrame(() => {
      r.style.transform = 'translate(-50%, -50%) scale(3.2)';
      r.style.opacity = '0';
    });
    setTimeout(() => r.remove(), 460);
  };
})();`;

async function glideCursor(page, state, toX, toY, showCursor) {
  const fromX = state.x ?? toX - 140;
  const fromY = state.y ?? toY - 90;
  const steps = 16;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const x = Math.round(fromX + (toX - fromX) * ease);
    const y = Math.round(fromY + (toY - fromY) * ease);
    await page.mouse.move(x, y);
    if (showCursor) {
      await page.evaluate(([cx, cy]) => window.__codereelMoveCursor?.(cx, cy), [x, y]);
    }
    await page.waitForTimeout(16);
  }
  state.x = toX;
  state.y = toY;
}

async function resolveTargetCenter(page, action) {
  const loc = action.selector
    ? page.locator(action.selector).first()
    : action.text
      ? page.getByText(action.text, { exact: Boolean(action.exact) }).first()
      : null;
  if (!loc) throw new Error(`Action "${action.type}" requires "selector" or "text".`);
  await loc.waitFor({ state: 'visible', timeout: action.timeout || 15000 });
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  if (!box) throw new Error(`Target element has no bounding box: ${action.selector || action.text}`);
  return { loc, x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}

async function captureWeb(positionals, flags, helpers) {
  const { findBrowserExecutable, syncEngineDir, hasCommand, runQaCheck } = helpers;
  const engineDir = syncEngineDir(flags.local);
  const req = createRequire(path.join(engineDir, 'package.json'));
  let playwright;
  try {
    playwright = req('playwright-core');
  } catch {
    throw new Error(`[CodeReel Capture] playwright-core not found in ${engineDir}. Run "npm install" in engine directory.`);
  }

  let flow = null;
  if (flags.script) {
    const rawFlow = JSON.parse(fs.readFileSync(path.resolve(flags.script), 'utf8'));
    flow = Array.isArray(rawFlow) ? { actions: rawFlow } : rawFlow;
  }

  const targetUrl = positionals[0] || flow?.url || '';
  if (!targetUrl && !flags.cdp && !(flow?.actions || []).some((a) => a.type === 'goto')) {
    throw new Error('Usage: node bin/cli.mjs capture web <url> [--script flow.json] [--record [out.mp4]] [--out path]');
  }

  const isRecording = Boolean(flags.record || flow?.record);
  const vp = parseDimensions(flags.viewport || flow?.viewport, isRecording ? 1920 : 1440, isRecording ? 1080 : 900);
  const scale = Number(flow?.scale || flags.scale || 2);
  const showCursor = isRecording && (flow?.cursor !== false) && flags.cursor;
  const dark = Boolean(flags.dark || flow?.dark);
  const waitMs = flags.wait !== '' ? parseInt(flags.wait, 10) : (flow?.waitMs ?? 1000);

  const outArg = flags.out || 'out/capture';
  const outIsPng = /\.png$/i.test(outArg);
  const outIsMp4 = /\.mp4$/i.test(outArg);
  const outDir = outIsPng || outIsMp4 ? path.dirname(path.resolve(outArg)) : path.resolve(outArg);
  fs.mkdirSync(outDir, { recursive: true });

  const recordOutMp4 = isRecording
    ? path.resolve(
        flags.record && flags.record !== 'true'
          ? flags.record
          : outIsMp4
            ? outArg
            : path.join(outDir, 'web-demo.mp4')
      )
    : null;
  if (isRecording && !hasCommand('ffmpeg')) {
    throw new Error('[CodeReel Capture] ffmpeg on PATH is required for --record.');
  }

  const browserExec = findBrowserExecutable();
  let browser = null;
  let context = null;
  let page = null;
  let ownBrowser = false;
  let recorder = null;

  async function startCdpScreencast(targetPage, outMp4, targetFps) {
    fs.mkdirSync(path.dirname(outMp4), { recursive: true });
    const cdp = await targetPage.context().newCDPSession(targetPage);
    let latestFrame = null;
    let ffErr = '';
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        String(targetFps),
        '-i',
        'pipe:0',
        '-vf',
        'scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '16',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        outMp4,
      ],
      { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true }
    );
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });
    const ffExit = new Promise((resolve) => ff.on('close', (code) => resolve(code)));

    cdp.on('Page.screencastFrame', (ev) => {
      latestFrame = Buffer.from(ev.data, 'base64');
      cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {});
    });

    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 92,
      maxWidth: vp.width,
      maxHeight: vp.height,
      everyNthFrame: 1,
    });

    const intervalMs = 1000 / targetFps;
    const startTs = Date.now();
    let written = 0;
    let stopped = false;

    // Wall-clock frame pacer keeps exact 1:1 real-time playback speed even on static UI pauses
    const pump = setInterval(() => {
      if (stopped || !latestFrame || !ff.stdin.writable) return;
      const expected = Math.max(written + 1, Math.floor((Date.now() - startTs) / intervalMs) + 1);
      const count = Math.min(4, expected - written);
      for (let i = 0; i < count; i++) {
        ff.stdin.write(latestFrame);
        written++;
      }
    }, Math.max(10, Math.floor(intervalMs / 2)));

    return {
      async stop() {
        stopped = true;
        clearInterval(pump);
        try { await cdp.send('Page.stopScreencast'); } catch {}
        if (written === 0 && latestFrame && ff.stdin.writable) {
          for (let i = 0; i < Math.max(15, targetFps); i++) ff.stdin.write(latestFrame);
        }
        try { ff.stdin.end(); } catch {}
        const code = await ffExit;
        if (code !== 0) {
          throw new Error(`ffmpeg web screencast failed (exit ${code}): ${ffErr.trim()}`);
        }
      },
    };
  }

  try {
    if (flags.cdp) {
      console.log(`[CodeReel Capture] Connecting over CDP -> ${flags.cdp}`);
      browser = await playwright.chromium.connectOverCDP(flags.cdp);
      context = browser.contexts()[0] || (await browser.newContext({ viewport: vp, deviceScaleFactor: scale }));
      page = await context.newPage();
      await page.setViewportSize(vp);
    } else {
      if (!browserExec) {
        throw new Error('[CodeReel Capture] Chrome/Edge executable not found. Install Chrome or Edge, or use --cdp.');
      }
      console.log(`[CodeReel Capture] Launching headless Chrome (${vp.width}x${vp.height}${isRecording ? `, recording @ ${flags.fps || 60}fps` : `, ${scale}x PNG`})...`);
      browser = await playwright.chromium.launch({
        executablePath: browserExec,
        headless: true,
        args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
      });
      ownBrowser = true;
      context = await browser.newContext({
        viewport: vp,
        deviceScaleFactor: isRecording ? 1 : scale,
        colorScheme: dark ? 'dark' : 'light',
      });
      page = await context.newPage();
    }

    if (showCursor) {
      await page.addInitScript(VIRTUAL_CURSOR_SCRIPT);
    }

    const cursorState = { x: Math.round(vp.width * 0.5), y: Math.round(vp.height * 0.5) };
    const savedShots = [];

    if (targetUrl) {
      console.log(`[CodeReel Capture] Navigating -> ${targetUrl}`);
      await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 }).catch(() =>
        page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 })
      );
      if (waitMs > 0) await page.waitForTimeout(waitMs);
    }

    if (isRecording) {
      recorder = await startCdpScreencast(page, recordOutMp4, flags.fps || 60);
      await page.waitForTimeout(250);
    }

    const actions = flow?.actions || [];
    if (actions.length === 0) {
      const pngPath = outIsPng ? path.resolve(outArg) : path.join(outDir, 'page.png');
      await page.screenshot({ path: pngPath, fullPage: flags.fullPage });
      savedShots.push(pngPath);
      console.log(`[CodeReel Capture] Screenshot saved -> ${pngPath}`);
      if (isRecording) {
        await page.waitForTimeout(1500);
      }
    } else {
      for (let i = 0; i < actions.length; i++) {
        const act = actions[i];
        if (act.type === 'goto') {
          await page.goto(act.url, { waitUntil: act.waitUntil || 'networkidle', timeout: 30000 }).catch(() =>
            page.goto(act.url, { waitUntil: 'domcontentloaded', timeout: 30000 })
          );
        } else if (act.type === 'wait') {
          await page.waitForTimeout(act.ms || 800);
        } else if (act.type === 'waitFor') {
          await page.locator(act.selector).first().waitFor({ state: 'visible', timeout: act.timeout || 15000 });
        } else if (act.type === 'hover') {
          const { x, y } = await resolveTargetCenter(page, act);
          await glideCursor(page, cursorState, x, y, showCursor);
        } else if (act.type === 'click') {
          const { loc, x, y } = await resolveTargetCenter(page, act);
          await glideCursor(page, cursorState, x, y, showCursor);
          if (showCursor) {
            await page.evaluate(([cx, cy]) => window.__codereelClickCursor?.(cx, cy), [x, y]);
          }
          await loc.click();
          await page.waitForTimeout(act.afterMs ?? 350);
        } else if (act.type === 'fill') {
          const { loc, x, y } = await resolveTargetCenter(page, act);
          await glideCursor(page, cursorState, x, y, showCursor);
          if (showCursor) {
            await page.evaluate(([cx, cy]) => window.__codereelClickCursor?.(cx, cy), [x, y]);
          }
          await loc.click();
          if (act.clear !== false) await loc.fill('');
          await page.keyboard.type(String(act.value ?? ''), { delay: act.delay ?? (isRecording ? 45 : 5) });
          await page.waitForTimeout(act.afterMs ?? 300);
        } else if (act.type === 'press') {
          await page.keyboard.press(act.key || 'Enter');
          await page.waitForTimeout(act.afterMs ?? 300);
        } else if (act.type === 'scroll') {
          const dy = Number(act.y ?? act.deltaY ?? 500);
          const steps = act.smooth === false ? 1 : 18;
          for (let s = 0; s < steps; s++) {
            await page.mouse.wheel(0, dy / steps);
            await page.waitForTimeout(25);
          }
          await page.waitForTimeout(act.afterMs ?? 350);
        } else if (act.type === 'shot') {
          const rawName = act.name || `shot-${String(savedShots.length + 1).padStart(2, '0')}.png`;
          const fileName = rawName.endsWith('.png') ? rawName : `${rawName}.png`;
          const shotPath = path.join(outDir, fileName);
          await page.screenshot({ path: shotPath, fullPage: Boolean(act.fullPage) });
          savedShots.push(shotPath);
          console.log(`[CodeReel Capture] Shot saved -> ${shotPath}`);
        }
      }
      if (isRecording) {
        await page.waitForTimeout(500);
      }
    }

    if (recorder) {
      await recorder.stop();
      recorder = null;
      console.log(`[CodeReel Capture] Web recording saved -> ${recordOutMp4}`);
      runQaCheck(recordOutMp4);
    }

    if (ownBrowser) {
      await context.close();
      await browser.close();
    } else if (page) {
      await page.close();
    }
    browser = null;
    context = null;
  } finally {
    if (recorder) {
      try { await recorder.stop(); } catch {}
    }
    if (ownBrowser && browser) {
      try { await browser.close(); } catch {}
    }
  }
}

function buildFfmpegWindowArgs(method, info, fps, outPath, durationSec) {
  const durArgs = durationSec > 0 ? ['-t', String(durationSec)] : [];
  if (method === 'ddagrab') {
    return [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      `ddagrab=framerate=${fps}:offset_x=${info.left}:offset_y=${info.top}:video_size=${info.width}x${info.height}:draw_mouse=1`,
      ...durArgs,
      '-vf',
      'hwdownload,format=bgra,format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '18',
      '-movflags',
      '+faststart',
      outPath,
    ];
  }
  return [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'gdigrab',
    '-framerate',
    String(fps),
    '-offset_x',
    String(info.left),
    '-offset_y',
    String(info.top),
    '-video_size',
    `${info.width}x${info.height}`,
    '-draw_mouse',
    '1',
    '-i',
    'desktop',
    ...durArgs,
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    outPath,
  ];
}

function resolveWindowsMethodChain(requested) {
  if (requested === 'ddagrab') return ['ddagrab'];
  if (requested === 'gdigrab') return ['gdigrab'];
  if (requested === 'printwindow') return ['printwindow'];
  return ['ddagrab', 'gdigrab', 'printwindow'];
}

function recordWindowSync(info, outPath, durationSec, fps, requestedMethod) {
  const chain = resolveWindowsMethodChain(requestedMethod);
  const errors = [];
  for (const method of chain) {
    if (method === 'printwindow') {
      const pwFps = Math.min(fps, 30);
      console.log(`[CodeReel Capture] Recording "${info.title}" (${info.width}x${info.height} @ ${pwFps}fps, method=printwindow) for ${durationSec}s...`);
      const res = runWinPs([
        '-Action', 'record-pw',
        '-Hwnd', String(info.hwnd),
        '-Out', outPath,
        '-Duration', String(durationSec),
        '-Fps', String(pwFps),
      ]);
      return res;
    }

    console.log(`[CodeReel Capture] Recording "${info.title}" (${info.width}x${info.height} @ ${fps}fps, method=${method}) for ${durationSec}s...`);
    const ff = spawnSync('ffmpeg', buildFfmpegWindowArgs(method, info, fps, outPath, durationSec), {
      encoding: 'utf8',
      shell: false,
    });
    if (ff.status === 0 && fs.existsSync(outPath) && fs.statSync(outPath).size > 2048) {
      return { ok: true, out: outPath, width: info.width, height: info.height, fps, method };
    }
    errors.push(`${method}: ${(ff.stderr || '').trim().split(/\r?\n/)[0] || `exit ${ff.status}`}`);
    try { fs.unlinkSync(outPath); } catch {}
  }
  throw new Error(`[CodeReel Capture] All window recording methods failed:\n  ${errors.join('\n  ')}`);
}

async function captureWindow(flags, helpers) {
  const { hasCommand, runQaCheck } = helpers;
  if (process.platform !== 'win32') {
    if (process.platform === 'darwin' && !flags.record) {
      const outPath = path.resolve(flags.out || 'out/capture/window.png');
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      const res = spawnSync('screencapture', ['-x', outPath], { stdio: 'inherit' });
      if (res.status !== 0) throw new Error('macOS screencapture failed.');
      console.log(`[CodeReel Capture] Screenshot saved -> ${outPath}`);
      return;
    }
    throw new Error('[CodeReel Capture] Native window capture currently supports Windows (Win32 + FFmpeg). Use "capture web" on Linux/macOS.');
  }

  if (!flags.title && !flags.process && !flags.launch) {
    throw new Error('Usage: node bin/cli.mjs capture window --title "<title>" | --process "<name>" [--launch "<cmd>"] [--resize 1600x900] [--record 6 --fps 60] --out <path>');
  }

  const waitSec = flags.wait !== '' ? Number(flags.wait) : (flags.launch ? 2.5 : 0.5);
  const psCommon = [];
  if (flags.title) psCommon.push('-Title', flags.title);
  if (flags.process) psCommon.push('-Process', flags.process);
  if (flags.launch) psCommon.push('-Launch', flags.launch);
  if (flags.resize) psCommon.push('-Resize', flags.resize);
  psCommon.push('-WaitSec', String(waitSec));

  if (!flags.record) {
    const outPath = path.resolve(flags.out || 'out/capture/window.png');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const res = runWinPs(['-Action', 'shot', ...psCommon, '-Out', outPath]);
    console.log(`[CodeReel Capture] Clean window PNG saved -> ${res.out} (${res.width}x${res.height}, method=${res.method})`);
    return;
  }

  if (!hasCommand('ffmpeg')) {
    throw new Error('[CodeReel Capture] ffmpeg is required for window recording.');
  }
  const durationSec = Math.max(1, Number(flags.record) || 5);
  const outPath = path.resolve(flags.out || 'out/capture/window.mp4');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const info = runWinPs(['-Action', 'info', ...psCommon]);
  const res = recordWindowSync(info, outPath, durationSec, flags.fps || 60, flags.method || 'auto');
  console.log(`[CodeReel Capture] Window recording saved -> ${res.out} (${res.width}x${res.height}, method=${res.method})`);
  runQaCheck(outPath);
}

async function captureList() {
  if (process.platform !== 'win32') {
    throw new Error('[CodeReel Capture] "capture list" is currently supported on Windows.');
  }
  const wins = runWinPs(['-Action', 'list']);
  const arr = Array.isArray(wins) ? wins : [];
  if (arr.length === 0) {
    console.log('[CodeReel Capture] No visible top-level windows found in current desktop session.');
    return;
  }
  console.log(`[CodeReel Capture] Visible windows (${arr.length}):`);
  for (const w of arr) {
    console.log(`  [${w.process}] "${w.title}" (${w.width}x${w.height} @ ${w.left},${w.top})`);
  }
}

function getSessionFile(flags) {
  return path.resolve(flags.session || path.join(os.tmpdir(), 'codereel-capture-session.json'));
}

async function captureStart(flags, helpers) {
  const { hasCommand } = helpers;
  if (process.platform !== 'win32') {
    throw new Error('[CodeReel Capture] "capture start/stop" is currently supported on Windows.');
  }
  if (!hasCommand('ffmpeg')) {
    throw new Error('[CodeReel Capture] ffmpeg is required for window recording.');
  }
  if (!flags.title && !flags.process && !flags.launch) {
    throw new Error('Usage: node bin/cli.mjs capture start --title "<title>" [--process "<name>"] [--resize 1600x900] [--fps 60] --out demo.mp4');
  }

  const sessionPath = getSessionFile(flags);
  if (fs.existsSync(sessionPath)) {
    throw new Error(`[CodeReel Capture] Active recording session already exists (${sessionPath}). Run "capture stop" first.`);
  }

  const psCommon = [];
  if (flags.title) psCommon.push('-Title', flags.title);
  if (flags.process) psCommon.push('-Process', flags.process);
  if (flags.launch) psCommon.push('-Launch', flags.launch);
  if (flags.resize) psCommon.push('-Resize', flags.resize);
  psCommon.push('-WaitSec', String(flags.wait !== '' ? Number(flags.wait) : 0.5));

  const info = runWinPs(['-Action', 'info', ...psCommon]);
  const outPath = path.resolve(flags.out || 'out/capture/recording.mp4');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const stopFile = `${sessionPath}.stop`;
  const doneFile = `${sessionPath}.done`;
  try { fs.unlinkSync(stopFile); } catch {}
  try { fs.unlinkSync(doneFile); } catch {}

  const state = {
    info,
    outPath,
    fps: flags.fps || 60,
    method: flags.method || 'auto',
    stopFile,
    doneFile,
    startedAt: Date.now(),
  };
  fs.writeFileSync(sessionPath, JSON.stringify(state, null, 2), 'utf8');

  const cliEntry = path.join(__dirname, 'cli.mjs');
  const child = spawn(process.execPath, [cliEntry, '_capture-daemon', sessionPath], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();

  // Wait briefly to confirm daemon launched cleanly
  const waitUntil = Date.now() + 2500;
  let startedMethod = null;
  while (Date.now() < waitUntil) {
    if (fs.existsSync(doneFile)) {
      const done = JSON.parse(fs.readFileSync(doneFile, 'utf8'));
      try { fs.unlinkSync(sessionPath); } catch {}
      try { fs.unlinkSync(doneFile); } catch {}
      throw new Error(`[CodeReel Capture] Background recorder exited early: ${done.error || 'unknown error'}`);
    }
    try {
      const latest = JSON.parse(fs.readFileSync(sessionPath, 'utf8'));
      if (latest.activeMethod) {
        startedMethod = latest.activeMethod;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }

  console.log(`[CodeReel Capture] Recording started -> ${outPath} (window="${info.title}", ${info.width}x${info.height}, method=${startedMethod || 'starting'})`);
  console.log('[CodeReel Capture] Run your UI actions, then execute: node bin/cli.mjs capture stop');
}

async function captureStop(flags, helpers) {
  const { runQaCheck } = helpers;
  const sessionPath = getSessionFile(flags);
  if (!fs.existsSync(sessionPath)) {
    throw new Error(`[CodeReel Capture] No active recording session found (${sessionPath}).`);
  }
  const state = JSON.parse(fs.readFileSync(sessionPath, 'utf8'));
  fs.writeFileSync(state.stopFile, 'stop', 'utf8');

  const deadline = Date.now() + 15000;
  let done = null;
  while (Date.now() < deadline) {
    if (fs.existsSync(state.doneFile)) {
      done = JSON.parse(fs.readFileSync(state.doneFile, 'utf8'));
      break;
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  try { fs.unlinkSync(state.stopFile); } catch {}
  try { fs.unlinkSync(state.doneFile); } catch {}
  try { fs.unlinkSync(sessionPath); } catch {}

  if (!done || !done.ok) {
    throw new Error(`[CodeReel Capture] Recorder stop failed: ${done?.error || 'timed out waiting for recorder finalize'}`);
  }
  console.log(`[CodeReel Capture] Recording finalized -> ${state.outPath} (method=${done.method})`);
  runQaCheck(state.outPath);
}

export async function runCaptureDaemon(sessionPath) {
  const state = JSON.parse(fs.readFileSync(sessionPath, 'utf8'));
  const chain = resolveWindowsMethodChain(state.method);
  const errors = [];

  for (const method of chain) {
    try {
      if (method === 'printwindow') {
        state.activeMethod = 'printwindow';
        fs.writeFileSync(sessionPath, JSON.stringify(state, null, 2), 'utf8');
        const pwFps = Math.min(state.fps || 30, 30);
        const shell = getShellExe();
        const res = spawnSync(
          shell,
          [
            '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', WIN_PS_SCRIPT,
            '-Action', 'record-pw',
            '-Hwnd', String(state.info.hwnd),
            '-Out', state.outPath,
            '-Fps', String(pwFps),
            '-StopFile', state.stopFile,
          ],
          { encoding: 'utf8', shell: false }
        );
        if (res.status === 0 && fs.existsSync(state.outPath) && fs.statSync(state.outPath).size > 2048) {
          fs.writeFileSync(state.doneFile, JSON.stringify({ ok: true, method: 'printwindow' }), 'utf8');
          return;
        }
        errors.push(`printwindow: ${(res.stderr || res.stdout || '').trim()}`);
        continue;
      }

      const ffArgs = buildFfmpegWindowArgs(method, state.info, state.fps || 60, state.outPath, 0);
      const result = await new Promise((resolve) => {
        const proc = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
        let stderr = '';
        let stopped = false;
        let promoted = false;
        const launchedAt = Date.now();
        proc.stderr.on('data', (d) => { stderr += d.toString(); });

        const timer = setInterval(() => {
          if (!promoted && proc.exitCode === null && Date.now() - launchedAt >= 450) {
            promoted = true;
            state.activeMethod = method;
            try { fs.writeFileSync(sessionPath, JSON.stringify(state, null, 2), 'utf8'); } catch {}
          }
          if (!stopped && fs.existsSync(state.stopFile)) {
            stopped = true;
            try { proc.stdin.write('q\n'); proc.stdin.end(); } catch {}
          }
        }, 120);

        proc.on('close', (code) => {
          clearInterval(timer);
          resolve({ code, stderr });
        });
      });

      if (result.code === 0 && fs.existsSync(state.outPath) && fs.statSync(state.outPath).size > 2048) {
        fs.writeFileSync(state.doneFile, JSON.stringify({ ok: true, method }), 'utf8');
        return;
      }
      errors.push(`${method}: ${result.stderr.trim().split(/\r?\n/)[0] || `exit ${result.code}`}`);
      try { fs.unlinkSync(state.outPath); } catch {}
    } catch (err) {
      errors.push(`${method}: ${err.message}`);
    }
  }

  fs.writeFileSync(state.doneFile, JSON.stringify({ ok: false, error: errors.join(' | ') }), 'utf8');
}

export async function runCapture(args, helpers) {
  const [subcmd, ...rest] = args;
  const { positionals, flags } = parseCaptureFlags(rest);

  if (subcmd === 'web') {
    await captureWeb(positionals, flags, helpers);
  } else if (subcmd === 'window') {
    await captureWindow(flags, helpers);
  } else if (subcmd === 'list') {
    await captureList();
  } else if (subcmd === 'start') {
    await captureStart(flags, helpers);
  } else if (subcmd === 'stop') {
    await captureStop(flags, helpers);
  } else {
    console.log('Usage:');
    console.log('  node bin/cli.mjs capture web    <url> [--script flow.json] [--record [out.mp4]] [--viewport 1440x900] [--dark] [--cdp http://127.0.0.1:9222] [--out dir|file.png] [--local]');
    console.log('  node bin/cli.mjs capture window --title "<title>" | --process "<name>" [--launch "<cmd>"] [--resize 1600x900] [--record <sec>] [--fps 60] [--method auto|ddagrab|gdigrab|printwindow] --out <file.png|mp4>');
    console.log('  node bin/cli.mjs capture start  --title "<title>" [--process "<name>"] [--resize 1600x900] [--fps 60] --out <file.mp4>');
    console.log('  node bin/cli.mjs capture stop');
    console.log('  node bin/cli.mjs capture list');
    process.exit(1);
  }
}
