export type Locale = 'fi' | 'en';

export type CompassDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type GlobePickerMode =
  | 'hemisphere-ns'
  | 'hemisphere-ew'
  | 'quadrant'
  | 'latitude-lines';

export type CardVisual = 'compass' | 'latitudes' | 'longitudes' | 'hemispheres' | 'scale';

export interface Topic {
  id: string;
  title: string;
  subtitle?: string;
  summaryPoints: string[];
}

export interface StudyCard {
  id: string;
  topicId: string;
  front: string;
  back: string;
  visual?: CardVisual;
}

interface QuestionBase {
  id: string;
  topicId: string;
  prompt: string;
  hint: string;
  explanation: string;
  difficulty?: 1 | 2 | 3;
}

export interface MultipleChoiceQuestion extends QuestionBase {
  type: 'multiple-choice';
  options: { id: string; text: string }[];
  correctOptionId: string;
}

export interface MultiSelectQuestion extends QuestionBase {
  type: 'multi-select';
  options: { id: string; text: string }[];
  correctOptionIds: string[];
}

export interface TrueFalseQuestion extends QuestionBase {
  type: 'true-false';
  correctAnswer: boolean;
}

export interface NumericCalcQuestion extends QuestionBase {
  type: 'numeric-calc';
  acceptedAnswers: number[];
  tolerance?: number;
  unit: string;
  placeholder?: string;
  formulaSteps?: string[];
}

export interface CompassPickerQuestion extends QuestionBase {
  type: 'compass-picker';
  correctDirection: CompassDirection;
  labelMode?: 'none' | 'en' | 'fi';
}

export interface GlobeZonePickerQuestion extends QuestionBase {
  type: 'globe-zone-picker';
  mode: GlobePickerMode;
  correctZoneId: string;
}

export interface MatchingQuestion extends QuestionBase {
  type: 'matching';
  pairs: { id: string; left: string; right: string }[];
}

export interface OrderQuestion extends QuestionBase {
  type: 'order';
  items: { id: string; label: string }[];
  correctOrder: string[];
}

export type Question =
  | MultipleChoiceQuestion
  | MultiSelectQuestion
  | TrueFalseQuestion
  | NumericCalcQuestion
  | CompassPickerQuestion
  | GlobeZonePickerQuestion
  | MatchingQuestion
  | OrderQuestion;

export interface TestPack {
  id: string;
  locale: Locale;
  subject: string;
  title: string;
  subtitle: string;
  grade?: string;
  estimatedMinutes?: number;
  topics: Topic[];
  studyCards: StudyCard[];
  questions: Question[];
}

export type UserAnswer =
  | { type: 'multiple-choice'; optionId: string }
  | { type: 'multi-select'; optionIds: string[] }
  | { type: 'true-false'; value: boolean }
  | { type: 'numeric-calc'; raw: string }
  | { type: 'compass-picker'; direction: CompassDirection }
  | { type: 'globe-zone-picker'; zoneId: string }
  | { type: 'matching'; mapping: Record<string, string> }
  | { type: 'order'; order: string[] };

export interface QuestionStat {
  attempts: number;
  correct: number;
  needsReview: boolean;
  lastAnsweredAt: number;
}

export interface MockAttempt {
  id: string;
  timestamp: number;
  score: number;
  total: number;
  percent: number;
}

export interface TestProgress {
  questionStats: Record<string, QuestionStat>;
  masteredCardIds: string[];
  reviewCardIds: string[];
  mockHistory: MockAttempt[];
}

export interface AppProgressState {
  tests: Record<string, TestProgress>;
}
