/* Klemmen-Trainer · Lern-App für Kfz-Klemmenbezeichnungen */
(() => {
  'use strict';

  // ---------- Daten ----------
  const CARDS = [
    { id: '1',   k: '1',    m: 'Zündspule, Zündverteiler', g: 'allgemein' },
    { id: '15',  k: '15',   m: 'Zündungsplus', g: 'allgemein' },
    { id: '30',  k: '30',   m: 'Dauerplus', g: 'allgemein' },
    { id: '31',  k: '31',   m: 'Masse', g: 'allgemein' },
    { id: '31b', k: '31b',  m: 'geschaltete Masse', g: 'allgemein' },
    { id: '49',  k: '49',   m: 'Blinkgeber', g: 'allgemein' },
    { id: '50',  k: '50',   m: 'Startsteuerleitung', g: 'allgemein' },
    { id: '54',  k: '54',   m: 'Bremslicht', g: 'allgemein' },
    { id: '54g', k: '54g',  m: 'zusätzliche Anlagen für Anhänger', g: 'allgemein' },
    { id: '55',  k: '55',   m: 'Nebelscheinwerfer', g: 'allgemein' },
    { id: '56',  k: '56',   m: 'Scheinwerferlicht', g: 'allgemein' },
    { id: '56a', k: '56a',  m: 'Fernlicht', h: 'Merkhilfe: a = aufblenden', g: 'allgemein' },
    { id: '56b', k: '56b',  m: 'Abblendlicht', h: 'Merkhilfe: b = abblenden', g: 'allgemein' },
    { id: '58',  k: '58',   m: 'Begrenzungslicht, Kennzeichen', g: 'allgemein' },
    { id: '61',  k: '61',   m: 'Generatorkontrolle', g: 'allgemein' },
    { id: '40',  k: '40',   m: '48 V Plus', g: 'allgemein' },
    { id: '41',  k: '41',   m: '48 V Minus (Masse)', g: 'allgemein' },
    { id: '85',  k: '85',   m: 'Ausgang Antrieb', g: 'relais' },
    { id: '86',  k: '86',   m: 'Eingang Antrieb', g: 'relais' },
    { id: '88',  k: '88',   m: 'Schließer Relais (Eingang)', g: 'relais' },
    { id: '88a', k: '88a',  m: 'Ausgang Schließer', g: 'relais' },
    { id: '87',  k: '(87)', m: 'Öffner, Eingang Relais', h: 'alte Bezeichnung', g: 'relais' },
  ];
  const GROUPS = { allgemein: 'Allgemein', relais: 'Relais' };
  const FILTER_LABEL = { alle: 'Alle', allgemein: 'Allgemein', relais: 'Relais' };
  const TITLES = { learn: 'Lernen', quiz: 'Quiz', list: 'Liste' };
  const QUIZ_MAX = 10;

  // ---------- Speicher (sicher) ----------
  const K = { progress: 'kt.progress.v1', filter: 'kt.filter', tab: 'kt.tab', mode: 'kt.quizmode', best: 'kt.quizbest.v1' };
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
      catch { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* privat / voll */ } },
  };

  // ---------- Helfer ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const haptic = (p = 10) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch { /* egal */ } };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).normalize('NFC').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // ---------- Zustand ----------
  let progress = store.get(K.progress, {});
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) progress = {};
  const prog = (id) => {
    const p = progress[id];
    if (p && typeof p === 'object') return p;
    return (progress[id] = { known: false, right: 0, wrong: 0 });
  };
  const saveProgress = () => store.set(K.progress, progress);

  let filter = store.get(K.filter, 'alle');
  if (!FILTER_LABEL[filter]) filter = 'alle';
  let tab = store.get(K.tab, 'learn');
  if (!TITLES[tab]) tab = 'learn';
  let quizMode = store.get(K.mode, 'mix');
  if (!['mix', 'km', 'mk'].includes(quizMode)) quizMode = 'mix';

  const pool = () => (filter === 'alle' ? CARDS : CARDS.filter((c) => c.g === filter));

  // =========================================================
  // Tabs, Filter, Navbar
  // =========================================================
  function setTab(t) {
    tab = t;
    store.set(K.tab, t);
    stopConfetti();
    $$('.tab').forEach((b) => {
      const on = b.dataset.tab === t;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $$('.view').forEach((v) => {
      const on = v.id === 'view-' + t;
      v.hidden = !on;
      if (on) { v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); }
    });
    $('#largeTitle').textContent = TITLES[t];
    $('#compactTitle').textContent = TITLES[t];
    moveTabIndicator();
    window.scrollTo(0, 0);
    if (t === 'learn') renderLearn();
    if (t === 'list') renderList();
    if (t === 'quiz' && !quiz) updateQuizStart();
  }

  function moveTabIndicator() {
    const b = $(`.tab[data-tab="${tab}"]`);
    const ind = $('#tabIndicator');
    if (!b || !ind) return;
    ind.style.width = b.offsetWidth + 'px';
    ind.style.transform = `translateX(${b.offsetLeft}px)`;
  }

  function setFilter(f, initial = false) {
    filter = f;
    store.set(K.filter, f);
    const btns = $$('.seg-btn');
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
    const idx = btns.findIndex((b) => b.dataset.filter === f);
    $('.seg-indicator').style.transform = `translateX(${idx * 100}%)`;
    if (initial) return;
    haptic(6);
    resetLearnSession();
    renderLearn();
    resetQuiz();
    renderList();
  }

  const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 36);

  // =========================================================
  // LERNEN
  // =========================================================
  let queue = [];
  let current = null;
  let flipped = false;
  let busy = false;
  const cardEl = $('#card');

  function buildQueue() {
    // Unbekannte Karten, gemischt; oft falsch beantwortete zuerst
    const p = shuffle(pool().filter((c) => !prog(c.id).known));
    p.sort((a, b) => prog(b.id).wrong - prog(a.id).wrong);
    queue = p;
  }
  function resetLearnSession() { queue = []; current = null; flipped = false; }

  function updateLearnProgress() {
    const p = pool();
    const known = p.filter((c) => prog(c.id).known).length;
    const pct = p.length ? Math.round((known / p.length) * 100) : 0;
    $('#learnCount').textContent = `${known} von ${p.length} gewusst`;
    $('#learnPct').textContent = pct + ' %';
    $('#learnBar').style.width = pct + '%';
    const pb = $('#learnProgress');
    pb.setAttribute('aria-valuemax', String(p.length));
    pb.setAttribute('aria-valuenow', String(known));
    pb.setAttribute('aria-valuetext', `${known} von ${p.length} gewusst`);
    $('#learnLeft').textContent = current ? `noch ${queue.length + 1}` : '';
  }

  function renderLearn() {
    if (!current) {
      if (!queue.length) buildQueue();
      current = queue.shift() || null;
      flipped = false;
    }
    const done = !current;
    $('#learnDone').hidden = !done;
    $('#learnStage').hidden = done;
    $('#learnActions').hidden = done;
    if (done) {
      const n = pool().length;
      $('#doneText').textContent = filter === 'alle'
        ? `Du kennst alle ${n} Klemmen. Stark!`
        : `Du kennst alle ${n} Klemmen in „${FILTER_LABEL[filter]}“.`;
    } else {
      paintCard();
    }
    updateLearnProgress();
  }

  function paintCard() {
    const c = current;
    cardEl.classList.toggle('flipped', flipped);
    $$('.card-badge', cardEl).forEach((b) => { b.textContent = GROUPS[c.g]; });
    const fk = $('#frontK');
    fk.textContent = c.k;
    fk.classList.toggle('long', c.k.length > 3);
    $('#backK').textContent = 'Klemme ' + c.k;
    $('#backM').textContent = c.m;
    const h = $('#backH');
    h.textContent = c.h ? '💡 ' + c.h : '';
    h.hidden = !c.h;
    cardEl.setAttribute('aria-label', flipped
      ? `Klemme ${c.k}: ${c.m}${c.h ? ' (' + c.h + ')' : ''}. Pfeil rechts oder Gewusst, Pfeil links oder Nochmal.`
      : `Klemme ${c.k}. Antippen oder Leertaste zum Umdrehen.`);
  }

  function flip() {
    if (busy || !current) return;
    flipped = !flipped;
    haptic(8);
    paintCard();
  }

  function setTags(dx) {
    const v = Math.max(-1, Math.min(1, dx / 90));
    $('.tag-ok', cardEl).style.opacity = String(Math.max(0, v));
    $('.tag-again', cardEl).style.opacity = String(Math.max(0, -v));
  }

  function rate(ok) {
    if (busy || !current) return;
    busy = true;
    const s = prog(current.id);
    if (ok) { s.right++; s.known = true; }
    else {
      s.wrong++; s.known = false;
      // kommt nach 2–3 anderen Karten wieder
      const pos = Math.min(queue.length, 2 + Math.floor(Math.random() * 2));
      queue.splice(pos, 0, current);
    }
    saveProgress();
    haptic(ok ? 14 : [8, 50, 8]);
    updateLearnProgress();

    const finish = () => {
      current = queue.shift() || null;
      flipped = false;
      cardEl.classList.add('no-anim');
      cardEl.style.transition = 'none';
      cardEl.style.transform = '';
      cardEl.style.opacity = '';
      setTags(0);
      renderLearn();
      if (current) { cardEl.classList.remove('enter'); void cardEl.offsetWidth; cardEl.classList.add('enter'); }
      requestAnimationFrame(() => {
        cardEl.classList.remove('no-anim');
        cardEl.style.transition = '';
        busy = false;
      });
    };

    if (reduceMotion.matches) { finish(); return; }
    const dir = ok ? 1 : -1;
    const w = window.innerWidth;
    cardEl.style.transition = 'transform .42s cubic-bezier(.3,.7,.4,1), opacity .42s ease';
    cardEl.style.transform = `translateX(${dir * w * 1.1}px) rotate(${dir * 20}deg)`;
    cardEl.style.opacity = '0';
    setTags(dir * 100);
    setTimeout(finish, 380);
  }

  // Swipe & Tap
  let drag = null;
  cardEl.addEventListener('pointerdown', (e) => {
    if (busy || !current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, t: performance.now(), id: e.pointerId, axis: null };
  });
  cardEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.axis && Math.hypot(dx, dy) > 8) {
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'x') {
        try { cardEl.setPointerCapture(e.pointerId); } catch { /* egal */ }
        cardEl.style.transition = 'none';
      }
    }
    if (drag.axis === 'x') {
      // leichter Gummiband-Widerstand
      drag.dx = dx;
      const r = dx * 0.06;
      cardEl.style.transform = `translateX(${dx}px) translateY(${Math.abs(dx) * 0.04}px) rotate(${r}deg)`;
      setTags(dx);
    }
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.axis === 'x') {
      const v = d.dx / Math.max(1, performance.now() - d.t);
      if (d.dx > 100 || (d.dx > 40 && v > 0.5)) return rate(true);
      if (d.dx < -100 || (d.dx < -40 && v < -0.5)) return rate(false);
      cardEl.style.transition = 'transform .6s var(--spring)';
      cardEl.style.transform = '';
      setTags(0);
    } else if (!d.axis && e.type === 'pointerup') {
      flip();
    }
  };
  cardEl.addEventListener('pointerup', endDrag);
  cardEl.addEventListener('pointercancel', endDrag);
  cardEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
  });
  document.addEventListener('keydown', (e) => {
    if (tab !== 'learn' || e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); rate(true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); rate(false); }
  });

  $('#btnKnown').addEventListener('click', () => rate(true));
  $('#btnAgain').addEventListener('click', () => rate(false));

  function resetFilterProgress() {
    pool().forEach((c) => { progress[c.id] = { known: false, right: 0, wrong: 0 }; });
    saveProgress();
    resetLearnSession();
    renderLearn();
    renderList();
  }
  $('#btnRestart').addEventListener('click', () => { haptic(12); resetFilterProgress(); });
  $('#btnReset').addEventListener('click', () => {
    const scope = filter === 'alle' ? 'aller Klemmen' : `von „${FILTER_LABEL[filter]}“`;
    if (window.confirm(`Lernfortschritt ${scope} wirklich zurücksetzen?`)) {
      resetFilterProgress();
      toast('Fortschritt zurückgesetzt');
    }
  });

  // =========================================================
  // QUIZ
  // =========================================================
  let quiz = null;

  function showQuizScreen(name) {
    ['start', 'question', 'result'].forEach((n) => { $('#quiz-' + n).hidden = n !== name; });
  }
  function bestKey() { return filter + '.' + quizMode; }

  function updateQuizStart() {
    const n = Math.min(QUIZ_MAX, pool().length);
    $('#quizInfo').textContent = `${n} Fragen · ${FILTER_LABEL[filter]}`;
    const best = store.get(K.best, {})[bestKey()];
    $('#quizBest').textContent = best ? `Dein Rekord: ${best.s} von ${best.n} richtig` : '';
    $$('.mode-row').forEach((r) => {
      const on = r.dataset.mode === quizMode;
      r.setAttribute('aria-checked', String(on));
      r.tabIndex = on ? 0 : -1;
    });
  }
  function resetQuiz() { quiz = null; showQuizScreen('start'); updateQuizStart(); }

  function makeQuestion(card) {
    const dir = quizMode === 'mix' ? (Math.random() < 0.5 ? 'km' : 'mk') : quizMode;
    const src = pool().length >= 4 ? pool() : CARDS;
    const key = dir === 'km' ? 'm' : 'k';
    const seen = new Set([card[key]]);
    const others = [];
    for (const o of shuffle(src.filter((x) => x.id !== card.id))) {
      if (!seen.has(o[key])) { seen.add(o[key]); others.push(o); }
      if (others.length === 3) break;
    }
    return { card, dir, opts: shuffle([card, ...others]) };
  }

  function startQuiz() {
    const picks = shuffle(pool().slice()).slice(0, Math.min(QUIZ_MAX, pool().length));
    quiz = { qs: picks.map(makeQuestion), i: 0, score: 0, answered: false, wrong: [] };
    haptic(10);
    showQuizScreen('question');
    renderQuestion();
    window.scrollTo(0, 0);
  }

  function renderQuestion() {
    const q = quiz.qs[quiz.i];
    quiz.answered = false;
    $('#qCounter').textContent = `Frage ${quiz.i + 1} von ${quiz.qs.length}`;
    $('#qScore').textContent = `${quiz.score} richtig`;
    $('#qBar').style.width = (quiz.i / quiz.qs.length) * 100 + '%';
    $('#qPrompt').textContent = q.dir === 'km' ? 'Was bedeutet Klemme …' : 'Welche Klemme ist …';
    const t = $('#qText');
    t.textContent = q.dir === 'km' ? q.card.k : q.card.m;
    t.classList.toggle('big', q.dir === 'km');
    const qc = $('#qCard');
    qc.classList.remove('enter'); void qc.offsetWidth; qc.classList.add('enter');

    const list = $('#qOptions');
    list.replaceChildren(...q.opts.map((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'option glass';
      b.dataset.id = o.id;
      b.innerHTML = `<span class="opt-letter" aria-hidden="true">${'ABCD'[i]}</span><span class="opt-text"></span><span class="opt-mark"></span>`;
      $('.opt-text', b).textContent = q.dir === 'km' ? o.m : 'Klemme ' + o.k;
      b.addEventListener('click', () => answer(o.id, b));
      return b;
    }));
    $('#qFeedback').hidden = true;
    $('#qNext').hidden = true;
  }

  function answer(id, btn) {
    if (!quiz || quiz.answered) return;
    quiz.answered = true;
    const q = quiz.qs[quiz.i];
    const ok = id === q.card.id;
    if (ok) quiz.score++;
    else { quiz.wrong.push(q.card); prog(q.card.id).wrong++; saveProgress(); }

    $$('.option', $('#qOptions')).forEach((b) => {
      b.disabled = true;
      const mark = $('.opt-mark', b);
      if (b.dataset.id === q.card.id) { b.classList.add('correct'); mark.textContent = '✓ Richtig'; }
      else if (b === btn) { b.classList.add('wrong'); mark.textContent = '✗ Falsch'; }
      else b.classList.add('dim');
    });
    const fb = $('#qFeedback');
    fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
    fb.textContent = ok ? '✓ Richtig!' : `✗ Falsch – Klemme ${q.card.k} = ${q.card.m}`;
    fb.hidden = false;
    $('#qScore').textContent = `${quiz.score} richtig`;
    $('#qBar').style.width = ((quiz.i + 1) / quiz.qs.length) * 100 + '%';
    haptic(ok ? 15 : [10, 60, 10]);

    const next = $('#qNext');
    next.textContent = quiz.i + 1 < quiz.qs.length ? 'Weiter' : 'Ergebnis anzeigen';
    next.hidden = false;
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }

  function nextQuestion() {
    if (!quiz) return;
    quiz.i++;
    if (quiz.i < quiz.qs.length) { renderQuestion(); window.scrollTo(0, 0); }
    else showResult();
  }

  function showResult() {
    const n = quiz.qs.length;
    const s = quiz.score;
    const pct = Math.round((s / n) * 100);
    showQuizScreen('result');
    window.scrollTo(0, 0);
    $('#rScore').textContent = `${s} / ${n}`;
    $('#rPct').textContent = pct + ' %';
    $('#rMsg').textContent = pct === 100 ? 'Perfekt! Alles richtig 🏆'
      : pct >= 80 ? 'Sehr gut! 💪'
      : pct >= 50 ? 'Gut gemacht – da geht noch was!'
      : 'Weiter üben – du schaffst das!';

    const bests = store.get(K.best, {});
    const prev = bests[bestKey()];
    const isRecord = !prev || s / n > prev.s / prev.n;
    if (isRecord) { bests[bestKey()] = { s, n }; store.set(K.best, bests); }
    $('#rBest').textContent = isRecord && prev ? 'Neuer Rekord! 🎉' : prev ? `Rekord: ${prev.s} von ${prev.n}` : '';

    const ring = $('#ringFill');
    const C = 2 * Math.PI * 52;
    ring.style.transition = 'none';
    ring.style.strokeDashoffset = String(C);
    void ring.getBoundingClientRect();
    ring.style.transition = '';
    requestAnimationFrame(() => { ring.style.strokeDashoffset = String(C * (1 - s / n)); });

    const wrap = $('#rWrongWrap');
    wrap.hidden = quiz.wrong.length === 0;
    $('#rWrong').innerHTML = quiz.wrong.map((c) =>
      `<div class="wrong-row"><span class="kl-chip">${esc(c.k)}</span><span class="kl-mean">${esc(c.m)}${c.h ? `<span class="kl-hint">${esc(c.h)}</span>` : ''}</span></div>`).join('');

    haptic([20, 40, 20]);
    confetti(pct);
  }

  $('#btnStartQuiz').addEventListener('click', startQuiz);
  $('#qNext').addEventListener('click', nextQuestion);
  $('#qQuit').addEventListener('click', () => { haptic(6); resetQuiz(); });
  $('#btnAgainQuiz').addEventListener('click', startQuiz);
  $('#btnQuizBack').addEventListener('click', () => { resetQuiz(); window.scrollTo(0, 0); });
  $$('.mode-row').forEach((r) => r.addEventListener('click', () => {
    quizMode = r.dataset.mode;
    store.set(K.mode, quizMode);
    haptic(6);
    updateQuizStart();
  }));
  $('#modeList').addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const rows = $$('.mode-row');
    const i = rows.findIndex((r) => r.dataset.mode === quizMode);
    const n = rows[(i + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length];
    n.click(); n.focus();
  });

  // =========================================================
  // LISTE
  // =========================================================
  function highlight(text, q) {
    if (!q) return esc(text);
    const i = norm(text).indexOf(q);
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }

  function renderList() {
    const raw = $('#search').value.trim();
    const q = norm(raw);
    const items = pool().filter((c) => !q || norm(`${c.k} ${c.m} ${c.h || ''}`).includes(q));
    const html = Object.keys(GROUPS).map((g) => {
      const rows = items.filter((c) => c.g === g);
      if (!rows.length) return '';
      return `<h2 class="section-label">${GROUPS[g]} · ${rows.length}</h2>
        <div class="list-card glass">
          <table class="kl-table">
            <thead><tr><th scope="col">Klemme</th><th scope="col">Bedeutung</th><th scope="col"><span class="sr-only">Status</span></th></tr></thead>
            <tbody>${rows.map((c) => `
              <tr>
                <td><span class="kl-chip">${highlight(c.k, q)}</span></td>
                <td><span class="kl-mean">${highlight(c.m, q)}</span>${c.h ? `<span class="kl-hint">${highlight(c.h, q)}</span>` : ''}</td>
                <td>${prog(c.id).known ? '<span class="known-dot" title="gewusst" aria-hidden="true">✓</span><span class="sr-only">gewusst</span>' : ''}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    }).join('');
    $('#listWrap').innerHTML = html;
    const empty = $('#listEmpty');
    empty.hidden = items.length > 0;
    empty.textContent = `Keine Treffer für „${raw}“.`;
  }
  $('#search').addEventListener('input', renderList);
  $('#search').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  // =========================================================
  // Teilen, Toast, Konfetti
  // =========================================================
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  async function share() {
    haptic(8);
    const url = location.origin + location.pathname;
    const data = { title: 'Klemmen-Trainer', text: 'Klemmenbezeichnungen lernen – Karteikarten & Quiz 🔌🚗', url };
    if (navigator.share) {
      try { await navigator.share(data); } catch { /* abgebrochen */ }
      return;
    }
    try { await navigator.clipboard.writeText(url); toast('✓ Link kopiert'); }
    catch { window.prompt('Link zum Kopieren:', url); }
  }
  $('#shareBtn').addEventListener('click', share);

  let confettiRun = 0;
  function stopConfetti() {
    confettiRun++;
    const cv = $('#confetti');
    const ctx = cv.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
  }
  function confetti(pct) {
    if (reduceMotion.matches) return;
    const run = ++confettiRun;
    const cv = $('#confetti');
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#0099FF', '#60B1FD', '#E93F26', '#FE725A', '#067944', '#FDFDFE'];
    const count = 50 + Math.round(pct * 0.9);
    const parts = Array.from({ length: count }, () => ({
      x: W / 2 + (Math.random() - 0.5) * 60,
      y: H * 0.38,
      vx: (Math.random() - 0.5) * 13,
      vy: -Math.random() * 13 - 5,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 6,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
    const start = performance.now();
    const step = (now) => {
      if (run !== confettiRun) return;
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.vy += 0.32; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t / 2600);
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
        ctx.restore();
      }
      if (t < 2600) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(step);
  }

  // =========================================================
  // Start
  // =========================================================
  $$('.tab').forEach((b) => b.addEventListener('click', () => { if (b.dataset.tab !== tab) { haptic(6); setTab(b.dataset.tab); } }));
  $('.tabbar').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const tabs = $$('.tab');
    const i = tabs.findIndex((b) => b.dataset.tab === tab);
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    setTab(n.dataset.tab); n.focus();
  });
  $$('.seg-btn').forEach((b) => b.addEventListener('click', () => { if (b.dataset.filter !== filter) setFilter(b.dataset.filter); }));
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', moveTabIndicator);

  setFilter(filter, true);
  resetQuiz();
  setTab(tab);
  onScroll();
  // Indikator erst nach Layout ohne Animation setzen
  const ind = $('#tabIndicator');
  ind.style.transition = 'none';
  moveTabIndicator();
  requestAnimationFrame(() => { ind.style.transition = ''; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveTabIndicator);

  // Service Worker (offline)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
})();
