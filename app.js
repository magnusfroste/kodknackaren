'use strict';
// Kodknäckaren: cryptography for the most able pupils in åk 7–9. core.js (stations, stars, sound, result) stays as it is;
// this file is the content: the models, the task generators and a round engine with levels, step hints and repetition.

// ---------- the alphabet and the arithmetic ----------
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ';   // the Swedish alphabet: 29 letters
const N = ABC.length;
const ix = (c) => ABC.indexOf(c);
const md = (a, n = N) => ((a % n) + n) % n;
const caesar = (s, k) => [...s].map((c) => (ix(c) < 0 ? c : ABC[md(ix(c) + k)])).join('');
const vigenere = (s, key, dir = 1) => { let j = 0; return [...s].map((c) => { const i = ix(c); if (i < 0) return c; const r = ABC[md(i + dir * ix(key[j % key.length]))]; j++; return r; }).join(''); };
const up = (s) => s.toLocaleUpperCase('sv-SE');
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const powmod = (b, e, n) => { let r = 1n, x = BigInt(b) % BigInt(n); let k = BigInt(e); const m = BigInt(n); while (k > 0n) { if (k & 1n) r = (r * x) % m; x = (x * x) % m; k >>= 1n; } return Number(r); };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const counts = (s) => { const c = Array(N).fill(0); for (const ch of s) { const i = ix(ch); if (i >= 0) c[i]++; } return c; };
const order = (c) => [...c.keys()].sort((a, b) => c[b] - c[a] || a - b);
const uniqueTop = (s) => { const c = counts(s); const o = order(c); return c[o[0]] > c[o[1]] ? o[0] : -1; };
const sp = (s) => `<span class="code">${s}</span>`;
const steps = (k) => `${k} steg`;
const nf = (x) => x.toLocaleString('sv-SE');
const sup = (n) => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
const DAYS = ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag'];

// ---------- texts (written for the app) ----------
const LONG = [
  'Vi ses vid busshållplatsen efter skolan. Ta med laddaren och glöm inte att vi har prov i engelska på fredag, så vi kan plugga tillsammans en stund innan träningen börjar.',
  'Lösenordet till klubbens nya sida är inte svårt att gissa om man vet att tränaren älskar sin hund. Byt det innan någon annan kommer på det och skriver konstiga saker där.',
  'Kryptering betyder att man gör ett meddelande oläsligt för alla som inte har nyckeln. När du skickar ett meddelande i mobilen krypteras det ofta innan det lämnar telefonen.',
  'Den hemliga skatten ligger nedgrävd under den stora eken bakom idrottshallen. Gå tjugo steg mot norr från den röda bänken och börja gräva där marken är mjukast.',
  'Matchen i helgen blev en riktig rysare. Vi låg under med två mål i paus men vände och vann till slut med ett enda mål i sista minuten. Hela laget sprang ut på planen och firade.',
  'Under andra världskriget skickade Tyskland krypterade meddelanden genom svenska ledningar. Matematikern Arne Beurling räknade ut hur deras maskin fungerade med bara papper och penna.',
  'Den som vill skicka en hemlig lapp i klassrummet borde välja ett bättre chiffer än att bara flytta bokstäverna några steg. Det räcker med lite tålamod för att knäcka det.',
  'På lördag ska vi grilla vid sjön om det inte regnar. Ta med något att sitta på, en tröja för kvällen och gärna lite extra korv eftersom det brukar komma fler än man tror.',
  'Datorer behöver inte gissa. De provar alla nycklar på en bråkdel av en sekund och väljer den text som innehåller flest vanliga svenska ord. Därför är ett enkelt chiffer inget skydd i dag.',
  'Alla bokstäver är inte lika vanliga. I en lång svensk text dyker vissa bokstäver upp hela tiden medan andra nästan aldrig syns. Det är just det som avslöjar ett enkelt chiffer.',
].map(up);
const SHORT = ['Mamma har bakat en stor kaka', 'Skattkartan ligger i skåpet', 'Mattan låg kvar på gatan', 'Ta tåget till stan i natt', 'Kom till parken vid fontänen'].map(up);
const REF = counts(LONG.join(' '));                      // the reference profile: all the long texts together
const REF_TOTAL = REF.reduce((a, b) => a + b, 0);
const E_TEXTS = LONG.filter((t) => uniqueTop(t) === ix('E'));
const OTHER_TEXTS = LONG.filter((t) => { const u = uniqueTop(t); return u >= 0 && u !== ix('E'); });
const SENT = ['MÖT MIG VID BIBLIOTEKET', 'LÖSENORDET ÄR GLASS', 'SKATTEN LIGGER UNDER BRON', 'TRÄNINGEN ÄR INSTÄLLD I DAG', 'PROVET FLYTTAS TILL TORSDAG', 'KODEN TILL SKÅPET ÄR SJU', 'VI SES VID KIOSKEN KLOCKAN SEX'];
const WORDS = ['KOD', 'HEMLIG', 'NYCKEL', 'SKOLA', 'MOBIL', 'SPION', 'KARTA', 'BREV', 'CHIFFER', 'SÄKER', 'LÅDA', 'MÖTE', 'TYST', 'NATT', 'SKATT', 'GÅTA', 'VÄSKA', 'ÖRN', 'YXA', 'ZEBRA', 'VÅG', 'ÄLG', 'TÅG', 'XYLOFON'];

// ---------- levels ----------
const LV = [null, ['Nivå 1', 'åk 7'], ['Nivå 2', 'åk 8'], ['Nivå 3', 'åk 9'], ['Kluring', 'gymnasiet']];
const lvName = (l) => `${LV[l][0]} · ${LV[l][1]}`;

// ---------- pads: numbers and letters (touch first; a keyboard works too) ----------
let activePad = null;
document.addEventListener('keydown', (e) => {
  if (!activePad || activePad.off || !activePad.host.isConnected || e.target.closest?.('input')) return;
  const k = up(e.key);
  if (activePad.letters ? (k.length === 1 && ix(k) >= 0) : /^[0-9]$/.test(e.key)) activePad.press(k);
  else if (e.key === 'Backspace') activePad.press('del');
  else if (e.key === 'Enter') { e.preventDefault(); activePad.press('ok'); }
});
function makePad(host, { onSubmit, maxLen = 7, letters = false }) {
  let val = '';
  const keys = letters ? [...ABC, 'del', 'ok'] : ['1', '2', '3', '4', '5', 'del', '6', '7', '8', '9', '0', 'ok'];
  host.innerHTML = `<div class="pad${letters ? ' lpad' : ''}"><div class="padrow"><output class="padout" aria-live="polite">?</output></div>
    <div class="keys">${keys.map((k) => `<button type="button" class="key${k === 'ok' ? ' ok' : k === 'del' ? ' del' : ''}" data-k="${k}" aria-label="${k === 'del' ? 'Sudda' : k === 'ok' ? 'Svara' : k}">${k === 'del' ? '⌫' : k === 'ok' ? 'Svara' : k}</button>`).join('')}</div></div>`;
  const out = host.querySelector('.padout');
  const show = () => { out.textContent = val ? (letters ? val : nf(+val)) : '?'; };
  const pad = { host, letters, off: false,
    press(k) {
      if (pad.off) return;
      if (k === 'del') val = val.slice(0, -1);
      else if (k === 'ok') { if (val !== '') onSubmit(letters ? val : +val); return; }
      else if (maxLen === 1) val = k;
      else if (val.length < maxLen) val = (!letters && val === '0' ? '' : val) + k;
      show();
    },
    clear() { val = ''; show(); },
    lock() { pad.off = true; host.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
  };
  host.querySelector('.pad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) pad.press(b.dataset.k); });
  activePad = pad; show();
  return pad;
}

// ---------- the station screens ----------
const myStore = makeStore('kodknackaren:');
const reached = myStore.get('reached', {});
const klar = myStore.get('klar', {});
const SIDS = ['caesar', 'frekvens', 'klocka', 'vigenere', 'nycklar', 'quiz'];
for (const s of document.querySelectorAll('section.st')) {
  s.innerHTML = `<div class="head"><h2>${s.dataset.title}</h2><span class="lvl" id="${s.id}-lvl"></span></div>
    <div class="prog" id="${s.id}-prog"></div>
    <div class="split"><div class="taskbox card" id="${s.id}-task"></div>${s.classList.contains('nomodel') ? '' : `<div class="model card" id="${s.id}-model"></div>`}</div>`;
}
function showReach() {
  for (const id of SIDS) {
    const el = $('reach-' + id); if (!el) continue;
    el.textContent = reached[id] ? `Högsta nivå: ${LV[reached[id]][0]}${klar[id] ? ' · klar ✓' : ''}` : '';
  }
}

// ---------- the round: explore and predict first, then six tasks that climb ----------
function round({ sid, gens, n = 6, model = null, explore = null, learned = '' }) {
  const box = $(sid + '-task'), prog = $(sid + '-prog'), badge = $(sid + '-lvl');
  const startLevel = Math.max(1, Math.min(3, (reached[sid] || 1) - 1));
  let level = sid === 'quiz' ? Math.max(2, startLevel) : startLevel;
  let top = level, got = 0, hintsAll = 0, streak = 0, bestStreak = 0, idx = 0, extras = 0, lastGen = null, alive = true;
  const plan = Array.from({ length: n }, () => ({ scored: true, res: null }));
  G.cleanups.push(() => { alive = false; activePad = null; $(sid + '-model')?.querySelector('.mlock')?.remove(); model?.free(); });
  const setBadge = (l) => { badge.textContent = lvName(l); badge.classList.toggle('kluring', l === 4); };
  function drawProg() {
    const sym = { first: '✓', late: '↻', shown: '–' };
    prog.innerHTML = plan.map((s, k) => {
      const cls = s.res || (k === idx ? 'cur' : 'todo');
      const label = `${s.scored ? 'Uppgift' : 'Repetition'} ${k + 1}: ${s.res === 'first' ? 'rätt på första försöket' : s.res === 'late' ? 'rätt efter flera försök' : s.res === 'shown' ? 'lösningen visades' : k === idx ? 'nu' : 'kommer'}`;
      return `<span class="dot ${cls}${s.scored ? '' : ' rep'}" role="img" aria-label="${label}">${s.res ? sym[s.res] : k === idx ? '▸' : '·'}</span>`;
    }).join('') + (streak >= 2 ? `<span class="streak">🔥 ${streak} i rad</span>` : '');
  }
  function pickGen(lv) { const list = gens[lv]; let g = pick(list); if (list.length > 1 && g === lastGen) g = pick(list.filter((x) => x !== lastGen)); return g; }

  function showTask() {
    if (!alive) return;
    const slot = plan[idx];
    if (!slot.level) slot.level = level;
    if (!slot.gen) slot.gen = pickGen(slot.level);
    lastGen = slot.gen;
    const lv = slot.level; const t = slot.gen(lv);
    if (window.__kkDebug) window.__kkDebug.t = t;   // read only by the automated test run
    top = Math.max(top, lv); setBadge(lv); drawProg();
    $(sid + '-model')?.querySelector('.mlock')?.remove();
    if (model) { model.lock?.(true); if (t.model) t.model(model); else model.idle(); }
    const no = plan.slice(0, idx + 1).filter((s) => s.scored).length;
    box.innerHTML = `<p class="kicker">${slot.scored ? `Uppgift ${no} av ${n}` : '↻ Repetition: en liknande uppgift igen (räknas inte)'}${lv === 4 ? ' · <span class="klu">Kluring</span>' : ''}</p>
      <div class="prompt">${t.prompt}</div><div class="answer"></div><div class="hints"></div>
      <p class="feedback" aria-live="polite"></p>
      <div class="row actions"><button type="button" class="ghost hintbtn"></button><button type="button" class="primary next" hidden>Nästa</button></div>`;
    const ans = box.querySelector('.answer'), fb = box.querySelector('.feedback'), hb = box.querySelector('.hintbtn'), nx = box.querySelector('.next'), hl = box.querySelector('.hints');
    let attempts = 0, hints = 0, over = false, pad = null;
    const H = (h) => (typeof h === 'function' ? h() : h);
    const hintLabel = () => { hb.textContent = `💡 Ledtråd ${hints + 1} av ${t.hints.length}`; hb.hidden = hints >= t.hints.length; };
    hintLabel();
    hb.onclick = () => { if (over) return; hl.insertAdjacentHTML('beforeend', `<p class="hint"><b>Ledtråd ${hints + 1}:</b> ${H(t.hints[hints])}</p>`); hints++; hintsAll++; sk('hint'); hintLabel(); };
    function lockAll() { over = true; hb.hidden = true; pad?.lock(); ans.querySelectorAll('button').forEach((b) => { b.disabled = true; }); }
    function right() { if (over) return; lockAll(); G.feedback(fb, true, `<b>✓ Rätt!</b> ${H(t.why)}`); end(attempts === 0 ? 'first' : 'late'); }
    function wrong(msg) {
      if (over) return; attempts++; sk('hint');
      if (attempts >= 2) {
        lockAll(); t.reveal?.(ans);
        G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b><br><b>Så här blir det:</b> ${H(t.solution) || ''} ${H(t.why)}`);
        end('shown');
      } else G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b> Prova igen – eller ta en ledtråd.`);
      pad?.clear();
    }
    function end(res) {
      slot.res = res;
      if (slot.scored && res === 'first') got++;
      if (res === 'first') { streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0;
      if (res === 'first' && hints <= 1) level = Math.min(4, lv + 1);
      else if (res === 'shown' || attempts >= 2) level = Math.max(1, lv - 1);
      else level = lv;
      if (slot.scored && res !== 'first' && extras < 2) { plan.push({ scored: false, level: lv, gen: slot.gen, res: null }); extras++; }
      drawProg();
      nx.hidden = false; nx.textContent = idx < plan.length - 1 ? 'Nästa uppgift →' : 'Se resultatet';
      nx.onclick = () => { idx++; if (idx < plan.length) showTask(); else done(); };
    }
    const check = (v) => { const r = t.check(v); return r === true ? right() : wrong(r); };
    if (t.kind === 'num') pad = makePad(ans, { maxLen: t.maxLen || 5, onSubmit: check });
    else if (t.kind === 'letters') pad = makePad(ans, { letters: true, maxLen: t.maxLen || 1, onSubmit: check });
    else if (t.kind === 'choice') {
      ans.innerHTML = '<div class="choices"></div>'; const c = ans.firstChild;
      const opts = t.options.map((o, k) => ({ ...(typeof o === 'string' ? { t: o } : o), ok: k === 0 }));
      for (const o of shuffle(opts)) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o.t; b.dataset.ok = o.ok ? '1' : '';
        b.onclick = () => {
          if (over || b.classList.contains('wrong')) return;
          if (o.ok) { b.classList.add('right'); right(); } else { b.classList.add('wrong'); wrong(o.miss); if (over) c.querySelector('[data-ok="1"]').classList.add('right'); }
        };
        c.append(b);
      }
    } else if (t.kind === 'chips') {
      ans.innerHTML = `<div class="chips">${t.items.map((x, k) => `<button type="button" class="chip tog" data-k="${k}" aria-pressed="false">${x}</button>`).join('')}</div><button type="button" class="primary submit">Svara</button>`;
      ans.querySelectorAll('.tog').forEach((b) => { b.onclick = () => { if (!over) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }; });
      ans.querySelector('.submit').onclick = () => {
        const sel = [...ans.querySelectorAll('.tog[aria-pressed="true"]')].map((b) => t.items[+b.dataset.k]);
        if (!sel.length) { G.feedback(fb, false, 'Markera minst ett alternativ först.'); return; }
        check(sel);
      };
      t.reveal = () => ans.querySelectorAll('.tog').forEach((b) => b.setAttribute('aria-pressed', String(t.right.includes(t.items[+b.dataset.k]))));
    } else if (t.kind === 'live') {
      ans.innerHTML = `<p class="tip">${t.tip} <span class="where">Knappen <b>🔒 Lås nyckeln</b> finns under modellen.</span></p>`;
      $(sid + '-model').insertAdjacentHTML('beforeend', '<button type="button" class="primary lock mlock">🔒 Lås nyckeln</button>');
      const lk = $(sid + '-model').querySelector('.mlock');
      lk.onclick = () => { if (over) return; check(t.read(model)); if (over) lk.remove(); fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    }
  }

  function done() {
    const bonus = hintsAll === 0 && got >= n - 2 ? 1 : 0;
    reached[sid] = Math.max(reached[sid] || 0, top); myStore.set('reached', reached);
    if (bestStreak >= 4) { klar[sid] = true; myStore.set('klar', klar); }
    badge.textContent = `Högsta nivå: ${LV[top][0]}`; badge.classList.toggle('kluring', top === 4); drawProg();
    $(sid + '-model')?.querySelector('.mlock')?.remove(); model?.free();
    G.finish(sid, got + bonus, n + 1, box, `stjärnor<br><span class="sub">${got} av ${n} rätt på första försöket${bonus ? ' + 1 ⭐ för att du klarade dig utan ledtrådar' : hintsAll ? ` · ${hintsAll} ${hintsAll === 1 ? 'ledtråd' : 'ledtrådar'}` : ''}. Högsta nivå: <b>${lvName(top)}</b>.${bestStreak >= 4 ? ' Stationen är klar ✓ (minst fyra rätt i rad).' : ' Fyra rätt i rad gör stationen klar.'}</span>
      <p class="learned"><b>Det här kan du nu:</b> ${learned}</p>`);
    showReach();
  }

  function startExplore() {
    model.free(); badge.textContent = 'Utforska'; badge.classList.remove('kluring'); prog.innerHTML = '';
    box.innerHTML = `<p class="kicker">Utforska först</p><div class="prompt">${explore.text}</div>
      <div class="predict"><p class="pq"><b>Förutsäg:</b> ${explore.q}</p><div class="choices"></div><p class="feedback" aria-live="polite"></p></div>
      <button type="button" class="primary go">Starta utmaningen →</button>`;
    const c = box.querySelector('.choices'), fb = box.querySelector('.feedback'); let said = false;
    explore.options.forEach((o, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o; b.dataset.ok = k ? '' : '1';
      b.onclick = () => {
        if (said) return; said = true;
        c.querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
        if (k) b.classList.add('wrong');
        fb.className = 'feedback ' + (k ? 'no' : 'ok');
        fb.innerHTML = `${k ? '<b>Inte riktigt – men bra att du gissade först.</b>' : '<b>✓ Bra förutsägelse!</b>'} ${explore.why}`;
      };
      c.append(b);
    });
    shuffle([...c.children]).forEach((b) => c.append(b));
    box.querySelector('.go').onclick = () => showTask();
  }
  if (explore && model) startExplore(); else showTask();
}

// =========================================================================================
// Models: each is a small lab the pupil plays with before (and during) the tasks
// =========================================================================================

// Turning the wheel: buttons step one letter; dragging the inner ring turns it like a real cipher disk
function CaesarModel(el) {
  const step = 360 / N;
  const ring = (r, cls, f) => ABC.split('').map((c, i) => `<text class="${cls}" data-i="${i}" transform="rotate(${i * step}) translate(0 ${-r})" text-anchor="middle" dominant-baseline="central">${f ? f(c) : c}</text>`).join('');
  el.innerHTML = `<p class="tlabel">Caesarhjulet <span class="tsub">– yttre ring: klartext, inre ring: chiffer</span></p>
    <svg class="wheel" viewBox="-160 -160 320 320" role="img" aria-label="Chifferhjul med två ringar">
      <circle r="156" class="disk outer"/><circle r="118" class="disk inner"/><circle r="82" class="disk hub"/>
      <path class="mark" d="M-15 -157 L15 -157 L15 -84 L-15 -84 Z"/>
      <g class="outer">${ring(137, 'lo')}</g>
      <g class="inner" style="transform:rotate(0deg)">${ring(100, 'li')}</g>
      <text class="hubtxt" y="-6" text-anchor="middle">nyckel</text><text class="hubnum" y="30" text-anchor="middle">0</text>
    </svg>
    <div class="row wctl"><button type="button" class="ghost turn" data-d="-1" aria-label="Vrid ett steg bakåt">◀</button><output class="kout">Nyckel 0: A → A</output><button type="button" class="ghost turn" data-d="1" aria-label="Vrid ett steg framåt">▶</button></div>
    <div class="crack" hidden><p class="tlabel">Chiffertext</p><p class="ctext"></p><p class="tlabel">Läst med nyckel <span class="ck">0</span></p><p class="ptext"></p></div>
    <label class="mine"><span class="tlabel">Ditt eget meddelande</span><input type="text" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Skriv något hemligt" aria-label="Ditt eget meddelande"></label>
    <p class="mout" aria-live="polite"></p>`;
  const svg = el.querySelector('svg'), inner = el.querySelector('g.inner'), kout = el.querySelector('.kout'), hub = el.querySelector('.hubnum');
  const input = el.querySelector('input'), mout = el.querySelector('.mout'), crackBox = el.querySelector('.crack');
  let turn = 0, onChange = null, cipher = '';
  const key = () => md(turn);
  function paint(anim = true) {
    inner.style.transition = anim ? 'transform .25s ease' : 'none';
    inner.style.transform = `rotate(${-turn * step}deg)`;
    const k = key(); hub.textContent = k;
    kout.textContent = `Nyckel ${k}: A → ${ABC[k]}`;
    el.querySelectorAll('.lo,.li').forEach((t) => t.classList.remove('hi'));
    el.querySelector('.lo[data-i="0"]').classList.add('hi'); el.querySelector(`.li[data-i="${k}"]`).classList.add('hi');
    const msg = up(input.value);
    mout.innerHTML = msg.trim() ? `Krypterat: ${sp(caesar(msg, k))}` : '';
    if (cipher) { el.querySelector('.ck').textContent = k; el.querySelector('.ptext').innerHTML = sp(caesar(cipher, -k)); }
    onChange?.(k);
  }
  el.querySelectorAll('.turn').forEach((b) => b.addEventListener('click', () => { turn += +b.dataset.d; paint(); }));
  input.addEventListener('input', () => paint(false));
  // drag: the angle of the finger around the centre turns the inner ring
  let drag = null;
  const angle = (e) => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  svg.addEventListener('pointerdown', (e) => { drag = { a: angle(e), t: turn }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return; let d = angle(e) - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
    const t = drag.t - Math.round(d / step); if (t !== turn) { turn = t; paint(false); }
    if (Math.abs(d) > 150) drag = { a: angle(e), t: turn };
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);
  const m = {
    get key() { return key(); },
    set(k) { turn = k; paint(false); },
    crack(c) { cipher = c; crackBox.hidden = false; el.querySelector('.ctext').innerHTML = sp(c); paint(false); },
    idle() { cipher = ''; crackBox.hidden = true; onChange = null; m.set(0); },
    lock(on) { el.querySelector('.mine').hidden = on; mout.hidden = on; },
    free() { m.idle(); m.lock(false); },
  };
  m.idle();
  return m;
}

// The bar chart of a cipher text, the reference profile on top, and a key slider that reads the text
function FreqModel(el) {
  const W = 29 * 20;
  el.innerHTML = `<p class="tlabel">Chiffertext</p><p class="ctext ftext"></p>
    <p class="tlabel">Bokstäverna i chiffret <span class="tsub">– staplar: chiffret · prickar: svensk text flyttad med nyckeln</span></p>
    <svg class="bars" viewBox="0 0 ${W} 244" role="img" aria-label="Stapeldiagram över bokstäverna i chiffertexten"></svg>
    <p class="toplist"></p>
    <div class="row wctl"><button type="button" class="ghost turn" data-d="-1" aria-label="Nyckel ett mindre">◀</button>
      <label class="slab"><span class="kout">Nyckel 0</span><input type="range" min="0" max="28" value="0" aria-label="Prova nyckel"></label>
      <button type="button" class="ghost turn" data-d="1" aria-label="Nyckel ett större">▶</button></div>
    <p class="tlabel">Läst med nyckel <span class="ck">0</span></p><p class="ptext ftext"></p>`;
  const svg = el.querySelector('svg'), range = el.querySelector('input'), kout = el.querySelector('.kout');
  let text = '', onChange = null;
  function paint() {
    const k = +range.value; const c = counts(text); const tot = c.reduce((a, b) => a + b, 0) || 1;
    const max = Math.max(0.16, ...c.map((v) => v / tot));
    const h = (p) => 200 * p / max;
    el.querySelector('.ctext').innerHTML = sp(text);
    let s = '';
    c.forEach((v, i) => { const y = 210 - h(v / tot); s += `<rect class="bar" x="${i * 20 + 3}" y="${y}" width="14" height="${210 - y}" rx="2"/>`; });
    // the reference profile, moved k steps: plain letter p sits over cipher letter p + k
    REF.forEach((v, p) => { const x = md(p + k) * 20 + 10; const y = 210 - h(v / REF_TOTAL); s += `<circle class="refdot${p === 4 ? ' e' : ''}" cx="${x}" cy="${y}" r="${p === 4 ? 6 : 4}"/>`; });
    ABC.split('').forEach((ch, i) => { s += `<text class="blab${i === md(4 + k) ? ' e' : ''}" x="${i * 20 + 10}" y="234" text-anchor="middle">${ch}</text>`; });
    s += `<line class="axis" x1="0" x2="${W}" y1="210.5" y2="210.5"/>`;
    svg.innerHTML = s;
    const o = order(c).filter((i) => c[i] > 0).slice(0, 5);
    el.querySelector('.toplist').innerHTML = text ? `Vanligast i chiffret: ${o.map((i) => `<b>${ABC[i]}</b> ${c[i]}`).join(' · ')}` : '';
    kout.textContent = `Nyckel ${k}: E → ${ABC[md(4 + k)]}`;
    el.querySelector('.ck').textContent = k;
    el.querySelector('.ptext').innerHTML = sp(caesar(text, -k));
    onChange?.(k);
  }
  range.addEventListener('input', paint);
  el.querySelectorAll('.turn').forEach((b) => b.addEventListener('click', () => { range.value = md(+range.value + +b.dataset.d); paint(); }));
  const m = {
    get key() { return +range.value; },
    set(k) { range.value = md(k); paint(); },
    load(t, k = 0) { text = t; range.value = k; paint(); },
    idle() { m.load(caesar(LONG[3], 9)); },
    free() { m.load(caesar(pick(LONG), ri(3, 25))); },
  };
  m.free();
  return m;
}

// A clock with n places (0 … n − 1). Steps forward wrap round: that is "mod n"
function ClockModel(el) {
  el.innerHTML = `<p class="tlabel">Klockräknaren</p>
    <svg class="clock" viewBox="-150 -150 300 300" role="img" aria-label="Klocka med n platser"></svg>
    <p class="ceq" aria-live="polite"></p>
    <div class="row cbtns"><button type="button" class="ghost cs" data-s="1">+1</button><button type="button" class="ghost cs" data-s="5">+5</button><button type="button" class="ghost cs" data-s="10">+10</button><button type="button" class="ghost cs" data-s="100">+100</button><button type="button" class="ghost cs" data-s="0" aria-label="Börja om">↺</button></div>
    <label class="sl"><span>Platser på klockan: <b class="vn"></b></span><input type="range" class="rn" min="2" max="29" aria-label="Antal platser på klockan"></label>`;
  const svg = el.querySelector('svg'), eq = el.querySelector('.ceq'), rn = el.querySelector('.rn');
  let n = 12, start = 0, walked = 0;
  function paint() {
    el.querySelector('.vn').textContent = n; rn.value = n;
    const at = md(start + walked, n); const R = 112;
    let s = `<circle r="140" class="face"/>`;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI; const x = Math.sin(a) * R, y = -Math.cos(a) * R;
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n > 20 ? 12 : 15}" class="pl${i === at ? ' at' : ''}${i === start ? ' st' : ''}"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="pn${i === at ? ' at' : ''}" text-anchor="middle" dominant-baseline="central">${i}</text>`;
    }
    const a = (at / n) * 2 * Math.PI;
    s += `<line class="hand" x1="0" y1="0" x2="${(Math.sin(a) * (R - 26)).toFixed(1)}" y2="${(-Math.cos(a) * (R - 26)).toFixed(1)}"/><circle r="7" class="hub"/>`;
    svg.innerHTML = s;
    const tot = start + walked, q = Math.floor(tot / n);
    eq.innerHTML = `Start ${start} + ${walked} steg = ${tot} = ${q} · ${n} + <b>${md(tot, n)}</b><br>Klockan står på <b>${at}</b> &nbsp;(${tot} mod ${n} = ${at})`;
  }
  el.querySelectorAll('.cs').forEach((b) => b.addEventListener('click', () => { const s = +b.dataset.s; if (s) walked += s; else walked = 0; paint(); }));
  rn.addEventListener('input', () => { n = +rn.value; start = Math.min(start, n - 1); paint(); });
  const m = {
    load(nn, s = 0) { n = nn; start = s; walked = 0; paint(); },
    idle() { m.load(12, 0); },
    free() { m.load(12, 0); },
  };
  m.free();
  return m;
}

// Vigenère: the key word repeats under the message; every column has its own Caesar shift
function VigModel(el) {
  el.innerHTML = `<p class="tlabel">Vigenère-tabellen</p>
    <div class="vin"><label><span class="tlabel">Nyckelord</span><input type="text" class="vk" maxlength="8" autocomplete="off" spellcheck="false" aria-label="Nyckelord"></label>
    <label><span class="tlabel">Meddelande</span><input type="text" class="vm" maxlength="24" autocomplete="off" spellcheck="false" aria-label="Meddelande"></label></div>
    <div class="vgrid" role="img" aria-label="Tabell: klartext, nyckel, steg och chiffer"></div>
    <p class="vnote"></p>`;
  const vk = el.querySelector('.vk'), vm = el.querySelector('.vm'), grid = el.querySelector('.vgrid'), note = el.querySelector('.vnote');
  function paint() {
    const key = [...up(vk.value)].filter((c) => ix(c) >= 0).join('') || 'A';
    const msg = [...up(vm.value)].filter((c) => ix(c) >= 0).join('');
    let j = 0; const cols = [];
    for (const c of msg) { const k = key[j % key.length]; const pos = j % key.length; cols.push(`<div class="vc p${pos % 4}"><span class="r0">${c}</span><span class="r1">${k}</span><span class="r2">+${ix(k)}</span><span class="r3">${ABC[md(ix(c) + ix(k))]}</span></div>`); j++; }
    grid.innerHTML = msg ? `<div class="vc lab"><span class="r0">klar</span><span class="r1">nyckel</span><span class="r2">steg</span><span class="r3">chiffer</span></div>${cols.join('')}` : '<p class="tip">Skriv ett meddelande.</p>';
    // same plain letter, different cipher letters?
    const seen = {}; let shown = '';
    [...msg].forEach((c, i) => { (seen[c] = seen[c] || new Set()).add(ABC[md(ix(c) + ix(key[i % key.length]))]); });
    for (const [c, s] of Object.entries(seen)) if (s.size > 1) { shown = `Samma bokstav ${sp(c)} blir ${[...s].map(sp).join(' och ')} – därför avslöjar staplarna mindre.`; break; }
    note.innerHTML = shown || (key.length === 1 ? 'Ett nyckelord med en bokstav är ett vanligt Caesarchiffer.' : '');
  }
  vk.addEventListener('input', paint); vm.addEventListener('input', paint);
  const m = {
    load(key, msg) { vk.value = key; vm.value = msg || 'EXEMPEL'; paint(); },
    idle() { m.load('KOD', 'HEMLIGHETEN'); },
    lock(on) { vk.disabled = vm.disabled = on; el.classList.toggle('locked', on); },
    free() { m.lock(false); m.load('KOD', 'ANNA HAR EN BANAN'); },
  };
  m.free();
  return m;
}

// Mini-RSA with small numbers: a public key (n, e) locks, the secret d opens
const RSA = [{ p: 3, q: 11, e: 3, d: 7 }, { p: 3, q: 17, e: 3, d: 11 }, { p: 5, q: 11, e: 3, d: 27 }];
function RsaModel(el) {
  el.innerHTML = `<p class="tlabel">Mini-RSA <span class="tsub">– små tal, samma idé som på riktigt</span></p>
    <div class="tabs" role="tablist">${RSA.map((k, i) => `<button type="button" class="tab" role="tab" data-i="${i}" aria-selected="false">n = ${k.p * k.q}</button>`).join('')}</div>
    <div class="keys2"><p class="pub">🔓 <b>Allmän nyckel</b> (alla får se): <span class="kv"></span></p><p class="sec">🔑 <b>Hemlig nyckel</b> (bara mottagaren): <span class="kd"></span></p></div>
    <label class="sl"><span>Meddelande m = <b class="vm"></b></span><input type="range" class="rm" min="2" aria-label="Meddelandet m"></label>
    <div class="flow"><p class="f1"></p><p class="f2"></p></div>
    <p class="fnote"></p>`;
  const rm = el.querySelector('.rm'); let K = RSA[0];
  function paint() {
    const n = K.p * K.q, m = +rm.value, c = powmod(m, K.e, n), back = powmod(c, K.d, n);
    el.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(RSA[+b.dataset.i] === K)));
    el.querySelector('.kv').innerHTML = `n = ${n}, e = ${K.e}`;
    el.querySelector('.kd').innerHTML = `d = ${K.d}`;
    el.querySelector('.vm').textContent = m; rm.max = n - 1;
    el.querySelector('.f1').innerHTML = `Låsa: c = m${sup(K.e)} mod n = ${m}${sup(K.e)} mod ${n} = ${nf(m ** K.e)} mod ${n} = <b>${c}</b>`;
    el.querySelector('.f2').innerHTML = `Öppna: c${sup(K.d)} mod n = ${c}${sup(K.d)} mod ${n} = <b>${back}</b> ${back === m ? '✓ tillbaka till m' : ''}`;
    el.querySelector('.fnote').innerHTML = `Bara den som vet att ${n} = ${K.p} · ${K.q} kan räkna fram d. Med ett tal på flera hundra siffror känner ingen till något snabbt sätt att hitta faktorerna.`;
  }
  el.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { K = RSA[+b.dataset.i]; rm.value = Math.min(+rm.value, K.p * K.q - 1); paint(); }));
  rm.addEventListener('input', paint);
  const m = {
    get m() { return +rm.value; },
    load(i, msg = 4) { K = RSA[i]; rm.max = K.p * K.q - 1; rm.value = msg; paint(); },
    idle() { m.load(0, 4); },
    free() { m.load(0, 4); },
  };
  m.free();
  return m;
}

// =========================================================================================
// Task generators. Each returns { kind, prompt, check → true | a message about THIS mistake, hints (nudge → method →
// worked step), solution, why }. Letters are answered on the letter pad, numbers on the number pad.
// =========================================================================================
const mc = (item) => ({ kind: 'choice', prompt: item.q, options: item.o, hints: item.h, why: item.why, solution: '' });
const L = (c) => `<b class="lt">${c}</b>`;

// ---- Caesar ----
function caesarWord(lv) {
  // level 1: no wrap past Ö; level 2 and up: a word that wraps round
  for (;;) {
    const w = pick(WORDS), k = lv === 1 ? ri(1, 6) : ri(3, 12);
    const wraps = [...w].some((c) => ix(c) + k >= N);
    if ((lv === 1 && !wraps) || (lv > 1 && wraps)) return { w, k };
  }
}
function gEncLetter(lv) {
  const { w, k } = caesarWord(lv); const p = w[0], c = caesar(p, k);
  return { kind: 'letters', maxLen: 1, answer: c,
    prompt: `Nyckel <b>${k}</b>: varje bokstav flyttas ${steps(k)} framåt i alfabetet (A B C … X Y Z Å Ä Ö). Vad blir ${L(p)}?`,
    check: (v) => v === c || (v === caesar(p, -k) ? 'Du gick bakåt. Att kryptera är att gå framåt.' : `${p} flyttat ${steps(k)} blir inte ${v}. Räkna en bokstav i taget.`),
    hints: ['Vrid hjulet till nyckeln och läs under bokstaven på den yttre ringen.', `Räkna ${k} bokstäver framåt från ${p}.`, `${p} → ${[...Array(k)].map((_, i) => ABC[md(ix(p) + i + 1)]).join(' → ')}`],
    solution: `${p} → ${c}.`, why: `${p} har plats ${ix(p)} (A = 0). ${ix(p)} + ${k} = ${ix(p) + k}${ix(p) + k >= N ? `, och efter Ö börjar vi om: ${ix(p) + k} − 29 = ${md(ix(p) + k)}` : ''} → ${c}.` };
}
function gEncWord(lv) {
  const { w, k } = caesarWord(lv); const c = caesar(w, k);
  return { kind: 'letters', maxLen: w.length, answer: c,
    prompt: `Kryptera ordet ${sp(w)} med nyckel <b>${k}</b>.`,
    check: (v) => v === c || (v === caesar(w, -k) ? 'Du flyttade bakåt – kryptering går framåt.' : v.length !== w.length ? `Ordet ska ha ${w.length} bokstäver.` : `Någon bokstav blev fel: ${[...v].map((x, i) => (x === c[i] ? '✓' : '✗')).join(' ')}. ${lv > 1 ? 'Tänk på att alfabetet börjar om efter Ö.' : ''}`),
    hints: ['Gör en bokstav i taget. Hjulet hjälper om du vrider det till nyckeln.', lv > 1 ? 'Efter Ö kommer A igen – alfabetet är en ring med 29 bokstäver.' : `Varje bokstav flyttas ${steps(k)}.`, `Första bokstaven: ${w[0]} → ${c[0]}.`],
    solution: `${sp(w)} → ${sp(c)}.`, why: `Varje bokstav flyttas ${steps(k)}: ${[...w].map((x, i) => `${x}→${c[i]}`).join(', ')}. Alfabetet är en ring: plats (x + ${k}) mod 29.` };
}
function gDecWord(lv) {
  const { w, k } = caesarWord(lv); const c = caesar(w, k);
  return { kind: 'letters', maxLen: w.length, answer: w,
    prompt: `Ett ord har krypterats med nyckel <b>${k}</b> och blev ${sp(c)}. Vilket var ordet?`,
    check: (v) => v === w || (v === caesar(c, k) ? 'Du krypterade en gång till. För att få tillbaka ordet går du bakåt.' : `Det är inte rätt ord. Gå ${steps(k)} bakåt för varje bokstav.`),
    hints: ['Avkryptera = gör kryptering baklänges.', `Flytta varje bokstav ${steps(k)} bakåt. Före A kommer Ö.`, `Första bokstaven: ${c[0]} → ${w[0]}.`],
    solution: `${sp(c)} → ${sp(w)}.`, why: `Avkryptering med nyckel ${k} är samma sak som kryptering med nyckel 29 − ${k} = ${N - k}. Att gå ${k} bakåt på en ring med 29 platser är som att gå ${N - k} framåt.` };
}
function gFindKey(lv) {
  const k = lv === 1 ? ri(2, 8) : ri(9, 27); let p;
  do p = ri(0, N - 1); while (lv === 1 ? p + k >= N : p + k < N);
  const c = ABC[md(p + k)];
  return { kind: 'num', maxLen: 2,
    prompt: `I ett Caesarchiffer blev ${L(ABC[p])} till ${L(c)}. Vilken är nyckeln (0–28)?`,
    check: (v) => v === k || (v === md(-k) ? `Du räknade från ${c} till ${ABC[p]}. Nyckeln är hur långt man går från klartext till chiffer.` : v > 28 ? 'Nyckeln är mellan 0 och 28.' : `Med nyckel ${v} blir ${ABC[p]} till ${ABC[md(p + v)]}.`),
    hints: ['Hur många steg är det från den första bokstaven till den andra?', `Använd platserna: A = 0, B = 1 … Ö = 28. ${ABC[p]} = ${p} och ${c} = ${ix(c)}.`, `${ix(c)} − ${p} = ${ix(c) - p}${ix(c) - p < 0 ? ` – negativt, så lägg till 29: ${ix(c) - p} + 29 = ${k}` : ''}.`],
    solution: `Nyckel ${k}.`, why: `Nyckel = (chiffer − klartext) mod 29 = (${ix(c)} − ${p}) mod 29 = ${k}.` };
}
function gCrackLive() {
  const s = pick(SENT), k = ri(3, 26), c = caesar(s, k);
  return { kind: 'live', answer: k, model: (m) => { m.crack(c); }, read: (m) => m.key,
    prompt: `<b>Knäck det!</b> Någon har skickat ${sp(c)}. Nyckeln är okänd. Vrid hjulet tills texten blir svenska.`,
    tip: 'Raden "Läst med nyckel" under hjulet ändras när du vrider. Lås när du kan läsa meddelandet.',
    check: (v) => v === k || `Med nyckel ${v} blir det ${sp(caesar(c, -v).slice(0, 14))}… – inte svenska än.`,
    hints: ['Det finns bara 28 nycklar som ändrar något. Pröva dem en i taget.', 'Ett snabbare sätt: korta ord som "I", "ÄR" och "VID" är vanliga. Vilken nyckel gör ett kort ord till ett riktigt ord?', `Den första bokstaven ${c[0]} ska bli ${s[0]}.`],
    solution: `Nyckel ${k}: ${sp(s)}.`, why: `Med bara 28 nycklar att pröva är ett Caesarchiffer lätt att knäcka med "rå kraft". Du kan också gissa ett ord – det är två olika vägar till samma svar.` };
}
function gCompose(lv) {
  const a = ri(4, 20), b = ri(10, 25), t = lv === 4 ? ri(3, 4) : 0;
  if (lv === 4) {
    const k = ri(8, 15), r = md(t * k);
    return { kind: 'num', maxLen: 2,
      prompt: `Lisa krypterar ett meddelande med nyckel <b>${k}</b> – och sedan krypterar hon resultatet ${t === 3 ? 'två' : 'tre'} gånger till med samma nyckel. Vilken <b>enda</b> nyckel (0–28) ger samma resultat?`,
      check: (v) => v === r || (v === t * k ? `${t * k} är rätt tänkt, men nycklarna går bara till 28. Räkna mod 29.` : `Hon krypterar ${t} gånger totalt. Hur många steg är det?`),
      hints: ['Varje kryptering flyttar alla bokstäver lika långt.', `${t} gånger ${k} steg är ${t * k} steg.`, `${t * k} steg på en ring med 29 platser: ${t * k} − ${Math.floor(t * k / N) * N} = ${r}.`],
      solution: `${t} · ${k} = ${t * k}, och ${t * k} mod 29 = ${r}.`, why: `Att kryptera flera gånger med Caesar gör det inte säkrare: det blir bara ett nytt Caesarchiffer med nyckel (${t} · ${k}) mod 29 = ${r}.` };
  }
  const r = md(a + b);
  return { kind: 'num', maxLen: 2,
    prompt: `Ett meddelande krypteras först med nyckel <b>${a}</b> och sedan med nyckel <b>${b}</b>. Vilken <b>enda</b> nyckel (0–28) gör samma sak?`,
    check: (v) => v === r || (v === a + b ? `${a + b} steg är rätt, men nycklarna går bara till 28. Efter Ö börjar det om.` : `Lägg ihop stegen.`),
    hints: ['Båda krypteringarna flyttar framåt.', `${a} + ${b} = ${a + b} steg.`, `29 steg är ett helt varv och ändrar ingenting. ${a + b} − 29 = ${r}.`],
    solution: `(${a} + ${b}) mod 29 = ${r}.`, why: `Två Caesarchiffer efter varandra är ett Caesarchiffer: nycklarna adderas mod 29. Dubbel kryptering ger alltså ingen extra säkerhet.` };
}
const CAESAR_MC = [
  { q: 'Hur många nycklar finns det som verkligen ändrar en text, med vårt alfabet på 29 bokstäver?',
    o: ['28', { t: '29', miss: 'Nyckel 0 flyttar ingenting – texten blir oförändrad.' }, { t: '26', miss: 'Det gäller engelska alfabetet. Vårt har Å, Ä och Ö också.' }, { t: 'Oändligt många', miss: 'Nyckel 29 är ett helt varv – samma som 0. Nyckel 30 är samma som 1.' }],
    h: ['Vad gör nyckel 0? Vad gör nyckel 29?', 'Efter 29 steg är man tillbaka där man började.'], why: 'Nycklarna 1–28 ändrar texten. Nyckel 0 (och 29, 58 …) lämnar den som den är. Därför räcker det att pröva 28 nycklar för att knäcka ett Caesarchiffer.' },
  { q: 'Julius Caesar ska ha använt nyckel 3. Varför är det dåligt att använda samma nyckel hela tiden?',
    o: ['Den som har knäckt ett meddelande kan läsa alla', { t: 'Bokstäverna tar slut', miss: 'Alfabetet är en ring – det tar aldrig slut.' }, { t: 'Nyckel 3 är för stor', miss: 'Storleken spelar ingen roll – alla 28 nycklar är lika lätta att pröva.' }, { t: 'Det är inte dåligt', miss: 'Tänk på vad som händer när fienden har knäckt ett enda brev.' }],
    h: ['Vad händer när någon har listat ut nyckeln en gång?'], why: 'Ett chiffer där samma nyckel används hela tiden faller helt när nyckeln läcker. Därför byter riktiga system nycklar ofta – ibland för varje meddelande.' },
];
const ROT_MC = { q: 'På engelska (26 bokstäver) finns ROT13: krypterar man två gånger med nyckel 13 är man tillbaka. Finns en sådan nyckel (inte 0) för vårt alfabet med 29 bokstäver?',
  o: ['Nej – 2 · nyckeln måste bli ett helt antal varv, och 29 är udda', { t: 'Ja, nyckel 14', miss: '2 · 14 = 28, inte 29. Ett steg kvar.' }, { t: 'Ja, nyckel 15', miss: '2 · 15 = 30, ett steg för långt.' }, { t: 'Ja, nyckel 29', miss: 'Nyckel 29 är samma som 0 – den ändrar inget alls.' }],
  h: ['Två krypteringar med nyckel k flyttar 2k steg.', 'För att vara tillbaka måste 2k vara 29, 58 … – en multipel av 29.', 'Kan 2k vara 29 för ett heltal k?'],
  why: 'Det behövs 2k = 29 · (ett heltal). 26 är jämnt, så 2 · 13 = 26 fungerar. 29 är ett udda primtal, så 2k blir aldrig en multipel av 29 om inte k själv är det – och då är k samma som 0.' };
function gInverse() {
  const k = ri(3, 26), r = N - k;
  return { kind: 'num', maxLen: 2,
    prompt: `Du har ett chifferhjul som <b>bara kan kryptera</b> (vrida framåt). Ett meddelande är krypterat med nyckel <b>${k}</b>. Vilken nyckel ska du kryptera med för att få tillbaka klartexten?`,
    check: (v) => v === r || (v === k ? 'Då flyttar du ännu längre bort.' : v === md(-k) + N ? 'Rätt tanke, men välj nyckeln mellan 0 och 28.' : `${k} + ${v} = ${k + v}. Det ska bli ett helt varv.`),
    hints: ['Hur många steg är ett helt varv?', 'Du vill att de två nycklarna tillsammans blir ett helt varv: 29 steg.', `${k} + ? = 29.`],
    solution: `29 − ${k} = ${r}.`, why: `${k} + ${r} = 29 = ett helt varv. Att avkryptera med ${k} är samma sak som att kryptera med ${r}. I moduloräkning säger man att ${r} är motsatsen till ${k} mod 29.` };
}

// ---- frequency analysis ----
function gMostCommon() {
  const t = pick(LONG.filter((x) => uniqueTop(x) >= 0)), k = ri(3, 25), c = caesar(t, k);
  const cc = counts(c), o = order(cc), topL = ABC[o[0]];
  const others = shuffle([ABC[o[1]], ABC[o[2]], pick(ABC.split('').filter((x) => !o.slice(0, 3).map((i) => ABC[i]).includes(x)))]);
  return { kind: 'choice', model: (m) => m.load(c, 0),
    prompt: 'Titta på stapeldiagrammet. Vilken bokstav är vanligast i chiffertexten?',
    options: [topL, { t: others[0], miss: 'Jämför höjden på staplarna igen.' }, { t: others[1], miss: 'Jämför höjden på staplarna igen.' }, { t: others[2], miss: 'Den stapeln är låg.' }],
    hints: ['Leta efter den högsta stapeln.', 'Raden under diagrammet listar de vanligaste bokstäverna.'],
    why: `${topL} finns ${cc[o[0]]} gånger. I klartexten var det ${ABC[md(o[0] - k)]} – och E är ofta vanligast i svensk text. Det är första ledtråden till nyckeln.` };
}
function gKeyFromTop(lv) {
  let k; do k = ri(2, 27); while (lv === 1 ? 4 + k >= N : 4 + k < N);
  const top = ABC[md(4 + k)];
  return { kind: 'num', maxLen: 2,
    prompt: `I en lång chiffertext är ${L(top)} den vanligaste bokstaven. I svensk text är E oftast vanligast. Vilken nyckel är troligast?`,
    check: (v) => v === k || (v === md(-k) ? `Du räknade från ${top} till E. Nyckeln är steget från klartext (E) till chiffer (${top}).` : `Med nyckel ${v} blir E till ${ABC[md(4 + v)]}.`),
    hints: ['Gissa att chiffrets vanligaste bokstav betyder E.', `E har plats 4 och ${top} har plats ${ix(top)}.`, `${ix(top)} − 4 = ${ix(top) - 4}${ix(top) - 4 < 0 ? ` → + 29 = ${k}` : ''}.`],
    solution: `(${ix(top)} − 4) mod 29 = ${k}.`, why: `Om ${top} betyder E har varje bokstav flyttats (${ix(top)} − 4) mod 29 = ${k} steg. Pröva sedan nyckeln – blir det svenska är du klar.` };
}
function gCrackFreq(lv) {
  const t = pick(lv >= 3 ? OTHER_TEXTS : E_TEXTS), k = ri(3, 26), c = caesar(t, k), topC = ABC[uniqueTop(c)];
  return { kind: 'live', answer: k, model: (m) => m.load(c, 0), read: (m) => m.key,
    prompt: lv >= 3 ? `<b>Knäck texten.</b> Här är <b>inte</b> E vanligast i klartexten – den vanligaste stapeln lurar dig. Hitta nyckeln ändå.`
      : '<b>Knäck texten.</b> Dra reglaget tills prickarna (svensk text) ligger på staplarna – och texten blir svenska.',
    tip: 'Läs texten under reglaget. Lås när den är svenska.',
    check: (v) => v === k || (lv >= 3 && v === md(ix(topC) - 4) ? `Det var nyckeln som gör ${topC} till E – men texten blir inte svenska. Pröva näst vanligaste stapeln.` : 'Texten blir inte svenska än. Titta på flera staplar, inte bara den högsta.'),
    hints: lv >= 3 ? ['Pröva att den näst eller tredje vanligaste bokstaven är E.', 'Titta på mönstret: E, A, N, R och T är alla höga i svenska. Passa in prickarna på flera staplar samtidigt.', `I klartexten är ${ABC[uniqueTop(t)]} vanligast.`]
      : [`${topC} är vanligast. Gissa att den betyder E.`, `Nyckeln är (${ix(topC)} − 4) mod 29.`, `Ställ reglaget på ${k}.`],
    solution: `Nyckel ${k}.`, why: lv >= 3 ? `Den här klartexten har flest ${ABC[uniqueTop(t)]}. En enskild text följer inte alltid "E först" – därför jämför man hela mönstret av staplar, inte bara den högsta.` : `Prickarna visar hur vanliga bokstäverna är i en lång svensk text. När mönstret passar staplarna har du nyckeln. Den här metoden beskrevs av den arabiske lärde al-Kindi redan på 800-talet.` };
}
function gShort() {
  const t = pick(SHORT), k = ri(3, 26), c = caesar(t, k), topP = ABC[uniqueTop(t)], topC = ABC[uniqueTop(c)];
  return { kind: 'live', answer: k, model: (m) => m.load(c, 0), read: (m) => m.key,
    prompt: `<b>Kort text.</b> ${sp(c)} – den vanligaste bokstaven i chiffret är ${L(topC)}. Knäck meddelandet.`,
    tip: 'Pröva nycklar med reglaget. Lås när det blir svenska.',
    check: (v) => v === k || (v === md(ix(topC) - 4) ? `${topC} → E ger nonsens. I korta texter är E inte alltid vanligast.` : 'Det blir inte svenska än.'),
    hints: ['I en kort text kan vilken bokstav som helst råka vara vanligast.', `Pröva att ${topC} betyder A eller T i stället för E.`, `${topC} betyder ${topP}.`],
    solution: `Nyckel ${k}: ${sp(t)}.`, why: `Här är ${topP} vanligast i klartexten. Frekvensanalys behöver långa texter – i korta får man pröva flera gissningar.` };
}
function gGap() {
  const k = ri(2, 24), a = ABC[k], e = ABC[md(k + 4)];
  return { kind: 'num', maxLen: 2,
    prompt: `<b>Mönster:</b> A och E är båda vanliga och ligger 4 steg isär (A B C D E). I ett chiffer finns två höga staplar som också ligger 4 steg isär: ${L(a)} och ${L(e)}. Vilken nyckel är troligast?`,
    check: (v) => v === k || (v === md(k + 4 - 4) + 4 ? `Då skulle ${e} betyda A. Vilken av dem bör vara A?` : `Med nyckel ${v} blir A till ${ABC[md(v)]}.`),
    hints: ['Den första av de två staplarna bör vara A, den andra E.', `A har plats 0. Vilken plats har ${a}?`, `${a} har plats ${k}, så A → ${a} betyder nyckel ${k}.`],
    solution: `A → ${a} ger nyckel ${k}, och då blir E → ${e}. Det stämmer.`, why: `Två staplar på rätt avstånd är en säkrare ledtråd än en enda hög stapel. Kodknäckare letar efter hela mönstret.` };
}
const FREQ_MC = [
  { lv: 3, q: 'Varför fungerar frekvensanalys sämre på en text med bara sex ord?',
    o: ['Det finns för få bokstäver för att mönstret ska synas', { t: 'Korta texter har inget E', miss: 'De kan ha E – men slumpen avgör mer när texten är kort.' }, { t: 'Nyckeln är större i korta texter', miss: 'Nyckeln beror inte på hur lång texten är.' }, { t: 'Den fungerar lika bra', miss: 'Pröva själv i modellen med en kort text.' }],
    h: ['Tänk på att singla slant tio gånger jämfört med tusen gånger.'], why: 'Bokstävernas fördelning är ett statistiskt mönster. Ju längre text, desto närmare kommer den det typiska mönstret – precis som när man singlar slant många gånger.' },
  { lv: 4, q: 'Ett chiffer byter varje bokstav mot en fast men slumpvis vald bokstav (A → Q, B → Ä …). Det finns 29! ≈ 8,8 · 10³⁰ sådana alfabet. Kan det knäckas?',
    o: ['Ja – samma bokstav blir alltid samma tecken, så frekvenserna avslöjar det', { t: 'Nej – det finns för många nycklar att pröva', miss: 'Man behöver inte pröva nycklarna. Vad händer med E:s stapel?' }, { t: 'Bara med en superdator', miss: 'Det knäcktes med papper och penna i hundratals år.' }, { t: 'Nej – staplarna blir platta', miss: 'Staplarna byter bara plats, de blir inte platta.' }],
    h: ['Tänk på staplarna. Byter de höjd – eller bara plats?', 'Många nycklar räcker inte om chiffret läcker mönster.'], why: 'Antalet nycklar är enormt, men staplarna flyttar bara runt. Den vanligaste bokstaven i chiffret är troligen E, nästa kanske A eller N … Ett stort antal nycklar betyder inte att ett chiffer är säkert.' },
  { lv: 4, q: 'Vad gör en dator som ska knäcka ett Caesarchiffer utan att någon människa läser?',
    o: ['Prövar alla nycklar och väljer texten som ser mest ut som svenska', { t: 'Gissar en nyckel', miss: 'En dator kan pröva alla 28 på en bråkdel av en sekund.' }, { t: 'Den kan inte avgöra vad som är svenska', miss: 'Den kan jämföra med bokstävernas vanlighet – precis som prickarna.' }, { t: 'Räknar baklänges från nyckeln', miss: 'Nyckeln är ju okänd.' }],
    h: ['Hur skulle du förklara för en dator vad "svenska" är?', 'Jämför varje försök med svenska bokstavsfrekvenser.'], why: 'Datorn kan ge varje försök en poäng: hur väl passar bokstäverna svenskans mönster? Den nyckel som får bäst poäng vinner. Det är frekvensanalys som algoritm.' },
];

// ---- clock arithmetic ----
function gClock24() {
  const h = ri(13, 23), t = ri(5, 30), r = md(h + t, 24);
  return { kind: 'num', maxLen: 2, min: 0, model: (m) => m.load(24, h),
    prompt: `Klockan är <b>${h}.00</b>. Vad är klockan om <b>${t}</b> timmar? (Svara med timmen, 0–23.)`,
    check: (v) => v === r || (v === h + t ? `${h + t} finns inte på klockan. Efter 23 kommer 0.` : v > 23 ? 'Svara med en timme mellan 0 och 23.' : `${h} + ${t} = ${h + t}. Hur många hela dygn ryms?`),
    hints: ['Efter 23 kommer 0 – klockan är en ring med 24 platser.', `${h} + ${t} = ${h + t}. Ta bort hela dygn (24 timmar).`, `${h + t} − ${Math.floor((h + t) / 24) * 24} = ${r}.`],
    solution: `${h + t} mod 24 = ${r}.`, why: `Klockan räknar modulo 24: man tar bort hela dygn och behåller resten. ${h + t} = ${Math.floor((h + t) / 24)} · 24 + ${r}.` };
}
function gMod(lv) {
  const n = lv === 1 ? ri(3, 9) : ri(7, 15), a = lv === 1 ? ri(10, 60) : ri(60, 250), r = a % n;
  return { kind: 'num', maxLen: 2, min: 0, model: (m) => m.load(n, 0),
    prompt: `Räkna ut <b>${a} mod ${n}</b> – alltså resten när ${a} delas med ${n}.`,
    check: (v) => v === r || (v === Math.floor(a / n) ? `${v} är kvoten – hur många gånger ${n} ryms. Svaret är det som blir över.` : v >= n ? `Resten måste vara mindre än ${n}.` : `${a} − ${v} = ${a - v}. Är det delbart med ${n}?`),
    hints: [`Hur många hela ${n}:or ryms i ${a}?`, `Det största tal som är ≤ ${a} och delbart med ${n} är ${a - r}.`, `${a} = ${Math.floor(a / n)} · ${n} + ?`],
    solution: `${a} = ${Math.floor(a / n)} · ${n} + ${r}.`, why: `${a} mod ${n} = ${r}. På en klocka med ${n} platser hamnar man på ${r} efter ${a} steg från 0.` };
}
function gWeekday() {
  const d0 = ri(0, 6), t = ri(30, 400), r = md(d0 + t, 7);
  return { kind: 'choice', model: (m) => m.load(7, d0),
    prompt: `I dag är det <b>${DAYS[d0]}</b>. Vilken veckodag är det om <b>${t}</b> dagar?`,
    options: [DAYS[r], ...shuffle(DAYS.filter((_, i) => i !== r && i !== d0)).slice(0, 2).map((d) => ({ t: d, miss: `Hur många hela veckor är ${t} dagar? Vad blir över?` })), ...(r !== d0 ? [{ t: DAYS[d0], miss: `Det skulle stämma om ${t} var delbart med 7.` }] : [])].slice(0, 4),
    hints: ['Var sjunde dag är samma veckodag. Tänk på en klocka med 7 platser: 0 = måndag, 1 = tisdag …', `${t} mod 7 = ${t % 7}.`, `${DAYS[d0]} + ${t % 7} dagar.`],
    why: `${t} = ${Math.floor(t / 7)} · 7 + ${t % 7}. De hela veckorna ändrar inget, så det är ${t % 7} dagar efter ${DAYS[d0]}: ${DAYS[r]}.` };
}
function gLastDigit(lv) {
  const b = pick([2, 3, 7, 8]), e = lv >= 4 ? ri(2001, 2099) : ri(21, 99);
  const cyc = [1, 2, 3, 4].map((i) => (b ** i) % 10), r = cyc[(e - 1) % 4];
  return { kind: 'num', maxLen: 1, min: 0,
    prompt: `Vilken är sista siffran i <b>${b}${sup(e)}</b>?`,
    check: (v) => v === r || (v === cyc[e % 4] ? `Nästan: räkna var i cykeln ${e} hamnar. ${b}¹ är första platsen, inte ${b}⁰.` : 'Titta på sista siffrorna i de första potenserna.'),
    hints: [`Räkna ut sista siffran i ${b}¹, ${b}², ${b}³, ${b}⁴, ${b}⁵ … Ser du ett mönster?`, `Sista siffrorna går i en cykel: ${cyc.join(', ')}, ${cyc[0]} … med längd 4. Det är räkning modulo 10.`, `${e} mod 4 = ${e % 4}, så ${b}${sup(e)} slutar som ${b}${sup(e % 4 || 4)}.`],
    solution: `Cykeln ${cyc.join(', ')} har längd 4; ${e} mod 4 = ${e % 4} → ${r}.`, why: `Sista siffran är talet mod 10, och den beror bara på föregående sista siffra. Därför upprepar den sig: ${cyc.join(' → ')} → ${cyc[0]} … Hela ${b}${sup(e)} behöver man aldrig räkna ut.` };
}
function gInvMod(lv) {
  const n = lv >= 4 ? pick([13, 17, 29]) : pick([7, 11]), a = ri(2, n - 2); let x = 1; while ((a * x) % n !== 1) x++;
  return { kind: 'num', maxLen: 2, model: (m) => m.load(n, 0),
    prompt: `Hitta ett tal x mellan 1 och ${n - 1} så att <b>${a} · x mod ${n} = 1</b>.`,
    check: (v) => (v >= 1 && v < n && (a * v) % n === 1) || `${a} · ${v} = ${a * v}, och ${a * v} mod ${n} = ${(a * v) % n}.`,
    hints: [`Pröva x = 1, 2, 3 … och räkna ${a} · x mod ${n}. Klockan kan hjälpa: gå ${a} steg i taget.`, `Du letar efter ett tal i ${a}:ans tabell som är 1 mer än en multipel av ${n}: ${n + 1}, ${2 * n + 1}, ${3 * n + 1} …`, `${a} · ${x} = ${a * x} = ${Math.floor(a * x / n)} · ${n} + 1.`],
    solution: `x = ${x}: ${a} · ${x} = ${a * x} = ${Math.floor(a * x / n)} · ${n} + 1.`, why: `${x} kallas inversen till ${a} modulo ${n}. Att "dela" med ${a} mod ${n} är att multiplicera med ${x}. Det är just så man räknar fram den hemliga nyckeln i RSA.` };
}
function gProdMod() {
  const n = pick([6, 7, 8, 9]), r1 = ri(2, n - 1), r2 = ri(2, n - 1), r = (r1 * r2) % n;
  return { kind: 'num', maxLen: 2, min: 0,
    prompt: `Om a mod ${n} = ${r1} och b mod ${n} = ${r2}, vad är då <b>(a · b) mod ${n}</b>? (Det gäller för alla sådana a och b.)`,
    check: (v) => v === r || (v === r1 * r2 ? `${r1 * r2} är större än ${n}. Ta resten.` : 'Välj ett eget a och b och pröva.'),
    hints: [`Välj exempel: a = ${r1} och b = ${r2} fungerar. Pröva också a = ${r1 + n}.`, `a = ${n}p + ${r1} och b = ${n}q + ${r2}. Multiplicera – alla termer utom ${r1} · ${r2} innehåller ${n}.`, `${r1} · ${r2} = ${r1 * r2}, och ${r1 * r2} mod ${n} = ${r}.`],
    solution: `(${r1} · ${r2}) mod ${n} = ${r}.`, why: `(${n}p + ${r1})(${n}q + ${r2}) = ${n}(${n}pq + ${r2}p + ${r1}q) + ${r1 * r2}. Bara resterna spelar roll. Därför kan man räkna med enorma tal mod n utan att de växer.` };
}
function gUtmaningRest() {
  return { kind: 'num', maxLen: 4,
    prompt: '<b>Utmaning:</b> Hitta ett tal mellan 1 och 1000 som ger resten 1 när det delas med 2, 3, 4, 5 och 6 – men som är delbart med 7.',
    check: (v) => { if (v > 1000) return 'Välj ett tal upp till 1000.'; const bad = [2, 3, 4, 5, 6].find((d) => v % d !== 1); if (bad) return `${v} mod ${bad} = ${v % bad}, inte 1.`; return v % 7 === 0 || `${v} fungerar för 2–6 men ${v} mod 7 = ${v % 7}.`; },
    hints: ['Om talet ger resten 1 vid delning med 2, 3, 4, 5 och 6 – vad gäller då för talet minus 1?', 'Talet minus 1 är delbart med 2, 3, 4, 5 och 6, alltså en multipel av 60. Talet är 61, 121, 181 …', 'Pröva vilket av 61, 121, 181, 241, 301 … som är delbart med 7.'],
    solution: '301 (= 5 · 60 + 1 = 43 · 7). Även 721 fungerar.',
    why: 'Två vägar: pröva tal ett och ett – eller tänk "talet − 1 är en multipel av MGM(2, 3, 4, 5, 6) = 60" och pröva bara 61, 121, 181, 241, 301. Den andra vägen är mycket snabbare. Svaren under 1000 är 301 och 721 (de skiljer sig med 420 = 7 · 60).' };
}
const MOD_MC = [
  { lv: 4, q: 'Finns det ett heltal x så att <b>4x mod 10 = 1</b>?',
    o: ['Nej – 4x är jämnt, och ett jämnt tal får alltid jämn rest vid delning med 10', { t: 'Ja, x = 4', miss: '4 · 4 = 16, och 16 mod 10 = 6.' }, { t: 'Ja, men x är mycket stort', miss: 'Pröva att resonera i stället för att leta: kan 4x vara udda?' }, { t: 'Ja, x = 0,25', miss: 'Vi söker ett heltal.' }],
    h: ['Pröva några x. Vilka rester får du?', 'Är 4x jämnt eller udda? Och 10?'], why: '4x och 10 är båda jämna, så resten 4x − 10q är också jämn. Resten 1 går aldrig. Det är därför RSA kräver att e och (p − 1)(q − 1) inte har någon gemensam faktor.' },
  { lv: 3, q: 'Om ett tal ger resten 3 vid delning med 4 – vilken rest får talets kvadrat vid delning med 4?',
    o: ['1', { t: '3', miss: 'Pröva: 3² = 9 och 7² = 49.' }, { t: '9', miss: 'Resten måste vara mindre än 4.' }, { t: 'Det beror på talet', miss: 'Pröva 3, 7, 11 och 15. Får du olika svar?' }],
    h: ['Pröva med 3, 7 och 11.', 'Bara resten spelar roll: 3 · 3 = 9.'], why: '(4k + 3)² = 16k² + 24k + 9 = 4(4k² + 6k + 2) + 1. Resten är alltid 1 – och man kan räkna direkt med resten: 3 · 3 = 9, 9 mod 4 = 1.' },
];

// ---- Vigenère ----
const VKEYS = ['BAD', 'KOD', 'SOL', 'ELD', 'HAV', 'BIL', 'MUS', 'IS', 'BOK'];
const VWORDS = ['HEJ', 'MÖTE', 'SPION', 'NATT', 'SKATT', 'KARTA', 'TYST', 'HEMLIG', 'BANAN', 'KLOCKA'];
const shiftsOf = (key) => [...key].map((c) => `${c} = ${ix(c)}`).join(', ');
function gVigEnc(lv) {
  const key = pick(VKEYS), w = pick(VWORDS.filter((x) => x.length <= (lv === 1 ? 4 : 6))), c = vigenere(w, key);
  return { kind: 'letters', maxLen: w.length, answer: c, model: (m) => m.load(key, ''),
    prompt: `Kryptera ${sp(w)} med Vigenère och nyckelordet ${sp(key)}. (Flyttningarna: ${shiftsOf(key)}.)`,
    check: (v) => v === c || (v === vigenere(w, key, -1) ? 'Du flyttade bakåt. Kryptering går framåt.' : v.length !== w.length ? `Svaret ska ha ${w.length} bokstäver.` : `Bokstav för bokstav: ${[...v].map((x, i) => (x === c[i] ? '✓' : '✗')).join(' ')}. Har du upprepat nyckelordet?`),
    hints: ['Skriv nyckelordet under ordet, om och om igen.', `${[...w].map((x, i) => `${x}+${ix(key[i % key.length])}`).join(', ')}.`, `Första bokstaven: ${w[0]} + ${ix(key[0])} = ${c[0]}.`],
    solution: `${sp(w)} → ${sp(c)}.`, why: `Varje bokstav får sin egen flyttning från nyckelordet: ${[...w].map((x, i) => `${x}→${c[i]}`).join(', ')}. Skriv själv i tabellen för att se det.` };
}
function gVigDec() {
  const key = pick(VKEYS), w = pick(VWORDS), c = vigenere(w, key);
  return { kind: 'letters', maxLen: w.length, answer: w, model: (m) => m.load(key, ''),
    prompt: `Nyckelordet är ${sp(key)}. Chiffret är ${sp(c)}. Vad stod det?`,
    check: (v) => v === w || (v === vigenere(c, key) ? 'Du krypterade en gång till. Gå bakåt i stället.' : 'Gå bakåt med nyckelordets flyttningar, bokstav för bokstav.'),
    hints: [`Flyttningarna är ${shiftsOf(key)} – och upprepas.`, 'Avkryptera = flytta bakåt. Före A kommer Ö.', `Första bokstaven: ${c[0]} − ${ix(key[0])} = ${w[0]}.`],
    solution: `${sp(c)} → ${sp(w)}.`, why: `Varje position har sin egen Caesarnyckel. Med nyckelordet ${key} upprepas flyttningarna ${[...key].map(ix).join(', ')} om och om igen.` };
}
function gVigKeyLetter() {
  const p = ri(0, N - 1), k = ri(1, N - 1), c = md(p + k);
  return { kind: 'letters', maxLen: 1, answer: ABC[k],
    prompt: `I ett Vigenère-chiffer blev ${L(ABC[p])} till ${L(ABC[c])}. Vilken bokstav i nyckelordet användes här?`,
    check: (v) => v === ABC[k] || (v === ABC[md(-k)] ? 'Du räknade från chiffret till klartexten. Gå från klartext till chiffer.' : `Nyckelbokstaven ${v} flyttar ${ix(v)} steg: ${ABC[p]} → ${ABC[md(p + ix(v))]}.`),
    hints: ['Nyckelbokstaven säger hur långt man flyttar: A = 0, B = 1 …', `Från ${ABC[p]} (${p}) till ${ABC[c]} (${c}) är det (${c} − ${p}) mod 29 steg.`, `Det är ${k} steg, och plats ${k} är ${ABC[k]}.`],
    solution: `${k} steg → ${ABC[k]}.`, why: `Nyckelbokstaven är skillnaden mellan chiffer och klartext: (${c} − ${p}) mod 29 = ${k} = ${ABC[k]}. Vet man en bit av klartexten kan man alltså räkna fram en bit av nyckeln.` };
}
function gVigPos() {
  const key = pick(VKEYS.filter((k) => k.length === 3).concat(['KATT', 'SNÖ', 'GLASS'])), j = ri(9, 40), r = key[(j - 1) % key.length];
  return { kind: 'letters', maxLen: 1, answer: r,
    prompt: `Nyckelordet är ${sp(key)}. Vilken nyckelbokstav krypterar bokstav nummer <b>${j}</b> i meddelandet?`,
    check: (v) => v === r || (v === key[j % key.length] ? 'Nästan – bokstav nummer 1 får nyckelordets första bokstav, inte nummer 0.' : 'Räkna hur många hela varv nyckelordet hinner.'),
    hints: [`Nyckelordet upprepas var ${key.length}:e bokstav.`, `Bokstav ${j}: ${j - 1} bokstäver före den. ${j - 1} mod ${key.length} = ${(j - 1) % key.length}.`, `Plats ${(j - 1) % key.length} i ${key} (första = 0) är ${r}.`],
    solution: `(${j} − 1) mod ${key.length} = ${(j - 1) % key.length} → ${r}.`, why: `Vigenère är klockräkning: nyckelordet är en klocka med ${key.length} platser. Bokstav ${j} hamnar på plats (${j} − 1) mod ${key.length}.` };
}
function gKasiski() {
  const d = pick([12, 15, 18, 20, 24, 30]), a = ri(3, 20), items = [2, 3, 4, 5, 6, 7, 8, 9], right = items.filter((x) => d % x === 0);
  return { kind: 'chips', items, right,
    prompt: `<b>Kluring:</b> I ett långt Vigenère-chiffer kommer samma tregrupp ${sp('QXL')} tillbaka: den börjar på plats ${a} och på plats ${a + d}. Anta att det är samma klartext krypterad med samma del av nyckelordet. Vilka längder kan nyckelordet ha? Markera alla.`,
    check: (sel) => (sel.length === right.length && sel.every((x) => right.includes(x))) || (sel.some((x) => !right.includes(x)) ? `${sel.filter((x) => !right.includes(x)).join(', ')} går inte jämnt upp i avståndet.` : 'Det finns fler längder som fungerar.'),
    hints: ['Hur långt är det mellan de två tregrupperna?', `Avståndet är ${d}. Nyckelordet måste hinna ett helt antal varv på den sträckan.`, `Vilka av 2–9 går jämnt upp i ${d}?`],
    solution: `Avståndet ${d} = ${right.map((x) => `${x} · ${d / x}`).join(' = ')}. Längder: ${right.join(', ')}.`,
    why: `Om samma klartext ska få samma nyckelbokstäver måste avståndet vara en multipel av nyckelordets längd. Med flera upprepningar krymper listan. Metoden publicerades av Friedrich Kasiski 1863 och knäckte det "oknäckbara" chiffret.` };
}
function gKnownPlain() {
  const key = pick(['KOD', 'SOL', 'ELD', 'HAV', 'BIL', 'MUS', 'BOK', 'ÖGA', 'UGN']), w = pick(['HEJ', 'HEMLIG', 'MÖTE', 'HALLÅ']), c = vigenere(w, key);
  return { kind: 'letters', maxLen: 3, answer: key,
    prompt: `<b>Kluring:</b> Du vet att meddelandet börjar med ${sp(w)}. Chiffret börjar med ${sp(c)}. Nyckelordet har tre bokstäver. Vilket är det?`,
    check: (v) => v === key || (v === [0, 1, 2].map((i) => ABC[md(ix(w[i]) - ix(c[i]))]).join('') ? 'Du räknade klartext minus chiffer. Det ska vara chiffer minus klartext.' : 'Räkna ut nyckelbokstaven för var och en av de tre första positionerna.'),
    hints: ['Nyckelbokstav = (chiffer − klartext) mod 29.', `Första: ${c[0]} (${ix(c[0])}) − ${w[0]} (${ix(w[0])}).`, `Första nyckelbokstaven är ${key[0]}. Gör samma sak med de två nästa.`],
    solution: `${[0, 1, 2].map((i) => `${c[i]} − ${w[i]} = ${key[i]}`).join(', ')} → ${sp(key)}.`,
    why: 'Det kallas attack med känd klartext. Riktiga meddelanden börjar ofta likadant (hälsningar, datum, väderrapporter) – sådana "krubbor" använde kodknäckarna under andra världskriget.' };
}
const VIG_MC = [
  { lv: 3, q: 'Varför är Vigenère svårare att knäcka med frekvensanalys än Caesar?',
    o: ['Samma bokstav krypteras olika beroende på var den står', { t: 'Det har fler bokstäver i alfabetet', miss: 'Alfabetet är detsamma.' }, { t: 'Nyckeln är ett tal', miss: 'Nyckeln är ett ord – flera Caesarnycklar.' }, { t: 'Det går inte att knäcka', miss: 'Det knäcktes på 1800-talet. Det är bara svårare.' }],
    h: ['Skriv ANNA HAR EN BANAN i tabellen. Vad händer med alla A?'], why: 'Med nyckelordet KOD blir A ibland K, ibland O och ibland D. Staplarna jämnas ut. Men varje tredje bokstav är fortfarande ett vanligt Caesarchiffer – och där fungerar frekvensanalysen igen.' },
  { lv: 2, q: 'Vad blir Vigenère om nyckelordet bara har en bokstav, till exempel D?',
    o: ['Ett Caesarchiffer med nyckel 3', { t: 'Ett Caesarchiffer med nyckel 4', miss: 'A = 0, så D = 3.' }, { t: 'Ingen kryptering alls', miss: 'Det vore nyckelordet A.' }, { t: 'Ett chiffer som inte går att knäcka', miss: 'Alla bokstäver flyttas lika långt.' }],
    h: ['Alla bokstäver får samma nyckelbokstav.', 'Hur många steg flyttar D?'], why: 'Med en bokstav flyttas alla lika långt: D = 3, precis Caesars egen nyckel. Vigenère är alltså en generalisering av Caesar.' },
  { lv: 4, q: 'Ett nyckelord är lika långt som meddelandet, helt slumpmässigt och används bara en gång. Vad gäller då?',
    o: ['Det går inte att knäcka – varje klartext av rätt längd är lika möjlig', { t: 'Frekvensanalys knäcker det ändå', miss: 'Varje position har en egen slumpvis nyckel – inga mönster blir kvar.' }, { t: 'Kasiskis metod knäcker det', miss: 'Nyckeln upprepas aldrig, så det finns inga avstånd att mäta.' }, { t: 'Det blir ett Caesarchiffer', miss: 'Bara om alla nyckelbokstäver är lika.' }],
    h: ['Vad bygger Kasiski och frekvensanalys på? Finns det kvar?', 'Varje chifferbokstav kan betyda vilken bokstav som helst.'], why: 'Det kallas engångsnyckel (one-time pad). Det är bevisat oknäckbart – men nyckeln måste vara lika lång som meddelandet och delas i hemlighet i förväg. Det är just det problemet öppna nycklar löser.' },
];

// ---- public keys ----
const KEY_MC = [
  { lv: 1, q: 'Du vill skicka ett hemligt meddelande till Sara med öppna nycklar. Vad låser du det med?',
    o: ['Saras allmänna nyckel', { t: 'Din egen hemliga nyckel', miss: 'Då skulle bara du kunna öppna det.' }, { t: 'Saras hemliga nyckel', miss: 'Den har bara Sara – du ska aldrig få den.' }, { t: 'Ett lösenord ni bestämt i förväg', miss: 'Det är just det som inte behövs med öppna nycklar.' }],
    h: ['Vem ska kunna öppna meddelandet?', 'Allmän nyckel = ett öppet hänglås som vem som helst kan knäppa igen.'], why: 'Sara delar ut öppna hänglås (sin allmänna nyckel) till alla. Vem som helst kan låsa, men bara Sara har nyckeln (den hemliga) som öppnar.' },
  { lv: 2, q: 'Hänglåset i webbläsarens adressfält (https) betyder att …',
    o: ['trafiken mellan dig och webbplatsen är krypterad', { t: 'webbplatsen är pålitlig och ärlig', miss: 'Även en bluffsida kan ha https. Låset säger inget om vem som står bakom.' }, { t: 'ingen kan se vilka sidor du besöker', miss: 'Krypteringen skyddar innehållet, men till exempel adressen till webbplatsen kan synas för nätet.' }, { t: 'sidan inte kan ha virus', miss: 'Krypterad trafik kan fortfarande innehålla skadlig kod.' }],
    h: ['Vad skyddar kryptering – och vad skyddar den inte?'], why: 'Med https kommer webbläsaren och servern överens om en hemlig nyckel med hjälp av öppna nycklar. Sedan är det svårt att läsa eller ändra trafiken på vägen – men låset intygar inte att webbplatsen är ärlig.' },
  { lv: 3, q: 'Varför är RSA säkert när n har flera hundra siffror – trots att alla känner till n och e?',
    o: ['Ingen känner till något snabbt sätt att dela upp n i sina två primtal', { t: 'Det är olagligt att räkna ut d', miss: 'Matematiken bryr sig inte om lagar – det måste vara svårt på riktigt.' }, { t: 'n är hemligt', miss: 'n är en del av den allmänna nyckeln.' }, { t: 'Datorer kan inte räkna med så stora tal', miss: 'Det kan de – att multiplicera två jättestora primtal går blixtsnabbt.' }],
    h: ['Vad behöver man veta för att räkna ut d?', 'Multiplicera är lätt. Hur är det åt andra hållet?'], why: 'För att räkna ut d behövs p och q. Att multiplicera dem är lätt; att hitta dem ur n är, så vitt man vet, extremt svårt för stora tal. RSA publicerades 1977 och bygger helt på den skillnaden.' },
  { lv: 4, q: 'Alice och Bob har aldrig träffats. Vad är det stora problemet som öppna nycklar löser?',
    o: ['Att komma överens om en hemlig nyckel utan att kunna mötas', { t: 'Att meddelanden blir kortare', miss: 'Krypteringen gör inte texten kortare.' }, { t: 'Att datorer blir snabbare', miss: 'RSA är tvärtom ganska långsamt.' }, { t: 'Att ingen kan se att de skickar något', miss: 'Andra kan se att något skickas – men inte vad.' }],
    h: ['Tänk på engångsnyckeln och Vigenère. Vad måste avsändare och mottagare ha gemensamt?'], why: 'Alla äldre chiffer kräver att båda redan har samma hemliga nyckel. Öppna nycklar (Diffie och Hellman 1976, RSA 1977) gör att främlingar kan skapa en hemlig kanal över ett öppet nät – grunden för säker kommunikation på internet.' },
];
function gPadlock() {
  return { kind: 'num', maxLen: 1,
    prompt: 'Alice vill skicka en låda till Bob, men de har ingen gemensam nyckel. Alice sätter <b>sitt</b> hänglås på lådan och skickar den. Bob sätter på <b>sitt</b> hänglås också och skickar tillbaka. Alice tar bort sitt lås och skickar lådan igen. Nu öppnar Bob. Hur många gånger skickades lådan?',
    check: (v) => v === 3 || (v === 2 ? 'Räkna resorna: Alice → Bob, Bob → Alice, …' : 'Följ lådan en resa i taget.'),
    hints: ['Rita lådans väg.', 'Alice → Bob (Alices lås), Bob → Alice (två lås) …', '… Alice → Bob (bara Bobs lås).'],
    solution: '3 gånger.', why: 'Lådan var låst varje gång den reste, och ingen nyckel skickades någonsin. Det är idén bakom öppna nycklar: man kan dela en hemlighet utan att först dela en nyckel.' };
}
function gFactor(lv) {
  const pairs = { 1: [[3, 5], [3, 7], [5, 7], [7, 11], [3, 13]], 2: [[7, 13], [11, 13], [11, 17], [13, 17], [7, 19]], 3: [[17, 19], [19, 23], [23, 29], [13, 31]], 4: [[29, 31], [31, 37], [37, 41], [23, 37]] };
  const [p, q] = pick(pairs[lv]), n = p * q, s = Math.round(Math.sqrt(n));
  const near = q - p <= 2;
  return { kind: 'num', maxLen: 4,
    prompt: `${lv === 4 ? '<b>Utmaning:</b> ' : ''}Talet <b>${nf(n)}</b> är produkten av två primtal. Skriv ett av dem.`,
    check: (v) => v === p || v === q || (v === 1 || v === n ? 'Det är inget primtal som delar upp talet på riktigt.' : n % v === 0 ? `${v} delar ${n}, men det är inte ett primtal.` : `${n} ÷ ${v} = ${(n / v).toFixed(2).replace('.', ',')} – inte ett heltal.`),
    hints: lv === 4 && near ? [`Pröva primtal en i taget: 2, 3, 5, 7 … Det tar tid – finns det en genväg?`, `${nf(n)} ligger nära ${s}² = ${nf(s * s)}. Använd a² − b² = (a − b)(a + b).`, `${nf(n)} = ${s}² − 1² = (${s} − 1)(${s} + 1).`]
      : [`Pröva att dela med primtal: 2, 3, 5, 7, 11 …`, `Du behöver bara pröva upp till √${n} ≈ ${Math.floor(Math.sqrt(n))}.`, `Pröva ${p}.`],
    solution: `${nf(n)} = ${p} · ${q}.`, why: `${nf(n)} = ${p} · ${q}. ${lv >= 3 ? 'Att multiplicera tog en sekund; att hitta faktorerna tog många försök. Med tal på hundratals siffror växer den skillnaden enormt – det är det RSA vilar på.' : 'Att multiplicera är lätt, att dela upp är svårare. Den skillnaden är grunden för RSA.'}${lv === 4 && near ? ' Två vägar: pröva delare – eller se konjugatregeln.' : ''}` };
}
function gRsaEnc() {
  const m = ri(2, 9), c = powmod(m, 3, 33);
  return { kind: 'num', maxLen: 2, min: 0, model: (m2) => m2.load(0, 2),
    prompt: `Den allmänna nyckeln är <b>n = 33, e = 3</b>. Lås meddelandet <b>m = ${m}</b>: räkna ut c = m³ mod 33.`,
    check: (v) => v === c || (v === m ** 3 ? `${m ** 3} är m³. Ta sedan resten vid delning med 33.` : v >= 33 ? 'Resten måste vara mindre än 33.' : `${m}³ = ${m ** 3}. Vad blir resten när det delas med 33?`),
    hints: [`Räkna först ${m}³.`, `${m}³ = ${m ** 3}. Dra bort så många 33 som möjligt.`, `${m ** 3} = ${Math.floor(m ** 3 / 33)} · 33 + ${c}.`],
    solution: `${m}³ = ${m ** 3} = ${Math.floor(m ** 3 / 33)} · 33 + ${c}.`, why: `c = ${c}. Vem som helst kan låsa med (33, 3). För att öppna behövs d = 7: ${c}⁷ mod 33 = ${m}. Pröva i mini-RSA!` };
}
function gRsaDec() {
  const m = ri(2, 30), c = powmod(m, 3, 33);
  return { kind: 'num', maxLen: 2, min: 0, model: (m2) => m2.load(0, 2),
    prompt: `<b>Utmaning:</b> Med den allmänna nyckeln (n = 33, e = 3) blev ett meddelande <b>c = ${c}</b>. Vad var m?`,
    check: (v) => v === m || (v >= 33 ? 'm är mindre än 33.' : `${v}³ mod 33 = ${powmod(v, 3, 33)}, inte ${c}.`),
    hints: ['Väg 1: pröva m i modellen tills c blir rätt. Väg 2: använd den hemliga nyckeln d = 7.', `c⁷ mod 33: räkna steg för steg och ta mod 33 efter varje multiplikation, till exempel ${c}² mod 33 = ${powmod(c, 2, 33)}.`, `${c}² ≡ ${powmod(c, 2, 33)}, ${c}⁴ ≡ ${powmod(c, 4, 33)}, ${c}⁶ ≡ ${powmod(c, 6, 33)}, ${c}⁷ ≡ ${m} (mod 33).`],
    solution: `${c}⁷ mod 33 = ${m}. Kontroll: ${m}³ = ${nf(m ** 3)}, och ${nf(m ** 3)} mod 33 = ${c}.`, why: `Med små tal kan man pröva alla m – det är därför riktiga nycklar är enorma. Den hemliga nyckeln d = 7 öppnar direkt: ${c}⁷ mod 33 = ${m}.` };
}
function gFindD() {
  const K = pick([{ p: 3, q: 11, e: 3 }, { p: 3, q: 11, e: 7 }, { p: 3, q: 17, e: 3 }, { p: 5, q: 11, e: 3 }, { p: 5, q: 11, e: 7 }, { p: 5, q: 13, e: 5 }]);
  const f = (K.p - 1) * (K.q - 1); let d = 1; while ((K.e * d) % f !== 1) d++;
  return { kind: 'num', maxLen: 2,
    prompt: `<b>Kluring:</b> Bygg en egen nyckel. p = ${K.p}, q = ${K.q}, så n = ${K.p * K.q}, och (p − 1)(q − 1) = ${f}. Den allmänna nyckeln är e = ${K.e}. Hitta den hemliga nyckeln d mellan 1 och ${f - 1} så att <b>${K.e} · d mod ${f} = 1</b>.`,
    check: (v) => (v >= 1 && v < f && (K.e * v) % f === 1) || `${K.e} · ${v} = ${K.e * v}, och ${K.e * v} mod ${f} = ${(K.e * v) % f}.`,
    hints: [`Du letar efter ett tal i ${K.e}:ans tabell som är 1 mer än en multipel av ${f}.`, `Pröva ${f} + 1 = ${f + 1}, ${2 * f} + 1 = ${2 * f + 1}, ${3 * f} + 1 = ${3 * f + 1} … Vilket är delbart med ${K.e}?`, `${K.e} · ${d} = ${K.e * d} = ${Math.floor(K.e * d / f)} · ${f} + 1.`],
    solution: `d = ${d}.`, why: `d = ${d} är inversen till ${K.e} modulo ${f}. Det går bara att räkna ut om man vet (p − 1)(q − 1) – alltså p och q. Den som bara ser n = ${K.p * K.q} måste först faktorisera.` };
}

// =========================================================================================
// The stations
// =========================================================================================
const LEARN = {
  caesar: 'kryptera och avkryptera med Caesarchiffer, räkna ut nyckeln och förklara varför 28 nycklar är för få (MA.7-9.1.1, TK.7-9.1.2).',
  frekvens: 'knäcka ett chiffer med frekvensanalys, läsa av ett stapeldiagram och förklara när metoden fungerar dåligt (MA.7-9.4.3, MA.7-9.6.1).',
  klocka: 'räkna modulo n, se cykler i talföljder och hitta inverser – matematiken bakom chiffren (MA.7-9.1.1, MA.7-9.2.4).',
  vigenere: 'kryptera med Vigenère, se varför det står emot enkel frekvensanalys och hitta nyckelordets längd (MA.7-9.2.4, MA.7-9.6.1).',
  nycklar: 'förklara idén bakom öppna nycklar, räkna med mini-RSA och se varför stora tal skyddar oss på internet (MA.7-9.1.1, TK.7-9.1.2).',
  quiz: 'kombinera Caesar, frekvensanalys, moduloräkning, Vigenère och öppna nycklar i blandade problem (MA.7-9.6.1, TK.7-9.1.2).',
};
let M = {};
const G = game({ id: 'kodknackaren', stations: [
  { id: 'caesar', max: 7, start: () => round({ sid: 'caesar', model: M.caesar, learned: LEARN.caesar,
    gens: { 1: [gEncLetter, gEncWord, gFindKey], 2: [gEncWord, gDecWord, gFindKey], 3: [gCrackLive, gCompose, gDecWord, () => mc(pick(CAESAR_MC))], 4: [gCompose, gInverse, () => mc(ROT_MC), gCrackLive] },
    explore: { text: 'Vrid den inre ringen med fingret eller med ◀ ▶. Varje bokstav på den yttre ringen (klartext) byts mot bokstaven under den. Skriv ett eget meddelande och se det krypteras.',
      q: 'Med nyckel 3 blir A → D. Vad blir Ö?', options: ['C', 'Ö', 'D', 'Det går inte'],
      why: 'Alfabetet är en ring: efter Ö kommer A, B, C. Ö har plats 28, och 28 + 3 = 31; 31 − 29 = 2, alltså C. Vrid hjulet till 3 och titta!' } }) },
  { id: 'frekvens', max: 7, start: () => round({ sid: 'frekvens', model: M.frekvens, learned: LEARN.frekvens,
    gens: { 1: [gMostCommon, gKeyFromTop], 2: [gCrackFreq, gKeyFromTop, gGap], 3: [gShort, gGap, gCrackFreq, () => mc(FREQ_MC[0])], 4: [gCrackFreq, () => mc(pick(FREQ_MC.slice(1))), gShort] },
    explore: { text: 'Staplarna visar hur ofta varje bokstav finns i chiffertexten. Prickarna visar hur vanliga bokstäverna är i svensk text. Dra reglaget: när prickarna lägger sig på staplarna blir texten läsbar.',
      q: 'Vilken bokstav tror du är vanligast i en lång svensk text?', options: ['E', 'A', 'S', 'O'],
      why: 'E brukar vara vanligast, med A, N, R och T strax efter. Den stora pricken i diagrammet är E. Men i korta texter kan slumpen ändra ordningen.' } }) },
  { id: 'klocka', max: 7, start: () => round({ sid: 'klocka', model: M.klocka, learned: LEARN.klocka,
    gens: { 1: [gClock24, gMod], 2: [gWeekday, gMod, gClock24], 3: [gLastDigit, gInvMod, () => mc(MOD_MC[1])], 4: [gUtmaningRest, gProdMod, gLastDigit, () => mc(MOD_MC[0]), gInvMod] },
    explore: { text: 'En klocka med 12 platser: 0, 1, 2 … 11. Tryck +1, +5, +10 eller +100 och se var visaren hamnar. Ändra antalet platser med reglaget. Det du ser kallas moduloräkning.',
      q: 'Visaren står på 0 på en klocka med 12 platser. Du går 100 steg. Var hamnar den?', options: ['4', '8', '0', '10'],
      why: '100 = 8 · 12 + 4. Åtta hela varv tar dig tillbaka till 0, sedan 4 steg till. 100 mod 12 = 4. Tryck +100 och kontrollera!' } }) },
  { id: 'vigenere', max: 7, start: () => round({ sid: 'vigenere', model: M.vigenere, learned: LEARN.vigenere,
    gens: { 1: [gVigEnc, gVigKeyLetter], 2: [gVigDec, gVigEnc, gVigKeyLetter, () => mc(VIG_MC[1])], 3: [gVigPos, gVigDec, () => mc(VIG_MC[0])], 4: [gKasiski, gKnownPlain, () => mc(VIG_MC[2])] },
    explore: { text: 'Nyckelordet skrivs under meddelandet, om och om igen. Varje nyckelbokstav är en egen Caesarnyckel (A = 0, B = 1 …). Ändra nyckelord och meddelande och titta på vad som händer med bokstäver som upprepas.',
      q: 'Nyckelordet är AB. Hur krypteras AAAA?', options: ['ABAB', 'BBBB', 'AAAA', 'BABA'],
      why: 'A flyttas 0 steg och B flyttas 1 steg, omväxlande: A, B, A, B. Samma bokstav blir alltså olika bokstäver – det är hela poängen med Vigenère.' } }) },
  { id: 'nycklar', max: 7, start: () => round({ sid: 'nycklar', model: M.nycklar, learned: LEARN.nycklar,
    gens: { 1: [() => mc(KEY_MC[0]), gPadlock, gFactor], 2: [gRsaEnc, gFactor, () => mc(KEY_MC[1])], 3: [gRsaDec, gFactor, () => mc(KEY_MC[2])], 4: [gFindD, gFactor, () => mc(KEY_MC[3]), gRsaDec] },
    explore: { text: 'I mini-RSA har mottagaren två nycklar. Den allmänna (n, e) får alla se och använda för att låsa. Den hemliga (d) öppnar. Dra reglaget för meddelandet m och se det låsas och öppnas.',
      q: 'Alla kan se n = 33 och e = 3. Vad behöver en spion för att räkna ut den hemliga nyckeln?', options: ['Att 33 = 3 · 11', 'Bara n och e', 'Meddelandet m', 'Ingenting – d går inte att räkna ut'],
      why: 'd räknas ut med hjälp av p och q: (3 − 1)(11 − 1) = 20, och 3 · 7 = 21 = 20 + 1, så d = 7. Med 33 är det lätt att hitta 3 · 11. För ett tal med flera hundra siffror känner ingen till något sätt att göra det i rimlig tid.' } }) },
  { id: 'quiz', max: 9, start: () => round({ sid: 'quiz', n: 8, learned: LEARN.quiz,
    gens: { 1: [gEncLetter, gFindKey, gMod, gKeyFromTop, () => mc(KEY_MC[0])], 2: [gDecWord, gFindKey, gKeyFromTop, gGap, gWeekday, gMod, gVigEnc, gVigKeyLetter, gRsaEnc, gFactor, () => mc(VIG_MC[1]), () => mc(KEY_MC[1])],
      3: [gCompose, gInverse, gGap, gLastDigit, gInvMod, gVigPos, gFactor, () => mc(FREQ_MC[0]), () => mc(VIG_MC[0]), () => mc(KEY_MC[2])],
      4: [gCompose, gInverse, gUtmaningRest, gProdMod, gLastDigit, gKasiski, gKnownPlain, gFindD, gFactor, () => mc(ROT_MC), () => mc(FREQ_MC[1]), () => mc(VIG_MC[2])] } }) },
] });
M = { caesar: CaesarModel($('caesar-model')), frekvens: FreqModel($('frekvens-model')), klocka: ClockModel($('klocka-model')), vigenere: VigModel($('vigenere-model')), nycklar: RsaModel($('nycklar-model')) };
showReach();
