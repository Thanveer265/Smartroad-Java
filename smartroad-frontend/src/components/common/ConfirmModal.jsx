import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  confirmColor = 'danger',
}) {
  const colorStyles = {
    danger: {
      bg: 'linear-gradient(135deg, #ECD6AD, #ECD6AD)',
      shadow: '0 4px 20px rgba(236, 214, 173, 0.4)',
    },
    primary: {
      bg: 'linear-gradient(135deg, #8CB066, #62823F)',
      shadow: '0 4px 20px rgba(140, 176, 102, 0.4)',
    },
    warning: {
      bg: 'linear-gradient(135deg, #62823F, #62823F)',
      shadow: '0 4px 20px rgba(98, 130, 63, 0.4)',
    },
  };

  const cs = colorStyles[confirmColor] || colorStyles.danger;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'rgba(22, 27, 39, 0.95)',
              border: '1px solid rgba(140, 176, 102, 0.15)',
              borderRadius: 20,
              backdropFilter: 'blur(16px)',
              boxShadow: '0 8px 40px rgba(0, 0, 0, 0.5)',
              maxWidth: 440,
              width: '100%',
              padding: 28,
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#ECD6AD' }}>{title}</h3>
              <button
                onClick={onClose}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#A9B8A5',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background: 'none',
                  border: 'none',
                }}
                onMouseEnter={(e) => { e.target.style.background = 'rgba(236, 214, 173, 0.15)'; e.target.style.color = '#ECD6AD'; }}
                onMouseLeave={(e) => { e.target.style.background = 'none'; e.target.style.color = '#A9B8A5'; }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <p style={{ fontSize: 14, color: '#A9B8A5', lineHeight: 1.6, marginBottom: 24 }}>
              {message}
            </p>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button
                onClick={onClose}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => { onConfirm(); onClose(); }}
                style={{
                  padding: '10px 24px',
                  fontSize: 14,
                  fontWeight: 600,
                  borderRadius: 12,
                  background: cs.bg,
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: cs.shadow,
                  transition: 'all 0.3s ease',
                }}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
