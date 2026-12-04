import type {
  Question,
  TestPack,
  TestProgress,
  UserAnswer,
} from '../types/test';

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Parses numeric input accepting Finnish comma decimals ("0,25"), dot decimals ("0.25"),
 * and grouping spaces ("1 000" or thin spaces).
 */
export function parseNumericInput(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/[\s\u00A0\u202F]+/g, '')
    .replace(',', '.');

  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function evaluateAnswer(question: Question, answer: UserAnswer | undefined): boolean {
  if (!answer || answer.type !== question.type) {
    return false;
  }

  switch (question.type) {
    case 'multiple-choice':
      return answer.type === 'multiple-choice' && answer.optionId === question.correctOptionId;

    case 'multi-select': {
      if (answer.type !== 'multi-select') return false;
      const expected = new Set(question.correctOptionIds);
      const actual = new Set(answer.optionIds);
      if (expected.size !== actual.size) return false;
      for (const id of expected) {
        if (!actual.has(id)) return false;
      }
      return true;
    }

    case 'true-false':
      return answer.type === 'true-false' && answer.value === question.correctAnswer;

    case 'numeric-calc': {
      if (answer.type !== 'numeric-calc') return false;
      const value = parseNumericInput(answer.raw);
      if (value === null) return false;
      const tol = question.tolerance ?? 1e-4;
      return question.acceptedAnswers.some((accepted) => Math.abs(value - accepted) <= tol);
    }

    case 'compass-picker':
      return answer.type === 'compass-picker' && answer.direction === question.correctDirection;

    case 'globe-zone-picker':
      return answer.type === 'globe-zone-picker' && answer.zoneId === question.correctZoneId;

    case 'matching': {
      if (answer.type !== 'matching') return false;
      if (Object.keys(answer.mapping).length !== question.pairs.length) return false;
      return question.pairs.every((pair) => answer.mapping[pair.id] === pair.id);
    }

    case 'order': {
      if (answer.type !== 'order') return false;
      if (answer.order.length !== question.correctOrder.length) return false;
      return question.correctOrder.every((id, idx) => answer.order[idx] === id);
    }
  }
}

export function isAnswerComplete(question: Question, answer: UserAnswer | undefined): boolean {
  if (!answer || answer.type !== question.type) {
    return false;
  }
  switch (question.type) {
    case 'multiple-choice':
      return answer.type === 'multiple-choice' && answer.optionId.length > 0;
    case 'multi-select':
      return answer.type === 'multi-select' && answer.optionIds.length > 0;
    case 'true-false':
      return answer.type === 'true-false' && typeof answer.value === 'boolean';
    case 'numeric-calc':
      return answer.type === 'numeric-calc' && parseNumericInput(answer.raw) !== null;
    case 'compass-picker':
      return answer.type === 'compass-picker' && answer.direction.length > 0;
    case 'globe-zone-picker':
      return answer.type === 'globe-zone-picker' && answer.zoneId.length > 0;
    case 'matching':
      return (
        answer.type === 'matching' &&
        question.pairs.every((pair) => Boolean(answer.mapping[pair.id]))
      );
    case 'order':
      return answer.type === 'order' && answer.order.length === question.correctOrder.length;
  }
}

export function selectPracticeQuestions(
  test: TestPack,
  progress: TestProgress,
  count: number,
  topicId?: string,
  rng: () => number = Math.random,
): Question[] {
  const pool = topicId
    ? test.questions.filter((q) => q.topicId === topicId)
    : test.questions;

  const needsReview: Question[] = [];
  const unseen: Question[] = [];
  const seen: { q: Question; accuracy: number; lastAnsweredAt: number }[] = [];

  for (const q of pool) {
    const stat = progress.questionStats[q.id];
    if (!stat || stat.attempts === 0) {
      unseen.push(q);
    } else if (stat.needsReview) {
      needsReview.push(q);
    } else {
      seen.push({
        q,
        accuracy: stat.correct / stat.attempts,
        lastAnsweredAt: stat.lastAnsweredAt,
      });
    }
  }

  seen.sort((a, b) => {
    if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
    return a.lastAnsweredAt - b.lastAnsweredAt;
  });

  const ordered = [
    ...shuffleArray(needsReview, rng),
    ...shuffleArray(unseen, rng),
    ...seen.map((entry) => entry.q),
  ];

  return ordered.slice(0, Math.min(count, ordered.length));
}

export function selectMistakeQuestions(
  test: TestPack,
  progress: TestProgress,
  rng: () => number = Math.random,
): Question[] {
  const missed = test.questions.filter((q) => progress.questionStats[q.id]?.needsReview);
  return shuffleArray(missed, rng);
}

export function selectMockTestQuestions(
  test: TestPack,
  count: number,
  rng: () => number = Math.random,
): Question[] {
  const target = Math.min(count, test.questions.length);
  if (test.topics.length === 0) {
    return shuffleArray(test.questions, rng).slice(0, target);
  }

  const byTopic = new Map<string, Question[]>();
  for (const topic of test.topics) {
    byTopic.set(topic.id, []);
  }
  for (const q of test.questions) {
    const list = byTopic.get(q.topicId) ?? [];
    list.push(q);
    byTopic.set(q.topicId, list);
  }

  const chosen: Question[] = [];
  const usedIds = new Set<string>();
  const totalPool = test.questions.length;

  for (const topic of test.topics) {
    const topicQuestions = shuffleArray(byTopic.get(topic.id) ?? [], rng);
    const share = Math.max(1, Math.round((topicQuestions.length / totalPool) * target));
    for (const q of topicQuestions.slice(0, share)) {
      if (chosen.length < target && !usedIds.has(q.id)) {
        chosen.push(q);
        usedIds.add(q.id);
      }
    }
  }

  if (chosen.length < target) {
    const remaining = shuffleArray(
      test.questions.filter((q) => !usedIds.has(q.id)),
      rng,
    );
    for (const q of remaining) {
      if (chosen.length >= target) break;
      chosen.push(q);
    }
  }

  return shuffleArray(chosen, rng);
}

export function computeTopicMastery(
  test: TestPack,
  progress: TestProgress,
  topicId?: string,
): { mastered: number; total: number; percent: number; needsReviewCount: number } {
  const questions = topicId
    ? test.questions.filter((q) => q.topicId === topicId)
    : test.questions;

  let mastered = 0;
  let needsReviewCount = 0;

  for (const q of questions) {
    const stat = progress.questionStats[q.id];
    if (!stat) continue;
    if (stat.needsReview) {
      needsReviewCount += 1;
    } else if (stat.correct > 0) {
      mastered += 1;
    }
  }

  const total = questions.length;
  const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;

  return { mastered, total, percent, needsReviewCount };
}

export function estimateFinnishGrade(percent: number): number {
  if (percent < 40) return 4;
  if (percent < 50) return 5;
  if (percent < 60) return 6;
  if (percent < 72) return 7;
  if (percent < 83) return 8;
  if (percent < 92) return 9;
  return 10;
}
