# School Test Trainer

A mobile-first, offline-capable Progressive Web App (PWA) for training for school tests, deployed at **$0/month** on **GitHub Pages** and protected behind a simple **PIN gate**.

## Features

- **PIN Code Access Gate**: Built-in numeric keypad; the PIN is hashed with SHA-256 at build time (`VITE_ACCESS_PIN`, defaulting to `1234` if unset).
- **Per-Test Automatic UI Language**: Each test pack defines `locale: 'fi' | 'en'`. Inside a test, all buttons, hints, feedback, and grading labels automatically match that test's language.
- **4 Study Modes**:
  - **Flashcards** (`Kertauskortit`) with flip animation and visual diagrams
  - **Adaptive Practice** (`Harjoittelu`) prioritizing missed and unseen questions, with hints & step-by-step math explanations
  - **Mock Test** (`Koeharjoitus`) mixing all topics with answer review and estimated Finnish school grade (`4–10`)
  - **Mistake Drill** (`Kertaa virheet`) focusing only on previously missed questions
- **Interactive SVG Questions**: Tappable 8-point compass rose and interactive world globe (hemispheres, quadrants, named latitude lines), plus multiple choice, multi-select, true/false, numeric scale calculations (accepting both `,` and `.`), matching, and ordering.
- **Offline Ready & Installable (PWA)**: Progress stays in `localStorage` on the phone.

---

## First Included Test

- **Maantieto — Luvut 2–3: Kartta & Asteverkko** (`fi`, 20 flashcards + 49 questions) based on textbook pages 10–21.

---

## Deploying to GitHub Pages ($0 Hosting)

1. Push this repository to GitHub (`main` branch).
2. In your GitHub repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. *(Optional, recommended)* Set a custom PIN in **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `APP_ACCESS_PIN`
   - Value: your desired numeric PIN (for example `4829`)
   - If not set, the workflow defaults to `1234`.
4. Every push to `main` automatically runs typecheck, tests, and builds the app to `https://<username>.github.io/school-test-trainer/`.

### Installing on a Mobile Phone

- **iPhone / iPad (Safari)**: Open the deployed URL → tap **Share** → **Add to Home Screen**.
- **Android (Chrome)**: Open the deployed URL → tap the **⋮** menu → **Add to Home screen** / **Install app**.

---

## Local Development

```bash
npm install
npm run dev
```

To test with a custom PIN locally, create `.env.local` (gitignored):

```env
VITE_ACCESS_PIN=4829
```

Run checks:

```bash
npm run typecheck
npm test
npm run build
```

See [ADDING_TESTS.md](./ADDING_TESTS.md) for how to add new subjects and tests from textbook photos.
