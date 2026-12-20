export default function CompatibilityRing({ score = 0, size = 48, label = 'Match' }) {
  const stroke = 4.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const color = clamped >= 75 ? '#2F5D46' : clamped >= 50 ? '#9C6A12' : '#C8553D';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`${clamped}% compatible`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--paper-deep)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text
          x="50%"
          y="53%"
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: size >= 52 ? '0.82rem' : '0.72rem',
            fontWeight: 700,
            fill: color,
          }}
        >
          {clamped}%
        </text>
      </svg>
      {label && (
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink)' }}>
            {clamped >= 75 ? 'Great Match' : clamped >= 50 ? 'Good Fit' : 'Check Rules'}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{label}</div>
        </div>
      )}
    </div>
  );
}
