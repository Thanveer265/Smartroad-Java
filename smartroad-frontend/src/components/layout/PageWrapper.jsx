import { useEffect } from 'react';
import { motion } from 'framer-motion';

export default function PageWrapper({ children, title }) {
  useEffect(() => {
    if (title) {
      document.title = `${title} | SmartRoad`;
    }
  }, [title]);

  return (
    <motion.div
      className="page-container"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
