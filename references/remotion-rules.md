# Remotion Custom Scene Rules

Follow these rules strictly when authoring custom Remotion components for the `code-to-video` engine:

1. **No CSS Animations or Transitions**: Never use CSS `transition`, `@keyframes`, or Tailwind `animate-*` classes. Remotion renders frame-by-frame in headless Chromium; CSS timers do not sync with frame capture.
2. **Drive Everything with `useCurrentFrame()`**:
   - Use `interpolate(frame, [start, end], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })` for linear/eased motion.
   - Use `spring({ frame, fps, config: { damping: 14, stiffness: 120 } })` for organic UI entrances.
3. **Static Assets via `staticFile()`**:
   - Local images/audio staged by `cli.mjs` live in `public/.staged/`. Always reference them via `staticFile('.staged/<filename>')`, never raw relative paths.
4. **Responsive `16:9` and `9:16` Layouts**:
   - Read `useVideoConfig()` (`width`, `height`) and adapt padding, font sizes, and flex direction (`row` for `1920x1080`, `column` for `1080x1920`).
5. **Safe Zones**:
   - In `tutorial` mode or `9:16` vertical mode, reserve the bottom `160px` for `KaraokeCaption` subtitles.
