import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

const WELCOME_SEEN_KEY = 'pocketwise.welcome.seen';
const DISPLAY_MS = 3200;

export const markWelcomeSeen = () => localStorage.setItem(WELCOME_SEEN_KEY, 'true');
export const hasSeenWelcome = () => localStorage.getItem(WELCOME_SEEN_KEY) === 'true';

export const WelcomeSplash = () => {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);

  const finish = () => {
    markWelcomeSeen();
    setVisible(false);
  };

  useEffect(() => {
    const timer = setTimeout(finish, reducedMotion ? 600 : DISPLAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkip = () => {
    finish();
  };

  return (
    <AnimatePresence onExitComplete={() => navigate('/landing', { replace: true })}>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.55, ease: 'easeInOut' }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-navy-800"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { scale: 0.6, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.15 }}
            className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary-500 to-sky-400 shadow-glow-blue"
          >
            <Wallet size={40} strokeWidth={2.2} className="text-white" />
          </motion.div>

          <motion.h1
            initial={reducedMotion ? { opacity: 0 } : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.45, duration: 0.6, ease: 'easeOut' }}
            className="mt-8 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl"
          >
            Pocket<span className="text-sky-400">Wise</span>
          </motion.h1>

          <motion.p
            initial={reducedMotion ? { opacity: 0 } : { y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.6, ease: 'easeOut' }}
            className="mt-3 text-base font-medium tracking-wide text-sky-200/80"
          >
            Your Money. Your Control.
          </motion.p>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.5, duration: reducedMotion ? 0.4 : DISPLAY_MS / 1000 - 0.5, ease: 'linear' }}
            className="mt-10 h-1 w-48 origin-left rounded-full bg-primary-500/90"
          />

          <button
            onClick={handleSkip}
            className="absolute bottom-8 rounded-lg px-4 py-2 text-sm font-medium text-sky-200/70 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Skip animation
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
