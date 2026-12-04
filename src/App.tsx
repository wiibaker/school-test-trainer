import { useEffect, useState } from 'react';
import { PinGate } from './components/PinGate';
import { getTestById, TEST_PACKS } from './data/registry';
import {
  clearPinUnlock,
  getTestProgress,
  isPinUnlocked,
  loadHomeLocale,
  loadProgressState,
  recordCardReview,
  recordMockAttempt,
  recordQuestionResult,
  resetTestProgress,
  saveHomeLocale,
  savePinUnlocked,
} from './lib/storage';
import type { AppProgressState, Locale, MockAttempt } from './types/test';
import { FlashcardsView } from './views/FlashcardsView';
import { HomeView } from './views/HomeView';
import { QuizSessionView, type QuizMode } from './views/QuizSessionView';
import { TestDashboardView } from './views/TestDashboardView';

type Route =
  | { view: 'home' }
  | { view: 'test'; testId: string }
  | { view: 'flashcards'; testId: string; topicId?: string }
  | { view: 'quiz'; testId: string; mode: QuizMode; topicId?: string };

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#/, '');
  const parts = hash.split('/').filter(Boolean);
  if (parts[0] === 'test' && parts[1]) {
    const testId = decodeURIComponent(parts[1]);
    if (parts[2] === 'flashcards') {
      return { view: 'flashcards', testId, topicId: parts[3] };
    }
    if (parts[2] === 'practice') {
      return { view: 'quiz', testId, mode: 'practice', topicId: parts[3] };
    }
    if (parts[2] === 'mock') {
      return { view: 'quiz', testId, mode: 'mock' };
    }
    if (parts[2] === 'mistakes') {
      return { view: 'quiz', testId, mode: 'mistakes' };
    }
    return { view: 'test', testId };
  }
  return { view: 'home' };
}

function toHash(route: Route): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'test':
      return `#/test/${encodeURIComponent(route.testId)}`;
    case 'flashcards':
      return route.topicId
        ? `#/test/${encodeURIComponent(route.testId)}/flashcards/${encodeURIComponent(route.topicId)}`
        : `#/test/${encodeURIComponent(route.testId)}/flashcards`;
    case 'quiz': {
      const base = `#/test/${encodeURIComponent(route.testId)}/${route.mode}`;
      return route.topicId ? `${base}/${encodeURIComponent(route.topicId)}` : base;
    }
  }
}

export function App() {
  const [unlocked, setUnlocked] = useState<boolean>(() => isPinUnlocked(__APP_PIN_HASH__));
  const [homeLocale, setHomeLocale] = useState<Locale>(() => loadHomeLocale());
  const [progressState, setProgressState] = useState<AppProgressState>(() => loadProgressState());
  const [route, setRoute] = useState<Route>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextRoute: Route) => {
    const nextHash = toHash(nextRoute);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(nextRoute);
    }
  };

  // Sync <html lang> with active test or home locale
  const activeTest = route.view === 'home' ? undefined : getTestById(route.testId);
  const currentLang = activeTest ? activeTest.locale : homeLocale;

  useEffect(() => {
    document.documentElement.lang = currentLang;
  }, [currentLang]);

  const handleHomeLocaleChange = (nextLocale: Locale) => {
    setHomeLocale(nextLocale);
    saveHomeLocale(nextLocale);
  };

  const handleUnlock = () => {
    savePinUnlocked(__APP_PIN_HASH__);
    setUnlocked(true);
  };

  const handleLock = () => {
    clearPinUnlock();
    setUnlocked(false);
    navigate({ view: 'home' });
  };

  if (!unlocked) {
    return (
      <PinGate
        expectedHash={__APP_PIN_HASH__}
        pinLength={__APP_PIN_LENGTH__}
        locale={homeLocale}
        onLocaleChange={handleHomeLocaleChange}
        onUnlock={handleUnlock}
      />
    );
  }

  if (route.view === 'home' || !activeTest) {
    return (
      <HomeView
        tests={TEST_PACKS}
        progressState={progressState}
        homeLocale={homeLocale}
        onHomeLocaleChange={handleHomeLocaleChange}
        onSelectTest={(testId) => navigate({ view: 'test', testId })}
        onLock={handleLock}
      />
    );
  }

  const testProgress = getTestProgress(progressState, activeTest.id);

  if (route.view === 'flashcards') {
    return (
      <FlashcardsView
        test={activeTest}
        progress={testProgress}
        initialTopicId={route.topicId}
        onBack={() => navigate({ view: 'test', testId: activeTest.id })}
        onCardReviewed={(cardId, mastered) =>
          setProgressState((prev) => recordCardReview(prev, activeTest.id, cardId, mastered))
        }
      />
    );
  }

  if (route.view === 'quiz') {
    return (
      <QuizSessionView
        test={activeTest}
        progress={testProgress}
        mode={route.mode}
        topicId={route.topicId}
        onBack={() => navigate({ view: 'test', testId: activeTest.id })}
        onRecordResult={(questionId, isCorrect) =>
          setProgressState((prev) =>
            recordQuestionResult(prev, activeTest.id, questionId, isCorrect),
          )
        }
        onRecordMock={(attempt: MockAttempt) =>
          setProgressState((prev) => recordMockAttempt(prev, activeTest.id, attempt))
        }
      />
    );
  }

  return (
    <TestDashboardView
      test={activeTest}
      progress={testProgress}
      onBack={() => navigate({ view: 'home' })}
      onStartFlashcards={(topicId) =>
        navigate({ view: 'flashcards', testId: activeTest.id, topicId })
      }
      onStartPractice={(topicId) =>
        navigate({ view: 'quiz', testId: activeTest.id, mode: 'practice', topicId })
      }
      onStartMock={() => navigate({ view: 'quiz', testId: activeTest.id, mode: 'mock' })}
      onStartMistakes={() =>
        navigate({ view: 'quiz', testId: activeTest.id, mode: 'mistakes' })
      }
      onResetProgress={() =>
        setProgressState((prev) => resetTestProgress(prev, activeTest.id))
      }
    />
  );
}

export default App;
