import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
}

/**
 * Animated T-Type Induction Motor Equivalent Circuit (异步电机 T 型等效电路与磁动势平衡)
 * Strictly frame-driven via useCurrentFrame() — zero CSS animations.
 */
export const MotorCircuitScene: React.FC<Props> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const progress = durationInFrames > 0 ? frame / durationInFrames : 0;

  const entrance = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  // 3 teaching phases across the scene:
  // Phase 1 (0.00 - 0.32): No-load excitation (I1 ≈ Im, Φm established & constant)
  // Phase 2 (0.32 - 0.65): Load applied (s increases, rotor current -I2' surges, F2 demagnetizes)
  // Phase 3 (0.65 - 1.00): Stator compensation & MMF balance (I1 = Im + (-I2'), Φm remains constant)
  const loadLevel = interpolate(progress, [0.3, 0.52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const balanceHighlight = interpolate(progress, [0.64, 0.78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const activePhase = progress < 0.32 ? 0 : progress < 0.65 ? 1 : 2;

  // Helper to place moving current dots along a polyline
  const renderFlowDots = (
    points: Array<[number, number]>,
    count: number,
    speed: number,
    color: string,
    radius: number,
    opacity: number
  ) => {
    if (opacity <= 0.02) return null;
    // Compute segment lengths
    const segs: Array<{ x1: number; y1: number; x2: number; y2: number; len: number }> = [];
    let totalLen = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      segs.push({ x1, y1, x2, y2, len });
      totalLen += len;
    }

    return Array.from({ length: count }, (_, idx) => {
      const dist = ((t * speed + (idx / count) * totalLen) % totalLen + totalLen) % totalLen;
      let acc = 0;
      let cx = points[0][0];
      let cy = points[0][1];
      for (const s of segs) {
        if (dist <= acc + s.len) {
          const frac = (dist - acc) / Math.max(1, s.len);
          cx = s.x1 + (s.x2 - s.x1) * frac;
          cy = s.y1 + (s.y2 - s.y1) * frac;
          break;
        }
        acc += s.len;
      }
      return (
        <g key={idx} opacity={opacity}>
          <circle cx={cx} cy={cy} r={radius * 2.2} fill={color} opacity={0.25} />
          <circle cx={cx} cy={cy} r={radius} fill={color} />
        </g>
      );
    });
  };

  // Pulse for constant flux shield in the excitation branch
  const fluxPulse = 1 + Math.sin(t * 4.5) * 0.06;

  // Circuit coordinates inside 1440 x 620 SVG viewBox
  const statorTopPath: Array<[number, number]> = [
    [150, 150],
    [720, 150],
  ];
  const excitationPath: Array<[number, number]> = [
    [720, 150],
    [720, 460],
  ];
  const rotorTopPath: Array<[number, number]> = [
    [720, 150],
    [1250, 150],
    [1250, 460],
    [720, 460],
  ];
  const returnPath: Array<[number, number]> = [
    [720, 460],
    [150, 460],
  ];

  const isEn = !/[\u4e00-\u9fff]/.test(`${scene.title || ''} ${scene.narration || ''}`);
  const phaseCards = isEn
    ? [
        {
          title: '1. No-Load Flux',
          formula: 'U₁ ≈ E₁ = 4.44 f₁ N₁ kₙ₁ Φₘ',
          desc: 'Fixed voltage & freq → Main flux Φₘ stays locked',
        },
        {
          title: '2. Load Demagnetizing',
          formula: 'Load ↑ ⇒ Slip s ↑ ⇒ I₂ ↑',
          desc: 'Rotor MMF F₂ opposes & tries to weaken Φₘ',
        },
        {
          title: '3. MMF Balance',
          formula: 'F₁ + F₂ = Fₘ  ⇒  I₁ = Iₘ + (-I₂′)',
          desc: 'Stator surges to cancel F₂; Iₘ holds steady',
        },
      ]
    : [
        {
          title: '1. 空载建磁',
          formula: 'U₁ ≈ E₁ = 4.44 f₁ N₁ kₙ₁ Φₘ',
          desc: '电源电压频率不变 → 主磁通 Φₘ 恒定',
        },
        {
          title: '2. 加载去磁',
          formula: '负载 ↑ ⇒ 转差率 s ↑ ⇒ I₂ ↑',
          desc: '转子磁动势 F₂ 企图削弱主磁通 Φₘ',
        },
        {
          title: '3. 磁动势平衡',
          formula: 'F₁ + F₂ = Fₘ  ⇒  I₁ = Iₘ + (-I₂′)',
          desc: '定子瞬时增大电流抵消 F₂，励磁电流 Iₘ 不变',
        },
      ];

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '84px 72px 140px',
        gap: 20,
        fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
        opacity: entrance,
        transform: `scale(${interpolate(entrance, [0, 1], [0.95, 1])})`,
      }}
    >
      {/* Header Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '10px 26px',
          borderRadius: 999,
          backgroundColor: theme.surface,
          border: `1px solid ${theme.border}`,
          boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: '#22C55E',
            boxShadow: '0 0 12px #22C55E',
          }}
        />
        <span style={{ color: theme.text, fontSize: 24, fontWeight: 700 }}>
          {scene.title || '异步电机 T 型等效电路 · 磁动势动态平衡'}
        </span>
      </div>

      {/* Main Animated SVG Schematic Card */}
      <div
        style={{
          width: '100%',
          maxWidth: 1520,
          borderRadius: 22,
          backgroundColor: 'rgba(10, 16, 32, 0.88)',
          border: `1px solid ${theme.border}`,
          boxShadow: `0 30px 80px rgba(0,0,0,0.55), 0 0 40px ${theme.accentGlow}`,
          padding: '18px 24px',
        }}
      >
        <svg viewBox="0 0 1440 540" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <filter id="glowGreen" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glowAmber" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle Region Labels */}
          <rect x="65" y="40" width="535" height="460" rx="18" fill="rgba(56, 189, 248, 0.04)" stroke="rgba(56, 189, 248, 0.2)" strokeDasharray="6 6" />
          <text x="95" y="78" fill="#38BDF8" fontSize="22" fontWeight="700">{isEn ? 'Stator Winding' : '定子绕组侧 (Stator)'}</text>

          <rect x="615" y="40" width="210" height="460" rx="18" fill="rgba(34, 197, 94, 0.06)" stroke="rgba(34, 197, 94, 0.35)" strokeWidth="1.5" />
          <text x="720" y="78" textAnchor="middle" fill="#4ADE80" fontSize="21" fontWeight="700">{isEn ? 'Magnetizing' : '励磁支路 (恒定)'}</text>

          <rect x="840" y="40" width="535" height="460" rx="18" fill={`rgba(249, 115, 22, ${0.03 + loadLevel * 0.06})`} stroke={`rgba(249, 115, 22, ${0.2 + loadLevel * 0.45})`} strokeDasharray="6 6" />
          <text x="870" y="78" fill="#FB923C" fontSize="22" fontWeight="700">{isEn ? 'Rotor Side (Load Branch)' : '转子折算侧 (Rotor · 负载变化)'}</text>

          {/* Base Circuit Wires */}
          {/* Stator top wire (thickens when compensation kicks in) */}
          <line x1="150" y1="150" x2="720" y2="150" stroke="#38BDF8" strokeWidth={4 + loadLevel * 3.5} strokeLinecap="round" />
          {/* Bottom return wire */}
          <line x1="150" y1="460" x2="1250" y2="460" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
          {/* Central Excitation Branch */}
          <line x1="720" y1="150" x2="720" y2="460" stroke="#22C55E" strokeWidth="4.5" filter="url(#glowGreen)" />
          {/* Rotor Branch */}
          <polyline
            points="720,150 1250,150 1250,460"
            fill="none"
            stroke="#FB923C"
            strokeWidth={3 + loadLevel * 3}
            opacity={0.35 + loadLevel * 0.65}
            strokeLinejoin="round"
          />

          {/* AC Power Source U1 on Left */}
          <circle cx="150" cy="305" r="46" fill="#0F172A" stroke="#38BDF8" strokeWidth="4" />
          <line x1="150" y1="150" x2="150" y2="259" stroke="#38BDF8" strokeWidth="4" />
          <line x1="150" y1="351" x2="150" y2="460" stroke="#64748B" strokeWidth="3.5" />
          <path d="M 126 305 Q 138 282 150 305 T 174 305" fill="none" stroke="#38BDF8" strokeWidth="3.5" />
          <text x="150" y="388" textAnchor="middle" fill="#F8FAFC" fontSize="24" fontWeight="700">{isEn ? 'U₁ (Fixed)' : 'U₁ (恒定)'}</text>

          {/* Stator Impedance Blocks: R1 & jX1 */}
          <rect x="255" y="128" width="96" height="44" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="3" />
          <text x="303" y="157" textAnchor="middle" fill="#E0F2FE" fontSize="22" fontWeight="700">R₁</text>

          <rect x="425" y="128" width="110" height="44" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="3" />
          <text x="480" y="157" textAnchor="middle" fill="#E0F2FE" fontSize="22" fontWeight="700">jX₁</text>

          {/* Excitation Impedance Blocks: Rm & jXm */}
          <rect x="665" y="210" width="110" height="48" rx="10" fill="#052E16" stroke="#22C55E" strokeWidth="3" />
          <text x="720" y="242" textAnchor="middle" fill="#86EFAC" fontSize="22" fontWeight="700">Rₘ</text>

          <rect x="665" y="295" width="110" height="52" rx="10" fill="#052E16" stroke="#22C55E" strokeWidth="3" />
          <text x="720" y="329" textAnchor="middle" fill="#86EFAC" fontSize="22" fontWeight="700">jXₘ</text>

          {/* Constant Flux Indicator Badge */}
          <g transform={`translate(720, 405) scale(${fluxPulse})`}>
            <rect x="-76" y="-22" width="152" height="44" rx="22" fill="#14532D" stroke="#4ADE80" strokeWidth="2.5" />
            <text x="0" y="8" textAnchor="middle" fill="#F0FDF4" fontSize="20" fontWeight="800">{isEn ? 'Φₘ ≈ Const' : 'Φₘ ≈ 恒定'}</text>
          </g>

          {/* Rotor Impedance Blocks: jX2' & R2'/s */}
          <rect x="900" y="128" width="110" height="44" rx="8" fill="#1C1917" stroke="#FB923C" strokeWidth="3" opacity={0.45 + loadLevel * 0.55} />
          <text x="955" y="157" textAnchor="middle" fill="#FFEDD5" fontSize="22" fontWeight="700">jX₂′</text>

          <rect x="1185" y="245" width="130" height="106" rx="12" fill="#2A1408" stroke="#F97316" strokeWidth={3 + loadLevel * 2} filter={loadLevel > 0.4 ? 'url(#glowAmber)' : undefined} />
          <text x="1250" y="292" textAnchor="middle" fill="#FFEDD5" fontSize="24" fontWeight="800">R₂′ / s</text>
          <text x="1250" y="328" textAnchor="middle" fill="#FDBA74" fontSize="18" fontWeight="600">
            {loadLevel < 0.25 ? (isEn ? 'No-Load s≈0' : '空载 s ≈ 0') : `${isEn ? 'Load' : '带载'} s = ${(0.01 + loadLevel * 0.04).toFixed(2)}`}
          </text>

          {/* Junction Nodes */}
          <circle cx="720" cy="150" r="8" fill="#F8FAFC" />
          <circle cx="720" cy="460" r="7" fill="#94A3B8" />

          {/* Current Labels & Arrows */}
          <text x="390" y="110" textAnchor="middle" fill="#38BDF8" fontSize="24" fontWeight="800">
            {loadLevel < 0.3 ? 'I₁ ≈ Iₘ →' : isEn ? 'I₁ = Iₘ + (-I₂′) Surge →' : 'I₁ = Iₘ + (-I₂′)  激增 →'}
          </text>
          <text x="772" y="192" fill="#4ADE80" fontSize="23" fontWeight="800">↓ Iₘ</text>
          <text x="1080" y="110" textAnchor="middle" fill="#FB923C" fontSize="24" fontWeight="800" opacity={0.3 + loadLevel * 0.7}>
            {isEn ? '-I₂′ (Load) →' : '-I₂′ (负载分量) →'}
          </text>

          {/* Animated Current Flow Particles */}
          {/* Stator main flow: cyan base + amber load compensation surge */}
          {renderFlowDots(statorTopPath, 7, 130 + loadLevel * 110, '#38BDF8', 6 + loadLevel * 1.5, 0.95)}
          {renderFlowDots(statorTopPath, 5, 220, '#FDBA74', 5, balanceHighlight * 0.95)}

          {/* Central Excitation flow: ALWAYS steady speed & brightness */}
          {renderFlowDots(excitationPath, 5, 95, '#4ADE80', 6, 0.95)}

          {/* Rotor load flow: surges when load is applied */}
          {renderFlowDots(rotorTopPath, 10, 190, '#FB923C', 6.5, loadLevel * 0.95)}

          {/* Return flow */}
          {renderFlowDots(returnPath, 6, 120 + loadLevel * 90, '#94A3B8', 4.5, 0.75)}
        </svg>
      </div>

      {/* 3-Step Formula Progression Cards */}
      <div style={{ display: 'flex', gap: 20, width: '100%', maxWidth: 1520 }}>
        {phaseCards.map((card, idx) => {
          const active = idx === activePhase;
          const passed = idx < activePhase;
          return (
            <div
              key={idx}
              style={{
                flex: 1,
                padding: '16px 22px',
                borderRadius: 16,
                backgroundColor: active ? 'rgba(15, 23, 42, 0.95)' : 'rgba(15, 23, 42, 0.55)',
                border: active ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                boxShadow: active ? `0 12px 32px ${theme.accentGlow}` : 'none',
                opacity: active ? 1 : passed ? 0.72 : 0.42,
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 700, color: active ? theme.accent : theme.muted, marginBottom: 6 }}>
                {card.title}
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#F8FAFC', fontFamily: '"JetBrains Mono", monospace', marginBottom: 6 }}>
                {card.formula}
              </div>
              <div style={{ fontSize: 17, color: '#CBD5E1' }}>{card.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
