/* Market Dex Cards settings. Fill these in once (see README, steps 1 to 6). */
window.MD_CONFIG = {
  // Paste the firebaseConfig object from Firebase console > Project settings > Your apps.
  // Leave apiKey empty to run in practice mode (saves only in this browser, no sign-in).
  firebase: {
    apiKey: "AIzaSyAZTtQDnHf8UAxmKnyKEmj8iZLoLZFl_50",
    authDomain: "market-dex-cards.firebaseapp.com",
    projectId: "market-dex-cards",
    appId: "1:953684969600:web:235a6ebf723d18a4e2fe65"
  },
  // Only Google accounts from these domains can sign in. Must match firestore.rules.
  allowedDomains: ["greermiddlecollege.org"],
  // Teacher Google accounts that can open teacher.html. Must match firestore.rules.
  teacherEmails: ["bweaver@greermiddlecollege.org"],
  // Link students see for the planning guide (share it as "Make a copy" in Classroom).
  planningGuideUrl: "https://docs.google.com/document/d/1TcZn0Ei1KMtpobAJW83wP_VTuabWxd_w2VurYu9ps2E/edit",
  // Model used on the teacher page for grading.
  gradingModel: "claude-sonnet-5-5"
};
