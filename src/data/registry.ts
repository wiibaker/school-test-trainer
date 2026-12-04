import type { TestPack } from '../types/test';
import { geographyCh23 } from './tests/geography-ch2-3';

export const TEST_PACKS: TestPack[] = [geographyCh23];

export function getTestById(id: string): TestPack | undefined {
  return TEST_PACKS.find((pack) => pack.id === id);
}
