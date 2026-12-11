import React from 'react';
import { ThemeTokens } from '../theme';

interface Props {
  steps: string[];
  currentIndex: number;
  theme: ThemeTokens;
}

export const StepIndicator: React.FC<Props> = ({ steps, currentIndex, theme }) => {
  if (steps.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 32,
        left: 48,
        right: 48,
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        zIndex: 20,
      }}
    >
      {steps.map((label, idx) => {
        const active = idx === currentIndex;
        const done = idx < currentIndex;
        return (
          <div
            key={`${label}-${idx}`}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div
              style={{
                height: 4,
                borderRadius: 999,
                backgroundColor: active || done ? theme.accent : theme.border,
                opacity: done ? 0.65 : 1,
              }}
            />
            <span
              style={{
                fontSize: 16,
                fontWeight: active ? 700 : 500,
                color: active ? theme.text : theme.muted,
                fontFamily: 'system-ui, -apple-system, sans-serif',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {idx + 1}. {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
