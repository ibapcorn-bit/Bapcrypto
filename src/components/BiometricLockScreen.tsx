import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Delete,
  Fingerprint,
  Lock,
  ScanFace,
  Wallet,
} from 'lucide-react';

interface BiometricLockScreenProps {
  open: boolean;
  walletName: string;
  method: 'faceid' | 'fingerprint';
  contained?: boolean;
  onChangeMethod: (method: 'faceid' | 'fingerprint') => void;
  onUnlock: () => void;
}

type AuthStatus = 'idle' | 'scanning' | 'verified' | 'failed';

const DEFAULT_PASSCODE = '1234';

export const BiometricLockScreen: React.FC<BiometricLockScreenProps> = ({
  open,
  walletName,
  method,
  contained = false,
  onChangeMethod,
  onUnlock,
}) => {
  const prefersReduced = useReducedMotion();
  const [status, setStatus] = useState<AuthStatus>('idle');
  const [passcodeMode, setPasscodeMode] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [hoveringSensor, setHoveringSensor] = useState(false);

  const scanTimerRef = useRef<number | null>(null);
  const unlockTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (unlockTimerRef.current !== null) {
      window.clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      clearTimers();
      setStatus('idle');
      setPasscodeMode(false);
      setPin('');
      setPinError(false);
      setTilt({ rx: 0, ry: 0 });
      setHoveringSensor(false);
    }
    return () => clearTimers();
  }, [open]);

  if (!open) return null;

  const startBiometricScan = () => {
    if (status === 'scanning' || status === 'verified') return;
    clearTimers();
    setStatus('scanning');

    scanTimerRef.current = window.setTimeout(() => {
      setStatus('verified');
      setTilt({ rx: 0, ry: 0 });
      unlockTimerRef.current = window.setTimeout(() => {
        onUnlock();
      }, 460);
    }, 880);
  };

  const handleMethodSwitch = (nextMethod: 'faceid' | 'fingerprint') => {
    clearTimers();
    setStatus('idle');
    setPasscodeMode(false);
    setPin('');
    setPinError(false);
    setTilt({ rx: 0, ry: 0 });
    onChangeMethod(nextMethod);
  };

  const handleDigitPress = (digit: string) => {
    if (status === 'verified' || pin.length >= 4) return;
    setPinError(false);
    const nextPin = pin + digit;
    setPin(nextPin);

    if (nextPin.length === 4) {
      if (nextPin === DEFAULT_PASSCODE) {
        setStatus('verified');
        unlockTimerRef.current = window.setTimeout(() => {
          onUnlock();
        }, 360);
      } else {
        setPinError(true);
        setStatus('failed');
        scanTimerRef.current = window.setTimeout(() => {
          setPin('');
          setPinError(false);
          setStatus('idle');
        }, 720);
      }
    }
  };

  const handleBackspace = () => {
    if (status === 'verified') return;
    setPinError(false);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSensorPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (prefersReduced || status === 'verified') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setHoveringSensor(true);
    setTilt({
      rx: Number((-py * 22).toFixed(2)),
      ry: Number((px * 22).toFixed(2)),
    });
  };

  const isFaceId = method === 'faceid';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Wallet authentication"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
      className={`${
        contained ? 'absolute inset-0' : 'fixed inset-0'
      } z-[70] bg-slate-50/95 dark:bg-[#090B10]/95 backdrop-blur-2xl text-slate-900 dark:text-slate-50 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto`}
    >
      {/* Top Brand & Wallet Lock Identity */}
      <div className="flex flex-col items-center text-center pt-2 sm:pt-8 space-y-1.5 sm:space-y-2">
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white flex items-center justify-center shadow-lg shadow-violet-600/25">
          <Wallet className="w-5 h-5" />
        </div>
        <div className="space-y-0.5">
          <h2 className="text-base font-bold tracking-tight">Vaultx</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {walletName} <span aria-hidden="true">·</span> Locked
          </p>
        </div>
      </div>

      {/* Center Biometric Sensor or Passcode Keypad */}
      <div className="w-full max-w-xs mx-auto my-auto py-3 sm:py-6 flex flex-col items-center space-y-4 sm:space-y-6">
        {!passcodeMode ? (
          <>
            {/* Biometric Method Segmented Switcher */}
            <div
              role="group"
              aria-label="Biometric method"
              className="grid grid-cols-2 gap-1 p-1 w-full rounded-xl bg-slate-200/80 dark:bg-slate-800/80"
            >
              <button
                type="button"
                onClick={() => handleMethodSwitch('faceid')}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  isFaceId
                    ? 'bg-white dark:bg-[#12161F] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <ScanFace className="w-4 h-4" />
                Face ID
              </button>
              <button
                type="button"
                onClick={() => handleMethodSwitch('fingerprint')}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  !isFaceId
                    ? 'bg-white dark:bg-[#12161F] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Fingerprint className="w-4 h-4" />
                Fingerprint
              </button>
            </div>

            {/* Tactile 3D Tilt Biometric Sensor Target (wabi-enable-face-id-icon-tilt-animation) */}
            <div style={{ perspective: 850 }} className="relative">
              {/* Ambient gradient glow behind sensor */}
              <motion.div
                aria-hidden="true"
                animate={{
                  opacity:
                    status === 'verified'
                      ? 0.75
                      : status === 'scanning'
                      ? 0.65
                      : hoveringSensor
                      ? 0.5
                      : 0.28,
                  scale: status === 'scanning' ? 1.1 : 1,
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className={`pointer-events-none absolute -inset-3 blur-2xl ${
                  isFaceId ? 'rounded-3xl' : 'rounded-full'
                } ${
                  status === 'verified'
                    ? 'bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-400'
                    : status === 'failed'
                    ? 'bg-gradient-to-tr from-rose-500 to-orange-500'
                    : 'bg-gradient-to-tr from-indigo-500 via-violet-500 to-fuchsia-500'
                }`}
              />

              <motion.button
                type="button"
                onClick={startBiometricScan}
                onPointerMove={handleSensorPointerMove}
                onPointerLeave={() => {
                  setHoveringSensor(false);
                  setTilt({ rx: 0, ry: 0 });
                }}
                disabled={status === 'scanning' || status === 'verified'}
                aria-label={
                  isFaceId
                    ? 'Authenticate with Face ID'
                    : 'Authenticate with Fingerprint'
                }
                whileTap={{ scale: 0.94 }}
                animate={
                  prefersReduced
                    ? {}
                    : status === 'verified'
                    ? { rotateX: 0, rotateY: 0, scale: 1.05 }
                    : status === 'failed'
                    ? { rotateX: 0, rotateY: -12, scale: 0.97 }
                    : hoveringSensor
                    ? { rotateX: tilt.rx, rotateY: tilt.ry, scale: 1.03 }
                    : status === 'scanning'
                    ? {
                        rotateX: [0, -8, 6, 0],
                        rotateY: [0, 10, -10, 0],
                        scale: 1.02,
                      }
                    : {
                        rotateX: [0, 5, -4, 0],
                        rotateY: [0, -7, 7, 0],
                        scale: 1,
                      }
                }
                transition={
                  hoveringSensor || status === 'verified' || status === 'failed'
                    ? { type: 'spring', stiffness: 280, damping: 20 }
                    : status === 'scanning'
                    ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
                }
                style={{ transformStyle: 'preserve-3d' }}
                className={`relative w-28 h-28 sm:w-36 sm:h-36 ${
                  isFaceId ? 'rounded-3xl' : 'rounded-full'
                } bg-white dark:bg-[#12161F] border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  status === 'verified'
                    ? 'border-emerald-500/80 text-emerald-500 shadow-lg shadow-emerald-500/15'
                    : status === 'failed'
                    ? 'border-rose-500/80 text-rose-500'
                    : status === 'scanning'
                    ? 'border-violet-500/80 text-violet-600 dark:text-violet-400 shadow-lg shadow-violet-600/20'
                    : 'border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-violet-500/60'
                }`}
              >
                {/* Subtle corner frame marks for Face ID that pinch inward during scan */}
                {isFaceId && (
                  <motion.div
                    aria-hidden="true"
                    animate={{
                      scale: status === 'scanning' ? 0.9 : status === 'verified' ? 1.04 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    className="absolute inset-0 pointer-events-none"
                  >
                    <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-current rounded-tl-md opacity-50" />
                    <span className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-current rounded-tr-md opacity-50" />
                    <span className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-current rounded-bl-md opacity-50" />
                    <span className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-current rounded-br-md opacity-50" />
                  </motion.div>
                )}

                <motion.div
                  style={{ transform: 'translateZ(18px)' }}
                  className="flex items-center justify-center"
                >
                  <AnimatePresence mode="wait">
                    {status === 'verified' ? (
                      <motion.div
                        key="bio-ok"
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                      >
                        <Check className="w-14 h-14" strokeWidth={2.3} />
                      </motion.div>
                    ) : status === 'failed' ? (
                      <motion.div
                        key="bio-fail"
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                      >
                        <AlertCircle className="w-14 h-14" strokeWidth={1.8} />
                      </motion.div>
                    ) : isFaceId ? (
                      <motion.div
                        key="bio-face"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                      >
                        <ScanFace className="w-14 h-14" strokeWidth={1.6} />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="bio-finger"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                      >
                        <Fingerprint className="w-14 h-14" strokeWidth={1.6} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* Sweeping plasma verification beam during scan */}
                {status === 'scanning' && (
                  <div
                    aria-hidden="true"
                    className="absolute left-5 right-5 h-0.5 bg-gradient-to-r from-indigo-400 via-fuchsia-400 to-cyan-400 shadow-[0_0_14px_rgba(168,85,247,0.9)] animate-bio-scan pointer-events-none"
                  />
                )}
              </motion.button>
            </div>

            <div className="text-center space-y-1">
              <p className="text-sm font-semibold">
                {status === 'verified'
                  ? 'Identity Verified'
                  : status === 'scanning'
                  ? isFaceId
                    ? 'Verifying Face ID...'
                    : 'Reading Fingerprint...'
                  : status === 'failed'
                  ? 'Not Recognized'
                  : isFaceId
                  ? 'Face ID Required'
                  : 'Fingerprint Required'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {status === 'verified'
                  ? 'Unlocking your wallet'
                  : status === 'scanning'
                  ? 'Hold steady to authenticate'
                  : 'Move over or tap the sensor to unlock'}
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={startBiometricScan}
              disabled={status === 'scanning' || status === 'verified'}
              className={`w-full min-h-[48px] px-6 py-3 rounded-2xl text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg transition-all whitespace-nowrap shrink-0 disabled:opacity-75 ${
                status === 'verified'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-emerald-500/25'
                  : status === 'failed'
                  ? 'bg-gradient-to-r from-rose-600 via-red-600 to-orange-600 shadow-rose-500/25'
                  : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:opacity-95 shadow-violet-600/25'
              }`}
            >
              {status === 'verified' ? (
                <>
                  <Check className="w-4 h-4" />
                  Unlocked
                </>
              ) : isFaceId ? (
                <>
                  <ScanFace className="w-4 h-4" />
                  {status === 'scanning' ? 'Scanning...' : 'Unlock with Face ID'}
                </>
              ) : (
                <>
                  <Fingerprint className="w-4 h-4" />
                  {status === 'scanning'
                    ? 'Scanning...'
                    : 'Unlock with Fingerprint'}
                </>
              )}
            </motion.button>
          </>
        ) : (
          /* Fallback 4-Digit Passcode Mode */
          <div className="w-full flex flex-col items-center space-y-5">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 mb-1">
                <Lock className="w-4 h-4" />
              </div>
              <p className="text-sm font-semibold">Enter Passcode</p>
              <p
                className={`text-xs ${
                  pinError
                    ? 'text-rose-500 font-medium'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {pinError
                  ? 'Incorrect passcode (default: 1234)'
                  : 'Default passcode: 1234'}
              </p>
            </div>

            {/* PIN Indicator Dots with horizontal error shake */}
            <motion.div
              animate={
                pinError && !prefersReduced
                  ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="flex items-center gap-3.5 py-1"
              aria-hidden="true"
            >
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pin.length;
                return (
                  <motion.span
                    key={idx}
                    animate={{ scale: filled ? 1.15 : 1 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                    className={`w-3.5 h-3.5 rounded-full border transition-colors ${
                      pinError
                        ? 'bg-rose-500 border-rose-500'
                        : status === 'verified'
                        ? 'bg-emerald-500 border-emerald-500'
                        : filled
                        ? 'bg-violet-600 border-violet-600'
                        : 'border-slate-300 dark:border-slate-700 bg-transparent'
                    }`}
                  />
                );
              })}
            </motion.div>

            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px]">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <motion.button
                  key={digit}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleDigitPress(digit)}
                  className="h-14 rounded-2xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-lg font-semibold tabular-nums transition-colors"
                >
                  {digit}
                </motion.button>
              ))}
              <div />
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => handleDigitPress('0')}
                className="h-14 rounded-2xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-lg font-semibold tabular-nums transition-colors"
              >
                0
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handleBackspace}
                aria-label="Delete digit"
                className="h-14 rounded-2xl bg-transparent hover:bg-slate-200/70 dark:hover:bg-slate-800/70 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors"
              >
                <Delete className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Secondary Switch */}
      <div className="flex justify-center pb-2">
        <button
          type="button"
          onClick={() => {
            clearTimers();
            setStatus('idle');
            setPin('');
            setPinError(false);
            setPasscodeMode((prev) => !prev);
          }}
          className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          {passcodeMode
            ? `Use ${isFaceId ? 'Face ID' : 'Fingerprint'} Instead`
            : 'Use Passcode'}
        </button>
      </div>
    </motion.div>
  );
};
