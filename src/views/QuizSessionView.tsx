import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { QuestionRenderer } from '../components/QuestionRenderer';
import { t } from '../i18n/translations';
import {
  estimateFinnishGrade,
  evaluateAnswer,
  isAnswerComplete,
  selectMistakeQuestions,
  selectMockTestQuestions,
  selectPracticeQuestions,
} from '../lib/quizEngine';
import type {
  Locale,
  MockAttempt,
  Question,
  TestPack,
  TestProgress,
  UserAnswer,
} from '../types/test';

export type QuizMode = 'practice' | 'mock' | 'mistakes';

interface QuizSessionViewProps {
  test: TestPack;
  progress: TestProgress;
  mode: QuizMode;
  topicId?: string;
  onBack: () => void;
  onRecordResult: (questionId: string, isCorrect: boolean) => void;
  onRecordMock: (attempt: MockAttempt) => void;
}

function formatQuestionAnswer(
  q: Question,
  answer: UserAnswer | undefined,
  locale: Locale,
): { userText: string; correctText: string } {
  const none = t(locale, 'noAnswerGiven');

  switch (q.type) {
    case 'multiple-choice': {
      const userOpt =
        answer?.type === 'multiple-choice'
          ? q.options.find((o) => o.id === answer.optionId)?.text
          : undefined;
      const correctOpt = q.options.find((o) => o.id === q.correctOptionId)?.text ?? '';
      return { userText: userOpt ?? none, correctText: correctOpt };
    }
    case 'multi-select': {
      const userOpts =
        answer?.type === 'multi-select'
          ? answer.optionIds
              .map((id) => q.options.find((o) => o.id === id)?.text)
              .filter(Boolean)
              .join(', ')
          : '';
      const correctOpts = q.correctOptionIds
        .map((id) => q.options.find((o) => o.id === id)?.text)
        .filter(Boolean)
        .join(', ');
      return { userText: userOpts || none, correctText: correctOpts };
    }
    case 'true-false': {
      const userText =
        answer?.type === 'true-false'
          ? t(locale, answer.value ? 'trueLabel' : 'falseLabel')
          : none;
      const correctText = t(locale, q.correctAnswer ? 'trueLabel' : 'falseLabel');
      return { userText, correctText };
    }
    case 'numeric-calc': {
      const userText =
        answer?.type === 'numeric-calc' && answer.raw.trim()
          ? `${answer.raw.trim()} ${q.unit}`
          : none;
      const correctText = `${q.acceptedAnswers[0]} ${q.unit}`;
      return { userText, correctText };
    }
    case 'compass-picker':
      return {
        userText: answer?.type === 'compass-picker' ? answer.direction : none,
        correctText: q.correctDirection,
      };
    case 'globe-zone-picker':
      return {
        userText: answer?.type === 'globe-zone-picker' ? answer.zoneId : none,
        correctText: q.correctZoneId,
      };
    case 'matching': {
      const mapping = answer?.type === 'matching' ? answer.mapping : {};
      const userText = q.pairs
        .map((p) => {
          const right = q.pairs.find((r) => r.id === mapping[p.id])?.right ?? t(locale, 'unmatched');
          return `${p.left} → ${right}`;
        })
        .join('; ');
      const correctText = q.pairs.map((p) => `${p.left} → ${p.right}`).join('; ');
      return { userText, correctText };
    }
    case 'order': {
      const itemMap = new Map(q.items.map((i) => [i.id, i.label]));
      const userText =
        answer?.type === 'order'
          ? answer.order.map((id) => itemMap.get(id) ?? id).join(' → ')
          : none;
      const correctText = q.correctOrder.map((id) => itemMap.get(id) ?? id).join(' → ');
      return { userText, correctText };
    }
  }
}

export function QuizSessionView({
  test,
  progress,
  mode,
  topicId,
  onBack,
  onRecordResult,
  onRecordMock,
}: QuizSessionViewProps) {
  const locale = test.locale;
  const [sessionNonce, setSessionNonce] = useState(() => String(Date.now()));

  const initialQuestions = useMemo(() => {
    if (mode === 'mock') return selectMockTestQuestions(test, 16);
    if (mode === 'mistakes') return selectMistakeQuestions(test, progress);
    return selectPracticeQuestions(test, progress, 10, topicId);
    // Freeze question set per sessionNonce so answering updates don't reshuffle mid-session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [test, mode, topicId, sessionNonce]);

  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [showReviewList, setShowReviewList] = useState(false);

  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isCurrentChecked = currentQuestion ? Boolean(checkedIds[currentQuestion.id]) : false;
  const isCurrentCorrect =
    currentQuestion && isCurrentChecked
      ? evaluateAnswer(currentQuestion, currentAnswer)
      : false;

  const isMock = mode === 'mock';

  const handleAnswerChange = (ans: UserAnswer) => {
    if (!currentQuestion) return;
    if (!isMock && isCurrentChecked) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: ans }));
  };

  const handleCheck = () => {
    if (!currentQuestion || !isAnswerComplete(currentQuestion, currentAnswer)) return;
    const correct = evaluateAnswer(currentQuestion, currentAnswer);
    onRecordResult(currentQuestion.id, correct);
    setCheckedIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleNext = () => {
    setShowHint(false);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    // Finish session
    if (isMock) {
      let score = 0;
      for (const q of questions) {
        const ok = evaluateAnswer(q, answers[q.id]);
        onRecordResult(q.id, ok);
        if (ok) score += 1;
      }
      const total = questions.length;
      const percent = total > 0 ? Math.round((score / total) * 100) : 0;
      onRecordMock({
        id: `mock-${Date.now()}`,
        timestamp: Date.now(),
        score,
        total,
        percent,
      });
    }

    setFinished(true);
  };

  const startFreshSession = (subset?: Question[]) => {
    const nextNonce = String(Date.now());
    setSessionNonce(nextNonce);
    if (subset) {
      setQuestions(subset);
    } else if (mode === 'mock') {
      setQuestions(selectMockTestQuestions(test, 16));
    } else if (mode === 'mistakes') {
      setQuestions(selectMistakeQuestions(test, progress));
    } else {
      setQuestions(selectPracticeQuestions(test, progress, 10, topicId));
    }
    setCurrentIndex(0);
    setAnswers({});
    setCheckedIds({});
    setShowHint(false);
    setFinished(false);
    setShowReviewList(false);
  };

  if (questions.length === 0) {
    return (
      <div className="min-h-dvh bg-slate-50 px-4 safe-top safe-bottom">
        <div className="mx-auto max-w-lg pt-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t(locale, 'backToTest')}
          </button>
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-bold text-slate-900">
              {t(locale, 'modeMistakesDone')}
            </h1>
            <button
              type="button"
              onClick={onBack}
              className="mt-5 min-h-12 w-full rounded-2xl bg-indigo-600 font-bold text-white"
            >
              {t(locale, 'backToTest')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (finished) {
    const results = questions.map((q) => ({
      question: q,
      answer: answers[q.id],
      isCorrect: evaluateAnswer(q, answers[q.id]),
    }));
    const score = results.filter((r) => r.isCorrect).length;
    const total = results.length;
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;
    const missedQuestions = results.filter((r) => !r.isCorrect).map((r) => r.question);

    return (
      <div className="min-h-dvh bg-slate-50 safe-top safe-bottom">
        <header className="mx-auto max-w-lg px-4 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t(locale, 'backToTest')}
          </button>
        </header>

        <main className="mx-auto max-w-lg space-y-5 px-4 pb-10 pt-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <Award className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {isMock ? t(locale, 'mockResultsTitle') : t(locale, 'resultsTitle')}
            </h1>

            <div className="mt-4 flex items-center justify-center gap-4">
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <div className="text-xs font-semibold text-slate-500">
                  {t(locale, 'scoreLabel')}
                </div>
                <div className="text-2xl font-extrabold text-slate-900">
                  {score} / {total} ({percent}%)
                </div>
              </div>

              {isMock && locale === 'fi' && (
                <div className="rounded-2xl bg-indigo-50 px-4 py-3">
                  <div className="text-xs font-semibold text-indigo-700">
                    {t(locale, 'estimatedGrade')}
                  </div>
                  <div className="text-2xl font-extrabold text-indigo-900">
                    {estimateFinnishGrade(percent)}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {missedQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={() => startFreshSession(missedQuestions)}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 font-bold text-white active:scale-[0.99]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {t(locale, 'retryMistakes', { count: missedQuestions.length })}
                </button>
              )}
              <button
                type="button"
                onClick={() => startFreshSession()}
                className="min-h-12 w-full rounded-2xl bg-indigo-600 px-4 font-bold text-white active:scale-[0.99]"
              >
                {t(locale, 'newPractice')}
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

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-slate-900">{t(locale, 'topicBreakdown')}</h2>
            <div className="mt-3 space-y-2.5">
              {test.topics.map((topic) => {
                const topicRes = results.filter((r) => r.question.topicId === topic.id);
                if (topicRes.length === 0) return null;
                const ok = topicRes.filter((r) => r.isCorrect).length;
                const pct = Math.round((ok / topicRes.length) * 100);
                return (
                  <div key={topic.id}>
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{topic.title}</span>
                      <span>
                        {ok}/{topicRes.length} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white">
            <button
              type="button"
              aria-expanded={showReviewList}
              onClick={() => setShowReviewList((prev) => !prev)}
              className="flex min-h-13 w-full items-center justify-between px-4 py-3 text-left font-bold text-slate-900"
            >
              <span>{t(locale, 'answerReview')}</span>
              {showReviewList ? (
                <ChevronUp className="h-5 w-5 text-slate-500" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-5 w-5 text-slate-500" aria-hidden="true" />
              )}
            </button>

            {showReviewList && (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {results.map((r, idx) => {
                  const formatted = formatQuestionAnswer(r.question, r.answer, locale);
                  return (
                    <div key={r.question.id} className="space-y-1.5 p-4 text-sm">
                      <div className="flex items-start gap-2">
                        {r.isCorrect ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                            aria-hidden="true"
                          />
                        )}
                        <p className="font-semibold text-slate-900">
                          {idx + 1}. {r.question.prompt}
                        </p>
                      </div>
                      <p className="pl-6 text-xs text-slate-600">
                        <span className="font-semibold">{t(locale, 'yourAnswer')}:</span>{' '}
                        {formatted.userText}
                      </p>
                      {!r.isCorrect && (
                        <p className="pl-6 text-xs text-emerald-700">
                          <span className="font-semibold">{t(locale, 'correctAnswer')}:</span>{' '}
                          {formatted.correctText}
                        </p>
                      )}
                      <p className="pl-6 text-xs text-slate-500">{r.question.explanation}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }

  const pctProgress = Math.round(((currentIndex + (isCurrentChecked ? 1 : 0)) / questions.length) * 100);
  const canSubmit = isAnswerComplete(currentQuestion, currentAnswer);
  const modeTitle =
    mode === 'mock'
      ? t(locale, 'modeMock')
      : mode === 'mistakes'
        ? t(locale, 'modeMistakes')
        : t(locale, 'modePractice');

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 safe-top safe-bottom">
      <header className="mx-auto w-full max-w-lg px-4 pt-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 -ml-2 text-sm font-semibold text-slate-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t(locale, 'exitQuizConfirm')}
          </button>
          <span className="text-xs font-bold text-indigo-700">{modeTitle}</span>
          <span className="text-xs font-bold text-slate-500">
            {t(locale, 'questionProgress', {
              current: currentIndex + 1,
              total: questions.length,
            })}
          </span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${pctProgress}%` }}
          />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-between px-4 pb-6 pt-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-lg bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700">
              {test.topics.find((tp) => tp.id === currentQuestion.topicId)?.title.split(':')[0]}
            </span>

            {!isMock && (
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-indigo-700"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {showHint ? t(locale, 'hideHint') : t(locale, 'showHint')}
              </button>
            )}
          </div>

          <h1 className="text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">
            {currentQuestion.prompt}
          </h1>

          {showHint && !isMock && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              {currentQuestion.hint}
            </div>
          )}

          <QuestionRenderer
            question={currentQuestion}
            locale={locale}
            answer={currentAnswer}
            showResult={!isMock && isCurrentChecked}
            disabled={!isMock && isCurrentChecked}
            seedKey={sessionNonce}
            onChange={handleAnswerChange}
          />

          {!isMock && isCurrentChecked && (
            <div
              role="status"
              className={`rounded-2xl border-2 p-4 ${
                isCurrentCorrect
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-rose-200 bg-rose-50 text-rose-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {isCurrentCorrect ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600" aria-hidden="true" />
                )}
                <span>
                  {isCurrentCorrect
                    ? t(locale, 'correctFeedback')
                    : t(locale, 'incorrectFeedback')}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed">{currentQuestion.explanation}</p>
            </div>
          )}
        </div>

        <div className="pt-6">
          {isMock || isCurrentChecked ? (
            <button
              type="button"
              disabled={isMock && !canSubmit}
              onClick={handleNext}
              className="min-h-14 w-full rounded-2xl bg-indigo-600 px-4 text-base font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-40"
            >
              {currentIndex + 1 >= questions.length
                ? t(locale, 'finishTest')
                : t(locale, 'nextQuestion')}
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleCheck}
              className="min-h-14 w-full rounded-2xl bg-indigo-600 px-4 text-base font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-40"
            >
              {t(locale, 'checkAnswer')}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
