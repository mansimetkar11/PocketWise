import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-primary-600 text-white shadow-glow-blue hover:bg-primary-700 active:bg-primary-800 focus-visible:ring-primary-500',
  secondary:
    'bg-navy-800 dark:bg-white text-white dark:text-navy-900 hover:bg-navy-700 dark:hover:bg-navy-100 focus-visible:ring-navy-500',
  ghost:
    'bg-white/70 dark:bg-navy-900/70 text-navy-700 dark:text-navy-100 ring-1 ring-navy-200 dark:ring-navy-700 hover:ring-primary-400 hover:text-primary-600 dark:hover:text-primary-300 focus-visible:ring-primary-500',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-base',
};

export const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) => (
  <motion.button
    whileHover={{ y: disabled || loading ? 0 : -1 }}
    whileTap={{ scale: disabled || loading ? 1 : 0.97 }}
    transition={{ type: 'spring', stiffness: 400, damping: 24 }}
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-tight
      transition-colors duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-opacity-40
      disabled:cursor-not-allowed disabled:opacity-60
      ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    {...rest}
  >
    {loading && (
      <span
        aria-hidden
        className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
    )}
    {children}
  </motion.button>
);
