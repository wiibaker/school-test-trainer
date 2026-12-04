import { describe, expect, it } from 'vitest';
import { TEST_PACKS } from '../../data/registry';
import type { CompassDirection } from '../../types/test';

const VALID_COMPASS: Set<CompassDirection> = new Set([
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
]);

const VALID_LATITUDE_ZONES = new Set([
  'arctic-circle',
  'tropic-cancer',
  'equator',
  'tropic-capricorn',
  'antarctic-circle',
]);

describe('TEST_PACKS content integrity', () => {
  it('has at least one registered test pack with unique IDs and valid answers', () => {
    expect(TEST_PACKS.length).toBeGreaterThan(0);

    const packIds = new Set<string>();

    for (const pack of TEST_PACKS) {
      expect(packIds.has(pack.id)).toBe(false);
      packIds.add(pack.id);

      expect(['fi', 'en']).toContain(pack.locale);
      expect(pack.topics.length).toBeGreaterThan(0);
      expect(pack.studyCards.length).toBeGreaterThan(0);
      expect(pack.questions.length).toBeGreaterThan(0);

      const topicIds = new Set<string>();
      for (const topic of pack.topics) {
        expect(topicIds.has(topic.id)).toBe(false);
        topicIds.add(topic.id);
        expect(topic.title.trim().length).toBeGreaterThan(0);
        expect(topic.summaryPoints.length).toBeGreaterThan(0);
      }

      const cardIds = new Set<string>();
      for (const card of pack.studyCards) {
        expect(cardIds.has(card.id)).toBe(false);
        cardIds.add(card.id);
        expect(topicIds.has(card.topicId)).toBe(true);
        expect(card.front.trim().length).toBeGreaterThan(0);
        expect(card.back.trim().length).toBeGreaterThan(0);
      }

      const questionIds = new Set<string>();
      for (const q of pack.questions) {
        expect(questionIds.has(q.id)).toBe(false);
        questionIds.add(q.id);
        expect(topicIds.has(q.topicId)).toBe(true);
        expect(q.prompt.trim().length).toBeGreaterThan(0);
        expect(q.hint.trim().length).toBeGreaterThan(0);
        expect(q.explanation.trim().length).toBeGreaterThan(0);

        switch (q.type) {
          case 'multiple-choice': {
            const optIds = new Set(q.options.map((o) => o.id));
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(optIds.size).toBe(q.options.length);
            expect(optIds.has(q.correctOptionId)).toBe(true);
            break;
          }
          case 'multi-select': {
            const optIds = new Set(q.options.map((o) => o.id));
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(q.correctOptionIds.length).toBeGreaterThanOrEqual(1);
            for (const cid of q.correctOptionIds) {
              expect(optIds.has(cid)).toBe(true);
            }
            break;
          }
          case 'true-false':
            expect(typeof q.correctAnswer).toBe('boolean');
            break;
          case 'numeric-calc':
            expect(q.acceptedAnswers.length).toBeGreaterThan(0);
            expect(q.unit.trim().length).toBeGreaterThan(0);
            break;
          case 'compass-picker':
            expect(VALID_COMPASS.has(q.correctDirection)).toBe(true);
            break;
          case 'globe-zone-picker':
            if (q.mode === 'hemisphere-ns') {
              expect(['N', 'S']).toContain(q.correctZoneId);
            } else if (q.mode === 'hemisphere-ew') {
              expect(['E', 'W']).toContain(q.correctZoneId);
            } else if (q.mode === 'quadrant') {
              expect(['NW', 'NE', 'SW', 'SE']).toContain(q.correctZoneId);
            } else if (q.mode === 'latitude-lines') {
              expect(VALID_LATITUDE_ZONES.has(q.correctZoneId)).toBe(true);
            }
            break;
          case 'matching': {
            expect(q.pairs.length).toBeGreaterThanOrEqual(2);
            const pairIds = new Set(q.pairs.map((p) => p.id));
            expect(pairIds.size).toBe(q.pairs.length);
            break;
          }
          case 'order': {
            const itemIds = new Set(q.items.map((i) => i.id));
            expect(q.items.length).toBeGreaterThanOrEqual(2);
            expect(q.correctOrder.length).toBe(q.items.length);
            for (const oid of q.correctOrder) {
              expect(itemIds.has(oid)).toBe(true);
            }
            break;
          }
        }
      }
    }
  });
});
