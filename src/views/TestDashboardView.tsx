import { useRef } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { computeTopicMastery, estimateFinnishGrade } from '../lib/quizEngine';
import type { TestPack, TestProgress } from '../types/test';

interface TestDashboardViewProps {
  test: TestPack;
  progress: TestProgress;
  onBack: () => void;
  onStartFlashcards: (topicId?: string) => void;
  onStartPractice: (topicId?: string) => void;
  onStartMock: () => void;
  onStartMistakes: () => void;
  onResetProgress: () => void;
}

export function TestDashboardView({
  test,
  progress,
  onBack,
  onStartFlashcards,
  onStartPractice,
  onStartMock,
  onStartMistakes,
  onResetProgress,
}: TestDashboardViewProps) {
  const locale = test.locale;
  const resetDialogRef = useRef<HTMLDialogElement>(null);

  const overall = computeTopicMastery(test, progress);
  const mockCount = Math.min(16, test.questions.length);

  const openResetDialog = () => {
    resetDialogRef.current?.showModal();
  };

  const handleDialogClose = () => {
    const dialog = resetDialogRef.current;
    if (!dialog) return;
    const result = dialog.returnValue;
    dialog.returnValue = '';
    if (result === 'confirm') {
      onResetProgress();
    }
  };

  return (
    <div className="min-h-dvh bg-slate-50 safe-top safe-bottom">
      <header className="mx-auto w-full max-w-lg px-4 pb-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 -ml-2 text-sm font-semibold text-indigo-700 active:bg-indigo-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t(locale, 'backHome')}
        </button>

        <div className="mt-2 flex items-center gap-2">
          <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">
            {test.subject}
          </span>
          <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">
            {locale.toUpperCase()}
          </span>
        </div>

        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
          {test.title}
        </h1>
        <p className="text-sm text-slate-600">{test.subtitle}</p>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>{t(locale, 'masteredLabel')}</span>
            <span>
              {overall.mastered} / {overall.total} ({overall.percent}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${overall.percent}%` }}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg space-y-6 px-4 pb-10 pt-2">
        <section>
          <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            {t(locale, 'studyModes')}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onStartPractice()}
              className="flex min-h-20 items-center gap-3.5 rounded-2xl bg-indigo-600 p-4 text-left text-white shadow-sm shadow-indigo-200 transition active:scale-[0.98]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Play className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-bold">{t(locale, 'modePractice')}</div>
                <div className="text-xs text-indigo-100">{t(locale, 'modePracticeDesc')}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStartMock()}
              className="flex min-h-20 items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-indigo-300 active:scale-[0.98]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-bold text-slate-900">{t(locale, 'modeMock')}</div>
                <div className="text-xs text-slate-600">
                  {t(locale, 'modeMockDesc', { count: mockCount })}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStartFlashcards()}
              className="flex min-h-20 items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-indigo-300 active:scale-[0.98]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Layers className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-bold text-slate-900">
                  {t(locale, 'modeFlashcards')}
                </div>
                <div className="text-xs text-slate-600">{t(locale, 'modeFlashcardsDesc')}</div>
              </div>
            </button>

            <button
              type="button"
              disabled={overall.needsReviewCount === 0}
              onClick={onStartMistakes}
              className={`flex min-h-20 items-center gap-3.5 rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
                overall.needsReviewCount > 0
                  ? 'border-amber-300 bg-amber-50/70 hover:border-amber-400'
                  : 'border-slate-200 bg-slate-100/70 opacity-75'
              }`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  overall.needsReviewCount > 0
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {overall.needsReviewCount > 0 ? (
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                )}
              </div>
              <div>
                <div className="text-base font-bold text-slate-900">
                  {t(locale, 'modeMistakes')}
                </div>
                <div className="text-xs text-slate-600">
                  {overall.needsReviewCount > 0
                    ? `${t(locale, 'mistakesBadge', { count: overall.needsReviewCount })} — ${t(locale, 'modeMistakesDesc')}`
                    : t(locale, 'modeMistakesDone')}
                </div>
              </div>
            </button>
          </div>
        </section>

        <section>
          <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            {t(locale, 'topicsHeader')}
          </h2>

          <div className="space-y-3">
            {test.topics.map((topic) => {
              const topicMastery = computeTopicMastery(test, progress, topic.id);

              return (
                <div
                  key={topic.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{topic.title}</h3>
                      {topic.subtitle && (
                        <p className="mt-0.5 text-xs text-slate-500">{topic.subtitle}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartPractice(topic.id)}
                      className="min-h-10 shrink-0 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 active:scale-95"
                    >
                      {t(locale, 'practiceTopic')}
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${topicMastery.percent}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      {topicMastery.mastered}/{topicMastery.total}
                    </span>
                  </div>

                  <details className="mt-3 rounded-xl bg-slate-50 px-3 py-2">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-700">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                      {t(locale, 'keyPoints')}
                    </summary>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                      {topic.summaryPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              );
            })}
          </div>
        </section>

        {progress.mockHistory.length > 0 && (
          <section>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              {t(locale, 'recentMocks')}
            </h2>
            <div className="space-y-2">
              {progress.mockHistory.slice(0, 5).map((attempt) => (
                <div
                  key={attempt.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <Award className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {attempt.score} / {attempt.total} ({attempt.percent}%)
                      </div>
                      <div className="text-xs text-slate-500">
                        {new Date(attempt.timestamp).toLocaleDateString(
                          locale === 'fi' ? 'fi-FI' : 'en-US',
                        )}
                      </div>
                    </div>
                  </div>
                  {locale === 'fi' && (
                    <span className="rounded-xl bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                      {estimateFinnishGrade(attempt.percent)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={openResetDialog}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t(locale, 'resetProgress')}
          </button>
        </div>
      </main>

      <dialog
        ref={resetDialogRef}
        aria-labelledby="reset-dialog-title"
        onClose={handleDialogClose}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <h1 id="reset-dialog-title" className="text-lg font-bold text-slate-900">
          {t(locale, 'resetDialogTitle')}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{t(locale, 'resetDialogBody')}</p>
        <form method="dialog" className="mt-5 flex justify-end gap-2.5">
          <button
            value="cancel"
            autoFocus
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
          >
            {t(locale, 'cancel')}
          </button>
          <button
            value="confirm"
            className="min-h-11 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white"
          >
            {t(locale, 'confirmReset')}
          </button>
        </form>
      </dialog>
    </div>
  );
}
