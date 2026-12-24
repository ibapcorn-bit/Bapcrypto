import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  DollarSign,
  Flame,
  Pencil,
  RefreshCw,
} from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { CryptoTransaction } from '../types/crypto';
import { formatPct, formatTokenAmount, formatUsd } from '../utils/format';

interface TransactionDetailSheetProps {
  open: boolean;
  tx: CryptoTransaction | null;
  onClose: () => void;
  onEdit: (tx: CryptoTransaction) => void;
}

export const TransactionDetailSheet: React.FC<TransactionDetailSheetProps> = ({
  open,
  tx,
  onClose,
  onEdit,
}) => {
  const prefersReduced = useReducedMotion();
  const [copiedHash, setCopiedHash] = useState(false);

  if (!tx) {
    return (
      <BottomSheet open={false} onClose={onClose} title="Transaction Details">
        <div />
      </BottomSheet>
    );
  }

  const isPositive = tx.type === 'receive' || tx.type === 'buy';
  const isHype = tx.type === 'hype';
  const impact =
    tx.impactPct ??
    (tx.sentiment === 'bearish' ? -Math.abs(tx.amount) : Math.abs(tx.amount));

  const badgeGradient = isHype
    ? impact >= 0
      ? 'from-amber-500 via-orange-500 to-rose-500'
      : 'from-rose-600 via-red-600 to-fuchsia-600'
    : tx.type === 'receive'
    ? 'from-emerald-500 via-teal-500 to-cyan-500'
    : tx.type === 'buy'
    ? 'from-indigo-500 via-violet-500 to-fuchsia-500'
    : tx.type === 'swap'
    ? 'from-sky-500 via-blue-600 to-indigo-600'
    : tx.type === 'sell'
    ? 'from-rose-500 via-pink-600 to-fuchsia-600'
    : 'from-slate-700 via-slate-800 to-slate-900';

  const renderBadgeIcon = () => {
    switch (tx.type) {
      case 'receive':
        return <ArrowDownLeft className="w-6 h-6" />;
      case 'send':
        return <ArrowUpRight className="w-6 h-6" />;
      case 'swap':
        return <RefreshCw className="w-5 h-5" />;
      case 'buy':
        return <CreditCard className="w-5 h-5" />;
      case 'sell':
        return <DollarSign className="w-5 h-5" />;
      case 'hype':
        return <Flame className="w-5 h-5" />;
    }
  };

  const titleLabel =
    tx.type === 'hype'
      ? 'Market Hype Event'
      : tx.type === 'receive'
      ? `Received ${tx.symbol}`
      : tx.type === 'send'
      ? `Sent ${tx.symbol}`
      : tx.type === 'buy'
      ? `Bought ${tx.symbol}`
      : tx.type === 'sell'
      ? `Sold ${tx.symbol}`
      : `Swapped ${tx.symbol}${tx.toSymbol ? ` to ${tx.toSymbol}` : ''}`;

  const copyHash = () => {
    navigator.clipboard?.writeText(tx.txHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1600);
  };

  const detailRows = [
    { label: 'Status', value: tx.status },
    { label: 'Counterparty', value: tx.counterparty },
    { label: 'Time', value: tx.timestampLabel },
    {
      label: 'Asset',
      value:
        tx.type === 'swap' && tx.toSymbol
          ? `${tx.symbol} → ${tx.toSymbol}`
          : tx.symbol,
    },
  ];

  return (
    <BottomSheet open={open} onClose={onClose} title={titleLabel}>
      <div className="space-y-4">
        {/* Hero Amount Card (plasma-transaction-detail-sheet-open-interaction) */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
          className="relative overflow-hidden rounded-2xl p-5 text-center bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100 dark:from-[#181E2C] dark:via-[#141926] dark:to-[#1B2233] border border-slate-200/80 dark:border-slate-700/60"
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 w-48 h-28 rounded-full blur-3xl opacity-30 bg-gradient-to-r ${badgeGradient}`}
          />

          <motion.div
            initial={prefersReduced ? false : { scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22, delay: 0.04 }}
            className={`relative mx-auto mb-3 w-12 h-12 rounded-2xl bg-gradient-to-br ${badgeGradient} text-white flex items-center justify-center shadow-lg`}
          >
            {renderBadgeIcon()}
          </motion.div>

          {isHype ? (
            <>
              <p className="text-sm font-bold leading-snug max-w-sm mx-auto">
                {tx.headline || `Market Hype: ${tx.symbol}`}
              </p>
              <p
                className={`mt-2 text-2xl font-bold tabular-nums ${
                  impact >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {formatPct(impact)} Price Action
              </p>
            </>
          ) : (
            <>
              <p
                className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                  isPositive ? 'text-emerald-500' : ''
                }`}
              >
                {isPositive ? '+' : tx.type === 'send' ? '-' : ''}
                {formatTokenAmount(tx.amount)} {tx.symbol}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {formatUsd(tx.usdValue)}
                {tx.type === 'swap' && tx.toAmount && tx.toSymbol
                  ? ` · Received ${formatTokenAmount(tx.toAmount)} ${tx.toSymbol}`
                  : ''}
              </p>
            </>
          )}
        </motion.div>

        {/* Staggered Receipt Breakdown */}
        <div className="rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 divide-y divide-slate-200/70 dark:divide-slate-700/60 overflow-hidden">
          {detailRows.map((row, idx) => (
            <motion.div
              key={row.label}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.2,
                delay: prefersReduced ? 0 : 0.05 + idx * 0.035,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
            >
              <span className="text-slate-500 dark:text-slate-400">{row.label}</span>
              <span
                className={`font-semibold text-right truncate ${
                  row.label === 'Status'
                    ? tx.status === 'Confirmed'
                      ? 'text-emerald-500'
                      : 'text-amber-500'
                    : ''
                }`}
              >
                {row.value}
              </span>
            </motion.div>
          ))}

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: prefersReduced ? 0 : 0.19 }}
            className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
          >
            <span className="text-slate-500 dark:text-slate-400">Reference</span>
            <button
              type="button"
              onClick={copyHash}
              className="font-mono font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-violet-500 transition-colors"
            >
              <span>{tx.txHash}</span>
              {copiedHash ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
          </motion.div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(tx);
            }}
            className="h-12 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-12 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
