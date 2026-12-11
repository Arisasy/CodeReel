import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
}

export const CtaScene: React.FC<Props> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const isVertical = height > width;

  const f = (sec: number) => Math.round(sec * fps);
  const t = frame / fps;
  const entrance = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const repoSpring = spring({ frame: Math.max(0, frame - f(0.32)), fps, config: { damping: 15, stiffness: 110 } });
  const pulse = 1 + Math.sin(t * 3.0) * 0.035;
  const cycleSec = 1.5;
  const ringScale = interpolate(t % cycleSec, [0, cycleSec], [0.95, 1.55], { easing: Easing.out(Easing.cubic) });
  const ringOpacity = interpolate(t % cycleSec, [0, cycleSec], [0.55, 0]);
  const shimmerX = interpolate(frame, [f(0.3), Math.min(f(2.0), durationInFrames)], [-40, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 48px 140px' : '0 100px 120px',
        textAlign: 'center',
        fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
      }}
    >
      <div style={{ position: 'relative', marginBottom: 36 }}>
        {/* Expanding Radar Pulse Ring */}
        <div
          style={{
            position: 'absolute',
            inset: -8,
            borderRadius: 999,
            border: `2px solid ${theme.accent}`,
            transform: `scale(${ringScale})`,
            opacity: ringOpacity,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            opacity: entrance,
            transform: `scale(${interpolate(entrance, [0, 1], [0.86, 1]) * pulse})`,
            padding: '20px 44px',
            borderRadius: 999,
            background: `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accentSecondary} 100%)`,
            color: '#050814',
            fontSize: isVertical ? 30 : 34,
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            boxShadow: `0 20px 55px ${theme.accentGlow}`,
          }}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="#050814">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <span>{scene.badge || 'Star on GitHub'}</span>

          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${shimmerX}%`,
              width: '30%',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
              transform: 'skewX(-20deg)',
            }}
          />
        </div>
      </div>

      {scene.repo && (
        <div
          style={{
            opacity: repoSpring,
            transform: `translateY(${interpolate(repoSpring, [0, 1], [24, 0])}px)`,
            padding: '18px 34px',
            borderRadius: 16,
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
            color: theme.text,
            fontSize: isVertical ? 24 : 28,
            fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
          }}
        >
          {scene.repo}
        </div>
      )}
    </div>
  );
};
