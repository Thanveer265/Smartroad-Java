import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';
import GlassCard from './GlassCard';
import AnimatedCounter from './AnimatedCounter';

export default function MetricCard({
  icon: Icon,
  label,
  value,
  trend,
  trendDirection = 'up',
  color = '#8CB066',
  delay = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
}) {
  const isUp = trendDirection === 'up';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    >
      <GlassCard hover>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: `${color}15`,
            border: `1px solid ${color}30`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Icon size={22} color={color} />
          </div>

          {trend !== undefined && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              fontWeight: 600,
              color: isUp ? '#8CB066' : '#ECD6AD',
              background: isUp ? 'rgba(140, 176, 102, 0.1)' : 'rgba(236, 214, 173, 0.1)',
              padding: '3px 8px',
              borderRadius: 8,
            }}>
              {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {trend}%
            </div>
          )}
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 13, color: '#A9B8A5', fontWeight: 500 }}>
            {label}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#ECD6AD', marginTop: 4, lineHeight: 1.2 }}>
            <AnimatedCounter end={value} prefix={prefix} suffix={suffix} decimals={decimals} />
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
