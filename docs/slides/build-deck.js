const pptxgen = require("pptxgenjs");
const { applyTheme } = require("/Users/bweaver/.claude/skills/synced/3933a437-7e59-4ded-93db-7644a64ec842_2b0e2768-ca76-45cc-9539-1e07e172ea06/pptx/scripts/apply_theme.js");

// Colour code (same as the site): red = Real Product Card, blue = Boss Card, scoreboard green = points.
const THEME = {
  name: "Markadex",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "161B24", lt1: "FFFFFF", dk2: "1C4A3A", lt2: "E9EDF1",
    accent1: "C62824", accent2: "2459C9", accent3: "1C4A3A", accent4: "525B68",
    accent5: "DCE0E6", accent6: "9A5300", hlink: "2459C9", folHlink: "525B68",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "Markadex Cards: overview and directions";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, M = 0.75, CW = W - 2 * M;

// Layouts
pres.defineSlideMaster({
  title: "DARK", background: { color: C.text1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.0, w: CW, h: 1.9, fontSize: 80, bold: true, color: C.background1, align: "center", valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.1, w: CW, h: 1.6, fontSize: 36, color: C.accent5, align: "center", valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "LIGHT", background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.5, w: CW, h: 1.2, fontSize: 54, bold: true, color: C.text1, align: "left", valign: "middle", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "ACTIVITY", background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.9, w: CW, h: 1.4, fontSize: 60, bold: true, color: C.background1, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 2.6, w: 6.6, h: 3.6, fontSize: 36, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } },
  ],
});

let n = 0;
const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, fontFace: "Arial", color: C.text1, valign: "top", objectName: `text-${++n}`, ...o });
const R = (s, o) => s.addShape(pres.shapes.RECTANGLE, { line: { type: "none" }, objectName: `shape-${++n}`, ...o });

// A trading card drawn as an object: coloured frame, white window, name bar.
function card(s, x, y, w, h, colour, label, sub) {
  R(s, { x, y, w, h, fill: { color: colour } });
  R(s, { x: x + 0.14, y: y + 0.14, w: w - 0.28, h: h * 0.56, fill: { color: C.background1 } });
  T(s, label, { x: x + 0.22, y: y + h * 0.6 + 0.06, w: w - 0.44, h: sub ? 0.9 : h * 0.4 - 0.3, fontSize: 26, bold: true, color: C.background1 });
  if (sub) T(s, sub, { x: x + 0.22, y: y + h * 0.6 + 1.0, w: w - 0.44, h: h * 0.4 - 1.1, fontSize: 24, color: C.background1 });
}
// Line score: row label + 10 squares.
function lineScore(s, x, y, label, filled, size, gap, labelColour, emptyColour, fullColour) {
  T(s, label, { x, y, w: 1.3, h: size, fontSize: 24, bold: true, color: labelColour, valign: "middle" });
  for (let i = 0; i < 10; i++) R(s, { x: x + 1.4 + i * (size + gap), y, w: size, h: size, fill: { color: i < filled ? fullColour : emptyColour } });
}

// ---------- Overview ----------
pres.addSection({ title: "Overview" });
let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Overview" });
s.addText("Markadex Cards", { placeholder: "title" });
s.addText("Make two trading cards about products", { placeholder: "body" });
s.addNotes(`Cues (1 min):
- This is our marketing midterm project.
- You will make two trading cards, like baseball cards, but each card is about a product.
- Everything is built on the Markadex site, then printed and cut.
Extra: Ask "Who has collected trading cards?" Point out that a card's stats tell you how strong the player is. Our cards tell you how strong a product is.
Image idea: a photo of a real baseball card next to a product.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Overview" });
s.addText("Your job: two cards", { placeholder: "title" });
card(s, M, 1.9, 4.0, 5.2, C.accent1, "Real Product Card", "A real product you like");
card(s, M + 4.4, 1.9, 4.0, 5.2, C.accent2, "Boss Card", "A product you invent");
T(s, "Same 10 slots on both", { x: M + 8.9, y: 3.4, w: 2.9, h: 1.6, fontSize: 32, bold: true });
s.addNotes(`Cues (1.5 min):
- Card one is the Real Product Card: a product that already exists.
- Card two is the Boss Card: a product you invent. You are the boss of that company.
- Both cards have the same 10 slots, so you practice everything twice.
Extra: Check for understanding. "Is a Stanley cup a Real card or a Boss card?" Answer: Real, because it already exists.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Overview" });
s.addText("Real Product Card", { placeholder: "title", color: C.accent1 });
T(s, "A product that exists right now, from your interest world.", { x: M, y: 2.1, w: 8.2, h: 1.9, fontSize: 40 });
T(s, "Example: Hydro Flask 32 oz", { x: M, y: 4.6, w: 8.2, h: 0.8, fontSize: 32, bold: true, color: C.accent4 });
card(s, M + 8.6, 1.9, 3.2, 4.4, C.accent1, "Hydro Flask 32 oz");
s.addNotes(`Cues (1.5 min):
- "Interest world" means something you already care about: sports, gaming, music, beauty, cars.
- Pick something you can research. You need real reviews and real prices.
- It does not have to be expensive or famous.
Extra: The Learn tab on the site has a 10 out of 10 practice card for Hydro Flask. Show it if students need a model.
Image idea: a photo of three everyday products from different interest worlds.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Overview" });
s.addText("Boss Card", { placeholder: "title", color: C.accent2 });
T(s, [
  { text: "A product you invent and sell.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 16 } },
  { text: "Print on demand", options: { bold: true } },
  { text: " means it is printed only after someone orders it." },
], { x: M, y: 2.1, w: 8.2, h: 3.0, fontSize: 36 });
T(s, "Example: Night Grind Tee", { x: M, y: 5.4, w: 8.2, h: 0.8, fontSize: 32, bold: true, color: C.accent4 });
card(s, M + 8.6, 1.9, 3.2, 4.4, C.accent2, "Night Grind Tee");
s.addNotes(`Cues (2 min):
- Print on demand: a company like Printify prints your design on a shirt, mug or case only after a customer pays. You never hold stock.
- That is why your Boss Card math uses a base cost: the amount the print company charges you per item.
- Night Grind Tee is the example: glow-in-the-dark skate tees.
Extra: Ask "Why is print on demand less risky than ordering 500 shirts?" Expected answer: you never pay for shirts nobody buys.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Overview" });
s.addText("10 slots, 10 points a card", { placeholder: "title" });
lineScore(s, M, 2.4, "Real", 10, 0.62, 0.14, C.accent1, C.background2, C.text2);
lineScore(s, M, 3.4, "Boss", 10, 0.62, 0.14, C.accent2, C.background2, C.text2);
T(s, "20", { x: M + 9.3, y: 2.0, w: 2.6, h: 2.2, fontSize: 150, bold: true, color: C.text2, align: "right" });
T(s, "points total", { x: M + 8.3, y: 4.3, w: 3.6, h: 0.7, fontSize: 28, align: "right", color: C.accent4 });
T(s, "Each slot is all or nothing.", { x: M, y: 5.3, w: 8, h: 0.8, fontSize: 32 });
s.addNotes(`Cues (1 min):
- Each card has 10 slots. Each slot is worth 1 point. 10 plus 10 is 20.
- A slot earns its point only if it meets its rule. Half done earns 0.
- The green scoreboard on the site fills in as you go.
Extra: All or nothing is like a stolen base: you are safe or out, there is no half safe.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Overview" });
s.addText("The 10 slots", { placeholder: "title" });
const slotsL = ["Name + picture", "Trend or fad", "Niche line", "Problem + offer", "Customer"];
const slotsR = ["Demand", "Social proof", "Competition", "Twist", "Money move"];
T(s, slotsL.map((t, i) => ({ text: t, options: { bullet: { type: "number", startAt: 1, indent: 48 }, breakLine: i < 4 } })), { x: M, y: 1.95, w: 5.6, h: 4.8, fontSize: 34, paraSpaceAfter: 14 });
T(s, slotsR.map((t, i) => ({ text: t, options: { bullet: { type: "number", startAt: 6, indent: 48 }, breakLine: i < 4 } })), { x: M + 6.2, y: 1.95, w: 5.6, h: 4.8, fontSize: 34, paraSpaceAfter: 14 });
s.addNotes(`Cues (2 min):
- Slots 1 to 3 go on the front of the card. Slots 4 to 10 go on the back.
- Do not memorize this. The site shows each slot's rule right next to it.
- Slot 10 is pure math, so it is the easiest point if you check your work.
Extra: The Learn tab has three practice cards scored 3, 6 and 10 out of 10. Have students guess why the 3 lost points.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Overview" });
s.addText("Words you need", { placeholder: "title" });
const defs = [
  ["Trend", "people want it for months or years"],
  ["Fad", "hype that dies out in weeks"],
  ["Niche", "one specific group you sell to"],
  ["Social proof", "signs real people buy and like it"],
];
defs.forEach(([w, d], i) => T(s, [{ text: w + ": ", options: { bold: true, color: C.text2 } }, { text: d }], { x: M, y: 2.0 + i * 1.2, w: CW, h: 1.0, fontSize: 36, valign: "middle" }));
s.addNotes(`Cues (3 min):
- Trend: people keep wanting it over a long time. Fad: everybody wants it, then nobody does, all within a few weeks.
- Niche: not "everyone". A niche line sounds like "We sell glow tees for skaters who ride at night."
- Social proof: reviews, star ratings, a bestseller badge. Made-up reviews earn 0.
Extra: Check for understanding. "Fidget spinners in 2017: trend or fad?" Expected answer: fad, the hype lasted only a few months.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Overview" });
s.addText("Two kinds of data", { placeholder: "title" });
T(s, [{ text: "Primary", options: { bold: true, color: C.text2, breakLine: true } }, { text: "You collected it" }], { x: M, y: 2.2, w: 5.4, h: 2.4, fontSize: 44 });
T(s, "Survey, interviews", { x: M, y: 4.9, w: 5.4, h: 0.8, fontSize: 30, color: C.accent4 });
T(s, [{ text: "Secondary", options: { bold: true, color: C.text2, breakLine: true } }, { text: "Someone else collected it" }], { x: M + 6.2, y: 2.2, w: 5.6, h: 2.4, fontSize: 44 });
T(s, "Website, article, sales list", { x: M + 6.2, y: 4.9, w: 5.6, h: 0.8, fontSize: 30, color: C.accent4 });
s.addNotes(`Cues (1.5 min):
- Slot 6, Demand, needs one fact, and you must label it primary or secondary correctly.
- Primary: you asked the people yourself. Secondary: you found it somewhere someone else published it.
Extra: Check for understanding. "You read Amazon's bestseller list. Primary or secondary?" Expected answer: secondary, Amazon collected it.`);

// ---------- Directions ----------
pres.addSection({ title: "Directions" });
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Directions" });
T(s, "coachw.club/markadex", { x: M, y: 2.0, w: CW, h: 1.9, fontSize: 64, bold: true, color: C.background1, align: "center", valign: "bottom" });
s.addText("Sign in with your school Google account", { placeholder: "body" });
s.addNotes(`Cues (2 min):
- Type the address exactly. Sign in with your greermiddlecollege.org account, not a personal Gmail.
- Your work saves to your account automatically, so you can switch laptops.
- Watch the top of the page: it says Saved after each change.
Extra: If sign-in is blocked, the student's account may need the app marked as Trusted in Google Admin. Note their name and let them plan on paper meanwhile.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Directions" });
s.addText("Six phases, in order", { placeholder: "title" });
const phases = [["Pick", "your products and a card style"], ["Front", "name, photo, trend or fad"], ["Scout", "problem, offer, customer"], ["Stats", "research first, then rate"], ["Money", "your twist, then the math"], ["Print", "partner check, PDF, cut"]];
T(s, phases.map(([a, b], i) => [{ text: a + ": ", options: { bold: true, bullet: { type: "number", indent: 48 } } }, { text: b, options: { breakLine: i < 5 } }]).flat(), { x: M, y: 1.95, w: CW, h: 5.0, fontSize: 32, paraSpaceAfter: 10 });
s.addNotes(`Cues (2 min):
- These six phases match the colors in your Planning Guide.
- Plan each phase on paper first, then type it into the site.
- Do the Real card and the Boss card phase by phase, side by side.
Extra: Suggested pacing: phases 1 and 2 today, 3 and 4 next class, 5 and 6 the class after.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Directions" });
s.addText("Watch your scoreboard", { placeholder: "title" });
R(s, { x: M, y: 1.95, w: 8.3, h: 2.6, fill: { color: C.text2 } });
lineScore(s, M + 0.35, 2.35, "Real", 6, 0.52, 0.1, C.background1, "2B5E4C", "EEF5F1");
lineScore(s, M + 0.35, 3.25, "Boss", 3, 0.52, 0.1, C.background1, "2B5E4C", "EEF5F1");
T(s, "Light square = slot filled", { x: M, y: 4.9, w: 8.3, h: 0.7, fontSize: 30 });
T(s, [{ text: "Next", options: { bold: true } }, { text: " jumps to your first empty slot" }], { x: M, y: 5.7, w: 8.3, h: 0.7, fontSize: 30 });
s.addNotes(`Cues (1 min):
- The green scoreboard sits above your form. Each light square is a slot you filled in.
- Click the Next button to jump straight to what is missing.
- Filled is not the same as earned. The teacher still checks each slot against its rule.
Extra: Show the site live and fill one slot so students see a square swing in.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Directions" });
s.addText("Money move math", { placeholder: "title" });
T(s, "Real card", { x: M, y: 2.0, w: 5.6, h: 0.7, fontSize: 30, bold: true, color: C.accent1 });
T(s, "Price × 10 sold = Revenue", { x: M, y: 2.7, w: 5.6, h: 1.4, fontSize: 36 });
T(s, "$25 × 10 = $250", { x: M, y: 4.3, w: 5.6, h: 0.9, fontSize: 44, bold: true, color: C.text2 });
T(s, "Boss card", { x: M + 6.2, y: 2.0, w: 5.6, h: 0.7, fontSize: 30, bold: true, color: C.accent2 });
T(s, "Price − Base cost = Profit per item", { x: M + 6.2, y: 2.7, w: 5.6, h: 1.4, fontSize: 36 });
T(s, "$25 − $12 = $13", { x: M + 6.2, y: 4.3, w: 5.6, h: 0.9, fontSize: 44, bold: true, color: C.text2 });
s.addNotes(`Cues (2 min):
- Revenue is all the money that comes in. Profit is what you keep after paying for the product.
- Base cost is what the print-on-demand company charges you for one item.
- The site checks your math and tells you if it is off.
Extra: Check for understanding. "A hoodie sells for $40 and the base cost is $22. Profit per item?" Expected answer: $18.`);

// ---------- Finish ----------
pres.addSection({ title: "Finish" });
s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Finish" });
s.addText("Print it right", { placeholder: "title" });
T(s, ["Double-sided", "Flip on short edge", "Actual size, 100%"].map((t, i) => ({ text: t, options: { bullet: { type: "number", indent: 48 }, breakLine: i < 2 } })), { x: M, y: 2.1, w: 7.6, h: 3.8, fontSize: 44, paraSpaceAfter: 18 });
card(s, M + 8.6, 1.9, 3.2, 4.4, C.accent1, "Page 1: fronts");
s.addNotes(`Cues (1.5 min):
- Click Download print PDF. Page 1 has both fronts, page 2 has both backs.
- In the print window choose double-sided, flip on short edge (the pages are landscape), and actual size. Fit to page shrinks the cards.
- Cut on the corner marks.
Extra: Print one test copy first. If the backs land upside down, the printer was set to flip on long edge.`);

s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Finish" });
s.addText("Turn it in", { placeholder: "title" });
T(s, ["A partner checks your cards", "Click Turn in", "Changed something? Turn in again"].map((t, i) => ({ text: t, options: { bullet: { type: "number", indent: 48 }, breakLine: i < 2 } })), { x: M, y: 2.1, w: CW, h: 3.8, fontSize: 44, paraSpaceAfter: 18 });
s.addNotes(`Cues (1.5 min):
- Phase 6 has a partner check. Your partner reads both cards and you type their name.
- Turn in sends your cards to the teacher. Hand in the printed cards too.
- Turning in again replaces the old version, so fixing a mistake is fine.
Extra: Partner check questions: Is every slot filled? Does the niche line name a specific group? Does the math check out?`);

s = pres.addSlide({ masterName: "ACTIVITY", sectionTitle: "Finish" });
s.addText("Plan first: 10 minutes", { placeholder: "title" });
s.addText("Open your Planning Guide. Pick your real product.", { placeholder: "body" });
T(s, "10:00", { x: W - M - 5.0, y: 2.6, w: 5.0, h: 2.6, fontSize: 110, bold: true, color: C.background1, align: "right", valign: "middle" });
s.addNotes(`Cues (10 min, set a timer):
- Students make a copy of the Planning Guide from Classroom and fill in phase 1.
- Goal by the end: one real product picked, and two ideas for the Boss product.
- Circulate. Push vague picks ("shoes") toward specific ones ("Nike Air Force 1").
Extra: Early finishers open the Learn tab and score the practice cards.`);

s = pres.addSlide({ masterName: "DARK", sectionTitle: "Finish" });
s.addText("Trend or fad: how can you tell?", { placeholder: "title", fontSize: 64 });
s.addText("Use your real product as the example", { placeholder: "body" });
s.addNotes(`Cues (2 min):
- Exit question. Students answer out loud or on a sticky note.
- A strong answer names how long people have wanted the product.
Extra: Expected answer: a trend lasts months or years, a fad fades in weeks. Example: insulated water bottles are a trend, people have carried them to school for over 10 years.`);

(async () => {
  await pres.writeFile({ fileName: "/private/tmp/claude-501/s/061120389679/scratchpad/deck/Markadex Cards - Overview and Directions.pptx" });
  await applyTheme("/private/tmp/claude-501/s/061120389679/scratchpad/deck/Markadex Cards - Overview and Directions.pptx", THEME);
  console.log("written");
})();
