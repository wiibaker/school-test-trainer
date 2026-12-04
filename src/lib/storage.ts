import type {
  AppProgressState,
  Locale,
  MockAttempt,
  TestProgress,
} from '../types/test';

const PIN_KEY = 'stt_pin_hash_v1';
const PROGRESS_KEY = 'stt_progress_v1';
const HOME_LOCALE_KEY = 'stt_home_locale_v1';

export function emptyTestProgress(): TestProgress {
  return {
    questionStats: {},
    masteredCardIds: [],
    reviewCardIds: [],
    mockHistory: [],
  };
}

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function isPinUnlocked(expectedHash: string): boolean {
  return safeGetItem(PIN_KEY) === expectedHash;
}

export function savePinUnlocked(hash: string): void {
  safeSetItem(PIN_KEY, hash);
}

export function clearPinUnlock(): void {
  safeRemoveItem(PIN_KEY);
}

export function loadHomeLocale(): Locale {
  const stored = safeGetItem(HOME_LOCALE_KEY);
  return stored === 'en' ? 'en' : 'fi';
}

export function saveHomeLocale(locale: Locale): void {
  safeSetItem(HOME_LOCALE_KEY, locale);
}

export function loadProgressState(): AppProgressState {
  const raw = safeGetItem(PROGRESS_KEY);
  if (!raw) return { tests: {} };
  try {
    const parsed = JSON.parse(raw) as Partial<AppProgressState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.tests || typeof parsed.tests !== 'object') {
      return { tests: {} };
    }
    return { tests: parsed.tests };
  } catch {
    return { tests: {} };
  }
}

export function saveProgressState(state: AppProgressState): void {
  safeSetItem(PROGRESS_KEY, JSON.stringify(state));
}

export function getTestProgress(state: AppProgressState, testId: string): TestProgress {
  return state.tests[testId] ?? emptyTestProgress();
}

export function recordQuestionResult(
  state: AppProgressState,
  testId: string,
  questionId: string,
  isCorrect: boolean,
): AppProgressState {
  const current = getTestProgress(state, testId);
  const prev = current.questionStats[questionId] ?? {
    attempts: 0,
    correct: 0,
    needsReview: false,
    lastAnsweredAt: 0,
  };

  const nextTestProgress: TestProgress = {
    ...current,
    questionStats: {
      ...current.questionStats,
      [questionId]: {
        attempts: prev.attempts + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        needsReview: !isCorrect,
        lastAnsweredAt: Date.now(),
      },
    },
  };

  const nextState: AppProgressState = {
    tests: {
      ...state.tests,
      [testId]: nextTestProgress,
    },
  };
  saveProgressState(nextState);
  return nextState;
}

export function recordCardReview(
  state: AppProgressState,
  testId: string,
  cardId: string,
  mastered: boolean,
): AppProgressState {
  const current = getTestProgress(state, testId);
  const masteredSet = new Set(current.masteredCardIds);
  const reviewSet = new Set(current.reviewCardIds);

  if (mastered) {
    masteredSet.add(cardId);
    reviewSet.delete(cardId);
  } else {
    masteredSet.delete(cardId);
    reviewSet.add(cardId);
  }

  const nextState: AppProgressState = {
    tests: {
      ...state.tests,
      [testId]: {
        ...current,
        masteredCardIds: Array.from(masteredSet),
        reviewCardIds: Array.from(reviewSet),
      },
    },
  };
  saveProgressState(nextState);
  return nextState;
}

export function recordMockAttempt(
  state: AppProgressState,
  testId: string,
  attempt: MockAttempt,
): AppProgressState {
  const current = getTestProgress(state, testId);
  const nextHistory = [attempt, ...current.mockHistory].slice(0, 10);

  const nextState: AppProgressState = {
    tests: {
      ...state.tests,
      [testId]: {
        ...current,
        mockHistory: nextHistory,
      },
    },
  };
  saveProgressState(nextState);
  return nextState;
}

export function resetTestProgress(state: AppProgressState, testId: string): AppProgressState {
  const nextTests = { ...state.tests };
  delete nextTests[testId];
  const nextState: AppProgressState = { tests: nextTests };
  saveProgressState(nextState);
  return nextState;
}
