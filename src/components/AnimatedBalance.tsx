import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { formatUsd } from '../utils/format';

interface AnimatedBalanceProps {
  value: number;
  instant?: boolean;
  depositKey?: number;
  className?: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

interface DigitWheelProps {
  digit: number;
  instant: boolean;
}

const DigitWheel: React.FC<DigitWheelProps> = ({ digit, instant }) => {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block h-[1.15em] leading-[1.15em] overflow-hidden align-top"
    >
      {/* Invisible '0' guarantees exact font-native tabular width in every UI theme */}
      <span className="invisible select-none block h-[1.15em] leading-[1.15em]">
        0
      </span>
      <motion.span
        initial={false}
        animate={{ y: `-${digit * 10}%` }}
        transition={
          instant
            ? { duration: 0 }
            : { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }
        }
        className="absolute inset-x-0 top-0 flex flex-col will-change-transform"
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="block h-[1.15em] leading-[1.15em] text-center"
          >
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
};

export const AnimatedBalance: React.FC<AnimatedBalanceProps> = ({
  value,
  instant = false,
  depositKey,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const [celebrating, setCelebrating] = useState(false);
  const currentRef = useRef(value);
  const rafRef = useRef<number | null>(null);
  const lastStepTsRef = useRef<number>(0);
  const lastDepositKeyRef = useRef<number | undefined>(depositKey);
  const celebTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const isDepositEvent =
      depositKey !== undefined && depositKey !== lastDepositKeyRef.current;
    lastDepositKeyRef.current = depositKey;

    if (
      instant ||
      prefersReduced ||
      Math.abs(value - currentRef.current) < 0.01
    ) {
      currentRef.current = value;
      setDisplayValue(value);
      return;
    }

    const from = currentRef.current;
    const to = value;
    const delta = to - from;
    const isLargeIncrease = delta > 0 && (isDepositEvent || delta >= 25);

    if (isLargeIncrease) {
      setCelebrating(true);
      if (celebTimerRef.current !== null) {
        window.clearTimeout(celebTimerRef.current);
      }
      celebTimerRef.current = window.setTimeout(() => {
        setCelebrating(false);
      }, 1150);
    }

    const duration = isLargeIncrease ? 920 : 420;
    const stepInterval = isLargeIncrease ? 54 : 42;
    const startDelay = isDepositEvent ? 110 : 0;
    const startTime = performance.now() + startDelay;
    lastStepTsRef.current = 0;

    const tick = (now: number) => {
      if (now < startTime) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);

      if (t >= 1) {
        currentRef.current = to;
        setDisplayValue(to);
        rafRef.current = null;
        return;
      }

      if (now - lastStepTsRef.current >= stepInterval) {
        lastStepTsRef.current = now;
        const eased = 1 - Math.pow(2, -10 * t);
        const centSpin =
          isLargeIncrease && t < 0.86 ? (1 - t) * 0.73 * Math.sin(t * 28) : 0;
        const next = Math.max(0, from + delta * eased + centSpin);
        currentRef.current = next;
        setDisplayValue(next);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [value, instant, depositKey, prefersReduced]);

  useEffect(() => {
    return () => {
      if (celebTimerRef.current !== null) {
        window.clearTimeout(celebTimerRef.current);
      }
    };
  }, []);

  const formatted = formatUsd(displayValue);
  const chars = formatted.split('');
  const disableRoll = Boolean(instant || prefersReduced);

  return (
    <span className={`relative inline-block align-baseline ${className}`}>
      <span className="sr-only">{formatted}</span>
      <motion.span
        aria-hidden="true"
        animate={{ scale: celebrating && !disableRoll ? 1.03 : 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className={`inline-flex items-start tabular-nums origin-left transition-colors duration-300 ${
          celebrating
            ? 'text-emerald-400 drop-shadow-[0_0_18px_rgba(52,211,153,0.4)]'
            : ''
        }`}
      >
        {chars.map((ch, idx) => {
          const posFromRight = chars.length - 1 - idx;
          if (ch >= '0' && ch <= '9') {
            return (
              <DigitWheel
                key={`d-${posFromRight}`}
                digit={Number(ch)}
                instant={disableRoll}
              />
            );
          }
          return (
            <span
              key={`s-${posFromRight}-${ch}`}
              className="inline-block h-[1.15em] leading-[1.15em] align-top"
            >
              {ch}
            </span>
          );
        })}
      </motion.span>
    </span>
  );
};
