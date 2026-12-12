import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEMES } from './theme';
import { SceneItem, StoryboardProps } from './types';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { SceneTransition } from './components/SceneTransition';
import { StepIndicator } from './components/StepIndicator';
import { SubtitleBar } from './components/SubtitleBar';
import { HookScene } from './components/HookScene';
import { TerminalScene } from './components/TerminalScene';
import { CodeWalkthroughScene } from './components/CodeWalkthroughScene';
import { ImageShowcaseScene } from './components/ImageShowcaseScene';
import { MermaidScene } from './components/MermaidScene';
import { MotorCircuitScene } from './components/MotorCircuitScene';
import { BentoGridScene } from './components/BentoGridScene';
import { MetricCounterScene } from './components/MetricCounterScene';
import { SplitCompareScene } from './components/SplitCompareScene';
import { CtaScene } from './components/CtaScene';

export const MainComposition: React.FC<StoryboardProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const isVertical = height > width;
  const baseW = isVertical ? 1080 : 1920;
  const baseH = isVertical ? 1920 : 1080;
  const uiScale = width / baseW;
  const theme = THEMES[props.theme || 'saas-dark'];
  const scenes = props.scenes || [];
  const stepTitles = scenes.map((s, i) => s.stepTitle || `Step ${i + 1}`);

  let cursorFrame = 0;

  const sfxEnabled = props.sfx !== false;
  const beatSyncEnabled = Boolean(props.beatSync || props.bpm);

  const renderScene = (scene: SceneItem) => {
    switch (scene.type) {
      case 'hook':
        return <HookScene scene={scene} theme={theme} />;
      case 'terminal':
        return <TerminalScene scene={scene} theme={theme} sfx={sfxEnabled} />;
      case 'code-walkthrough':
        return <CodeWalkthroughScene scene={scene} theme={theme} />;
      case 'image-showcase':
        return <ImageShowcaseScene scene={scene} theme={theme} sfx={sfxEnabled} />;
      case 'mermaid':
        return <MermaidScene scene={scene} theme={theme} />;
      case 'circuit-diagram':
        return <MotorCircuitScene scene={scene} theme={theme} />;
      case 'bento-grid':
        return <BentoGridScene scene={scene} theme={theme} />;
      case 'metric-counter':
        return <MetricCounterScene scene={scene} theme={theme} sfx={sfxEnabled} />;
      case 'split-compare':
        return <SplitCompareScene scene={scene} theme={theme} />;
      case 'cta':
        return <CtaScene scene={scene} theme={theme} />;
      default:
        return <HookScene scene={scene} theme={theme} />;
    }
  };

  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: theme.bgBase }}>
      <div
        style={{
          width: baseW,
          height: baseH,
          position: 'relative',
          transform: `scale(${uiScale})`,
          transformOrigin: 'top left',
          overflow: 'hidden',
        }}
      >
      <AmbientBackdrop theme={theme} />

      {props.bgm?.file && (
        <Audio
          src={
            props.bgm.file.startsWith('.staged/') || props.bgm.file.startsWith('bgm/')
              ? staticFile(props.bgm.file)
              : props.bgm.file
          }
          volume={props.bgm.volume ?? 0.15}
          loop
        />
      )}

      {scenes.map((scene, idx) => {
        const durationInFramesScene = Math.max(15, Math.round((scene.durationSec || 5) * fps));
        const from = cursorFrame;
        cursorFrame += durationInFramesScene;

        return (
          <Sequence key={idx} from={from} durationInFrames={durationInFramesScene}>
            <AbsoluteFill>
              {scene.audioFile && (
                <Audio
                  src={scene.audioFile.startsWith('.staged/') ? staticFile(scene.audioFile) : scene.audioFile}
                />
              )}

              {props.mode === 'tutorial' && (
                <StepIndicator steps={stepTitles} currentIndex={idx} theme={theme} />
              )}

              <SceneTransition
                isFirst={idx === 0}
                isLast={idx === scenes.length - 1}
                sfx={sfxEnabled}
                beatSync={beatSyncEnabled}
              >
                {renderScene(scene)}
              </SceneTransition>

              {scene.narration && <SubtitleBar text={scene.narration} />}
            </AbsoluteFill>
          </Sequence>
        );
      })}

      {/* Continuous Bottom Glowing Progress Bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 5,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          zIndex: 40,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPct}%`,
            background: `linear-gradient(90deg, ${theme.accentSecondary} 0%, ${theme.accent} 100%)`,
            boxShadow: `0 0 14px ${theme.accent}`,
          }}
        />
      </div>

      {props.watermark !== false && (
        <div
          style={{
            position: 'absolute',
            top: 22,
            right: 28,
            fontSize: 14,
            color: theme.muted,
            opacity: 0.55,
            fontFamily: '"JetBrains Mono", monospace',
            zIndex: 35,
          }}
        >
          CodeReel
        </div>
      )}
      </div>
    </AbsoluteFill>
  );
};
