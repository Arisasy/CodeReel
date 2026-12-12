import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BentoCard, SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
}

const renderIcon = (name: BentoCard['icon'], color: string) => {
  const common = {
    width: 26,
    height: 26,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 2.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  switch (name) {
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...common}>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case 'cpu':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <rect x="9" y="9" width="6" height="6" />
          <line x1="9" y1="1" x2="9" y2="4" />
          <line x1="15" y1="1" x2="15" y2="4" />
          <line x1="9" y1="20" x2="9" y2="23" />
          <line x1="15" y1="20" x2="15" y2="23" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case 'bolt':
    default:
      return (
        <svg {...common}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
  }
};

export const BentoGridScene: React.FC<Props> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const isVertical = height > width;
  const f = (sec: number) => Math.round(sec * fps);

  const cards = scene.cards || [];
  const headerSpring = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const glareX = interpolate(frame, [f(0.4), Math.min(f(2.6), durationInFrames)], [-50, 150], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '100px 44px 160px' : '72px 110px 140px',
        gap: 32,
        fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
      }}
    >
      {(scene.title || scene.badge) && (
        <div
          style={{
            textAlign: 'center',
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [20, 0])}px)`,
          }}
        >
          {scene.badge && (
            <div
              style={{
                display: 'inline-block',
                padding: '6px 18px',
                borderRadius: 999,
                backgroundColor: 'rgba(34, 197, 94, 0.14)',
                border: `1px solid ${theme.accent}`,
                color: theme.text,
                fontSize: 18,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {scene.badge}
            </div>
          )}
          {scene.title && (
            <h2
              style={{
                margin: 0,
                fontSize: isVertical ? 48 : 56,
                fontWeight: 800,
                color: theme.text,
                letterSpacing: '-0.025em',
              }}
            >
              {scene.title}
            </h2>
          )}
        </div>
      )}

      <div
        style={{
          width: '100%',
          maxWidth: 1460,
          display: 'grid',
          gridTemplateColumns: isVertical ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
          gap: 22,
        }}
      >
        {cards.map((card, idx) => {
          const s = spring({
            frame: Math.max(0, frame - f(0.12 + idx * 0.1)),
            fps,
            config: { damping: 14, stiffness: 135 },
          });
          const isAccent = Boolean(card.accent);
          const spanCols = !isVertical && card.span === 2 ? 'span 2' : 'span 1';

          return (
            <div
              key={idx}
              style={{
                gridColumn: spanCols,
                position: 'relative',
                overflow: 'hidden',
                opacity: s,
                transform: `translateY(${interpolate(s, [0, 1], [32, 0])}px) scale(${interpolate(s, [0, 1], [0.92, 1])})`,
                borderRadius: 22,
                padding: isVertical ? '24px 22px' : '30px 32px',
                background: isAccent
                  ? `linear-gradient(135deg, rgba(34, 197, 94, 0.18) 0%, rgba(15, 23, 42, 0.92) 70%)`
                  : theme.surface,
                border: isAccent ? `1.5px solid ${theme.accent}` : `1px solid ${theme.border}`,
                boxShadow: isAccent
                  ? `0 22px 54px rgba(0, 0, 0, 0.5), 0 0 34px ${theme.accentGlow}`
                  : '0 18px 44px rgba(0, 0, 0, 0.4)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: isVertical ? 200 : 220,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: isAccent ? 'rgba(34, 197, 94, 0.2)' : 'rgba(99, 102, 241, 0.16)',
                    border: `1px solid ${isAccent ? theme.accent : theme.accentSecondary}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {renderIcon(card.icon, isAccent ? theme.accent : theme.accentSecondary)}
                </div>

                {card.value && (
                  <span
                    style={{
                      fontSize: 32,
                      fontWeight: 800,
                      color: isAccent ? theme.accent : theme.text,
                      fontFamily: '"JetBrains Mono", monospace',
                    }}
                  >
                    {card.value}
                  </span>
                )}
              </div>

              <div>
                <div style={{ fontSize: 26, fontWeight: 800, color: theme.text, marginBottom: 8 }}>
                  {card.title}
                </div>
                {card.subtitle && (
                  <div style={{ fontSize: 19, lineHeight: 1.45, color: theme.muted, fontWeight: 500 }}>
                    {card.subtitle}
                  </div>
                )}
              </div>

              {isAccent && (
                <div
                  style={{
                    position: 'absolute',
                    top: '-20%',
                    bottom: '-20%',
                    left: `${glareX}%`,
                    width: '32%',
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.16), transparent)',
                    transform: 'skewX(-20deg)',
                    pointerEvents: 'none',
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
