import React from 'react';
import { Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneItem } from '../types';
import { ThemeTokens } from '../theme';

interface Props {
  scene: SceneItem;
  theme: ThemeTokens;
  sfx?: boolean;
}

export const ImageShowcaseScene: React.FC<Props> = ({ scene, theme, sfx = true }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const isVertical = height > width;

  const entrance = spring({ frame, fps, config: { damping: 15, stiffness: 115 } });
  const effect = scene.effect || 'spotlight-zoom';
  const fp = scene.focusPoint || { x: 0.5, y: 0.5, scale: 1.32, click: false };

  // Spotlight camera zoom-in phase (starts smooth zoom at 22% of scene, holds/glides)
  const zoomStart = Math.round(durationInFrames * 0.22);
  const zoomEnd = Math.round(durationInFrames * 0.52);
  const zoomProgress =
    effect === 'spotlight-zoom'
      ? interpolate(frame, [zoomStart, zoomEnd], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        })
      : 0;

  const targetScale = fp.scale ?? 1.32;
  const kenBurnsScale = effect === 'ken-burns' ? interpolate(frame, [0, durationInFrames], [1.0, 1.1]) : 1;
  const imgScale = effect === 'spotlight-zoom' ? interpolate(zoomProgress, [0, 1], [1, targetScale]) : kenBurnsScale;

  // Pan inside the window so the focus point moves cleanly toward center
  const panX = effect === 'spotlight-zoom' ? interpolate(zoomProgress, [0, 1], [0, (0.5 - fp.x) * 42]) : 0;
  const panY = effect === 'spotlight-zoom' ? interpolate(zoomProgress, [0, 1], [0, (0.5 - fp.y) * 42]) : 0;

  // Subtle 3D float & tilt
  const tiltY =
    effect === '3d-tilt'
      ? interpolate(frame, [0, durationInFrames], [-7, 7])
      : interpolate(zoomProgress, [0, 1], [-4, 0]);
  const tiltX =
    effect === '3d-tilt'
      ? interpolate(frame, [0, durationInFrames], [4, -2])
      : interpolate(zoomProgress, [0, 1], [4, 0]);
  const f = (sec: number) => Math.round(sec * fps);
  const floatY = Math.sin((frame / fps) * 1.4) * 5;

  // Specular glass glare sweep
  const glareX = interpolate(frame, [f(0.35), Math.min(f(2.4), durationInFrames)], [-60, 160], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  // Animated cursor + click ripple when focusPoint.click is true
  const cursorAppear = Math.max(f(0.25), zoomStart - f(0.33));
  const cursorArrive = zoomStart + f(0.33);
  const cursorT = interpolate(frame, [cursorAppear, cursorArrive], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const cursorX = interpolate(cursorT, [0, 1], [82, fp.x * 100]);
  const cursorY = interpolate(cursorT, [0, 1], [88, fp.y * 100]);
  const clickFrame = cursorArrive + f(0.1);
  const rippleProgress = interpolate(frame, [clickFrame, clickFrame + f(0.75)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const clickPressLen = Math.max(2, f(0.2));
  const cursorScale =
    frame >= clickFrame && frame <= clickFrame + clickPressLen
      ? interpolate(frame, [clickFrame, clickFrame + clickPressLen / 2, clickFrame + clickPressLen], [1, 0.82, 1])
      : 1;

  const captionSpring = spring({ frame: Math.max(0, frame - f(0.25)), fps, config: { damping: 16, stiffness: 120 } });
  const highlights = scene.highlights || [];

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '84px 42px 175px' : '48px 90px 155px',
        gap: 20,
        perspective: 1400,
      }}
    >
      {/* Top Floating Feature Header */}
      {scene.caption && (
        <div
          style={{
            opacity: captionSpring,
            transform: `translateY(${interpolate(captionSpring, [0, 1], [16, 0])}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '10px 24px',
            borderRadius: 999,
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
          }}
        >
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: '50%',
              backgroundColor: theme.accent,
              boxShadow: `0 0 10px ${theme.accent}`,
            }}
          />
          <span
            style={{
              color: theme.text,
              fontSize: isVertical ? 24 : 24,
              fontWeight: 700,
              fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
            }}
          >
            {scene.caption}
          </span>
        </div>
      )}

      {/* Cinema Frame Bezel */}
      <div
        style={{
          position: 'relative',
          opacity: entrance,
          transform: `translateY(${interpolate(entrance, [0, 1], [44, 0]) + floatY}px) scale(${interpolate(entrance, [0, 1], [0.9, 1])}) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
          borderRadius: 22,
          padding: 10,
          background: `linear-gradient(145deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 50%, ${theme.accentGlow} 100%)`,
          boxShadow: `0 40px 100px rgba(0, 0, 0, 0.65), 0 0 48px ${theme.accentGlow}`,
          maxWidth: isVertical ? '96%' : '82%',
          maxHeight: isVertical ? '58%' : '74%',
          display: 'flex',
        }}
      >
        <div
          style={{
            position: 'relative',
            borderRadius: 15,
            overflow: 'hidden',
            backgroundColor: '#0B1120',
            width: '100%',
            height: '100%',
          }}
        >
          {scene.video ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                position: 'relative',
                transform: `scale(${imgScale}) translate(${panX}%, ${panY}%)`,
                transformOrigin: '50% 50%',
              }}
            >
              <OffthreadVideo
                src={scene.video.startsWith('.staged/') ? staticFile(scene.video) : scene.video}
                muted
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            </div>
          ) : scene.image ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                position: 'relative',
                transform: `scale(${imgScale}) translate(${panX}%, ${panY}%)`,
                transformOrigin: '50% 50%',
              }}
            >
              {sfx && fp.click && (
                <Sequence from={clickFrame} durationInFrames={Math.max(10, f(0.3))}>
                  <Audio src={staticFile('sfx/click.mp3')} volume={0.45} />
                </Sequence>
              )}
              <Img
                src={scene.image.startsWith('.staged/') ? staticFile(scene.image) : scene.image}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />

              {/* Animated Cursor + Click Ripple */}
              {fp.click && frame >= cursorAppear && (
                <>
                  {frame >= clickFrame && rippleProgress < 1 && (
                    <div
                      style={{
                        position: 'absolute',
                        left: `${fp.x * 100}%`,
                        top: `${fp.y * 100}%`,
                        width: 24 + rippleProgress * 84,
                        height: 24 + rippleProgress * 84,
                        marginLeft: -(12 + rippleProgress * 42),
                        marginTop: -(12 + rippleProgress * 42),
                        borderRadius: '50%',
                        border: `3px solid ${theme.accent}`,
                        backgroundColor: 'rgba(34, 197, 94, 0.16)',
                        opacity: 1 - rippleProgress,
                        pointerEvents: 'none',
                      }}
                    />
                  )}

                  <svg
                    width="34"
                    height="34"
                    viewBox="0 0 24 24"
                    style={{
                      position: 'absolute',
                      left: `${cursorX}%`,
                      top: `${cursorY}%`,
                      transform: `scale(${cursorScale})`,
                      filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.45))',
                      pointerEvents: 'none',
                    }}
                  >
                    <path
                      d="M4 2L20 10.5L13 12.8L10.5 20L4 2Z"
                      fill="#FFFFFF"
                      stroke="#0F172A"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                </>
              )}
            </div>
          ) : (
            <div style={{ padding: 80, color: theme.muted, fontSize: 24 }}>No image provided</div>
          )}

          {/* Specular Light Glare Sweep */}
          <div
            style={{
              position: 'absolute',
              top: '-20%',
              bottom: '-20%',
              left: `${glareX}%`,
              width: '28%',
              background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)',
              transform: 'skewX(-22deg)',
              pointerEvents: 'none',
            }}
          />
        </div>

        {/* Floating Callout Badges on the sides */}
        {highlights.map((tag, idx) => {
          const s = spring({
            frame: Math.max(0, frame - f(0.55 + idx * 0.25)),
            fps,
            config: { damping: 14, stiffness: 150 },
          });
          const isLeft = idx % 2 === 0;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                top: `${22 + idx * 26}%`,
                left: isLeft ? -32 : undefined,
                right: isLeft ? undefined : -32,
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [isLeft ? -28 : 28, 0])}px) scale(${interpolate(s, [0, 1], [0.88, 1])})`,
                padding: '10px 18px',
                borderRadius: 12,
                backgroundColor: 'rgba(15, 23, 42, 0.92)',
                border: `1px solid ${theme.accent}`,
                color: '#F8FAFC',
                fontSize: 18,
                fontWeight: 700,
                fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
                boxShadow: `0 12px 30px rgba(0, 0, 0, 0.5), 0 0 20px ${theme.accentGlow}`,
                whiteSpace: 'nowrap',
              }}
            >
              {tag}
            </div>
          );
        })}
      </div>
    </div>
  );
};
