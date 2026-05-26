import { Circle, CheckCircle, Clock, XCircle } from 'lucide-react';

export default function StatusPill({ status }) {
  const config = {
    reported: {
      bg: 'rgba(140, 176, 102, 0.12)',
      color: '#8CB066',
      border: 'rgba(140, 176, 102, 0.25)',
      label: 'Reported',
      icon: Circle,
    },
    assigned: {
      bg: 'rgba(98, 130, 63, 0.12)',
      color: '#62823F',
      border: 'rgba(98, 130, 63, 0.25)',
      label: 'Assigned',
      icon: Clock,
    },
    repaired: {
      bg: 'rgba(140, 176, 102, 0.12)',
      color: '#8CB066',
      border: 'rgba(140, 176, 102, 0.25)',
      label: 'Repaired',
      icon: CheckCircle,
    },
    closed: {
      bg: 'rgba(139, 154, 176, 0.12)',
      color: '#A9B8A5',
      border: 'rgba(139, 154, 176, 0.25)',
      label: 'Closed',
      icon: XCircle,
    },
  };

  const c = config[status?.toLowerCase()] || config.reported;
  const Icon = c.icon;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 12px',
        borderRadius: 9999,
        fontSize: 12,
        fontWeight: 500,
        background: c.bg,
        color: c.color,
        border: `1px solid ${c.border}`,
      }}
    >
      <Icon size={12} />
      {c.label}
    </span>
  );
}
