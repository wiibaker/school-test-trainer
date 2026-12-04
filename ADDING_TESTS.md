# Adding New Tests

This app is structured so you can quickly turn new textbook photos into mobile trainer tests in either **Finnish (`fi`)** or **English (`en`)**.

## 1. Keep Textbook Photos Local (Gitignored)

Put your photographed textbook pages inside `test-data/<subject>/<chapter>/` — for example:

```text
test-data/
  history/
    ancient-greece/
      page1.jpg
```

The `test-data/` directory is listed in `.gitignore`, so raw textbook images are never committed to GitHub or included in the public bundle.

## 2. Create a New Test Pack File

Create a new TypeScript file under `src/data/tests/`, e.g. `src/data/tests/english-unit-4.ts`, exporting a `TestPack` object:

```ts
import type { TestPack } from '../../types/test';

export const englishUnit4: TestPack = {
  id: 'english-unit-4',
  locale: 'en', // UI automatically switches to English when this test is opened
  subject: 'English',
  title: 'Unit 4: Irregular Verbs',
  subtitle: 'Textbook pp. 42–51',
  grade: '6th grade',
  topics: [
    {
      id: 'past-simple',
      title: 'Past Simple',
      summaryPoints: ['...'],
    },
  ],
  studyCards: [
    {
      id: 'card-1',
      topicId: 'past-simple',
      front: 'go → ?',
      back: 'went / gone',
    },
  ],
  questions: [
    {
      id: 'q-1',
      topicId: 'past-simple',
      type: 'multiple-choice',
      prompt: 'Choose the past simple form of "go":',
      hint: 'It is irregular!',
      explanation: '"Go" becomes "went" in past simple.',
      options: [
        { id: 'a', text: 'went' },
        { id: 'b', text: 'goed' },
      ],
      correctOptionId: 'a',
    },
  ],
};
```

### Supported Question Types (`type`)

- `'multiple-choice'` (`options`, `correctOptionId`)
- `'multi-select'` (`options`, `correctOptionIds`)
- `'true-false'` (`correctAnswer: boolean`)
- `'numeric-calc'` (`acceptedAnswers: number[]`, `tolerance?`, `unit`, `formulaSteps?`)
- `'compass-picker'` (`correctDirection`: `'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'`, `labelMode?: 'none' | 'en' | 'fi'`)
- `'globe-zone-picker'` (`mode`: `'hemisphere-ns' | 'hemisphere-ew' | 'quadrant' | 'latitude-lines'`, `correctZoneId`)
- `'matching'` (`pairs: { id, left, right }[]`)
- `'order'` (`items: { id, label }[]`, `correctOrder: string[]`)

## 3. Register the Test Pack

Import and add your pack to `TEST_PACKS` in `src/data/registry.ts`:

```ts
import { geographyCh23 } from './tests/geography-ch2-3';
import { englishUnit4 } from './tests/english-unit-4';

export const TEST_PACKS: TestPack[] = [geographyCh23, englishUnit4];
```

## 4. Validate and Deploy

Run the automated checks — `testPacks.test.ts` verifies that all IDs are unique, topic references exist, and every question has valid answers:

```bash
npm run typecheck
npm test
npm run build
```

Push to `main` and GitHub Actions will automatically rebuild and deploy the updated app.
