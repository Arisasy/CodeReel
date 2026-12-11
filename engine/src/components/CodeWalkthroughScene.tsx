import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
}

export const CodeWalkthroughScene: React.FC<Props> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const isVertical = height > width;

  const lines = (scene.code || '// code').split('\n');
  const progress = durationInFrames > 0 ? frame / durationInFrames : 0;

  const steps = scene.focusSteps || [];
  let activeStep = steps[0] || null;
  for (const s of steps) {
    if (progress >= s.atProgress) {
      activeStep = s;
    }
  }

  const windowEntrance = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '120px 44px 180px' : '90px 100px 140px',
        gap: 24,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1180,
          borderRadius: 20,
          backgroundColor: theme.codeBg,
          border: `1px solid ${theme.border}`,
          boxShadow: '0 28px 70px rgba(0, 0, 0, 0.55)',
          overflow: 'hidden',
          transform: `scale(${interpolate(windowEntrance, [0, 1], [0.94, 1])})`,
          opacity: windowEntrance,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 24px',
            borderBottom: `1px solid ${theme.border}`,
            backgroundColor: 'rgba(255,255,255,0.03)',
          }}
        >
          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#ef4444' }} />
            <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#eab308' }} />
            <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#22c55e' }} />
          </div>
          <span style={{ color: '#94a3b8', fontSize: 16, fontFamily: 'monospace' }}>
            {scene.lang || 'typescript'}
          </span>
        </div>

        <div
          style={{
            padding: isVertical ? '24px 20px' : '32px 36px',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: isVertical ? 22 : 26,
            lineHeight: 1.65,
          }}
        >
          {lines.map((line, i) => {
            const lineNum = i + 1;
            const isHighlighted = !activeStep || activeStep.lines.includes(lineNum);
            return (
              <div
                key={lineNum}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '2px 12px',
                  borderRadius: 8,
                  backgroundColor: activeStep && isHighlighted ? 'rgba(99, 102, 241, 0.18)' : 'transparent',
                  borderLeft: activeStep && isHighlighted ? `4px solid ${theme.accent}` : '4px solid transparent',
                  opacity: isHighlighted ? 1 : 0.28,
                }}
              >
                <span style={{ width: 44, color: '#64748b', userSelect: 'none', fontSize: 18 }}>
                  {lineNum}
                </span>
                <span style={{ color: '#f1f5f9', whiteSpace: 'pre' }}>{line || ' '}</span>
              </div>
            );
          })}
        </div>
      </div>

      {activeStep?.note && (
        <div
          style={{
            padding: '12px 24px',
            borderRadius: 12,
            backgroundColor: theme.surface,
            border: `1px solid ${theme.accent}`,
            color: theme.text,
            fontSize: 22,
            fontWeight: 600,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            boxShadow: `0 8px 24px ${theme.accentGlow}`,
          }}
        >
          💡 {activeStep.note}
        </div>
      )}
    </div>
  );
};
