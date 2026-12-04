import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import { t } from '../i18n/translations';
import { shuffleArray } from '../lib/quizEngine';
import type { Locale, Question, UserAnswer } from '../types/test';
import { CompassRoseSvg } from './svg/CompassRoseSvg';
import { GlobeGridSvg } from './svg/GlobeGridSvg';

interface QuestionRendererProps {
  question: Question;
  locale: Locale;
  answer: UserAnswer | undefined;
  showResult: boolean;
  disabled: boolean;
  seedKey: string;
  onChange: (answer: UserAnswer) => void;
}

const PAIR_COLORS = [
  'border-indigo-500 bg-indigo-50 text-indigo-900',
  'border-sky-500 bg-sky-50 text-sky-900',
  'border-amber-500 bg-amber-50 text-amber-900',
  'border-violet-500 bg-violet-50 text-violet-900',
  'border-teal-500 bg-teal-50 text-teal-900',
];

function seededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let r = Math.imul(h ^ (h >>> 15), 1 | h);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function QuestionRenderer({
  question,
  locale,
  answer,
  showResult,
  disabled,
  seedKey,
  onChange,
}: QuestionRendererProps) {
  const [activeLeftId, setActiveLeftId] = useState<string | null>(null);

  useEffect(() => {
    setActiveLeftId(null);
  }, [question.id, seedKey]);

  const shuffledOptions = useMemo(() => {
    if (question.type !== 'multiple-choice' && question.type !== 'multi-select') {
      return [];
    }
    return shuffleArray(question.options, seededRng(`${seedKey}-${question.id}`));
  }, [question, seedKey]);

  const shuffledRightPairs = useMemo(() => {
    if (question.type !== 'matching') return [];
    return shuffleArray(question.pairs, seededRng(`${seedKey}-${question.id}-r`));
  }, [question, seedKey]);

  const initialOrderIds = useMemo(() => {
    if (question.type !== 'order') return [];
    const shuffled = shuffleArray(question.items, seededRng(`${seedKey}-${question.id}-ord`));
    return shuffled.map((item) => item.id);
  }, [question, seedKey]);

  useEffect(() => {
    if (question.type === 'order' && (!answer || answer.type !== 'order')) {
      onChange({ type: 'order', order: initialOrderIds });
    }
  }, [question.id, question.type, answer, initialOrderIds, onChange]);

  if (question.type === 'multiple-choice') {
    const selectedId = answer?.type === 'multiple-choice' ? answer.optionId : undefined;
    return (
      <div className="space-y-2.5">
        {shuffledOptions.map((opt) => {
          const isSelected = selectedId === opt.id;
          const isCorrect = opt.id === question.correctOptionId;

          let cardClass = 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300';
          if (showResult) {
            if (isCorrect) {
              cardClass = 'border-emerald-500 bg-emerald-50 text-emerald-950';
            } else if (isSelected && !isCorrect) {
              cardClass = 'border-rose-500 bg-rose-50 text-rose-950';
            } else {
              cardClass = 'border-slate-200 bg-white/70 text-slate-500';
            }
          } else if (isSelected) {
            cardClass = 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-600/20';
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ type: 'multiple-choice', optionId: opt.id })}
              className={`flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-medium transition active:scale-[0.99] ${cardClass}`}
            >
              <span>{opt.text}</span>
              {showResult && isCorrect && <Check className="h-5 w-5 shrink-0 text-emerald-600" />}
              {showResult && isSelected && !isCorrect && (
                <X className="h-5 w-5 shrink-0 text-rose-600" />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === 'multi-select') {
    const selectedIds = new Set(answer?.type === 'multi-select' ? answer.optionIds : []);
    const toggle = (id: string) => {
      const next = new Set(selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      onChange({ type: 'multi-select', optionIds: Array.from(next) });
    };

    return (
      <div className="space-y-2.5">
        <p className="text-xs font-medium text-slate-500">{t(locale, 'multiSelectHint')}</p>
        {shuffledOptions.map((opt) => {
          const isSelected = selectedIds.has(opt.id);
          const isCorrect = question.correctOptionIds.includes(opt.id);

          let cardClass = 'border-slate-200 bg-white text-slate-800';
          if (showResult) {
            if (isCorrect) {
              cardClass = 'border-emerald-500 bg-emerald-50 text-emerald-950';
            } else if (isSelected && !isCorrect) {
              cardClass = 'border-rose-500 bg-rose-50 text-rose-950';
            }
          } else if (isSelected) {
            cardClass = 'border-indigo-600 bg-indigo-50 text-indigo-950';
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => toggle(opt.id)}
              aria-pressed={isSelected}
              className={`flex min-h-13 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-base font-medium transition active:scale-[0.99] ${cardClass}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {isSelected && <Check className="h-4 w-4" />}
              </span>
              <span className="flex-1">{opt.text}</span>
              {showResult && isCorrect && !isSelected && (
                <span className="text-xs font-semibold text-emerald-700">+</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === 'true-false') {
    const selectedVal = answer?.type === 'true-false' ? answer.value : undefined;
    const choices: { value: boolean; label: string }[] = [
      { value: true, label: t(locale, 'trueLabel') },
      { value: false, label: t(locale, 'falseLabel') },
    ];

    return (
      <div className="grid grid-cols-2 gap-3">
        {choices.map((choice) => {
          const isSelected = selectedVal === choice.value;
          const isCorrect = question.correctAnswer === choice.value;

          let cardClass = 'border-slate-200 bg-white text-slate-800';
          if (showResult) {
            if (isCorrect) cardClass = 'border-emerald-500 bg-emerald-50 text-emerald-950';
            else if (isSelected && !isCorrect) cardClass = 'border-rose-500 bg-rose-50 text-rose-950';
          } else if (isSelected) {
            cardClass = 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-600/20';
          }

          return (
            <button
              key={String(choice.value)}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ type: 'true-false', value: choice.value })}
              className={`flex min-h-16 items-center justify-center rounded-2xl border-2 px-4 py-4 text-lg font-bold transition active:scale-95 ${cardClass}`}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === 'numeric-calc') {
    const raw = answer?.type === 'numeric-calc' ? answer.raw : '';
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <input
            type="text"
            inputMode="decimal"
            disabled={disabled}
            value={raw}
            onChange={(e) => onChange({ type: 'numeric-calc', raw: e.target.value })}
            placeholder={question.placeholder ?? t(locale, 'numericPlaceholder')}
            aria-label={t(locale, 'numericPlaceholder')}
            className="h-14 flex-1 rounded-2xl border-2 border-slate-200 bg-white px-4 text-xl font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
          <span className="flex h-14 min-w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 px-3 text-base font-bold text-slate-700">
            {question.unit}
          </span>
        </div>

        {showResult && question.formulaSteps && question.formulaSteps.length > 0 && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-sm text-indigo-950">
            <p className="font-semibold text-indigo-900">{t(locale, 'formulaSteps')}</p>
            <ul className="mt-1.5 space-y-1">
              {question.formulaSteps.map((step, i) => (
                <li key={i} className="font-mono text-xs sm:text-sm">
                  {step}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  if (question.type === 'compass-picker') {
    const selected = answer?.type === 'compass-picker' ? answer.direction : undefined;
    return (
      <div className="space-y-2">
        <p className="text-center text-xs font-medium text-slate-500">
          {t(locale, 'compassHint')}
        </p>
        <CompassRoseSvg
          selected={selected}
          correctDirection={question.correctDirection}
          showResult={showResult}
          disabled={disabled}
          labelMode={question.labelMode ?? 'en'}
          onSelect={(dir) => onChange({ type: 'compass-picker', direction: dir })}
        />
      </div>
    );
  }

  if (question.type === 'globe-zone-picker') {
    const selectedZoneId = answer?.type === 'globe-zone-picker' ? answer.zoneId : undefined;
    return (
      <div className="space-y-2">
        <p className="text-center text-xs font-medium text-slate-500">
          {t(locale, 'globeHint')}
        </p>
        <GlobeGridSvg
          mode={question.mode}
          selectedZoneId={selectedZoneId}
          correctZoneId={question.correctZoneId}
          showResult={showResult}
          disabled={disabled}
          onSelect={(zoneId) => onChange({ type: 'globe-zone-picker', zoneId })}
        />
      </div>
    );
  }

  if (question.type === 'matching') {
    const mapping = answer?.type === 'matching' ? answer.mapping : {};

    const handleLeftTap = (leftId: string) => {
      if (disabled) return;
      setActiveLeftId((prev) => (prev === leftId ? null : leftId));
    };

    const handleRightTap = (rightPairId: string) => {
      if (disabled || !activeLeftId) return;
      const nextMapping: Record<string, string> = { ...mapping };
      for (const [k, v] of Object.entries(nextMapping)) {
        if (v === rightPairId) {
          delete nextMapping[k];
        }
      }
      nextMapping[activeLeftId] = rightPairId;
      setActiveLeftId(null);
      onChange({ type: 'matching', mapping: nextMapping });
    };

    const colorIndexForLeft = (leftId: string) =>
      question.pairs.findIndex((p) => p.id === leftId) % PAIR_COLORS.length;

    return (
      <div className="space-y-2.5">
        <p className="text-xs font-medium text-slate-500">{t(locale, 'matchingHint')}</p>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-2">
            {question.pairs.map((pair, idx) => {
              const assignedRightId = mapping[pair.id];
              const isActive = activeLeftId === pair.id;
              const isCorrect = assignedRightId === pair.id;

              let cls = 'border-slate-200 bg-white text-slate-800';
              if (showResult) {
                cls = isCorrect
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                  : 'border-rose-500 bg-rose-50 text-rose-950';
              } else if (isActive) {
                cls = 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600/25';
              } else if (assignedRightId) {
                cls = PAIR_COLORS[idx % PAIR_COLORS.length];
              }

              return (
                <button
                  key={pair.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleLeftTap(pair.id)}
                  className={`flex min-h-13 w-full items-center justify-between rounded-xl border-2 px-3 py-2 text-left text-sm font-semibold transition ${cls}`}
                >
                  <span>{pair.left}</span>
                  <span className="ml-1 text-xs opacity-60">{idx + 1}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {shuffledRightPairs.map((rightPair) => {
              const matchedLeftEntry = Object.entries(mapping).find(
                ([, rightId]) => rightId === rightPair.id,
              );
              const matchedLeftId = matchedLeftEntry?.[0];
              const leftIndex = matchedLeftId
                ? question.pairs.findIndex((p) => p.id === matchedLeftId)
                : -1;

              let cls = 'border-slate-200 bg-white text-slate-700';
              if (showResult) {
                cls =
                  matchedLeftId === rightPair.id
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                    : 'border-rose-500 bg-rose-50 text-rose-950';
              } else if (matchedLeftId) {
                cls = PAIR_COLORS[colorIndexForLeft(matchedLeftId)];
              } else if (activeLeftId) {
                cls = 'border-dashed border-indigo-300 bg-indigo-50/40 text-slate-800';
              }

              return (
                <button
                  key={rightPair.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRightTap(rightPair.id)}
                  className={`flex min-h-13 w-full items-center justify-between rounded-xl border-2 px-3 py-2 text-left text-sm font-medium transition ${cls}`}
                >
                  <span>{rightPair.right}</span>
                  {leftIndex >= 0 && (
                    <span className="ml-1.5 rounded-full bg-white/80 px-1.5 py-0.5 text-xs font-bold">
                      {leftIndex + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Order question
  const currentOrder = answer?.type === 'order' ? answer.order : initialOrderIds;
  const itemMap = new Map(question.items.map((item) => [item.id, item.label]));

  const moveItem = (index: number, delta: -1 | 1) => {
    if (disabled) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= currentOrder.length) return;
    const copy = [...currentOrder];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    onChange({ type: 'order', order: copy });
  };

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-slate-500">{t(locale, 'orderHint')}</p>
      {currentOrder.map((id, idx) => {
        const isInCorrectSlot = question.correctOrder[idx] === id;
        let cls = 'border-slate-200 bg-white text-slate-800';
        if (showResult) {
          cls = isInCorrectSlot
            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
            : 'border-rose-500 bg-rose-50 text-rose-950';
        }

        return (
          <div
            key={id}
            className={`flex min-h-13 items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 ${cls}`}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                {idx + 1}
              </span>
              <span className="text-sm font-semibold">{itemMap.get(id) ?? id}</span>
            </div>
            {!disabled && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  aria-label={t(locale, 'moveUp')}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 active:scale-95 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === currentOrder.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  aria-label={t(locale, 'moveDown')}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 active:scale-95 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
