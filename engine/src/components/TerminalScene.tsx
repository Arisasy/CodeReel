import React from 'react';
import { Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
  sfx?: boolean;
}

export const TerminalScene: React.FC<Props> = ({ scene, theme, sfx = true }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const isVertical = height > width;

  const cmd = scene.command || 'npx code-to-video render';
  const outputLines = (scene.output || '').split('\n').filter(Boolean);

  const windowSpring = spring({ frame, fps, config: { damping: 15, stiffness: 125 } });
  const pushIn = interpolate(frame, [0, durationInFrames], [0.96, 1.03], { easing: Easing.out(Easing.quad) });
  const tiltX = interpolate(frame, [0, durationInFrames], [6, 0.5], { easing: Easing.out(Easing.cubic) });

  const f = (sec: number) => Math.round(sec * fps);
  const typeEnd = f(1.1);
  const typedChars = Math.floor(interpolate(frame, [f(0.2), typeEnd], [0, cmd.length], { extrapolateRight: 'clamp' }));

  const barStart = typeEnd + f(0.15);
  const barEnd = barStart + f(0.65);
  const barPct = Math.round(
    interpolate(frame, [barStart, barEnd], [0, 100], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    })
  );
  const filledBlocks = Math.round((barPct / 100) * 20);
  const progressBarStr = '█'.repeat(filledBlocks) + '░'.repeat(20 - filledBlocks);

  const outputStart = barEnd + f(0.15);

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '60px 44px 180px' : '60px 100px 160px',
        perspective: 1200,
      }}
    >
      {sfx && outputLines.length > 0 && (
        <Sequence from={outputStart} durationInFrames={Math.max(12, f(0.4))}>
          <Audio src={staticFile('sfx/pop.mp3')} volume={0.35} />
        </Sequence>
      )}
      <div
        style={{
          width: '100%',
          maxWidth: 1180,
          borderRadius: 22,
          padding: 2,
          background: `linear-gradient(135deg, ${theme.accent} 0%, rgba(148,163,184,0.2) 50%, ${theme.accentSecondary} 100%)`,
          boxShadow: `0 36px 90px rgba(0, 0, 0, 0.65), 0 0 42px ${theme.accentGlow}`,
          transform: `scale(${interpolate(windowSpring, [0, 1], [0.9, 1]) * pushIn}) rotateX(${tiltX}deg)`,
          opacity: windowSpring,
        }}
      >
        <div
          style={{
            borderRadius: 20,
            backgroundColor: theme.codeBg,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 24px',
              borderBottom: `1px solid ${theme.border}`,
              backgroundColor: 'rgba(255,255,255,0.03)',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#ef4444' }} />
              <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#eab308' }} />
              <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#22c55e' }} />
            </div>
            <span style={{ color: '#94a3b8', fontSize: 16, fontFamily: '"JetBrains Mono", monospace' }}>
              pwsh — CLI Automation
            </span>
          </div>

          <div
            style={{
              padding: isVertical ? 28 : 42,
              fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              fontSize: isVertical ? 22 : 27,
              lineHeight: 1.65,
              color: '#F8FAFC',
            }}
          >
            <div>
              <span style={{ color: theme.accent, marginRight: 12, fontWeight: 700 }}>❯</span>
              <span>{cmd.slice(0, typedChars)}</span>
              {frame < barStart && Math.floor((frame / fps) * 3.5) % 2 === 0 && (
                <span
                  style={{
                    backgroundColor: theme.accent,
                    display: 'inline-block',
                    width: 12,
                    height: 28,
                    verticalAlign: 'middle',
                    marginLeft: 4,
                  }}
                />
              )}
            </div>

            {frame >= barStart && (
              <div style={{ marginTop: 18, color: theme.accentSecondary, fontSize: isVertical ? 19 : 22 }}>
                [{progressBarStr}] {barPct}%
              </div>
            )}

            {frame >= outputStart && (
              <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {outputLines.map((line, i) => {
                  const s = spring({
                    frame: Math.max(0, frame - outputStart - f(i * 0.25)),
                    fps,
                    config: { damping: 15, stiffness: 150 },
                  });
                  const cleanLine = line.replace(/^[✔✓]\s*/, '');
                  const isSuccess = line.startsWith('✔') || line.startsWith('✓');
                  return (
                    <div
                      key={i}
                      style={{
                        opacity: s,
                        transform: `translateX(${interpolate(s, [0, 1], [-18, 0])}px)`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        color: isSuccess ? '#4ADE80' : '#CBD5E1',
                      }}
                    >
                      {isSuccess && (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                      <span>{cleanLine}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
