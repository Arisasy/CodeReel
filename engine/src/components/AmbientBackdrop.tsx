import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThemeTokens } from '../theme';

interface Props {
  theme: ThemeTokens;
}

export const AmbientBackdrop: React.FC<Props> = ({ theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps; // FPS-independent seconds

  const logicalW = 1920;
  const logicalH = 1080;

  const orb1X = Math.sin(t * 0.55) * 140;
  const orb1Y = Math.cos(t * 0.46) * 90;
  const orb2X = Math.cos(t * 0.62) * 160;
  const orb2Y = Math.sin(t * 0.52) * 100;
  const orb3X = Math.sin(t * 0.42 + 1.2) * 120;
  const orb3Y = Math.cos(t * 0.5 + 0.8) * 80;

  const gridOffset = (t * 27) % 64;

  const particles = Array.from({ length: 18 }, (_, i) => {
    const px = ((i * 197 + 83) % 100) / 100;
    const py = (((i * 313 + 41) % 100) / 100 - t * (0.015 + (i % 4) * 0.007)) % 1;
    const yNorm = py < 0 ? py + 1 : py;
    const size = 2.5 + (i % 3) * 1.5;
    const alpha = 0.16 + Math.sin(t * 1.6 + i) * 0.1;
    return { x: px * logicalW, y: yNorm * logicalH, size, alpha };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgBase, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: logicalW * 0.12 + orb1X,
          top: logicalH * 0.08 + orb1Y,
          width: logicalW * 0.52,
          height: logicalW * 0.52,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.orb1} 0%, transparent 70%)`,
          filter: 'blur(60px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: logicalW * 0.06 + orb2X,
          bottom: logicalH * 0.05 + orb2Y,
          width: logicalW * 0.48,
          height: logicalW * 0.48,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.orb2} 0%, transparent 70%)`,
          filter: 'blur(65px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: logicalW * 0.35 + orb3X,
          top: logicalH * 0.35 + orb3Y,
          width: logicalW * 0.4,
          height: logicalW * 0.4,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.orb3} 0%, transparent 72%)`,
          filter: 'blur(70px)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: -64,
          backgroundImage: `linear-gradient(to right, ${theme.gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${theme.gridColor} 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
          transform: `translate3d(0, ${gridOffset}px, 0)`,
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 45%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 45%, black 35%, transparent 100%)',
        }}
      />

      {particles.map((p, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            borderRadius: '50%',
            backgroundColor: theme.isLight ? theme.accent : '#F8FAFC',
            opacity: Math.max(0.04, p.alpha),
          }}
        />
      ))}

      <div
        style={{
          position: 'absolute',
          top: -120,
          left: '15%',
          right: '15%',
          height: 240,
          background: `radial-gradient(ellipse at center, ${theme.accentGlow} 0%, transparent 72%)`,
          opacity: 0.45,
        }}
      />
    </AbsoluteFill>
  );
};
