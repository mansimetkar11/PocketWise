import { useState } from 'react';
import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const StepIndicator = ({ steps, current }: { steps: string[]; current: number }) => (
  <nav aria-label="Onboarding progress" className="w-full">
    <ol className="flex items-center justify-between gap-2">
      {steps.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'todo';
        return (
          <li key={label} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex w-full items-center">
              <span
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                  i === 0 ? 'bg-transparent' : state !== 'todo' ? 'bg-primary-500' : 'bg-navy-100 dark:bg-navy-800'
                }`}
              />
              <span
                aria-current={state === 'active' ? 'step' : undefined}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                  state === 'done'
                    ? 'bg-accent-600 text-white'
                    : state === 'active'
                      ? 'bg-primary-600 text-white shadow-glow-blue ring-4 ring-primary-500/20'
                      : 'bg-navy-100 text-navy-400 dark:bg-navy-800 dark:text-navy-400'
                }`}
              >
                {state === 'done' ? '✓' : i + 1}
              </span>
              <span
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                  i === steps.length - 1
                    ? 'bg-transparent'
                    : i < current
                      ? 'bg-primary-500'
                      : 'bg-navy-100 dark:bg-navy-800'
                }`}
              />
            </div>
            <span
              className={`hidden text-xs font-medium sm:block ${
                state === 'todo' ? 'text-navy-400' : 'text-navy-700 dark:text-navy-200'
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  </nav>
);

export const StepShell = ({
  title,
  subtitle,
  children,
  stepKey,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  stepKey: string;
}) => (
  <AnimatePresence mode="wait">
    <motion.div
      key={stepKey}
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -32 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="w-full"
    >
      <h2 className="font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-navy-500 dark:text-navy-300">{subtitle}</p>
      <div className="mt-8">{children}</div>
    </motion.div>
  </AnimatePresence>
);

export const useStepDirection = () => {
  const [direction, setDirection] = useState(1);
  return { direction, setDirection };
};
