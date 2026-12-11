import React from 'react';
import { Composition } from 'remotion';
import { MainComposition } from './MainComposition';
import { ResolutionPreset, StoryboardProps } from './types';

const DEFAULT_PROPS: StoryboardProps = {
  mode: 'promo',
  aspectRatio: '16:9',
  resolution: '1440p',
  theme: 'saas-dark',
  fps: 60,
  watermark: true,
  scenes: [
    {
      type: 'hook',
      durationSec: 4,
      badge: 'Remotion + Nano Banana 3',
      title: 'CodeReel',
      subtitle: 'Turn any repository into a launch trailer or tutorial',
    },
  ],
};

function resolveDimensions(aspectRatio: '16:9' | '9:16', resolution: ResolutionPreset = '1080p') {
  const map: Record<ResolutionPreset, [number, number]> = {
    '1080p': [1920, 1080],
    '1440p': [2560, 1440],
    '4k': [3840, 2160],
  };
  const [w, h] = map[resolution] || map['1080p'];
  return aspectRatio === '9:16' ? { width: h, height: w } : { width: w, height: h };
}

const calcMetadata = ({ props }: { props: StoryboardProps }) => {
  const fps = props.fps || 60;
  const totalSec = (props.scenes || []).reduce((acc, s) => acc + (s.durationSec || 5), 0);
  const { width, height } = resolveDimensions(props.aspectRatio || '16:9', props.resolution || '1080p');
  return {
    durationInFrames: Math.max(fps, Math.round(totalSec * fps)),
    fps,
    width,
    height,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CodeReel"
        component={MainComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={300}
        fps={60}
        width={2560}
        height={1440}
        defaultProps={DEFAULT_PROPS as unknown as Record<string, unknown>}
        calculateMetadata={calcMetadata as unknown as () => { durationInFrames: number; fps: number; width: number; height: number }}
      />
      <Composition
        id="CodeReelVertical"
        component={MainComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={300}
        fps={60}
        width={1440}
        height={2560}
        defaultProps={{ ...DEFAULT_PROPS, aspectRatio: '9:16' } as unknown as Record<string, unknown>}
        calculateMetadata={calcMetadata as unknown as () => { durationInFrames: number; fps: number; width: number; height: number }}
      />
    </>
  );
};
