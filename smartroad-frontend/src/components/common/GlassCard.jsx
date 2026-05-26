import { motion } from 'framer-motion';

export default function GlassCard({
  children,
  className = '',
  glowColor = 'cyan',
  hover = false,
  style = {},
  onClick,
  ...props
}) {
  const glowColors = {
    cyan: 'rgba(140, 176, 102, 0.15)',
    purple: 'rgba(98, 130, 63, 0.15)',
    green: 'rgba(140, 176, 102, 0.15)',
    red: 'rgba(236, 214, 173, 0.15)',
    amber: 'rgba(98, 130, 63, 0.15)',
  };

  const borderColor = glowColors[glowColor] || glowColors.cyan;

  const cardStyle = {
    background: 'rgba(22, 27, 39, 0.8)',
    border: `1px solid ${borderColor}`,
    borderRadius: '16px',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
    padding: '20px',
    transition: 'all 0.3s ease',
    ...style,
  };

  if (hover) {
    return (
      <motion.div
        className={`glass-card-hover ${className}`}
        style={cardStyle}
        whileHover={{ y: -2, borderColor: 'rgba(140, 176, 102, 0.35)' }}
        onClick={onClick}
        {...props}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={className} style={cardStyle} onClick={onClick} {...props}>
      {children}
    </div>
  );
}
