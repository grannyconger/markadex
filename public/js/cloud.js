/* Google sign-in and cloud saving for the student page. Runs only when config.js has a Firebase apiKey. */
import {initializeApp,getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,onAuthStateChanged,signOut,
  initializeFirestore,persistentLocalCache,doc,getDoc,setDoc,deleteDoc,serverTimestamp,writeBatch} from '../vendor/firebase.js';

const C = window.MD_CONFIG || {};
if (C.firebase && C.firebase.apiKey && window.MD) start();

function start() {
  const MD = window.MD, $ = s => document.querySelector(s);
  const app = initializeApp(C.firebase);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { localCache: persistentLocalCache() });
  const domains = (C.allowedDomains || []).map(d => d.toLowerCase());
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account', ...(domains.length === 1 ? { hd: domains[0] } : {}) });
  const okDomain = e => !domains.length || domains.some(d => e.toLowerCase().endsWith('@' + d));
  const setState = (t, bad) => { const el = $('#saveState'); el.textContent = t; el.classList.toggle('bad', !!bad); };
  const readLocal = k => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  const hasWork = d => !!(d && d.cards && ['real', 'boss'].some(k => d.cards[k] && (String(d.cards[k].name || '').trim() || d.cards[k].img)));

  $('#gateBtn').addEventListener('click', async () => {
    $('#gateMsg').textContent = '';
    try { await signInWithPopup(auth, provider); }
    catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await signInWithRedirect(auth, provider);
      else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') { console.error(e); $('#gateMsg').textContent = 'Sign-in did not work. Try again, or ask Mr. Weaver.'; }
    }
  });
  getRedirectResult(auth).catch(() => {});

  let uid = null, user = null, pending = null, timer = null;
  const sent = { real: undefined, boss: undefined };

  $('#signOut').addEventListener('click', async () => { await flush(); MD.persistNow(); await signOut(auth); location.reload(); });

  onAuthStateChanged(auth, async u => {
    if (!u) { MD.gate(''); return; }
    if (!u.email || !okDomain(u.email)) { await signOut(auth); MD.gate(`Use your school Google account (${domains.map(d => '@' + d).join(' or ')}).`); return; }
    user = u; uid = u.uid;
    MD.setKey('marketdex.u.' + uid);
    $('#userName').textContent = u.displayName || u.email; $('#userBox').hidden = false; setState('Loading...');
    try {
      const [ud, pr, pb] = await Promise.all([getDoc(doc(db, 'users', uid)), getDoc(doc(db, 'photos', uid + '__real')), getDoc(doc(db, 'photos', uid + '__boss'))]);
      let data = null, fresh = false;
      if (ud.exists() && ud.data().state) {
        data = ud.data().state;
        data.cards.real.img = pr.exists() ? pr.data().data : '';
        data.cards.boss.img = pb.exists() ? pb.data().data : '';
        sent.real = data.cards.real.img; sent.boss = data.cards.boss.img;
      } else {
        fresh = true;
        data = readLocal('marketdex.u.' + uid);
        const legacy = readLocal('marketdex.v2');
        if (!hasWork(data) && hasWork(legacy) && confirm('Cards were saved on this laptop before you signed in. Bring them into your account?')) data = legacy;
      }
      MD.load(data);
      MD.setWho(u.displayName || '');
      MD.onSave = queue; MD.onTurnIn = turnIn;
      MD.ready(); setState('Saved');
      loadFeedback();
      if (fresh) queue(MD.state);
    } catch (e) {
      console.error(e);
      MD.gate('Your cards did not load. Check your internet, then refresh the page.');
    }
  });

  // Teacher feedback, once the cards are graded. Quietly does nothing if there is none.
  async function loadFeedback() {
    try {
      const [fb, sub] = await Promise.all([getDoc(doc(db, 'feedback', uid)), getDoc(doc(db, 'submissions', uid))]);
      if (fb.exists() && MD.showFeedback) MD.showFeedback(fb.data(), sub.exists() ? sub.data().v || 0 : 0);
    } catch (e) { console.warn('No feedback yet', e.code || e); }
  }

  function queue(st) { pending = st; setState('Saving...'); clearTimeout(timer); timer = setTimeout(flush, 900); }

  async function flush() {
    clearTimeout(timer);
    if (!pending || !uid) return;
    const st = pending; pending = null;
    const clean = JSON.parse(JSON.stringify(st));
    const writes = [], photoKeys = [];
    for (const k of ['real', 'boss']) {
      const img = clean.cards[k].img || '';
      clean.cards[k].img = ''; clean.cards[k].hasPhoto = !!img;
      if (img !== sent[k]) {
        photoKeys.push([k, img]);
        const ref = doc(db, 'photos', `${uid}__${k}`);
        writes.push(img ? setDoc(ref, { uid, kind: k, data: img, updatedAt: serverTimestamp() }) : deleteDoc(ref));
      }
    }
    writes.push(setDoc(doc(db, 'users', uid), { uid, email: user.email, displayName: user.displayName || '', state: clean, progress: MD.progress(), updatedAt: serverTimestamp() }));
    photoKeys.forEach(([k, img]) => { sent[k] = img; });
    try { await Promise.all(writes); if (!pending) setState('Saved'); }
    catch (e) {
      console.error(e);
      photoKeys.forEach(([k]) => { sent[k] = undefined; });
      pending = pending || st;
      setState('Not saved yet. Check your internet.', true);
      timer = setTimeout(flush, 8000);
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('beforeunload', e => { if (pending) { flush(); e.preventDefault(); } });

  async function turnIn(snap, renders) {
    await flush();
    const ref = doc(db, 'submissions', uid);
    const prev = await getDoc(ref);
    const v = (prev.exists() ? prev.data().v || 0 : 0) + 1;
    const b = writeBatch(db);
    b.set(ref, { uid, email: user.email, displayName: user.displayName || '', who: snap.who || '', snapshot: snap, v, submittedAt: serverTimestamp() });
    for (const [key, data] of Object.entries(renders)) b.set(doc(db, 'submissions', uid, 'renders', key), { data, v });
    await b.commit();
  }
}
