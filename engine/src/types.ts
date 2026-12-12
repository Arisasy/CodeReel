export type VideoMode = 'promo' | 'tutorial';
export type AspectRatio = '16:9' | '9:16';
export type ResolutionPreset = '1080p' | '1440p' | '4k';
export type ThemeName =
  | 'saas-dark'
  | 'cyber-neon'
  | 'editorial-light'
  | 'blueprint'
  | 'whiteboard'
  | 'swiss-bold';

export interface FocusStep {
  lines: number[];
  atProgress: number;
  note?: string;
}

export interface FocusPoint {
  /** 0..1 horizontal coordinate inside the image */
  x: number;
  /** 0..1 vertical coordinate inside the image */
  y: number;
  /** Target zoom scale, e.g. 1.38 */
  scale?: number;
  /** Optional click ripple animation at the focus point */
  click?: boolean;
}

export interface BentoCard {
  title: string;
  subtitle?: string;
  value?: string;
  span?: 1 | 2;
  accent?: boolean;
  icon?: 'bolt' | 'shield' | 'layers' | 'cpu' | 'sparkles' | 'check';
}

export interface MetricItem {
  label: string;
  from?: number;
  to: number;
  prefix?: string;
  unit?: string;
  decimals?: number;
  barPercent?: number;
  delta?: string;
}

export interface SceneItem {
  type:
    | 'hook'
    | 'terminal'
    | 'code-walkthrough'
    | 'image-showcase'
    | 'mermaid'
    | 'circuit-diagram'
    | 'bento-grid'
    | 'metric-counter'
    | 'split-compare'
    | 'cta';
  durationSec?: number;
  stepTitle?: string;
  narration?: string;
  audioFile?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  highlights?: string[];
  cards?: BentoCard[];
  metrics?: MetricItem[];
  leftLabel?: string;
  rightLabel?: string;
  leftImage?: string;
  rightImage?: string;
  leftPoints?: string[];
  rightPoints?: string[];
  command?: string;
  output?: string;
  lang?: string;
  code?: string;
  focusSteps?: FocusStep[];
  image?: string;
  video?: string;
  caption?: string;
  effect?: '3d-tilt' | 'ken-burns' | 'spotlight-zoom' | 'flat';
  focusPoint?: FocusPoint;
  diagram?: string;
  repo?: string;
}

export interface StoryboardProps {
  mode: VideoMode;
  aspectRatio?: AspectRatio;
  resolution?: ResolutionPreset;
  theme?: ThemeName;
  fps?: number;
  brandName?: string;
  watermark?: boolean;
  sfx?: boolean;
  bpm?: number;
  beatSync?: boolean;
  bgm?: {
    file?: string;
    volume?: number;
  };
  scenes: SceneItem[];
}
