import React from 'react';
import { Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
  sfx?: boolean;
}

export const MetricCounterScene: React.FC<Props> = ({ scene, theme, sfx = true }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const f = (sec: number) => Math.round(sec * fps);

  const metrics = scene.metrics || [];
  const headerSpring = spring({ frame, fps, config: { damping: 16, stiffness: 125 } });

  const countStart = f(0.25);
  const countEnd = f(1.65);
  const countT = interpolate(frame, [countStart, countEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.exp),
  });

  const formatNum = (val: number, decimals = 0) =>
    decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-US');

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '100px 44px 160px' : '72px 110px 140px',
        gap: 40,
        fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
      }}
    >
      {sfx && metrics.length > 0 && (
        <Sequence from={countEnd} durationInFrames={Math.max(12, f(0.35))}>
          <Audio src={staticFile('sfx/pop.mp3')} volume={0.32} />
        </Sequence>
      )}

      {(scene.title || scene.subtitle) && (
        <div
          style={{
            textAlign: 'center',
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [22, 0])}px)`,
          }}
        >
          {scene.title && (
            <h2
              style={{
                margin: 0,
                fontSize: isVertical ? 50 : 60,
                fontWeight: 800,
                color: theme.text,
                letterSpacing: '-0.03em',
              }}
            >
              {scene.title}
            </h2>
          )}
          {scene.subtitle && (
            <p style={{ marginTop: 14, fontSize: 24, color: theme.muted, fontWeight: 500 }}>
              {scene.subtitle}
            </p>
          )}
        </div>
      )}

      <div
        style={{
          width: '100%',
          maxWidth: 1460,
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          gap: 28,
          justifyContent: 'center',
        }}
      >
        {metrics.map((m, idx) => {
          const cardSpring = spring({
            frame: Math.max(0, frame - f(0.1 + idx * 0.12)),
            fps,
            config: { damping: 14, stiffness: 130 },
          });
          const fromVal = m.from ?? 0;
          const toVal = m.to;
          const decimals = m.decimals ?? (String(toVal).includes('.') ? 1 : 0);
          const current = interpolate(countT, [0, 1], [fromVal, toVal]);
          const barWidth = interpolate(countT, [0, 1], [8, m.barPercent ?? 92]);

          return (
            <div
              key={idx}
              style={{
                flex: 1,
                opacity: cardSpring,
                transform: `translateY(${interpolate(cardSpring, [0, 1], [34, 0])}px) scale(${interpolate(cardSpring, [0, 1], [0.92, 1])})`,
                borderRadius: 24,
                padding: isVertical ? '30px 28px' : '40px 36px',
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
                boxShadow: `0 24px 64px rgba(0, 0, 0, 0.5), 0 0 32px ${theme.accentGlow}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              <div style={{ fontSize: 22, fontWeight: 700, color: theme.muted }}>{m.label}</div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 8,
                  fontFamily: '"JetBrains Mono", monospace',
                }}
              >
                {m.prefix && (
                  <span style={{ fontSize: 38, fontWeight: 700, color: theme.accent }}>{m.prefix}</span>
                )}
                <span
                  style={{
                    fontSize: isVertical ? 68 : 80,
                    fontWeight: 800,
                    color: theme.text,
                    letterSpacing: '-0.04em',
                    lineHeight: 1,
                  }}
                >
                  {formatNum(current, decimals)}
                </span>
                {m.unit && (
                  <span style={{ fontSize: 32, fontWeight: 700, color: theme.accent }}>{m.unit}</span>
                )}
              </div>

              {/* Animated Progress Bar */}
              <div
                style={{
                  width: '100%',
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: 'rgba(148, 163, 184, 0.16)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${barWidth}%`,
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${theme.accentSecondary} 0%, ${theme.accent} 100%)`,
                    boxShadow: `0 0 18px ${theme.accent}`,
                  }}
                />
              </div>

              {m.delta && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 20,
                    fontWeight: 700,
                    color: theme.accent,
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={theme.accent} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                    <polyline points="17 6 23 6 23 12" />
                  </svg>
                  <span>{m.delta}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
