/* Teacher dashboard: turned-in cards, AI grading with the teacher's own API key, overrides, CSV. */
import {initializeApp,getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut,
  getFirestore,doc,getDoc,setDoc,getDocs,collection,serverTimestamp} from '../vendor/firebase.js';

const C = window.MD_CONFIG || {};
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KINDS = [['real', 'Real Product Card'], ['boss', 'Boss Card']];
// [slot, title, full-credit rule, half-credit examples]
const SLOTS = [
  [1, 'Name + Picture', 'A product name and a picture are both there. The Real card picture shows the product. The Boss card picture is a mockup of the invented product.', 'A name with no picture, or a picture that only loosely shows the product.'],
  [2, 'Position: Trend or Fad', 'Says Trend or Fad with a semi-reasonable reason. Students mostly had Google Trends to go on, which is hard to read, so accept any reason that loosely supports the label (for example "searches have stayed steady for years" or "it spiked and dropped"). Do not require exact timeframes.', 'A label with no real reason, or a reason that plainly contradicts the label.'],
  [3, 'Team: Niche Line', 'Follows "We sell ___ for ___" with both blanks filled. The "for" part names a group of people.', 'Only one blank filled, or a "for" group that is very broad like "everyone" or "people".'],
  [4, 'Problem + Offer', 'Names a problem or desire. The offer says what the customer gets AND what the company does.', 'A problem plus only one side of the offer, or "what the company does" given as a job title instead of an action.'],
  [5, 'Customer Scouting Report', 'Boxes picked for the customer (age, location, budget, life stage, who pays), a one-sentence customer that fits them, and a "why them".', 'Some boxes skipped, or a customer sentence or "why them" that is missing or does not fit the boxes.'],
  [6, 'Demand', 'A star rating, plus one fact labeled Primary data (the student collected it) or Secondary data (someone else collected it).', 'A fact with the wrong data label, or a rating with a weak or missing fact.'],
  [7, 'Social Proof', 'A star rating plus any example of social proof. The answer box is very small, so a short product review, quote or rating (for example "4.8 stars on Amazon" or "Love it, works great!") earns the full point. On the Boss card, honestly saying there is none yet, with a low rating, earns the point.', 'A star rating with no example, an example that is not social proof, or a made-up review on the Boss card presented as real.'],
  [8, 'Competition', 'A star rating, a named look-alike product, and a Saturated market or Sweet spot label.', 'Any two of the three parts.'],
  [9, 'Twist', 'Follows "Same idea, but ___", and the twist is different from the look-alike named in slot 8.', 'A twist that is only a small change from the look-alike, like a new color.'],
  [10, 'Money Move', 'Real card: Price x 10 sold = Revenue. Boss card: Price - Base cost = Profit per item. The math is correct.', 'The right formula and numbers entered, but the math is off.']
];
const PT = x => (+x >= 1 ? 1 : +x >= 0.5 ? 0.5 : 0);
const fmt = x => (x === 0.5 ? '½' : String(x).replace('.5', '½'));

if (!C.firebase || !C.firebase.apiKey) {
  $('#gateMsg').textContent = 'Firebase is not set up yet. Fill in config.js first (see README).';
  $('#signIn').disabled = true;
} else start();

function start() {
  const app = initializeApp(C.firebase), auth = getAuth(app), db = getFirestore(app);
  const teachers = (C.teacherEmails || []).map(e => e.toLowerCase());
  const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
  let subs = [], grades = {}, users = [], open = null;

  $('#key').value = localStorage.getItem('md.teacher.key') || '';
  if (!$('#key').value) $('#settings').open = true;
  $('#model').value = localStorage.getItem('md.teacher.model') || C.gradingModel || 'claude-sonnet-5-5';
  $('#saveKey').onclick = () => { localStorage.setItem('md.teacher.key', $('#key').value.trim()); localStorage.setItem('md.teacher.model', $('#model').value.trim()); prog('Saved.'); };
  $('#signIn').onclick = () => signInWithPopup(auth, provider).catch(e => { if (e.code !== 'auth/popup-closed-by-user') $('#gateMsg').textContent = 'Sign-in did not work. Try again.'; });
  $('#refresh').onclick = load;
  $('#gradeBtn').onclick = () => gradeMany(subs.filter(needs));
  $('#regradeAll').onclick = () => {
    if (!subs.length) return;
    if (confirm(`Regrade all ${subs.length} turn-ins with the current rules? Your score overrides and edited notes stay, and each regrade is one API call.`)) gradeMany(subs.slice());
  };
  $('#csvBtn').onclick = csv;
  $('#dClose').onclick = () => $('#detail').close();
  $('#regrade').onclick = async () => { if (open) { await gradeMany([open]); show(open); } };

  onAuthStateChanged(auth, async u => {
    if (!u) { $('#gate').hidden = false; $('#app').hidden = true; return; }
    if (!teachers.includes((u.email || '').toLowerCase())) { $('#gateMsg').textContent = `${u.email} is not on the teacher list in config.js.`; await signOut(auth); return; }
    $('#me').textContent = u.email; $('#gate').hidden = true; $('#app').hidden = false; load();
  });

  const prog = t => { $('#prog').textContent = t; };
  const needs = s => !grades[s.uid] || (grades[s.uid].v || 0) < (s.v || 0) || grades[s.uid].error;
  const when = t => t && t.toDate ? t.toDate().toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  const name = s => s.displayName || s.who || s.email;

  async function load() {
    prog('Loading...');
    const [ss, gs, us] = await Promise.all([getDocs(collection(db, 'submissions')), getDocs(collection(db, 'grades')), getDocs(collection(db, 'users'))]);
    subs = ss.docs.map(d => d.data()).sort((a, b) => name(a).localeCompare(name(b)));
    grades = {}; gs.docs.forEach(d => { grades[d.id] = d.data(); });
    users = us.docs.map(d => d.data());
    render(); prog('');
  }

  function final(g, k) {
    return (g && g[k] || []).map((x, i) => { const o = g.overrides && g.overrides[`${k}-${i + 1}`]; return o === undefined ? x.point : o; });
  }
  const sum = a => a.reduce((t, x) => t + (Number(x) || 0), 0);

  let filter = 'all';
  document.querySelector('.seg').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f;
    document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b));
    render();
  });

  // One row per student: everyone who has signed in, plus anyone who turned in.
  function roster() {
    const by = new Map();
    users.forEach(u => by.set(u.uid, { uid: u.uid, user: u, sub: null }));
    subs.forEach(s => { const r = by.get(s.uid) || { uid: s.uid, user: null, sub: null }; r.sub = s; by.set(s.uid, r); });
    const label = r => (r.sub && name(r.sub)) || (r.user && (r.user.displayName || r.user.email)) || '';
    return [...by.values()].map(r => ({ ...r, label: label(r), email: (r.user && r.user.email) || (r.sub && r.sub.email) || '' }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }
  function filledOf(r) {
    const p = r.user && r.user.progress, sn = r.sub && r.sub.snapshot;
    return k => (p && p[k]) || (sn && sn.filled && sn.filled[k]) || [];
  }
  function lineScore(r) {
    const f = filledOf(r);
    return `<div class="ls" aria-label="Real ${sum(f('real'))} of 10 filled, Boss ${sum(f('boss'))} of 10 filled">${KINDS.map(([k]) => {
      const a = f(k);
      return `<span aria-hidden="true">${k === 'real' ? 'Real' : 'Boss'}</span>${Array.from({ length: 10 }, (_, i) => `<i class="${a[i] ? 'y' : ''}"></i>`).join('')}<span class="c" aria-hidden="true">${sum(a)}</span>`;
    }).join('')}</div>`;
  }
  function status(r) {
    const s = r.sub, g = s && grades[s.uid];
    if (!s) return `<div class="st"><i></i><div>Still working<small>${r.user && r.user.updatedAt ? 'Saved ' + esc(when(r.user.updatedAt)) : 'Not saved yet'}</small></div></div>`;
    const t = esc(when(s.submittedAt)) + (s.v > 1 ? `, version ${s.v}` : '');
    if (g && g.error) return `<div class="st err"><i></i><div>Grading failed<small>${esc(g.error.slice(0, 80))}</small></div></div>`;
    if (needs(s)) return `<div class="st turned"><i></i><div>${g ? 'Changed, grade again' : 'Turned in, not graded'}<small>${t}</small></div></div>`;
    return `<div class="st graded"><i></i><div>Graded<small>Turned in ${t}</small></div></div>`;
  }

  function render() {
    const all = roster(), turned = all.filter(r => r.sub).length, fresh = subs.filter(needs).length;
    $('#count').innerHTML = all.length
      ? `<span class="num">${all.length}</span> students have started. <span class="num">${turned}</span> turned in${fresh ? `, <span class="num">${fresh}</span> to grade` : ''}.`
      : 'No students have signed in yet.';
    $('#gradeBtn').textContent = fresh ? `Grade ${fresh} turn-in${fresh > 1 ? 's' : ''}` : 'Grade turn-ins';
    $('#gradeBtn').disabled = !fresh;
    $('#regradeAll').disabled = !subs.length;
    const rows = all.filter(r => filter === 'all' || (filter === 'turned' ? r.sub : !r.sub));
    $('#rows').innerHTML = rows.length ? rows.map(r => {
      const g = r.sub && grades[r.uid], tot = g && !g.error ? sum(final(g, 'real')) + sum(final(g, 'boss')) : null;
      return `<tr data-uid="${esc(r.uid)}" tabindex="${r.sub ? 0 : -1}"><td class="who"><b>${esc(r.label)}</b><span>${esc(r.email)}</span></td><td>${lineScore(r)}</td><td class="n">${tot === null ? '<span style="color:var(--soft)">-</span>' : `<span class="num score">${tot * 5}<small>/100</small></span><small class="of20">${fmt(tot)}/20</small>`}</td><td>${status(r)}</td></tr>`;
    }).join('') : `<tr><td colspan="4" class="empty">${filter === 'turned' ? 'Nobody has turned in yet.' : filter === 'working' ? 'Everyone has turned in.' : 'Students show up here after they sign in.'}</td></tr>`;
  }
  $('#rows').addEventListener('click', e => { const tr = e.target.closest('tr[data-uid]'); const s = tr && subs.find(x => x.uid === tr.dataset.uid); if (s) show(s); });
  $('#rows').addEventListener('keydown', e => { if (e.key !== 'Enter') return; const tr = e.target.closest('tr[data-uid]'); const s = tr && subs.find(x => x.uid === tr.dataset.uid); if (s) show(s); });

  async function show(s) {
    open = s;
    $('#dName').textContent = `${name(s)}${s.v > 1 ? ` (turned in ${s.v} times)` : ''}`;
    $('#dImgs').innerHTML = '<p>Loading cards...</p>';
    if (!$('#detail').open) $('#detail').showModal();
    const rs = await getDocs(collection(db, 'submissions', s.uid, 'renders')), R = {};
    rs.docs.forEach(d => { R[d.id] = d.data().data; });
    const box = $('#dImgs'); box.textContent = '';
    for (const k of ['real-front', 'real-back', 'boss-front', 'boss-back']) {
      if (typeof R[k] !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(R[k])) continue;
      const im = new Image(); im.src = R[k]; im.alt = k.replace('-', ' '); box.appendChild(im);
    }
    if (!box.children.length) box.innerHTML = '<p>No card images in this turn-in.</p>';
    drawCols();
  }
  function drawCols() {
    const s = open, g = grades[s.uid];
    $('#dNoteBox').hidden = !g || !!g.error;
    if (g && !g.error) { $('#dNote').value = g.note || ''; $('#noteMsg').textContent = g.note ? (g.noteEdited ? 'Edited by you. The student sees this.' : 'Written by Claude. The student sees this.') : 'No feedback yet. Grade again to write some, or type your own.'; }
    $('#dCols').innerHTML = KINDS.map(([k, label]) => {
      const f = final(g, k);
      return `<div><h3>${label}: <span class="num">${g ? fmt(sum(f)) : '-'}</span>/10</h3>${SLOTS.map(([n, t], i) => {
        const x = g && g[k] && g[k][i], ov = g && g.overrides && g.overrides[`${k}-${n}`] !== undefined;
        const p = PT(f[i]);
        return `<div class="v"><button type="button" class="${p === 1 ? 'y' : p ? 'h' : ''}" data-ov="${k}-${n}" aria-label="Slot ${n}: ${p === 1 ? 'full point' : p ? 'half point' : 'no points'}. Click to change." ${g ? '' : 'disabled'}>${fmt(p)}</button><div><b>${n} ${t}</b>${ov ? '<em>your override</em>' : ''}<p>${esc(x ? x.why : 'Not graded yet.')}</p></div></div>`;
      }).join('')}</div>`;
    }).join('');
  }
  $('#dCols').addEventListener('click', async e => {
    const b = e.target.closest('[data-ov]'); if (!b || !open) return;
    const g = grades[open.uid]; if (!g) return;
    const [k, n] = b.dataset.ov.split('-'), cur = final(g, k)[n - 1];
    g.overrides = g.overrides || {}; g.overrides[b.dataset.ov] = { 1: 0.5, 0.5: 0, 0: 1 }[PT(cur)]; // cycle 1 -> ½ -> 0 -> 1
    const orig = PT(g[k][n - 1].point); if (g.overrides[b.dataset.ov] === orig) delete g.overrides[b.dataset.ov];
    await setDoc(doc(db, 'grades', open.uid), g); await publish(open.uid); drawCols(); render();
  });

  // What the student sees on their page: the coach note and the final scores (overrides included).
  async function publish(uid) {
    const g = grades[uid]; if (!g || g.error || !g.note) return;
    const real = sum(final(g, 'real')), boss = sum(final(g, 'boss'));
    await setDoc(doc(db, 'feedback', uid), { uid, v: g.v, real, boss, note: g.note, updatedAt: serverTimestamp() });
  }
  $('#noteSave').onclick = async () => {
    const g = open && grades[open.uid]; if (!g || g.error) return;
    g.note = $('#dNote').value.trim(); g.noteEdited = true;
    await setDoc(doc(db, 'grades', open.uid), g); await publish(open.uid);
    $('#noteMsg').textContent = 'Saved. The student sees this now.';
  };

  async function gradeMany(list) {
    const key = $('#key').value.trim() || localStorage.getItem('md.teacher.key');
    if (!key) { prog('Add your Anthropic API key first.'); $('#settings').open = true; $('#key').focus(); return; }
    let done = 0; $('#gradeBtn').disabled = true; $('#regradeAll').disabled = true;
    const queue = list.slice();
    const worker = async () => { while (queue.length) { const s = queue.shift(); prog(`Grading ${done + 1} of ${list.length}...`); await gradeOne(s, key); done++; } };
    await Promise.all([worker(), worker()]);
    prog(`Graded ${done}.`); $('#regradeAll').disabled = false; render();
  }

  async function gradeOne(s, key) {
    const model = $('#model').value.trim() || C.gradingModel || 'claude-sonnet-5-5';
    const snap = s.snapshot || {}, prev = grades[s.uid];
    try {
      const rs = await getDocs(collection(db, 'submissions', s.uid, 'renders')), R = {};
      rs.docs.forEach(d => { R[d.id] = d.data().data; });
      const content = [];
      for (const k of ['real-front', 'real-back', 'boss-front', 'boss-back']) {
        if (!R[k]) continue;
        content.push({ type: 'text', text: `Image: ${k}` });
        content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: R[k].split(',')[1] } });
      }
      const cards = {};
      for (const [k] of KINDS) { const c = { ...(snap.cards && snap.cards[k] || {}) }; delete c.style; delete c.color; delete c.nameStyle; delete c.rarity; delete c.number; cards[k] = c; }
      content.push({ type: 'text', text:
`Grade both trading cards against the 10 slot rules. Each slot is worth 1 point, and partial credit is allowed.
- 1 = meets the rule. Rough wording is fine, but every required part has to be there.
- 0.5 = a real attempt that gets part of the rule, or meets it with a clear mistake.
- 0 = blank, or nothing in it connects to the rule.
When you are torn between two scores, pick the one that best matches the rule. Lean higher only when the student's meaning is clear.

RULES (full credit, then examples of half credit)
${SLOTS.map(([n, t, r, h]) => `${n}. ${t}: ${r} Half credit: ${h}`).join('\n')}

SITE CHECKS
Slots the site marked incomplete (some parts left blank): ${KINDS.map(([k]) => `${k}: ${SLOTS.filter((_, i) => !((snap.filled && snap.filled[k]) || [])[i]).map(([n]) => n).join(', ') || 'none'}`).join('; ')}. These can earn at most 0.5; give 0 only if the slot is empty.
Slot 10 math: ${KINDS.map(([k]) => `${k} ${snap.math && snap.math[k] === 'ok' ? 'correct' : 'not correct'}`).join(', ')}. When the math is not correct, give 0.5 if a price and a result are entered with the right formula, otherwise 0.

THE STUDENT'S TYPED ANSWERS (JSON)
${JSON.stringify(cards, null, 1)}

Use the images to judge slot 1 (picture). Use the typed answers for everything else.
Reply with JSON only, no other text, in exactly this shape ("point" is 0, 0.5 or 1):
{"real":[{"slot":1,"point":1,"why":"..."}, ... 10 items],"boss":[... 10 items],"feedback":"..."}
"why" is one plain sentence under 20 words, written to the teacher, naming what earned the points or what cost them.
"feedback" is written straight to the student, who will read it on the site. Sound like an encouraging coach talking to a 9th or 10th grader: casual, warm, direct, short sentences, no jargon, no emoji. In 4 to 6 sentences, cover both cards: name one or two things they did well (be specific to their product), then the one or two things that cost the most points, framed as advice for their next project, not changes to make to these cards. Start those sentences with "In the future," or "Next time," and say exactly what to do differently (for example "In the future, name a specific group in your Niche Line, like 'busy parents' instead of 'everyone.'"). Do not tell them to go back and fix, change or redo these cards. Refer to slots by name (like "your Twist"), not by number. Do not mention points, scores or grades, and do not use their name.` });
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model, max_tokens: 4000, system: 'You grade a 9th and 10th grade marketing project fairly and consistently. Read each answer for what the student meant and give partial credit for real attempts, but full credit needs every required part of the rule. Do not take off points for spelling or grammar.', messages: [{ role: 'user', content }] })
      });
      if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const j = await res.json();
      const txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
      const parsed = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      const same = prev && prev.v === s.v;
      const out = { uid: s.uid, v: s.v || 1, model, gradedAt: serverTimestamp(), overrides: same ? prev.overrides || {} : {},
        note: same && prev.noteEdited ? prev.note : String(parsed.feedback || '').trim(), noteEdited: !!(same && prev.noteEdited) };
      for (const [k] of KINDS) {
        const filled = (snap.filled && snap.filled[k]) || [], ai = parsed[k] || [];
        out[k] = SLOTS.map(([n], i) => {
          const a = ai.find(x => +x.slot === n) || {};
          if (n === 10 && snap.math && snap.math[k] === 'ok') return { slot: n, point: 1, ai: PT(a.point), why: 'Math checks out.', auto: true };
          if (!filled[i]) return { slot: n, point: Math.min(PT(a.point), 0.5), why: a.why || 'Not filled in on the site.' };
          return { slot: n, point: PT(a.point), why: a.why || '' };
        });
      }
      await setDoc(doc(db, 'grades', s.uid), out);
      grades[s.uid] = { ...out, gradedAt: null };
      await publish(s.uid);
    } catch (e) {
      console.error(e);
      const err = { uid: s.uid, v: 0, error: String(e.message || e).slice(0, 300), real: prev && prev.real || [], boss: prev && prev.boss || [] };
      grades[s.uid] = err;
      prog(`Could not grade ${name(s)}: ${err.error}`);
    }
  }

  function csv() {
    const head = ['Student', 'Email', 'Turned in', 'Version', 'Real', 'Boss', 'Total (out of 20)', 'Score (out of 100)', 'Feedback', ...KINDS.flatMap(([k]) => SLOTS.map(([n]) => `${k} ${n}`))];
    const rows = subs.map(s => {
      const g = grades[s.uid], r = final(g, 'real'), b = final(g, 'boss');
      return [name(s), s.email, when(s.submittedAt), s.v || 1, g ? sum(r) : '', g ? sum(b) : '', g ? sum(r) + sum(b) : '', g ? (sum(r) + sum(b)) * 5 : '', g && g.note || '', ...r.map(Number), ...b.map(Number)];
    });
    const text = [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'Markadex grades.csv'; a.click();
  }
}
