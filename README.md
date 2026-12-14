# Markadex Cards

Marketing midterm site. Students sign in with their school Google account, build a Real Product Card and a Boss Card, upload and crop photos, download a 2-page PDF that prints double-sided, and turn their cards in. The teacher page grades turn-ins with Claude and shows a roster.

- `public/index.html`: student site
- `public/teacher.html`: teacher page (only emails in `teacherEmails` can open it)
- `public/config.js`: the only settings file
- `firestore.rules`: who can read and write what

The site is hosted on GitHub Pages at https://coachw.club/markadex/ (a push to `main` deploys the `public` folder). Sign-in and saving use Firebase's free Spark plan: Google sign-in and Firestore only. There's no Cloud Storage and no Cloud Functions. Photos are saved as small WebP images inside Firestore. Grading runs from the teacher page with your own API key.

Before setup, `config.js` has no Firebase key, so the site runs in **practice mode**: there's no sign-in, and work saves in that browser only.

## Setup (about 20 minutes)

1. **Create the project.** Go to console.firebase.google.com and click Add project. Name it `market-dex-cards` and turn Analytics off.
2. **Add a web app.** On the project page, click the `</>` Web icon and name it `Markadex`. Firebase shows a `firebaseConfig` block. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `public/config.js`.
3. **Turn on Google sign-in.** Go to Build > Authentication > Get started > Sign-in method > Google, click Enable, pick your support email and click Save.
4. **Create the database.** Go to Build > Firestore Database > Create database. Choose Production mode and location `us-east1`.
5. **Check the two lists.** `allowedDomains` and `teacherEmails` in `config.js` must match the two lists near the top of `firestore.rules`. If students use a different email domain than you, add it in both places.
6. **Allow the site to sign in.** Go to Authentication > Settings > Authorized domains > Add domain, and add `coachw.club`.
7. **Publish the database rules.** In Terminal, in this folder:
   ```
   npm install -g firebase-tools
   firebase login
   firebase use --add        (pick market-dex-cards)
   firebase deploy --only firestore:rules
   ```
8. **Publish the site.** Commit and push to `main`. GitHub Actions deploys `public` to https://coachw.club/markadex/, and the teacher page is at https://coachw.club/markadex/teacher.
9. **Let students in.** Students under 18 may be blocked from new Google sign-ins until your Workspace admin trusts the app. In the Google Admin console, go to Security > API controls > App access control and mark the Firebase OAuth client as Trusted. It's the same step your ICP course site needed.
10. **Test as a student.** Use a student test account: sign in, add a photo, reload, and check the work is still there. Then turn in.
11. **Grade.** Open https://coachw.club/markadex/teacher, sign in, and paste your Anthropic API key (it stays in that browser only). Click **Grade new turn-ins**. **Regrade all** grades every turn-in again with the current rules (overrides and edited notes stay). Click any row to see the cards and the reasons, and to override a slot.

## How grading works

1. Each slot has a short checklist of 2 or 3 yes/no checks (see `SLOTS` in `public/js/teacher.js`). Claude answers each check; the page turns the answers into points: every check yes = 1, at least one yes = ½, none = 0. Yes/no calls vary far less between runs than asking for a score directly.
2. Slot 10 earns 1 when the site's math check passes, and at most ½ otherwise. A slot the site marks incomplete earns at most ½.
3. Regrading the same turn-in under the same rules shows Claude its earlier checks and asks it to keep them unless one is clearly wrong, so scores stay steady. Change the rules or checks and the next regrade starts fresh. A new turn-in is always graded fresh.
4. Your overrides always win, and they stay through a regrade of the same version. Click a slot's score to cycle 1, ½, 0.
5. Claude also writes a short coach-voice note to the student. Students see it under "Teacher feedback", with their two card scores, at the top of the Build tab the next time they open the site. You can edit the note in the student's detail view, and the export includes it in a Feedback column. Scores show out of 100 (each of the 20 points is worth 5) on the student's box, the teacher table and the export. This needs the `feedback` rule in `firestore.rules` deployed (`firebase deploy --only firestore:rules`).
6. If a student turns in again, the row shows **Changed** and can be graded again.

Names and emails are never sent to the API. The card images used for grading leave off the "Made by" line.

## Printing

The PDF is Letter size, landscape, with each card 4.6 x 6.44 in (the trading-card shape at about 1.8x):
- **Page 1:** both card fronts, with bleed and corner cut marks.
- **Page 2:** both backs, mirrored so each back lands behind its own front.

Print settings: double-sided, **Flip on short edge** (the pages are landscape), **Actual size (100%)**. Printers can be 1 to 2 mm off between sides. The 1/8 inch bleed keeps that from showing as a white edge.
