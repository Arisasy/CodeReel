import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
}

interface ParsedEdge {
  from: string;
  label?: string;
  to: string;
}

function parseMermaidEdges(diagram = ''): ParsedEdge[] {
  const edges: ParsedEdge[] = [];
  for (const rawLine of diagram.split('\n')) {
    const line = rawLine.trim();
    const match = line.match(/([A-Za-z0-9_]+(?:\[[^\]]+\])?)\s*-->(?:\|([^|]+)\|)?\s*([A-Za-z0-9_]+(?:\[[^\]]+\])?)/);
    if (match) {
      const clean = (s: string) => {
        const bracket = s.match(/\[([^\]]+)\]/);
        return bracket ? bracket[1] : s;
      };
      edges.push({ from: clean(match[1]), label: match[2]?.trim(), to: clean(match[3]) });
    }
  }
  return edges;
}

export const MermaidScene: React.FC<Props> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const edges = parseMermaidEdges(scene.diagram);
  const nodes: string[] = [];
  for (const e of edges) {
    if (!nodes.includes(e.from)) nodes.push(e.from);
    if (!nodes.includes(e.to)) nodes.push(e.to);
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '120px 48px 180px' : '90px 80px 140px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isVertical ? 20 : 28,
          flexWrap: 'wrap',
          maxWidth: '94%',
        }}
      >
        {nodes.map((node, idx) => {
          const s = spring({ frame: Math.max(0, frame - idx * 8), fps, config: { damping: 14, stiffness: 120 } });
          const edgeOut = edges.find((e) => e.from === node);
          return (
            <React.Fragment key={`${node}-${idx}`}>
              <div
                style={{
                  opacity: s,
                  transform: `scale(${interpolate(s, [0, 1], [0.85, 1])})`,
                  padding: '22px 32px',
                  borderRadius: 16,
                  backgroundColor: theme.surface,
                  border: `2px solid ${theme.accent}`,
                  color: theme.text,
                  fontSize: isVertical ? 24 : 26,
                  fontWeight: 700,
                  boxShadow: `0 12px 32px ${theme.accentGlow}`,
                }}
              >
                {node}
              </div>

              {idx < nodes.length - 1 && (
                <div
                  style={{
                    opacity: s,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    color: theme.muted,
                    fontSize: 18,
                    fontWeight: 600,
                  }}
                >
                  {edgeOut?.label && <span style={{ marginBottom: 4 }}>{edgeOut.label}</span>}
                  <span style={{ fontSize: 28, color: theme.accent }}>{isVertical ? '↓' : '→'}</span>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
