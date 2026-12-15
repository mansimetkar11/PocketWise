import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, PartyPopper, IndianRupee, Target, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { StepIndicator, StepShell } from '@/components/onboarding/StepIndicator';
import { Button } from '@/components/common/Button';
import { TextField } from '@/components/common/TextField';
import { DEFAULT_CATEGORIES, CURRENCIES } from '@/types';
import type { Currency, OnboardingData, SavingsGoalDraft } from '@/types';

const STEPS = ['Welcome', 'Preferences', 'Budget', 'Goals', 'Done'];

const chipClass = (selected: boolean) =>
  `cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${
    selected
      ? 'border-primary-600 bg-primary-600 text-white shadow-glow-blue'
      : 'border-navy-200 bg-white text-navy-600 hover:border-primary-400 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-200'
  }`;

export const OnboardingPage = () => {
  const { user, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [currency, setCurrency] = useState<Currency>('INR');
  const [income, setIncome] = useState('');
  const [budget, setBudget] = useState('');
  const [categories, setCategories] = useState<string[]>([...DEFAULT_CATEGORIES].slice(0, 6));
  const [goal, setGoal] = useState<SavingsGoalDraft>({ name: '', targetAmount: '', targetDate: '' });

  const firstName = (user?.fullName ?? 'there').split(' ')[0];

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (step === 1 && income && Number(income) < 0) next.income = 'Income cannot be negative.';
    if (step === 2 && budget && Number(budget) < 0) next.budget = 'Budget cannot be negative.';
    if (step === 3 && (goal.name.trim() || goal.targetAmount)) {
      if (!goal.name.trim()) next.goalName = 'Give your goal a name.';
      if (!goal.targetAmount || Number(goal.targetAmount) <= 0)
        next.goalAmount = 'Enter a target amount greater than zero.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const next = () => {
    if (!validate()) return;
    if (step === 3) {
      finish();
      return;
    }
    setStep((s) => s + 1);
  };

  const back = () => setStep((s) => Math.max(0, s - 1));

  const finish = async () => {
    if (!validate()) return;
    setSaving(true);
    const data: OnboardingData = {
      currency,
      monthlyIncome: income ? Number(income) : undefined,
      monthlyBudget: budget ? Number(budget) : undefined,
      categories,
      goal: goal.name.trim() ? { ...goal, targetDate: goal.targetDate || undefined } : undefined,
    };
    completeOnboarding(data.currency);
    setSaving(false);
    setStep(4);
  };

  return (
    <div className="min-h-screen bg-surface-light px-6 py-10 dark:bg-navy-950 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-10 flex justify-center">
          <StepIndicator steps={STEPS} current={step} />
        </div>

        <div className="card p-6 sm:p-10">
          {step === 0 && (
            <StepShell
              stepKey="s0"
              title={`Welcome, ${firstName}!`}
              subtitle={`Great to have you on board, ${firstName}. PocketWise will help you track spending, plan budgets and grow your savings — all in one calm place. Let's set things up in under two minutes.`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-600 to-sky-400 text-2xl font-bold text-white shadow-glow-blue">
                  {firstName.charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="font-display text-lg font-semibold text-navy-800 dark:text-white">{user?.fullName}</p>
                  <p className="text-sm text-navy-400">{user?.email}</p>
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <Button onClick={next} size="lg">
                  Let's get started
                  <ArrowRight size={17} />
                </Button>
              </div>
            </StepShell>
          )}

          {step === 1 && (
            <StepShell
              stepKey="s1"
              title="Financial preferences"
              subtitle="Tell us how you'd like PocketWise to work for you. Everything here is optional and can be changed later."
            >
              <div className="space-y-6">
                <div>
                  <p className="mb-2 text-sm font-medium text-navy-700 dark:text-navy-100">Currency</p>
                  <div className="flex flex-wrap gap-2">
                    {CURRENCIES.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => setCurrency(c.code)}
                        aria-pressed={currency === c.code}
                        className={chipClass(currency === c.code)}
                      >
                        {c.symbol} {c.code}
                      </button>
                    ))}
                  </div>
                </div>
                <TextField
                  label="Monthly income (optional)"
                  type="number"
                  min={0}
                  placeholder="e.g. 62000"
                  icon={<IndianRupee size={16} />}
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  error={errors.income}
                  hint="Used later to power smart budget suggestions."
                />
              </div>
              <NavButtons onBack={back} onNext={next} nextLabel="Next" />
            </StepShell>
          )}

          {step === 2 && (
            <StepShell
              stepKey="s2"
              title="Budget preferences"
              subtitle="Set a monthly budget and choose the spending categories that match your life. Skip anything you'd rather decide later."
            >
              <div className="space-y-6">
                <TextField
                  label="Monthly budget (optional)"
                  type="number"
                  min={0}
                  placeholder="e.g. 30000"
                  icon={<Wallet size={16} />}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  error={errors.budget}
                />
                <div>
                  <p className="mb-2 text-sm font-medium text-navy-700 dark:text-navy-100">
                    Expense categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_CATEGORIES.map((cat) => {
                      const selected = categories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            setCategories((prev) =>
                              selected ? prev.filter((c) => c !== cat) : [...prev, cat]
                            )
                          }
                          className={chipClass(selected)}
                        >
                          {selected && <Check size={13} className="mr-1 inline" />}
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <NavButtons onBack={back} onNext={next} nextLabel="Next" />
            </StepShell>
          )}

          {step === 3 && (
            <StepShell
              stepKey="s3"
              title="Financial goals"
              subtitle="What are you saving towards? Add one goal to start — you can add more anytime."
            >
              <div className="space-y-5">
                <TextField
                  label="Savings goal name"
                  placeholder="e.g. Emergency fund, Japan trip"
                  value={goal.name}
                  onChange={(e) => setGoal((g) => ({ ...g, name: e.target.value }))}
                  error={errors.goalName}
                />
                <TextField
                  label="Target amount"
                  type="number"
                  min={1}
                  placeholder="e.g. 150000"
                  icon={<Target size={16} />}
                  value={goal.targetAmount}
                  onChange={(e) => setGoal((g) => ({ ...g, targetAmount: e.target.value }))}
                  error={errors.goalAmount}
                />
                <TextField
                  label="Target date (optional)"
                  type="date"
                  value={goal.targetDate}
                  onChange={(e) => setGoal((g) => ({ ...g, targetDate: e.target.value }))}
                />
              </div>
              <NavButtons onBack={back} onNext={next} nextLabel={saving ? 'Finishing…' : 'Finish'} loading={saving} />
            </StepShell>
          )}

          {step === 4 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="py-6 text-center"
            >
              <motion.span
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.15 }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-accent-600/10 text-accent-600"
              >
                <PartyPopper size={36} />
              </motion.span>
              <h2 className="mt-6 font-display text-3xl font-bold tracking-tight text-navy-800 dark:text-white">
                You're all set, {firstName}!
              </h2>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-navy-500 dark:text-navy-300">
                Your preferences are saved. Your dashboard is ready and waiting — let's make every
                rupee count.
              </p>
              <div className="mt-8">
                <Button size="lg" onClick={() => navigate('/dashboard')}>
                  Go to Dashboard
                  <ArrowRight size={17} />
                </Button>
              </div>
            </motion.div>
          )}
        </div>

        {step < 4 && step > 0 && (
          <p className="mt-4 text-center text-xs text-navy-400">
            These preferences are stored for this development session only and can be updated later.
          </p>
        )}
      </div>
    </div>
  );
};

const NavButtons = ({
  onBack,
  onNext,
  nextLabel,
  loading,
}: {
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
  loading?: boolean;
}) => (
  <div className="mt-8 flex items-center justify-between">
    <Button variant="ghost" onClick={onBack}>
      <ArrowLeft size={16} />
      Back
    </Button>
    <Button onClick={onNext} loading={loading} size="lg">
      {nextLabel}
      {!loading && <ArrowRight size={17} />}
    </Button>
  </div>
);
