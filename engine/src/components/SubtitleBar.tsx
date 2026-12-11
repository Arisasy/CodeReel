import React from 'react';

interface Props {
  text?: string;
}

export const SubtitleBar: React.FC<Props> = ({ text }) => {
  if (!text) return null;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 34,
        left: 56,
        right: 56,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 30,
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(8, 12, 24, 0.84)',
          border: '1px solid rgba(148, 163, 184, 0.22)',
          borderRadius: 14,
          padding: '13px 28px',
          maxWidth: '88%',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.5)',
        }}
      >
        <span
          style={{
            color: '#F8FAFC',
            fontSize: 28,
            lineHeight: 1.4,
            fontWeight: 600,
            fontFamily: '"IBM Plex Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
            textAlign: 'center',
            display: 'block',
          }}
        >
          {text}
        </span>
      </div>
    </div>
  );
};
