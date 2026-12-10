# Market Dex Cards

Marketing midterm site. Students sign in with their school Google account, build a Real Product Card and a Boss Card, upload and crop photos, download a 2-page PDF that prints double-sided, and turn their cards in. The teacher page grades turn-ins with Claude and shows a roster.

- `public/index.html`: student site
- `public/teacher.html`: teacher page (only emails in `teacherEmails` can open it)
- `public/config.js`: the only settings file
- `firestore.rules`: who can read and write what

Runs on Firebase's free Spark plan: Hosting, Google sign-in and Firestore. There's no Cloud Storage and no Cloud Functions. Photos are saved as small WebP images inside Firestore. Grading runs from the teacher page with your own API key.

Before setup, `config.js` has no Firebase key, so the site runs in **practice mode**: there's no sign-in, and work saves in that browser only.

## Setup (about 20 minutes)

1. **Create the project.** Go to console.firebase.google.com and click Add project. Name it `market-dex-cards` and turn Analytics off.
2. **Add a web app.** On the project page, click the `</>` Web icon and name it `Market Dex`. Firebase shows a `firebaseConfig` block. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `public/config.js`.
3. **Turn on Google sign-in.** Go to Build > Authentication > Get started > Sign-in method > Google, click Enable, pick your support email and click Save.
4. **Create the database.** Go to Build > Firestore Database > Create database. Choose Production mode and location `us-east1`.
5. **Check the two lists.** `allowedDomains` and `teacherEmails` in `config.js` must match the two lists near the top of `firestore.rules`. If students use a different email domain than you, add it in both places.
6. **Deploy.** In PowerShell, in this folder:
   ```
   npm install -g firebase-tools
   firebase login
   firebase use --add        (pick market-dex-cards)
   firebase deploy
   ```
   The site goes live at `https://market-dex-cards.web.app`, and the teacher page at `/teacher`.
7. **Let students in.** Students under 18 may be blocked from new Google sign-ins until your Workspace admin trusts the app. In the Google Admin console, go to Security > API controls > App access control and mark the Firebase OAuth client as Trusted. It's the same step your ICP course site needed.
8. **Optional custom domain.** Go to Hosting > Add custom domain (for example `marketdex.coachw.club`). Then add that domain under Authentication > Settings > Authorized domains.
9. **Test as a student.** Use a student test account: sign in, add a photo, reload, and check the work is still there. Then turn in.
10. **Grade.** Open `/teacher`, sign in, and paste your Anthropic API key (it stays in that browser only). Click **Grade new turn-ins**. Click any row to see the cards and the reasons, and to override a slot.

## How grading works

1. The site checks each slot first. A slot that isn't filled in earns 0, and slot 10 is pure math.
2. Claude judges the filled slots against each slot's rule, using the typed answers and the 4 card images.
3. Your overrides always win, and they stay through a regrade of the same version.
4. If a student turns in again, the row shows **Changed** and can be graded again.

Names and emails are never sent to the API. The card images used for grading leave off the "Made by" line.

## Printing

The PDF is Letter size:
- **Page 1:** both card fronts, with bleed and corner cut marks.
- **Page 2:** both backs, mirrored so each back lands behind its own front.

Print settings: double-sided, **Flip on long edge**, **Actual size (100%)**. Printers can be 1 to 2 mm off between sides. The 1/8 inch bleed keeps that from showing as a white edge.
