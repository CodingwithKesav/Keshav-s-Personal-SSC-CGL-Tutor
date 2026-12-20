# My Personal SSC CGL Tutor

A private React + Firebase SSC CGL study workspace with Google sign-in, Firestore persistence, topic-wise practice, test sessions, reports, notebook, planner, typing practice and a secured OpenAI tutor function.

## Important scope notes

This is a functional starter implementation, not a complete official SSC question bank or a certified replica of every current SSC CGL paper. The included question bank is a small demonstration set. Before relying on mock scores, update the test engine to the latest official SSC CGL notification and add verified PYQs/questions with answer keys. Current Affairs is a notes workspace; it does not yet fetch a live news feed. The Mistake Book currently has incorrect-answer data in saved test results but does not yet provide a dedicated review-and-retest screen.

The app's default test timer counts elapsed time. The starter mock pool is deliberately small and is not a full 100-question Tier I paper. Tier II is a practice entry point, not yet the full paper/module structure. These are explicit extension points rather than claims of completed official parity.

## Requirements

- Node.js 20+
- Firebase project
- Firebase CLI (`npm i -g firebase-tools`)
- OpenAI API key with API billing enabled

## 1. Firebase setup

1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web App and copy its config into `.env.local` (copy `.env.example`).
3. Enable **Authentication → Sign-in method → Google**.
4. Add your domain to Authentication → Settings → Authorized domains.
5. Create a **Cloud Firestore** database.
6. The owner allowlist is preconfigured for `codingwithkesav@gmail.com` in the frontend, Firestore rules, and AI function.
7. Publish Firestore rules.
8. In Firebase Authentication, ensure this Google account email is verified.

## 2. Install and run locally

```bash
npm install
cp .env.example .env.local
# Fill in Firebase values in .env.local
npm run dev
```

## 3. Deploy the secured AI function

The OpenAI key must never be placed in `.env.local`, frontend code, GitHub secrets exposed to a client build, or Firestore.

```bash
firebase login
firebase use --add
cd functions
npm install
cd ..
firebase functions:secrets:set OPENAI_API_KEY
```

Paste your OpenAI API key into the secure prompt from Firebase CLI.

The AI function owner allowlist is preconfigured in `functions/index.js`. Keep token verification enabled.

Deploy:

```bash
firebase deploy --only functions,firestore:rules
```

Copy the deployed `studyTutor` HTTPS URL to `VITE_AI_FUNCTION_URL` in `.env.local`, then rebuild.


## 4. Deploy Hosting

```bash
npm run build
firebase deploy --only hosting
```

GitHub can remain public because source code contains no secrets. Firebase Authentication plus Firestore rules and the AI function's token/email checks protect private data. GitHub Pages alone is not an appropriate place to host a backend; use Firebase Hosting for this project.

## 5. GitHub

Create a private or public GitHub repository, then:

```bash
git init
git add .
git commit -m "Initial SSC CGL tutor"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

Do not commit `.env.local`, service-account JSON, or OpenAI keys. `.gitignore` excludes local env files.

## 6. Data model

All user data lives under `users/{uid}/`:
- `profile/main`
- `planner/{YYYY-MM-DD}`
- `attempts/{attemptId}`
- `notes/{noteId}`
- `chat/history`

The Firestore rules restrict all reads/writes to the authenticated owner UID and configured email. Data persists in Firestore until manually deleted, subject to Firebase project retention, billing, quota and account status. Export JSON/CSV backups regularly.

## 7. Recommended next build stages

1. Expand verified question bank and full official Tier I / Tier II test structures.
2. Add dedicated mistake book with explanations, tags and spaced repetition.
3. Add daily/weekly report snapshots and revision reminders.
4. Add PYQ source/year/question references and provenance.
5. Add live current-affairs source with dates and citations.
6. Add server-side test scoring profiles per current SSC notification.
7. Add data export/import and account deletion controls.

## Privacy and security

- The Firebase web config is not a secret; the security rules are the protection.
- The OpenAI API key is a secret and belongs only in Firebase Secret Manager.
- The owner email allowlist is set to `codingwithkesav@gmail.com` in Firestore rules and the AI backend.
- Test access with a second Google account; it must be denied.
- Public GitHub repository visibility does not make Firestore data public when rules are correct.