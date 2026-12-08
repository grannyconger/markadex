# Market Dex Cards student page: design log (2026-12-08)

## Direction
Explored 3 rough directions at the real classroom viewport (1366x657): A ballpark scoreboard, B print proof, C collector binder (design/dirs/compare.png).
Picked A: the grading checklist as a hand-hung scoreboard makes progress the second loudest thing after the card, it uses the baseball-card world the teacher asked for, and it carries to every tab. B's crop marks and CMYK patches mean nothing to 9th graders; C's binder lines read as a broken grid.

## System (tokens)
- Neutrals, one cool family: paper #fff, surface #f4f6f8, surface-2 #e9edf1, line #dce0e6, edge (control borders) #848d9a, soft text #525b68, ink #161b24. Dark: #14171d, #1b1f27, #252a34, #2c323d, #78818f, #b4bcc7, #eef1f5.
- Primary (actions only): stitch red #cf2a26, hover #b5221f.
- Material and success: scoreboard green #1c4a3a, wells #133629, plates #eef5f1, labels #b9d3c6; ok text #17734f.
- Ratings: star #e0a100, empty #a9b0ba (dark #f2b81c / #7d8594). Warn #9a5300.
- Selection = ink ring + 5% ink tint (never red, so a picked answer never reads as an error).
- Type: Archivo variable embedded (wdth 62-125). Display = 72% width 850. Sizes 14/16/18/28/44.
- Shadows: stacked 5% black layers. Radius: 10 controls, 12 tiles, 16-18 panels, 22 sleeve.
- Motion: ease-out cubic-bezier(0.32,0.72,0,1) entering, ease-in-out (0.77,0,0.175,1) in place.
  Plate swing 460ms with follow-through overshoot; score digit rolls through 3px blur 300ms; card flip 150+150ms;
  completion: foil sweep 1100ms + 1.035 scale beat 700ms; tilt on fine pointers only; reduced motion = fades only.

## Assets
No image-model API keys in this environment, so the example art is drawn in code (original): a glow-in-the-dark tee mockup at night, and a shelf of generic plush shapes (no faces, no brand characters).

## Colour (charles-color-analysis)
Before: warm red tints on selection mixed with cool greys; stars Lc 26/33; name field border Lc 28; Learn tab 99% neutral with nothing leading; Battle's navy-to-red two-stop gradient competed with its red button.
After: card loudest (73%), Save second (16%); one neutral temperature; stars Lc 44/43; borders Lc 61; scoreboard labels Lc 66; dark tokens lifted to Lc 33-36.

## Critique rounds
(see below)

### Round 1 (fresh critic, Awwwards rubric)
Score: Design 6, Usability 5.5, Creativity 6, Content 7, weighted 5.95 (judged before the big card view and practice cards existed).
Verified against the page: pins were offset by the figcaption (real bug); example mode overwrote the student's scoreboard (real bug); "answer shown before the reveal" was a capture artifact (reveal had been clicked).
Fixes, structure first:
- Scoreboard moved to a sticky banner over the form, now a two-row line score (Real over Boss) whose plates jump to slots; the example never touches it.
- "Next: n slot" plate button jumps to the first empty slot; Save turns red only at 10/10.
- Card preview 212px -> 334px at 1366x657; click or magnifier opens a big view.
- The slot being edited is spotlit on the card.
- Learn: pins measured against the card only; Real/Boss toggle, Real first to match Build.
- Compact 4-across style picker; selection uses the ink ring everywhere (switch included).
- Battle: neutral event card; innings line score (rounds = innings, one run per round).
- Motion: pendulum plate swing 600ms; score digit rolls old-out/new-in; completion staged 0/420/740ms (plate+digit, tag+Save+turn to front, holo sweep).
- Empty wells ringed to Lc 30 on the green.
Not done (would need another round): foil saved into the PNG; per-slot self-check so "filled" can become "earned"; first graded field above the fold at 1366x657 (Next button covers it).

### Practice cards (teacher request)
Low 3/10 (Nike Tech Fleece Hoodie, Real), Middle 6/10 (Paw-trait Phone Case, Boss), High 10/10 (Hydro Flask 32 oz, Real), each graded slot by slot with a one-line fix, in Learn > Score check, and as a table in the packet's Example guide tab. Art drawn in code: generic hoodie, phone case with an original cartoon dog, plain insulated bottle (no logos).
