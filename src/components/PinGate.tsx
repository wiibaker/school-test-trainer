import { useEffect, useState } from 'react';
import { Delete, Globe, Lock } from 'lucide-react';
import { t } from '../i18n/translations';
import { sha256Hex } from '../lib/sha256';
import type { Locale } from '../types/test';

interface PinGateProps {
  expectedHash: string;
  pinLength: number;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  onUnlock: () => void;
}

const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_SECONDS = 5;

export function PinGate({
  expectedHash,
  pinLength,
  locale,
  onLocaleChange,
  onUnlock,
}: PinGateProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft]);

  const submitPin = (candidate: string) => {
    if (cooldownLeft > 0) return;
    const hash = sha256Hex(candidate);
    if (hash === expectedHash) {
      setError(false);
      setFailedCount(0);
      onUnlock();
      return;
    }

    const nextFailed = failedCount + 1;
    setFailedCount(nextFailed);
    setError(true);
    setDigits('');
    if (nextFailed >= MAX_FAILED_ATTEMPTS) {
      setCooldownLeft(COOLDOWN_SECONDS);
      setFailedCount(0);
    }
  };

  const handleDigit = (digit: string) => {
    if (cooldownLeft > 0) return;
    setError(false);
    setDigits((prev) => {
      if (prev.length >= pinLength) return prev;
      const next = prev + digit;
      if (next.length === pinLength) {
        window.setTimeout(() => submitPin(next), 80);
      }
      return next;
    });
  };

  const handleBackspace = () => {
    if (cooldownLeft > 0) return;
    setError(false);
    setDigits((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (cooldownLeft > 0) return;
    setError(false);
    setDigits('');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="min-h-dvh flex flex-col justify-between bg-gradient-to-b from-indigo-50 via-slate-50 to-white px-5 safe-top safe-bottom">
      <div className="flex items-center justify-between pt-2">
        <span className="text-sm font-semibold text-indigo-700 tracking-tight">
          {t(locale, 'appTitle')}
        </span>
        <button
          type="button"
          onClick={() => onLocaleChange(locale === 'fi' ? 'en' : 'fi')}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs active:scale-95"
        >
          <Globe className="h-3.5 w-3.5 text-indigo-600" />
          {locale === 'fi' ? 'FI / EN' : 'EN / FI'}
        </button>
      </div>

      <main className="mx-auto flex w-full max-w-xs flex-col items-center py-6">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-200">
          <Lock className="h-7 w-7" />
        </div>

        <h1 className="text-xl font-bold text-slate-900">{t(locale, 'pinTitle')}</h1>
        <p className="mt-1 text-center text-sm text-slate-600">
          {t(locale, 'pinSubtitle', { len: pinLength })}
        </p>

        <div
          className={`mt-6 flex items-center justify-center gap-3.5 ${error ? 'animate-shake' : ''}`}
          aria-live="polite"
        >
          {Array.from({ length: pinLength }).map((_, idx) => {
            const filled = idx < digits.length;
            return (
              <span
                key={idx}
                className={`h-4 w-4 rounded-full border-2 transition-all ${
                  error
                    ? 'border-rose-500 bg-rose-100'
                    : filled
                      ? 'scale-110 border-indigo-600 bg-indigo-600'
                      : 'border-slate-300 bg-white'
                }`}
              />
            );
          })}
        </div>

        <div className="mt-3 min-h-[1.25rem] text-center text-xs font-medium">
          {cooldownLeft > 0 ? (
            <span className="text-rose-600">
              {t(locale, 'pinLocked', { sec: cooldownLeft })}
            </span>
          ) : error ? (
            <span className="text-rose-600">{t(locale, 'pinWrong')}</span>
          ) : null}
        </div>

        <div className="mt-5 grid w-full grid-cols-3 gap-3">
          {keys.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={cooldownLeft > 0}
              onClick={() => handleDigit(digit)}
              className="flex h-15 items-center justify-center rounded-2xl border border-slate-200 bg-white text-2xl font-semibold text-slate-800 shadow-xs transition active:scale-95 active:bg-indigo-50 disabled:opacity-40"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={cooldownLeft > 0 || digits.length === 0}
            onClick={handleClear}
            className="flex h-15 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-600 transition active:scale-95 disabled:opacity-40"
          >
            {t(locale, 'pinClear')}
          </button>

          <button
            type="button"
            disabled={cooldownLeft > 0}
            onClick={() => handleDigit('0')}
            className="flex h-15 items-center justify-center rounded-2xl border border-slate-200 bg-white text-2xl font-semibold text-slate-800 shadow-xs transition active:scale-95 active:bg-indigo-50 disabled:opacity-40"
          >
            0
          </button>

          <button
            type="button"
            disabled={cooldownLeft > 0 || digits.length === 0}
            onClick={handleBackspace}
            aria-label="Backspace"
            className="flex h-15 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-700 transition active:scale-95 disabled:opacity-40"
          >
            <Delete className="h-6 w-6" />
          </button>
        </div>
      </main>

      <div className="pb-2 text-center text-[11px] text-slate-400">
        School Test Trainer
      </div>
    </div>
  );
}
