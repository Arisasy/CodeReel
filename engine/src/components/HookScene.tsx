import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
}

export const HookScene: React.FC<Props> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const isVertical = height > width;

  const f = (sec: number) => Math.round(sec * fps);
  const badgeSpring = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });
  const titleText = scene.title || 'Project Showcase';
  const titleSegments = titleText.includes(' ') ? titleText.split(' ') : Array.from(titleText);

  const subSpring = spring({ frame: Math.max(0, frame - f(0.45)), fps, config: { damping: 16, stiffness: 110 } });
  const cameraZoom = interpolate(frame, [0, durationInFrames], [0.97, 1.04], {
    easing: Easing.out(Easing.quad),
  });
  const shimmerPos = interpolate(frame, [f(0.25), Math.min(f(2.2), durationInFrames)], [-40, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const highlights = scene.highlights || [];

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 64px 120px' : '0 120px 100px',
        textAlign: 'center',
        fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
        transform: `scale(${cameraZoom})`,
      }}
    >
      {scene.badge && (
        <div
          style={{
            opacity: badgeSpring,
            transform: `translateY(${interpolate(badgeSpring, [0, 1], [24, 0])}px) scale(${interpolate(badgeSpring, [0, 1], [0.9, 1])})`,
            padding: '10px 24px',
            borderRadius: 999,
            backgroundColor: 'rgba(34, 197, 94, 0.14)',
            border: `1px solid ${theme.accent}`,
            color: theme.text,
            fontSize: isVertical ? 24 : 20,
            fontWeight: 600,
            marginBottom: 32,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            boxShadow: `0 0 28px ${theme.accentGlow}`,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: theme.accent,
              boxShadow: `0 0 12px ${theme.accent}`,
            }}
          />
          {scene.badge}
        </div>
      )}

      {/* Kinetic Staggered Title */}
      <h1
        style={{
          margin: 0,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: titleText.includes(' ') ? '0 18px' : 0,
          fontSize: isVertical ? 76 : 96,
          fontWeight: 800,
          lineHeight: 1.12,
          letterSpacing: '-0.03em',
          maxWidth: 1320,
        }}
      >
        {titleSegments.map((seg, i) => {
          const s = spring({
            frame: Math.max(0, frame - f(0.1 + i * 0.06)),
            fps,
            config: { damping: 14, stiffness: 150 },
          });
          const y = interpolate(s, [0, 1], [38, 0]);
          const blur = interpolate(s, [0, 1], [10, 0]);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                opacity: s,
                transform: `translateY(${y}px)`,
                filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
                backgroundImage: `linear-gradient(110deg, ${theme.text} 0%, ${theme.text} ${shimmerPos - 18}%, ${theme.accent} ${shimmerPos}%, ${theme.text} ${shimmerPos + 18}%, ${theme.text} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {seg}
            </span>
          );
        })}
      </h1>

      {scene.subtitle && (
        <p
          style={{
            marginTop: 28,
            opacity: subSpring,
            transform: `translateY(${interpolate(subSpring, [0, 1], [24, 0])}px)`,
            fontSize: isVertical ? 32 : 34,
            lineHeight: 1.45,
            color: theme.muted,
            maxWidth: 980,
            fontWeight: 500,
          }}
        >
          {scene.subtitle}
        </p>
      )}

      {/* Staggered Feature Pills */}
      {highlights.length > 0 && (
        <div
          style={{
            marginTop: 36,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 16,
          }}
        >
          {highlights.map((item, idx) => {
            const pSpring = spring({
              frame: Math.max(0, frame - f(0.7 + idx * 0.16)),
              fps,
              config: { damping: 14, stiffness: 140 },
            });
            return (
              <div
                key={idx}
                style={{
                  opacity: pSpring,
                  transform: `translateY(${interpolate(pSpring, [0, 1], [20, 0])}px) scale(${interpolate(pSpring, [0, 1], [0.9, 1])})`,
                  padding: '10px 22px',
                  borderRadius: 12,
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                  color: theme.text,
                  fontSize: 20,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.35)',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={theme.accent} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{item}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
