import { motion } from 'framer-motion';

export function StampPopAnimation({ animateDraw = false }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-6 w-6 text-white"
      initial={animateDraw ? { scale: 0.4, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 460, damping: 20 }}
    >
      <motion.path
        d="M5 12.5L9.5 17L19 7.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={animateDraw ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
    </motion.svg>
  );
}
