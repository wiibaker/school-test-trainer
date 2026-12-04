import { BookOpen, ChevronRight, Globe, Lock } from 'lucide-react';
import { t } from '../i18n/translations';
import { computeTopicMastery } from '../lib/quizEngine';
import { getTestProgress } from '../lib/storage';
import type { AppProgressState, Locale, TestPack } from '../types/test';

interface HomeViewProps {
  tests: TestPack[];
  progressState: AppProgressState;
  homeLocale: Locale;
  onHomeLocaleChange: (locale: Locale) => void;
  onSelectTest: (testId: string) => void;
  onLock: () => void;
}

export function HomeView({
  tests,
  progressState,
  homeLocale,
  onHomeLocaleChange,
  onSelectTest,
  onLock,
}: HomeViewProps) {
  return (
    <div className="min-h-dvh bg-slate-50 safe-top safe-bottom">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between px-4 pb-3 pt-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t(homeLocale, 'appTitle')}
          </h1>
          <p className="text-sm text-slate-600">{t(homeLocale, 'appSubtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onHomeLocaleChange(homeLocale === 'fi' ? 'en' : 'fi')}
            aria-label={homeLocale === 'fi' ? 'Switch language to English' : 'Vaihda kieli suomeksi'}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-xs active:scale-95"
          >
            <Globe className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            {homeLocale.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onLock}
            aria-label={t(homeLocale, 'lockApp')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs active:scale-95"
          >
            <Lock className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span className="hidden sm:inline">{t(homeLocale, 'lockApp')}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg px-4 pb-8 pt-2">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
          {t(homeLocale, 'availableTests')}
        </h2>

        <div className="space-y-3.5">
          {tests.map((test) => {
            const progress = getTestProgress(progressState, test.id);
            const mastery = computeTopicMastery(test, progress);

            return (
              <button
                key={test.id}
                type="button"
                onClick={() => onSelectTest(test.id)}
                className="w-full rounded-3xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-indigo-300 active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                      <BookOpen className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                          {test.subject}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {test.locale.toUpperCase()}
                        </span>
                        {test.grade && (
                          <span className="text-xs font-medium text-slate-500">{test.grade}</span>
                        )}
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">{test.title}</h3>
                      <p className="text-sm text-slate-600">{test.subtitle}</p>
                    </div>
                  </div>
                  <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {t(homeLocale, 'masteredLabel')}: {mastery.percent}% ({mastery.mastered}/
                      {mastery.total})
                    </span>
                    {mastery.needsReviewCount > 0 ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                        {t(homeLocale, 'mistakesBadge', { count: mastery.needsReviewCount })}
                      </span>
                    ) : mastery.mastered > 0 ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                        {t(homeLocale, 'noMistakesBadge')}
                      </span>
                    ) : null}
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${mastery.percent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3 text-xs font-medium text-slate-500">
                  <span>{t(homeLocale, 'questionsCount', { count: test.questions.length })}</span>
                  <span>•</span>
                  <span>{t(homeLocale, 'cardsCount', { count: test.studyCards.length })}</span>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
