import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
}

export const SplitCompareScene: React.FC<Props> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const isVertical = height > width;
  const f = (sec: number) => Math.round(sec * fps);

  const entrance = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const hasImages = Boolean(scene.leftImage && scene.rightImage);

  // Curtain wipe position (0..100%) for image compare mode: 20% -> 82% -> 50%
  const wipePct = interpolate(
    frame,
    [f(0.35), Math.round(durationInFrames * 0.45), Math.round(durationInFrames * 0.78)],
    [20, 82, 50],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    }
  );

  const leftLabel = scene.leftLabel || 'Before';
  const rightLabel = scene.rightLabel || 'After';

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '96px 44px 160px' : '64px 100px 140px',
        gap: 28,
        fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
      }}
    >
      {scene.title && (
        <h2
          style={{
            margin: 0,
            opacity: entrance,
            transform: `translateY(${interpolate(entrance, [0, 1], [18, 0])}px)`,
            fontSize: isVertical ? 46 : 54,
            fontWeight: 800,
            color: theme.text,
            textAlign: 'center',
            letterSpacing: '-0.025em',
          }}
        >
          {scene.title}
        </h2>
      )}

      {hasImages ? (
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 1320,
            height: isVertical ? 760 : 620,
            borderRadius: 22,
            overflow: 'hidden',
            border: `1.5px solid ${theme.border}`,
            boxShadow: `0 32px 90px rgba(0, 0, 0, 0.6), 0 0 36px ${theme.accentGlow}`,
            opacity: entrance,
            transform: `scale(${interpolate(entrance, [0, 1], [0.94, 1])})`,
            backgroundColor: '#0B1120',
          }}
        >
          {/* Right / After full layer */}
          <Img
            src={scene.rightImage!.startsWith('.staged/') ? staticFile(scene.rightImage!) : scene.rightImage!}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />

          {/* Left / Before clipped layer */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `inset(0 ${100 - wipePct}% 0 0)`,
            }}
          >
            <Img
              src={scene.leftImage!.startsWith('.staged/') ? staticFile(scene.leftImage!) : scene.leftImage!}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          {/* Glowing Laser Divider */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${wipePct}%`,
              width: 4,
              marginLeft: -2,
              backgroundColor: theme.accent,
              boxShadow: `0 0 22px ${theme.accent}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: `${wipePct}%`,
              width: 46,
              height: 46,
              marginLeft: -23,
              marginTop: -23,
              borderRadius: '50%',
              backgroundColor: '#050814',
              border: `2.5px solid ${theme.accent}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 0 24px ${theme.accentGlow}`,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={theme.accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </div>

          {/* Labels */}
          <div
            style={{
              position: 'absolute',
              top: 22,
              left: 24,
              padding: '8px 18px',
              borderRadius: 999,
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(248, 113, 113, 0.5)',
              color: '#FCA5A5',
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {leftLabel}
          </div>
          <div
            style={{
              position: 'absolute',
              top: 22,
              right: 24,
              padding: '8px 18px',
              borderRadius: 999,
              backgroundColor: 'rgba(5, 46, 22, 0.88)',
              border: `1px solid ${theme.accent}`,
              color: '#86EFAC',
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {rightLabel}
          </div>
        </div>
      ) : (
        <div
          style={{
            width: '100%',
            maxWidth: 1420,
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            alignItems: 'stretch',
            gap: 28,
          }}
        >
          {/* Left / Before Card */}
          <div
            style={{
              flex: 1,
              opacity: entrance,
              transform: `translateX(${interpolate(entrance, [0, 1], [-36, 0])}px)`,
              borderRadius: 22,
              padding: '34px 36px',
              backgroundColor: 'rgba(30, 20, 28, 0.78)',
              border: '1px solid rgba(248, 113, 113, 0.35)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 800, color: '#FCA5A5', marginBottom: 22 }}>
              {leftLabel}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {(scene.leftPoints || []).map((pt, i) => {
                const s = spring({ frame: Math.max(0, frame - f(0.2 + i * 0.14)), fps, config: { damping: 15, stiffness: 130 } });
                return (
                  <div
                    key={i}
                    style={{
                      opacity: s,
                      transform: `translateY(${interpolate(s, [0, 1], [16, 0])}px)`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      fontSize: 23,
                      color: '#CBD5E1',
                    }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F87171" strokeWidth="2.8" strokeLinecap="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    <span>{pt}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right / After Card */}
          <div
            style={{
              flex: 1,
              opacity: entrance,
              transform: `translateX(${interpolate(entrance, [0, 1], [36, 0])}px)`,
              borderRadius: 22,
              padding: '34px 36px',
              background: 'linear-gradient(145deg, rgba(20, 83, 45, 0.36) 0%, rgba(15, 23, 42, 0.9) 70%)',
              border: `1.5px solid ${theme.accent}`,
              boxShadow: `0 24px 64px rgba(0, 0, 0, 0.5), 0 0 36px ${theme.accentGlow}`,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 800, color: '#4ADE80', marginBottom: 22 }}>
              {rightLabel}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {(scene.rightPoints || []).map((pt, i) => {
                const s = spring({ frame: Math.max(0, frame - f(0.35 + i * 0.14)), fps, config: { damping: 15, stiffness: 135 } });
                return (
                  <div
                    key={i}
                    style={{
                      opacity: s,
                      transform: `translateY(${interpolate(s, [0, 1], [16, 0])}px)`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      fontSize: 23,
                      color: '#F8FAFC',
                      fontWeight: 600,
                    }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{pt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
