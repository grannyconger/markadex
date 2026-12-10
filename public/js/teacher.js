/* Teacher dashboard: turned-in cards, AI grading with the teacher's own API key, overrides, CSV. */
import {initializeApp,getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut,
  getFirestore,doc,getDoc,setDoc,getDocs,collection,serverTimestamp} from '../vendor/firebase.js';

const C = window.MD_CONFIG || {};
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KINDS = [['real', 'Real Product Card'], ['boss', 'Boss Card']];
const SLOTS = [
  [1, 'Name + Picture', 'A product name and a picture are both there. The Real card picture shows the product. The Boss card picture is a mockup of the invented product.'],
  [2, 'Position: Trend or Fad', 'Says Trend or Fad, and the reason says how long people have wanted it (months or years = trend, weeks = fad). The label must match the reason.'],
  [3, 'Team: Niche Line', 'Follows "We sell ___ for ___" with both blanks filled specifically. The "for" part is a specific group, not "everyone" or "people".'],
  [4, 'Problem + Offer', 'One sentence names a problem or desire. The offer says what the customer gets AND what the company does. "What the company does" must be an action, not a job title like "has shirt makers".'],
  [5, 'Customer Scouting Report', 'One box picked in every row (age, location, budget, life stage, who pays), a one-sentence customer that matches those boxes, and a "why them" that uses one of the boxes.'],
  [6, 'Demand', 'A star rating, plus one fact labeled correctly. Primary data = the student collected it (survey, interviews). Secondary data = someone else collected it (website, article, sales list).'],
  [7, 'Social Proof', 'A star rating plus a real, believable example (reviews, ratings, bestseller badge). Made-up reviews earn 0. On the Boss card, honestly saying there is none yet, with a low rating, earns the point.'],
  [8, 'Competition', 'A star rating, a named look-alike product, and a Saturated market or Sweet spot label.'],
  [9, 'Twist', 'Follows "Same idea, but ___", and the twist is actually different from the look-alike named in slot 8.'],
  [10, 'Money Move', 'Real card: Price x 10 sold = Revenue. Boss card: Price - Base cost = Profit per item. The math is correct.']
];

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
  $('#model').value = localStorage.getItem('md.teacher.model') || C.gradingModel || 'claude-sonnet-5-5';
  $('#saveKey').onclick = () => { localStorage.setItem('md.teacher.key', $('#key').value.trim()); localStorage.setItem('md.teacher.model', $('#model').value.trim()); prog('Saved.'); };
  $('#signIn').onclick = () => signInWithPopup(auth, provider).catch(e => { if (e.code !== 'auth/popup-closed-by-user') $('#gateMsg').textContent = 'Sign-in did not work. Try again.'; });
  $('#refresh').onclick = load;
  $('#gradeBtn').onclick = () => gradeMany(subs.filter(needs));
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
  const sum = a => a.reduce((t, x) => t + (x ? 1 : 0), 0);

  function render() {
    const fresh = subs.filter(needs).length;
    $('#count').textContent = `${subs.length} turned in. ${fresh} need grading.`;
    $('#gradeBtn').textContent = fresh ? `Grade new turn-ins (${fresh})` : 'Grade new turn-ins';
    $('#gradeBtn').disabled = !fresh;
    $('#rows').innerHTML = subs.map(s => {
      const g = grades[s.uid], r = final(g, 'real'), b = final(g, 'boss');
      const dots = a => `<span class="dots">${Array.from({ length: 10 }, (_, i) => `<i class="${a[i] ? 'y' : ''}"></i>`).join('')}</span><span class="num">${g ? sum(a) : '-'}</span>`;
      const st = g && g.error ? '<span class="pill err">Error</span>' : needs(s) ? `<span class="pill new">${g ? 'Changed' : 'New'}</span>` : '<span class="pill ok">Graded</span>';
      return `<tr data-uid="${esc(s.uid)}" tabindex="0"><td class="who"><b>${esc(name(s))}</b><span>${esc(s.email)}</span></td><td>${esc(when(s.submittedAt))}${s.v > 1 ? ` <span style="color:var(--soft)">(v${s.v})</span>` : ''}</td><td>${dots(r)}</td><td>${dots(b)}</td><td class="n num" style="font-size:22px">${g ? sum(r) + sum(b) : '-'}<span style="font-size:14px;color:var(--soft)">/20</span></td><td>${st}</td></tr>`;
    }).join('');
    const done = new Set(subs.map(s => s.uid));
    const not = users.filter(u => !done.has(u.uid)).map(u => u.displayName || u.email);
    $('#missing').innerHTML = not.length ? `<b>Signed in but not turned in (${not.length}):</b> ${not.map(esc).join(', ')}` : '';
  }
  $('#rows').addEventListener('click', e => { const tr = e.target.closest('tr[data-uid]'); if (tr) show(subs.find(s => s.uid === tr.dataset.uid)); });
  $('#rows').addEventListener('keydown', e => { if (e.key === 'Enter') { const tr = e.target.closest('tr[data-uid]'); if (tr) show(subs.find(s => s.uid === tr.dataset.uid)); } });

  async function show(s) {
    open = s;
    $('#dName').textContent = `${name(s)}${s.v > 1 ? ` (turned in ${s.v} times)` : ''}`;
    $('#dImgs').innerHTML = '<p>Loading cards...</p>';
    if (!$('#detail').open) $('#detail').showModal();
    const rs = await getDocs(collection(db, 'submissions', s.uid, 'renders')), R = {};
    rs.docs.forEach(d => { R[d.id] = d.data().data; });
    $('#dImgs').innerHTML = ['real-front', 'real-back', 'boss-front', 'boss-back'].map(k => R[k] ? `<img src="${R[k]}" alt="${k.replace('-', ' ')}">` : '').join('');
    drawCols();
  }
  function drawCols() {
    const s = open, g = grades[s.uid];
    $('#dCols').innerHTML = KINDS.map(([k, label]) => {
      const f = final(g, k);
      return `<div><h3>${label}: <span class="num">${g ? sum(f) : '-'}</span>/10</h3>${SLOTS.map(([n, t], i) => {
        const x = g && g[k] && g[k][i], ov = g && g.overrides && g.overrides[`${k}-${n}`] !== undefined;
        return `<div class="v"><button type="button" class="${f[i] ? 'y' : ''}" data-ov="${k}-${n}" aria-label="Slot ${n} ${f[i] ? 'earned' : 'not earned'}. Click to change." ${g ? '' : 'disabled'}>${f[i] ? '1' : '0'}</button><div><b>${n} ${t}</b>${ov ? '<em>your override</em>' : ''}<p>${esc(x ? x.why : 'Not graded yet.')}</p></div></div>`;
      }).join('')}</div>`;
    }).join('');
  }
  $('#dCols').addEventListener('click', async e => {
    const b = e.target.closest('[data-ov]'); if (!b || !open) return;
    const g = grades[open.uid]; if (!g) return;
    const [k, n] = b.dataset.ov.split('-'), cur = final(g, k)[n - 1];
    g.overrides = g.overrides || {}; g.overrides[b.dataset.ov] = cur ? 0 : 1;
    const orig = g[k][n - 1].point; if (g.overrides[b.dataset.ov] === orig) delete g.overrides[b.dataset.ov];
    await setDoc(doc(db, 'grades', open.uid), g); drawCols(); render();
  });

  async function gradeMany(list) {
    const key = $('#key').value.trim() || localStorage.getItem('md.teacher.key');
    if (!key) { prog('Add your Anthropic API key first.'); $('#key').focus(); return; }
    let done = 0; $('#gradeBtn').disabled = true;
    const queue = list.slice();
    const worker = async () => { while (queue.length) { const s = queue.shift(); prog(`Grading ${done + 1} of ${list.length}...`); await gradeOne(s, key); done++; } };
    await Promise.all([worker(), worker()]);
    prog(`Graded ${done}.`); render();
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
`Grade both trading cards against the 10 slot rules. Each slot is worth 1 point, all or nothing.

RULES
${SLOTS.map(([n, t, r]) => `${n}. ${t}: ${r}`).join('\n')}

THE STUDENT'S TYPED ANSWERS (JSON)
${JSON.stringify(cards, null, 1)}

Use the images to judge slot 1 (picture). Use the typed answers for everything else. Slot 10 math is checked separately, so judge only whether the right formula and labels are used.
Reply with JSON only, no other text, in exactly this shape:
{"real":[{"slot":1,"point":1,"why":"..."}, ... 10 items],"boss":[... 10 items]}
"why" is one plain sentence under 20 words, written to the teacher, naming what earned or missed the point.` });
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model, max_tokens: 3000, system: 'You grade a 9th and 10th grade marketing project fairly and consistently. Follow each rule literally. Do not reward effort that does not meet the rule. Do not take off points for spelling or grammar.', messages: [{ role: 'user', content }] })
      });
      if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const j = await res.json();
      const txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
      const parsed = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      const out = { uid: s.uid, v: s.v || 1, model, gradedAt: serverTimestamp(), overrides: prev && prev.v === s.v ? prev.overrides || {} : {} };
      for (const [k] of KINDS) {
        const filled = (snap.filled && snap.filled[k]) || [], ai = parsed[k] || [];
        out[k] = SLOTS.map(([n], i) => {
          const a = ai.find(x => +x.slot === n) || {};
          if (!filled[i]) return { slot: n, point: 0, ai: a.point ? 1 : 0, why: 'Not filled in on the site.', auto: true };
          if (n === 10) { const ok = snap.math && snap.math[k] === 'ok'; return { slot: n, point: ok ? 1 : 0, ai: a.point ? 1 : 0, why: ok ? 'Math checks out.' : 'Math does not check out.', auto: true }; }
          return { slot: n, point: a.point ? 1 : 0, why: a.why || '' };
        });
      }
      await setDoc(doc(db, 'grades', s.uid), out);
      grades[s.uid] = { ...out, gradedAt: null };
    } catch (e) {
      console.error(e);
      const err = { uid: s.uid, v: 0, error: String(e.message || e).slice(0, 300), real: prev && prev.real || [], boss: prev && prev.boss || [] };
      grades[s.uid] = err;
      prog(`Could not grade ${name(s)}: ${err.error}`);
    }
  }

  function csv() {
    const head = ['Student', 'Email', 'Turned in', 'Version', 'Real', 'Boss', 'Total', ...KINDS.flatMap(([k]) => SLOTS.map(([n]) => `${k} ${n}`))];
    const rows = subs.map(s => {
      const g = grades[s.uid], r = final(g, 'real'), b = final(g, 'boss');
      return [name(s), s.email, when(s.submittedAt), s.v || 1, g ? sum(r) : '', g ? sum(b) : '', g ? sum(r) + sum(b) : '', ...r.map(Number), ...b.map(Number)];
    });
    const text = [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'Market Dex grades.csv'; a.click();
  }
}
