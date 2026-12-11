import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

interface Props {
  children: React.ReactNode;
  isFirst?: boolean;
  isLast?: boolean;
  sfx?: boolean;
  beatSync?: boolean;
}

export const SceneTransition: React.FC<Props> = ({ children, isFirst, isLast, sfx = true, beatSync = false }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  const enterFrames = Math.round(fps * (beatSync ? 0.25 : 0.45));
  const exitFrames = Math.round(fps * (beatSync ? 0.22 : 0.38));

  const enterProgress = isFirst
    ? interpolate(frame, [0, Math.round(fps * 0.33)], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : interpolate(frame, [0, enterFrames], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.exp) });

  const exitStart = Math.max(enterFrames, durationInFrames - exitFrames);
  const exitProgress = isLast
    ? 0
    : interpolate(frame, [exitStart, durationInFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.in(Easing.cubic),
      });

  const opacity = enterProgress * (1 - exitProgress);
  const beatKick =
    beatSync && !isFirst
      ? interpolate(frame, [0, Math.round(fps * 0.18)], [1.06, 1], {
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        })
      : 1;
  const scale =
    interpolate(enterProgress, [0, 1], [0.95, 1]) *
    interpolate(exitProgress, [0, 1], [1, 1.04]) *
    beatKick;
  const translateY = interpolate(enterProgress, [0, 1], [28, 0]) - interpolate(exitProgress, [0, 1], [0, 18]);
  const blurPx = interpolate(enterProgress, [0, 1], [8, 0]) + interpolate(exitProgress, [0, 1], [0, 6]);

  const riseFrames = Math.round(fps * 0.55);
  const riseStart = Math.max(enterFrames, durationInFrames - riseFrames);

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
        filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
      }}
    >
      {sfx && !isFirst && (
        <Audio
          src={staticFile(beatSync ? 'sfx/impact.mp3' : 'sfx/whoosh.mp3')}
          volume={beatSync ? 0.32 : 0.22}
        />
      )}
      {sfx && beatSync && !isLast && durationInFrames > riseFrames + enterFrames && (
        <Sequence from={riseStart} durationInFrames={riseFrames}>
          <Audio src={staticFile('sfx/rise.mp3')} volume={0.24} />
        </Sequence>
      )}
      {children}
    </AbsoluteFill>
  );
};
