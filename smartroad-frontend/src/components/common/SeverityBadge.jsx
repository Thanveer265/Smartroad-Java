export default function SeverityBadge({ severity }) {
  const config = {
    minor: {
      bg: 'rgba(140, 176, 102, 0.12)',
      color: '#8CB066',
      border: 'rgba(140, 176, 102, 0.25)',
      label: 'Minor',
    },
    moderate: {
      bg: 'rgba(98, 130, 63, 0.12)',
      color: '#62823F',
      border: 'rgba(98, 130, 63, 0.25)',
      label: 'Moderate',
    },
    critical: {
      bg: 'rgba(236, 214, 173, 0.12)',
      color: '#ECD6AD',
      border: 'rgba(236, 214, 173, 0.25)',
      label: 'Critical',
    },
  };

  const c = config[severity?.toLowerCase()] || config.minor;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 12px',
        borderRadius: 9999,
        fontSize: 12,
        fontWeight: 600,
        background: c.bg,
        color: c.color,
        border: `1px solid ${c.border}`,
        textTransform: 'capitalize',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: c.color,
          display: 'inline-block',
          animation: severity?.toLowerCase() === 'critical' ? 'pulse 1.5s ease-in-out infinite' : 'none',
        }}
      />
      {c.label}
    </span>
  );
}
