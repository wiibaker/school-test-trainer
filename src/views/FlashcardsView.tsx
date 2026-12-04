import { useMemo, useState } from 'react';
import { ArrowLeft, Check, RotateCcw, RefreshCw } from 'lucide-react';
import { CompassRoseSvg } from '../components/svg/CompassRoseSvg';
import { GlobeGridSvg } from '../components/svg/GlobeGridSvg';
import { t } from '../i18n/translations';
import type { CardVisual, TestPack, TestProgress } from '../types/test';

interface FlashcardsViewProps {
  test: TestPack;
  progress: TestProgress;
  initialTopicId?: string;
  onBack: () => void;
  onCardReviewed: (cardId: string, mastered: boolean) => void;
}

function CardVisualHint({ visual }: { visual: CardVisual }) {
  if (visual === 'compass') {
    return (
      <div className="mt-3">
        <CompassRoseSvg compact labelMode="en" disabled />
      </div>
    );
  }
  if (visual === 'latitudes') {
    return (
      <div className="mt-3">
        <GlobeGridSvg compact mode="latitude-lines" disabled />
      </div>
    );
  }
  if (visual === 'hemispheres' || visual === 'longitudes') {
    return (
      <div className="mt-3">
        <GlobeGridSvg compact mode="quadrant" disabled />
      </div>
    );
  }
  if (visual === 'scale') {
    return (
      <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-center font-mono text-xs font-semibold text-indigo-900">
        1 : 25 000 → 1 cm = 250 m = 0,25 km
      </div>
    );
  }
  return null;
}

export function FlashcardsView({
  test,
  progress,
  initialTopicId,
  onBack,
  onCardReviewed,
}: FlashcardsViewProps) {
  const locale = test.locale;
  const [topicFilter, setTopicFilter] = useState<string>(initialTopicId ?? 'all');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);

  const cards = useMemo(() => {
    const filtered =
      topicFilter === 'all'
        ? test.studyCards
        : test.studyCards.filter((c) => c.topicId === topicFilter);
    return filtered;
  }, [test.studyCards, topicFilter]);

  const currentCard = cards[index];
  const masteredCount = useMemo(
    () => cards.filter((c) => progress.masteredCardIds.includes(c.id)).length,
    [cards, progress.masteredCardIds],
  );

  const handleTopicChange = (newTopic: string) => {
    setTopicFilter(newTopic);
    setIndex(0);
    setFlipped(false);
    setDone(false);
  };

  const handleMark = (mastered: boolean) => {
    if (!currentCard) return;
    onCardReviewed(currentCard.id, mastered);
    setFlipped(false);
    if (index + 1 >= cards.length) {
      setDone(true);
    } else {
      setIndex((prev) => prev + 1);
    }
  };

  const handleRestart = () => {
    setIndex(0);
    setFlipped(false);
    setDone(false);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 safe-top safe-bottom">
      <header className="mx-auto w-full max-w-lg px-4 pt-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 -ml-2 text-sm font-semibold text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t(locale, 'backToTest')}
          </button>

          {!done && cards.length > 0 && (
            <span className="text-xs font-bold text-slate-500">
              {t(locale, 'cardProgress', { current: index + 1, total: cards.length })}
            </span>
          )}
        </div>

        <h1 className="mt-1 text-xl font-extrabold text-slate-900">
          {t(locale, 'modeFlashcards')}
        </h1>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleTopicChange('all')}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
              topicFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {t(locale, 'allTopics')}
          </button>
          {test.topics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => handleTopicChange(topic.id)}
              className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
                topicFilter === topic.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {topic.title.split(':')[0]}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-between px-4 pb-6 pt-4">
        {done || !currentCard ? (
          <div className="my-auto rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Check className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {t(locale, 'cardsDoneTitle')}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {t(locale, 'cardsDoneSubtitle', {
                mastered: masteredCount,
                total: cards.length,
              })}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleRestart}
                className="min-h-12 w-full rounded-2xl bg-indigo-600 px-4 font-bold text-white active:scale-[0.99]"
              >
                {t(locale, 'restartCards')}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 font-semibold text-slate-700"
              >
                {t(locale, 'backToTest')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flip-perspective my-auto py-2">
              <button
                type="button"
                onClick={() => setFlipped((prev) => !prev)}
                aria-expanded={flipped}
                className="w-full text-left focus:outline-none"
              >
                <div
                  className={`flip-card-inner min-h-72 w-full ${flipped ? 'is-flipped' : ''}`}
                >
                  {/* Front */}
                  <div className="flip-card-face flex min-h-72 w-full flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-indigo-600">
                      <span>{test.topics.find((tp) => tp.id === currentCard.topicId)?.title.split(':')[0]}</span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        {t(locale, 'tapToFlip')}
                      </span>
                    </div>

                    <p className="my-auto py-4 text-center text-xl font-bold leading-snug text-slate-900">
                      {currentCard.front}
                    </p>

                    <div className="h-2" />
                  </div>

                  {/* Back */}
                  <div className="flip-card-face flip-card-back absolute inset-0 flex min-h-72 w-full flex-col justify-between overflow-y-auto rounded-3xl border-2 border-indigo-200 bg-indigo-50/40 p-6 shadow-sm">
                    <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                      {t(locale, 'correctAnswer')}
                    </div>

                    <div className="my-auto py-2">
                      <p className="text-center text-base font-semibold leading-relaxed text-slate-900">
                        {currentCard.back}
                      </p>
                      {currentCard.visual && <CardVisualHint visual={currentCard.visual} />}
                    </div>

                    <div className="h-2" />
                  </div>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4">
              <button
                type="button"
                onClick={() => handleMark(false)}
                className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 font-bold text-amber-900 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t(locale, 'reviewAgain')}
              </button>
              <button
                type="button"
                onClick={() => handleMark(true)}
                className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 font-bold text-white shadow-sm active:scale-95"
              >
                <Check className="h-5 w-5" aria-hidden="true" />
                {t(locale, 'gotIt')}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
