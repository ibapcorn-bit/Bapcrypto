import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Copy,
  CreditCard,
  Delete,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  RotateCcw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Unlock,
  Wifi,
} from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { VirtualCardSkin, VirtualCardState } from '../types/crypto';
import { formatUsd } from '../utils/format';

export const DEFAULT_VIRTUAL_CARD: VirtualCardState = {
  activated: false,
  pin: '',
  frozen: false,
  skin: 'plasma',
  cardNumber: '4532 8910 3341 4829',
  expiry: '11/29',
  cvv: '842',
};

interface CardActivationModalProps {
  open: boolean;
  onClose: () => void;
  walletName: string;
  spendableBalance: number;
  card: VirtualCardState;
  onUpdateCard: (next: VirtualCardState) => void;
  onSpendWithCard?: (amountUsd: number, merchant: string) => void;
  onShowToast?: (msg: string) => void;
}

type CardStage =
  | 'locked'
  | 'create_pin'
  | 'confirm_pin'
  | 'activating'
  | 'active'
  | 'pay_setup'
  | 'pay_pin'
  | 'paying';

const SKIN_STYLES: Record<
  VirtualCardSkin,
  {
    label: string;
    bg: string;
    swatch: string;
    glow: string;
    accentText: string;
  }
> = {
  plasma: {
    label: 'Plasma',
    bg: 'bg-gradient-to-br from-[#3B1D8F] via-[#7C3AED] to-[#EC4899]',
    swatch: 'from-[#4F46E5] via-[#9333EA] to-[#EC4899]',
    glow: 'shadow-[0_18px_45px_-12px_rgba(168,85,247,0.65)]',
    accentText: 'text-fuchsia-200',
  },
  platinum: {
    label: 'Platinum',
    bg: 'bg-gradient-to-br from-[#334155] via-[#64748B] to-[#94A3B8]',
    swatch: 'from-[#475569] via-[#94A3B8] to-[#CBD5E1]',
    glow: 'shadow-[0_18px_45px_-12px_rgba(148,163,184,0.55)]',
    accentText: 'text-slate-100',
  },
  obsidian: {
    label: 'Obsidian',
    bg: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155]',
    swatch: 'from-[#0F172A] via-[#334155] to-[#475569]',
    glow: 'shadow-[0_18px_45px_-12px_rgba(59,130,246,0.4)]',
    accentText: 'text-sky-200',
  },
  emerald: {
    label: 'Aurora',
    bg: 'bg-gradient-to-br from-[#064E3B] via-[#059669] to-[#06B6D4]',
    swatch: 'from-[#047857] via-[#10B981] to-[#06B6D4]',
    glow: 'shadow-[0_18px_45px_-12px_rgba(16,185,129,0.55)]',
    accentText: 'text-emerald-100',
  },
  gold: {
    label: 'Solstice',
    bg: 'bg-gradient-to-br from-[#78350F] via-[#D97706] to-[#F59E0B]',
    swatch: 'from-[#92400E] via-[#D97706] to-[#FBBF24]',
    glow: 'shadow-[0_18px_45px_-12px_rgba(245,158,11,0.55)]',
    accentText: 'text-amber-100',
  },
};

const STACK_SKINS: VirtualCardSkin[] = [
  'plasma',
  'platinum',
  'obsidian',
  'emerald',
  'gold',
];

const KEYPAD_KEYS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'clear',
  '0',
  'back',
] as const;

export const CardActivationModal: React.FC<CardActivationModalProps> = ({
  open,
  onClose,
  walletName,
  spendableBalance,
  card,
  onUpdateCard,
  onSpendWithCard,
  onShowToast,
}) => {
  const [stage, setStage] = useState<CardStage>(
    card.activated ? 'active' : 'locked'
  );
  const [firstPin, setFirstPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [payPin, setPayPin] = useState('');
  const [payAmount, setPayAmount] = useState('120');
  const [payMerchant, setPayMerchant] = useState('Apple Store');
  const [pinError, setPinError] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [revealDetails, setRevealDetails] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [sheenKey, setSheenKey] = useState(0);
  const [stackExpanded, setStackExpanded] = useState(false);
  const [payBtnError, setPayBtnError] = useState(false);
  const [payErrorMsg, setPayErrorMsg] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setStage(card.activated ? 'active' : 'locked');
      setFirstPin('');
      setConfirmPin('');
      setPayPin('');
      setPinError(false);
      setErrorText(null);
      setFlipped(false);
      setRevealDetails(false);
      setTilt({ rx: 0, ry: 0 });
      setStackExpanded(false);
      setPayBtnError(false);
      setPayErrorMsg(null);
    }
    wasOpenRef.current = open;
  }, [open, card.activated]);

  const activePin =
    stage === 'confirm_pin'
      ? confirmPin
      : stage === 'pay_pin'
      ? payPin
      : firstPin;
  const skin = SKIN_STYLES[card.skin] || SKIN_STYLES.plasma;
  const last4 = card.cardNumber.slice(-4);
  const parsedPayAmount = parseFloat(payAmount) || 0;

  const handleDigit = (digit: string) => {
    if (stage !== 'create_pin' && stage !== 'confirm_pin' && stage !== 'pay_pin') {
      return;
    }
    setPinError(false);
    setErrorText(null);

    if (stage === 'pay_pin') {
      if (payPin.length >= 4) return;
      const nextPayPin = payPin + digit;
      setPayPin(nextPayPin);
      if (nextPayPin.length === 4) {
        if (nextPayPin === card.pin) {
          setStage('paying');
          setFlipped(false);
          setSheenKey((k) => k + 1);
          setTimeout(() => {
            onSpendWithCard?.(parsedPayAmount, payMerchant.trim() || 'Vaultx Card');
            setPayPin('');
            setStage('active');
          }, 720);
        } else {
          setPinError(true);
          setErrorText('Incorrect card PIN — try again');
          setTimeout(() => {
            setPayPin('');
            setPinError(false);
          }, 520);
        }
      }
      return;
    }

    if (stage === 'create_pin') {
      if (firstPin.length >= 4) return;
      const next = firstPin + digit;
      setFirstPin(next);
      if (next.length === 4) {
        setTimeout(() => {
          setStage('confirm_pin');
        }, 160);
      }
      return;
    }

    if (confirmPin.length >= 4) return;
    const nextConfirm = confirmPin + digit;
    setConfirmPin(nextConfirm);
    if (nextConfirm.length === 4) {
      if (nextConfirm === firstPin) {
        setStage('activating');
        setFlipped(false);
        setSheenKey((k) => k + 1);
        setTimeout(() => {
          onUpdateCard({
            ...card,
            activated: true,
            pin: nextConfirm,
            frozen: false,
          });
          setStage('active');
          onShowToast?.('Plasma Card activated');
        }, 780);
      } else {
        setPinError(true);
        setErrorText("PINs didn't match — re-enter confirmation");
        setTimeout(() => {
          setConfirmPin('');
          setPinError(false);
        }, 520);
      }
    }
  };

  const handleBackspace = () => {
    if (stage === 'pay_pin') {
      setPayPin((prev) => prev.slice(0, -1));
    } else if (stage === 'create_pin') {
      setFirstPin((prev) => prev.slice(0, -1));
    } else if (stage === 'confirm_pin') {
      if (confirmPin.length > 0) {
        setConfirmPin((prev) => prev.slice(0, -1));
      } else {
        setStage('create_pin');
        setFirstPin((prev) => prev.slice(0, -1));
      }
    }
  };

  const handleClear = () => {
    setPinError(false);
    setErrorText(null);
    if (stage === 'pay_pin') {
      setPayPin('');
    } else if (stage === 'confirm_pin') {
      setConfirmPin('');
    } else {
      setFirstPin('');
    }
  };

  useEffect(() => {
    if (
      !open ||
      (stage !== 'create_pin' && stage !== 'confirm_pin' && stage !== 'pay_pin')
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flipped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 12).toFixed(2)),
      ry: Number((px * 14).toFixed(2)),
    });
  };

  const handleCopyNumber = () => {
    navigator.clipboard?.writeText(card.cardNumber.replace(/\s+/g, ''));
    setCopiedCard(true);
    onShowToast?.('Card number copied');
    setTimeout(() => setCopiedCard(false), 1600);
  };

  const isActivatedView = stage === 'active' || stage === 'pay_setup';
  const isActivating = stage === 'activating' || stage === 'paying';
  const isPinStage =
    stage === 'create_pin' || stage === 'confirm_pin' || stage === 'pay_pin';

  const backgroundDeckSkins = STACK_SKINS.filter((s) => s !== card.skin).slice(0, 2);

  return (
    <BottomSheet open={open} onClose={onClose} title="Vaultx Plasma Card">
      <div className="space-y-5">
        {/* Interactive 3D Platinum & Plasma Card Stack */}
        <div
          className={`relative flex justify-center transition-all ${
            stackExpanded ? 'pt-9 pb-2' : 'pt-4 pb-1'
          }`}
          style={{ perspective: 1100 }}
        >
          {/* Ambient Plasma Aura */}
          <motion.div
            aria-hidden="true"
            animate={{
              opacity: isActivating ? 0.95 : isActivatedView && !card.frozen ? 0.55 : 0.25,
              scale: isActivating ? 1.08 : 1,
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            className={`absolute inset-x-8 -inset-y-2 rounded-[28px] blur-2xl bg-gradient-to-r ${skin.swatch} pointer-events-none`}
          />

          {/* Stacked Background Cards (plasma-platinum-card-stack-reveal-animation) */}
          {!isPinStage &&
            backgroundDeckSkins.map((deckSkinId, idx) => {
              const depth = idx + 1;
              const deckSkin = SKIN_STYLES[deckSkinId];
              return (
                <motion.button
                  key={deckSkinId}
                  type="button"
                  aria-label={`Select ${deckSkin.label} card finish`}
                  onClick={() => {
                    if (!isActivatedView) return;
                    onUpdateCard({ ...card, skin: deckSkinId });
                    setSheenKey((k) => k + 1);
                    setStackExpanded(false);
                  }}
                  initial={{ opacity: 0, y: 8, scale: 0.92 }}
                  animate={{
                    y: stackExpanded ? -depth * 24 : -depth * 9,
                    scale: stackExpanded ? 1 - depth * 0.035 : 1 - depth * 0.048,
                    rotateZ: stackExpanded
                      ? depth === 1
                        ? -2.5
                        : 2.5
                      : depth === 1
                      ? -1.2
                      : 1.2,
                    opacity: stackExpanded ? 0.96 : 0.85 - depth * 0.16,
                  }}
                  transition={{ type: 'spring', stiffness: 270, damping: 23 }}
                  className={`absolute w-full max-w-[360px] aspect-[1.586/1] rounded-[24px] border border-white/25 text-white p-4 flex items-start justify-between ${deckSkin.bg} shadow-xl origin-bottom ${
                    isActivatedView ? 'cursor-pointer' : 'pointer-events-none'
                  }`}
                  style={{ zIndex: 5 - depth }}
                >
                  <span className="text-[11px] font-bold tracking-wide opacity-90">
                    Vaultx {deckSkin.label}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                    {isActivatedView ? 'Tap to bring front' : 'Platinum Tier'}
                  </span>
                </motion.button>
              );
            })}

          <motion.div
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
            onClick={() => {
              if (isActivatedView) {
                setFlipped((f) => !f);
              }
            }}
            animate={{
              rotateX: flipped ? 0 : tilt.rx,
              rotateY: flipped ? 180 : tilt.ry,
              scale: isActivating ? 1.04 : isPinStage ? 0.97 : 1,
              y: isActivating ? -4 : stackExpanded ? 8 : 0,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            style={{ transformStyle: 'preserve-3d', zIndex: 10 }}
            className={`relative w-full max-w-[360px] aspect-[1.586/1] rounded-[24px] select-none ${
              isActivatedView ? 'cursor-pointer' : ''
            } ${skin.glow}`}
          >
            {/* FRONT FACE */}
            <div
              style={{ backfaceVisibility: 'hidden' }}
              className={`absolute inset-0 rounded-[24px] overflow-hidden p-5 flex flex-col justify-between text-white border border-white/20 ${skin.bg}`}
            >
              {/* Animated Specular Plasma Sheen */}
              <motion.div
                key={sheenKey}
                initial={{ x: '-130%', opacity: 0 }}
                animate={{ x: '160%', opacity: [0, 0.55, 0] }}
                transition={{
                  duration: isActivating ? 0.75 : 1.8,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              />

              {/* Subtle Radial Mesh */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/15 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-black/25 blur-2xl"
              />

              {/* Frozen Overlay */}
              <AnimatePresence>
                {card.frozen && isActivatedView && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 bg-sky-950/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5"
                  >
                    <Snowflake className="w-7 h-7 text-sky-300" />
                    <span className="text-xs font-bold tracking-wider uppercase text-sky-100">
                      Card Frozen
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Inactive Dim Veil */}
              {!isActivatedView && !isActivating && (
                <div className="pointer-events-none absolute inset-0 bg-slate-950/35" />
              )}

              {/* Card Header */}
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="text-sm font-bold tracking-tight">
                    Vaultx
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      isActivatedView
                        ? 'bg-emerald-400/20 border-emerald-300/40 text-emerald-100'
                        : isActivating
                        ? 'bg-fuchsia-400/30 border-white/40 text-white'
                        : 'bg-white/10 border-white/20 text-white/80'
                    }`}
                  >
                    {isActivating
                      ? 'Activating…'
                      : isActivatedView
                      ? card.frozen
                        ? 'Frozen'
                        : 'Active'
                      : 'Inactive'}
                  </span>
                  <Wifi className="w-4 h-4 rotate-90 text-white/80" />
                </div>
              </div>

              {/* EMV Chip + PIN Progress */}
              <div className="relative z-10 flex items-center justify-between">
                <div className="w-11 h-8 rounded-lg bg-gradient-to-br from-amber-200 via-yellow-300 to-amber-500 border border-yellow-100/60 shadow-inner relative overflow-hidden">
                  <div className="absolute inset-x-0 top-1/2 h-px bg-amber-800/35" />
                  <div className="absolute inset-y-0 left-1/3 w-px bg-amber-800/35" />
                  <div className="absolute inset-y-0 right-1/3 w-px bg-amber-800/35" />
                </div>
                {isActivatedView && (
                  <span className={`text-[11px] font-medium ${skin.accentText}`}>
                    Tap card to flip
                  </span>
                )}
              </div>

              {/* Number & Footer (plasma-card-details-reveal-interaction) */}
              <div className="relative z-10 space-y-2">
                <div className="min-h-[28px] flex items-center">
                  <AnimatePresence mode="wait">
                    {revealDetails && isActivatedView ? (
                      <motion.p
                        key="pan-revealed"
                        initial={{ opacity: 0, filter: 'blur(7px)', y: 4 }}
                        animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                        exit={{ opacity: 0, filter: 'blur(7px)', y: -4 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="font-mono text-base sm:text-lg font-semibold tracking-[0.16em] tabular-nums drop-shadow"
                      >
                        {card.cardNumber}
                      </motion.p>
                    ) : (
                      <motion.p
                        key="pan-masked"
                        initial={{ opacity: 0, filter: 'blur(6px)', y: -3 }}
                        animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                        exit={{ opacity: 0, filter: 'blur(6px)', y: 3 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="font-mono text-base sm:text-lg font-semibold tracking-[0.16em] tabular-nums"
                      >
                        ••••  ••••  ••••  {last4}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex items-end justify-between text-xs">
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-white/65">
                      Cardholder
                    </p>
                    <p className="font-semibold tracking-wide truncate max-w-[160px]">
                      {walletName}
                    </p>
                  </div>
                  <div className="flex items-end gap-4">
                    <div>
                      <p className="text-[9px] uppercase tracking-wider text-white/65">
                        Expires
                      </p>
                      <p className="font-mono font-semibold tabular-nums">
                        {card.expiry}
                      </p>
                    </div>
                    <span className="text-sm font-black italic tracking-tight">
                      VISA
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* BACK FACE */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
              className={`absolute inset-0 rounded-[24px] overflow-hidden flex flex-col justify-between py-5 text-white border border-white/20 ${skin.bg}`}
            >
              <div className="h-10 bg-slate-950/90 w-full" />

              <div className="px-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-9 rounded-md bg-white/85 text-slate-900 px-3 flex items-center justify-between font-mono text-xs">
                    <span className="text-slate-500 italic">Authorized</span>
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={revealDetails ? 'cvv-open' : 'cvv-masked'}
                        initial={{ opacity: 0, filter: 'blur(5px)' }}
                        animate={{ opacity: 1, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, filter: 'blur(5px)' }}
                        transition={{ duration: 0.2 }}
                        className="font-bold tracking-widest tabular-nums"
                      >
                        {revealDetails ? card.cvv : '•••'}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-white/80 font-semibold">
                    CVV
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-white/75">
                  <span>Funded by Portfolio ({formatUsd(spendableBalance)})</span>
                  <span>Tap to flip</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* STAGE CONTENT */}
        <AnimatePresence mode="wait">
          {stage === 'locked' && (
            <motion.div
              key="stage-locked"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="space-y-4"
            >
              <div className="p-4 rounded-2xl bg-gradient-to-br from-fuchsia-500/10 via-violet-500/8 to-transparent border border-violet-500/20 space-y-1.5 text-center">
                <p className="text-sm font-bold">Activate Your Virtual Card</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Set a 4-digit PIN to unlock instant spending backed by your{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {formatUsd(spendableBalance)}
                  </span>{' '}
                  portfolio.
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setFirstPin('');
                  setConfirmPin('');
                  setStage('create_pin');
                }}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:opacity-95 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-600/25 transition-opacity"
              >
                <Sparkles className="w-4 h-4" />
                <span>Activate Card & Set PIN</span>
              </motion.button>
            </motion.div>
          )}

          {(stage === 'create_pin' || stage === 'confirm_pin' || stage === 'pay_pin') && (
            <motion.div
              key="stage-pin"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', stiffness: 340, damping: 28 }}
              className="space-y-4"
            >
              {/* Prompt Header */}
              <div className="text-center space-y-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={stage}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                  >
                    <p className="text-sm font-bold flex items-center justify-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-violet-500" />
                      {stage === 'pay_pin'
                        ? `Enter PIN to Pay ${formatUsd(parsedPayAmount)}`
                        : stage === 'create_pin'
                        ? card.activated
                          ? 'Enter New 4-Digit PIN'
                          : 'Create 4-Digit Card PIN'
                        : 'Confirm Your PIN'}
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        errorText
                          ? 'text-rose-500 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {errorText ||
                        (stage === 'pay_pin'
                          ? `${payMerchant || 'Merchant'} · Verify with your 4-digit card PIN`
                          : stage === 'create_pin'
                          ? 'Tap the keypad or type 4 digits'
                          : 'Re-enter the same 4 digits to activate')}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* 4 Animated PIN Dots */}
              <motion.div
                animate={
                  pinError ? { x: [0, -11, 11, -8, 8, -4, 4, 0] } : { x: 0 }
                }
                transition={{ duration: 0.42 }}
                className="flex items-center justify-center gap-3 py-1"
              >
                {[0, 1, 2, 3].map((idx) => {
                  const filled = idx < activePin.length;
                  const isCurrent = idx === activePin.length;
                  return (
                    <motion.div
                      key={idx}
                      animate={{
                        scale: filled ? [0.85, 1.12, 1] : 1,
                      }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className={`w-12 h-13 rounded-2xl border flex items-center justify-center transition-colors ${
                        pinError
                          ? 'border-rose-500 bg-rose-500/12'
                          : filled
                          ? 'border-violet-500 bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 shadow-sm'
                          : isCurrent
                          ? 'border-violet-500/60 bg-slate-100 dark:bg-slate-800/80'
                          : 'border-slate-200 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/50'
                      }`}
                    >
                      <AnimatePresence>
                        {filled && (
                          <motion.span
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{
                              type: 'spring',
                              stiffness: 600,
                              damping: 22,
                            }}
                            className={`w-3.5 h-3.5 rounded-full ${
                              pinError
                                ? 'bg-rose-500'
                                : 'bg-gradient-to-tr from-indigo-500 via-violet-500 to-fuchsia-500'
                            }`}
                          />
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </motion.div>

              {/* Tactile 60fps Keypad */}
              <div className="grid grid-cols-3 gap-2 max-w-[300px] mx-auto">
                {KEYPAD_KEYS.map((key) => {
                  if (key === 'clear') {
                    return (
                      <motion.button
                        key={key}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={handleClear}
                        className="min-h-[50px] rounded-2xl bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-300 transition-colors"
                      >
                        Clear
                      </motion.button>
                    );
                  }
                  if (key === 'back') {
                    return (
                      <motion.button
                        key={key}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={handleBackspace}
                        aria-label="Delete digit"
                        className="min-h-[50px] rounded-2xl bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-200 flex items-center justify-center transition-colors"
                      >
                        <Delete className="w-5 h-5" />
                      </motion.button>
                    );
                  }
                  return (
                    <motion.button
                      key={key}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                      onClick={() => handleDigit(key)}
                      className="min-h-[50px] rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 text-lg font-bold tabular-nums transition-colors"
                    >
                      {key}
                    </motion.button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setStage(card.activated ? 'active' : 'locked');
                  setFirstPin('');
                  setConfirmPin('');
                  setPayPin('');
                }}
                className="w-full h-9 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Cancel
              </button>
            </motion.div>
          )}

          {(stage === 'activating' || stage === 'paying') && (
            <motion.div
              key="stage-activating"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-6 text-center space-y-2.5"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }}
                className="w-10 h-10 rounded-full mx-auto bg-gradient-to-tr from-indigo-500 via-violet-500 to-fuchsia-500 p-0.5"
              >
                <div className="w-full h-full rounded-full bg-white dark:bg-[#12161F] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-violet-500" />
                </div>
              </motion.div>
              <p className="text-sm font-bold">
                {stage === 'paying'
                  ? `Authorizing ${formatUsd(parsedPayAmount)}…`
                  : 'Activating Plasma Card…'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {stage === 'paying'
                  ? `Settling payment to ${payMerchant || 'Merchant'}`
                  : 'Encrypting PIN & provisioning virtual credentials'}
              </p>
            </motion.div>
          )}

          {stage === 'pay_setup' && (
            <motion.div
              key="stage-pay-setup"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">Pay with Plasma Card</p>
                <button
                  type="button"
                  onClick={() => setStage('active')}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Back
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Merchant
                  </label>
                  <input
                    type="text"
                    value={payMerchant}
                    onChange={(e) => setPayMerchant(e.target.value)}
                    placeholder="Apple Store"
                    className="w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Amount (USD)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={payAmount}
                    onChange={(e) => {
                      setPayAmount(e.target.value);
                      setPayBtnError(false);
                      setPayErrorMsg(null);
                    }}
                    className={`w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border text-sm font-mono tabular-nums focus:outline-none focus:ring-2 ${
                      payBtnError
                        ? 'border-rose-500 focus:ring-rose-500'
                        : 'border-slate-200 dark:border-slate-700 focus:ring-violet-500'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[25, 120, 350, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setPayAmount(String(preset));
                      setPayBtnError(false);
                      setPayErrorMsg(null);
                    }}
                    className="h-9 rounded-xl bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-semibold tabular-nums"
                  >
                    ${preset}
                  </button>
                ))}
              </div>

              {/* Plasma Button Color-Error Validation (plasma-button-color-error-animation) */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                animate={
                  payBtnError
                    ? { x: [0, -9, 9, -6, 6, -3, 3, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.36, ease: 'easeOut' }}
                onClick={() => {
                  if (parsedPayAmount <= 0 || parsedPayAmount > spendableBalance) {
                    setPayBtnError(true);
                    setPayErrorMsg(
                      parsedPayAmount <= 0
                        ? 'Enter an amount above $0'
                        : `Insufficient balance (${formatUsd(spendableBalance)})`
                    );
                    setTimeout(() => {
                      setPayBtnError(false);
                    }, 1500);
                    return;
                  }
                  setPayBtnError(false);
                  setPayErrorMsg(null);
                  setPayPin('');
                  setPinError(false);
                  setErrorText(null);
                  setStage('pay_pin');
                }}
                className={`w-full h-12 rounded-2xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-all duration-300 ${
                  payBtnError
                    ? 'bg-gradient-to-r from-rose-600 via-red-600 to-orange-600 shadow-rose-600/30'
                    : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:opacity-95 shadow-violet-600/25'
                }`}
              >
                {payBtnError ? (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    <span>{payErrorMsg || 'Invalid amount'}</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Continue & Enter PIN ({formatUsd(parsedPayAmount)})</span>
                  </>
                )}
              </motion.button>
            </motion.div>
          )}

          {stage === 'active' && (
            <motion.div
              key="stage-active"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="space-y-4"
            >
              {/* Status Strip */}
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                    {card.frozen
                      ? 'Card temporarily frozen'
                      : `Active · PIN set · ${formatUsd(spendableBalance)} available`}
                  </span>
                </div>
                {!card.frozen && onSpendWithCard && (
                  <button
                    type="button"
                    onClick={() => setStage('pay_setup')}
                    className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white text-[11px] font-bold shrink-0"
                  >
                    Tap to Pay
                  </button>
                )}
              </div>

              {/* Quick Card Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextReveal = !revealDetails;
                    setRevealDetails(nextReveal);
                    if (nextReveal) setFlipped(false);
                  }}
                  className="min-h-[56px] p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors"
                >
                  {revealDetails ? (
                    <EyeOff className="w-4 h-4 text-violet-500" />
                  ) : (
                    <Eye className="w-4 h-4 text-violet-500" />
                  )}
                  <span>{revealDetails ? 'Hide Info' : 'Reveal'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="min-h-[56px] p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors"
                >
                  {copiedCard ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4 text-blue-500" />
                  )}
                  <span>{copiedCard ? 'Copied' : 'Copy #'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateCard({ ...card, frozen: !card.frozen });
                    onShowToast?.(card.frozen ? 'Card unfrozen' : 'Card frozen');
                  }}
                  className={`min-h-[56px] p-2 rounded-2xl flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                    card.frozen
                      ? 'bg-sky-500/15 text-sky-500'
                      : 'bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {card.frozen ? (
                    <Unlock className="w-4 h-4" />
                  ) : (
                    <Snowflake className="w-4 h-4 text-sky-500" />
                  )}
                  <span>{card.frozen ? 'Unfreeze' : 'Freeze'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFirstPin('');
                    setConfirmPin('');
                    setStage('create_pin');
                  }}
                  className="min-h-[56px] p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors"
                >
                  <KeyRound className="w-4 h-4 text-amber-500" />
                  <span>Change PIN</span>
                </button>
              </div>

              {/* Card Finish Selector + Fan Stack Toggle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Card Finish Stack
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setStackExpanded((s) => !s);
                    }}
                    className="text-[11px] font-semibold text-violet-500 hover:text-violet-400 flex items-center gap-1 transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{stackExpanded ? 'Collapse Stack' : 'Fan Stack'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {(Object.keys(SKIN_STYLES) as VirtualCardSkin[]).map((id) => {
                    const s = SKIN_STYLES[id];
                    const selected = card.skin === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onUpdateCard({ ...card, skin: id });
                          setSheenKey((k) => k + 1);
                          setStackExpanded(false);
                        }}
                        className={`p-1.5 rounded-xl border text-center transition-all ${
                          selected
                            ? 'border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/40'
                            : 'border-slate-200 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/50'
                        }`}
                      >
                        <div
                          className={`h-4 rounded-md bg-gradient-to-r ${s.swatch} mb-1`}
                        />
                        <span className="text-[10px] font-semibold block truncate">
                          {s.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Deactivate to Replay */}
              <button
                type="button"
                onClick={() => {
                  onUpdateCard({
                    ...card,
                    activated: false,
                    pin: '',
                    frozen: false,
                  });
                  setStage('locked');
                  setFlipped(false);
                  setRevealDetails(false);
                  onShowToast?.('Card deactivated');
                }}
                className="w-full h-10 rounded-xl bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Activation & PIN</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </BottomSheet>
  );
};
