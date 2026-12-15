import { Link } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { motion } from 'framer-motion';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  linkTo?: string;
  withWordmark?: boolean;
}

const sizeMap = {
  sm: { box: 'h-8 w-8', icon: 16, text: 'text-lg' },
  md: { box: 'h-10 w-10', icon: 20, text: 'text-xl' },
  lg: { box: 'h-12 w-12', icon: 26, text: 'text-2xl' },
};

export const Logo = ({ size = 'md', linkTo = '/', withWordmark = true }: LogoProps) => {
  const s = sizeMap[size];
  const mark = (
    <motion.span
      whileHover={{ rotate: -8, scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 300, damping: 18 }}
      className={`inline-flex ${s.box} items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-sky-400 text-white shadow-glow-blue`}
    >
      <Wallet size={s.icon} strokeWidth={2.2} />
    </motion.span>
  );

  if (!withWordmark) return mark;

  return (
    <span className="inline-flex items-center gap-2.5">
      {linkTo ? <Link to={linkTo} aria-label="PocketWise home">{mark}</Link> : mark}
      <span className={`font-display ${s.text} font-bold tracking-tight text-navy-800 dark:text-white`}>
        Pocket<span className="text-primary-600 dark:text-sky-400">Wise</span>
      </span>
    </span>
  );
};
