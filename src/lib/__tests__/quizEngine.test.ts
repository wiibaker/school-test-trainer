import { describe, expect, it } from 'vitest';
import { geographyCh23 } from '../../data/tests/geography-ch2-3';
import {
  computeTopicMastery,
  estimateFinnishGrade,
  evaluateAnswer,
  parseNumericInput,
  selectMockTestQuestions,
  selectPracticeQuestions,
} from '../quizEngine';
import { emptyTestProgress } from '../storage';
import type { Question, TestProgress } from '../../types/test';

describe('parseNumericInput', () => {
  it('parses Finnish comma decimals, dot decimals, and grouped spaces', () => {
    expect(parseNumericInput('0,25')).toBe(0.25);
    expect(parseNumericInput('0.25')).toBe(0.25);
    expect(parseNumericInput('1 000')).toBe(1000);
    expect(parseNumericInput('  175  ')).toBe(175);
    expect(parseNumericInput('-12,5')).toBe(-12.5);
  });

  it('rejects non-numeric strings', () => {
    expect(parseNumericInput('')).toBeNull();
    expect(parseNumericInput('abc')).toBeNull();
    expect(parseNumericInput('250 m')).toBeNull();
    expect(parseNumericInput('1,2,3')).toBeNull();
  });
});

describe('evaluateAnswer', () => {
  it('grades all 8 question types accurately', () => {
    const mc: Question = {
      id: 'q1',
      topicId: 't1',
      type: 'multiple-choice',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      options: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      correctOptionId: 'a',
    };
    expect(evaluateAnswer(mc, { type: 'multiple-choice', optionId: 'a' })).toBe(true);
    expect(evaluateAnswer(mc, { type: 'multiple-choice', optionId: 'b' })).toBe(false);

    const ms: Question = {
      id: 'q2',
      topicId: 't1',
      type: 'multi-select',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      options: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
        { id: 'c', text: 'C' },
      ],
      correctOptionIds: ['a', 'c'],
    };
    expect(evaluateAnswer(ms, { type: 'multi-select', optionIds: ['c', 'a'] })).toBe(true);
    expect(evaluateAnswer(ms, { type: 'multi-select', optionIds: ['a'] })).toBe(false);

    const tf: Question = {
      id: 'q3',
      topicId: 't1',
      type: 'true-false',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      correctAnswer: false,
    };
    expect(evaluateAnswer(tf, { type: 'true-false', value: false })).toBe(true);
    expect(evaluateAnswer(tf, { type: 'true-false', value: true })).toBe(false);

    const num: Question = {
      id: 'q4',
      topicId: 't1',
      type: 'numeric-calc',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      acceptedAnswers: [0.25],
      tolerance: 0.005,
      unit: 'km',
    };
    expect(evaluateAnswer(num, { type: 'numeric-calc', raw: '0,25' })).toBe(true);
    expect(evaluateAnswer(num, { type: 'numeric-calc', raw: '0.25' })).toBe(true);
    expect(evaluateAnswer(num, { type: 'numeric-calc', raw: '2.5' })).toBe(false);

    const compass: Question = {
      id: 'q5',
      topicId: 't1',
      type: 'compass-picker',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      correctDirection: 'NE',
    };
    expect(evaluateAnswer(compass, { type: 'compass-picker', direction: 'NE' })).toBe(true);
    expect(evaluateAnswer(compass, { type: 'compass-picker', direction: 'SW' })).toBe(false);

    const globe: Question = {
      id: 'q6',
      topicId: 't1',
      type: 'globe-zone-picker',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      mode: 'quadrant',
      correctZoneId: 'NW',
    };
    expect(evaluateAnswer(globe, { type: 'globe-zone-picker', zoneId: 'NW' })).toBe(true);
    expect(evaluateAnswer(globe, { type: 'globe-zone-picker', zoneId: 'SE' })).toBe(false);

    const matching: Question = {
      id: 'q7',
      topicId: 't1',
      type: 'matching',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      pairs: [
        { id: 'x', left: 'L1', right: 'R1' },
        { id: 'y', left: 'L2', right: 'R2' },
      ],
    };
    expect(
      evaluateAnswer(matching, { type: 'matching', mapping: { x: 'x', y: 'y' } }),
    ).toBe(true);
    expect(
      evaluateAnswer(matching, { type: 'matching', mapping: { x: 'y', y: 'x' } }),
    ).toBe(false);

    const order: Question = {
      id: 'q8',
      topicId: 't1',
      type: 'order',
      prompt: 'p',
      hint: 'h',
      explanation: 'e',
      items: [
        { id: '1', label: 'First' },
        { id: '2', label: 'Second' },
      ],
      correctOrder: ['1', '2'],
    };
    expect(evaluateAnswer(order, { type: 'order', order: ['1', '2'] })).toBe(true);
    expect(evaluateAnswer(order, { type: 'order', order: ['2', '1'] })).toBe(false);
  });
});

describe('adaptive selection, mock selection, and grading', () => {
  it('prioritizes needsReview questions before unseen and mastered ones', () => {
    const qIds = geographyCh23.questions.map((q) => q.id);
    const missedId = qIds[0];
    const masteredId = qIds[1];

    const progress: TestProgress = {
      ...emptyTestProgress(),
      questionStats: {
        [missedId]: { attempts: 1, correct: 0, needsReview: true, lastAnsweredAt: 100 },
        [masteredId]: { attempts: 2, correct: 2, needsReview: false, lastAnsweredAt: 200 },
      },
    };

    const selected = selectPracticeQuestions(geographyCh23, progress, 10, undefined, () => 0.5);
    expect(selected[0].id).toBe(missedId);
    expect(selected.some((q) => q.id === masteredId)).toBe(false);
  });

  it('selects stratified mock test questions across all topics', () => {
    const mock = selectMockTestQuestions(geographyCh23, 16, () => 0.5);
    expect(mock).toHaveLength(16);
    const topicIds = new Set(mock.map((q) => q.topicId));
    expect(topicIds.has('ch2')).toBe(true);
    expect(topicIds.has('ch3')).toBe(true);
  });

  it('computes mastery and Finnish grades correctly', () => {
    const progress = emptyTestProgress();
    progress.questionStats[geographyCh23.questions[0].id] = {
      attempts: 1,
      correct: 1,
      needsReview: false,
      lastAnsweredAt: 10,
    };
    const mastery = computeTopicMastery(geographyCh23, progress);
    expect(mastery.mastered).toBe(1);
    expect(mastery.total).toBe(geographyCh23.questions.length);

    expect(estimateFinnishGrade(95)).toBe(10);
    expect(estimateFinnishGrade(85)).toBe(9);
    expect(estimateFinnishGrade(75)).toBe(8);
    expect(estimateFinnishGrade(30)).toBe(4);
  });
});
