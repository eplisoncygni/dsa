(function () {
  "use strict";

  const TOPICS = window.TOPICS || [];
  const FAMILIES = window.FAMILIES || [];
  const MODELS = window.MODELS || [];
  const ROSETTA = window.ROSETTA || { mappings: [], gotchas: [] };
  const SIGNALS = window.SIGNALS || [];
  const QUIZZES = window.QUIZZES || [];
  const HABITS = window.SENIOR_HABITS || [];

  const E = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const DIFF = { e: "Easy", m: "Med", h: "Hard" };
  const DAY_MS = 86400000;
  const FAIL_MODES = ["Recognition", "Invariant/State", "Python Syntax", "Edge Case"];

  /* ---------------- state ---------------- */
  const LS_KEY = "dsamastery.v2";
  const LS_DRILL = "dsamastery.drill.v2";
  const LS_PREFS = "dsamastery.prefs.v2";

  let state = {
    probs: {},     // id -> { p1, p2, p3, lastAt, nextDue, best, fails:[], note:"" }
    gates: {},     // "topicId:idx" -> 1
    activity: {},  // "YYYY-MM-DD" -> count
    quizStats: { right: 0, total: 0 },
    updatedAt: 0
  };

  let prefs = {
    lang: "both",      // "both" | "py" | "cs"
    order: "weak",     // "weak" | "classic"
    theme: "",         // "" | "light" | "dark"
    gistToken: "",
    gistId: "",
    scope: {}
  };

  let serverAvailable = false;
  let saveTimer = null;
  let showAllDue = false;
  let peekedNotes = {};

  function todayKey(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * DAY_MS);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  function loadLocal() {
    try {
      const s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
      if (s && typeof s === "object") state = Object.assign(state, s);
      const p = JSON.parse(localStorage.getItem(LS_PREFS) || "null");
      if (p && typeof p === "object") prefs = Object.assign(prefs, p);
    } catch (_) {}
  }

  function savePrefs() {
    try { localStorage.setItem(LS_PREFS, JSON.stringify(prefs)); } catch (_) {}
  }

  function recordActivity() {
    const k = todayKey();
    state.activity[k] = (state.activity[k] || 0) + 1;
  }

  function saveState() {
    state.updatedAt = Date.now();
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (_) {}
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (serverAvailable) pushToServer();
    }, 400);
  }

  async function initServerSync() {
    if (location.protocol === "file:") return;
    try {
      const r = await fetch("/api/progress", { cache: "no-store" });
      if (!r.ok) return;
      serverAvailable = true;
      const remote = await r.json();
      if (remote && remote.updatedAt && remote.updatedAt > (state.updatedAt || 0)) {
        state = Object.assign(state, remote);
        try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (_) {}
        repaint();
      } else if (state.updatedAt) {
        pushToServer();
      }
      updateSyncNote();
    } catch (_) {
      serverAvailable = false;
    }
  }

  async function pushToServer() {
    try {
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state)
      });
    } catch (_) {}
  }

  function updateSyncNote() {
    const el = E("syncStatus");
    if (!el) return;
    el.textContent = serverAvailable
      ? "Connected to local serve.py → auto-saving directly to workspace progress.json (readable by Antigravity)."
      : "Running offline in browser localStorage. Run `python3 serve.py` to auto-sync with workspace progress.json, or use JSON Export/Import below.";
  }

  /* ---------------- data helpers ---------------- */
  function prec(id) {
    return state.probs[id] || { p1: 0, p2: 0, p3: 0, lastAt: 0, nextDue: 0, best: 0, fails: [], note: "" };
  }

  function allProbs() {
    const out = [];
    TOPICS.forEach((t) => t.probs.forEach((p) => out.push({ p, t })));
    return out;
  }

  function dueList() {
    const now = Date.now();
    return allProbs()
      .map((x) => ({ ...x, r: prec(x.p.id) }))
      .filter((x) => x.r.nextDue && x.r.nextDue <= now)
      .sort((a, b) => a.r.nextDue - b.r.nextDue);
  }

  function dueLabel(r) {
    if (!r.nextDue) return "";
    const diffDays = Math.floor((Date.now() - r.nextDue) / DAY_MS);
    if (diffDays > 0) return `<span class="due-pill overdue">overdue ${diffDays}d</span>`;
    if (diffDays === 0) return `<span class="due-pill">due today</span>`;
    const inDays = Math.ceil((r.nextDue - Date.now()) / DAY_MS);
    return `<span class="tgt">next in ${inDays}d</span>`;
  }

  function topicStats(t) {
    let p1 = 0, p2 = 0, p3 = 0, g = 0;
    t.probs.forEach((p) => {
      const r = prec(p.id);
      if (r.p1) p1++;
      if (r.p2) p2++;
      if (r.p3) p3++;
    });
    t.gate.forEach((_, i) => { if (state.gates[t.id + ":" + i]) g++; });
    return { p1, p2, p3, total: t.probs.length, g, gTotal: t.gate.length };
  }

  function topicState(t) {
    const s = topicStats(t);
    if (s.g === s.gTotal && s.p2 >= Math.ceil(s.total * 0.7)) return "done";
    if (s.p1 > 0) return "part";
    return "none";
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function updateBadges() {
    const n = dueList().length;
    const b = E("dueBadgeSide");
    if (b) { b.textContent = n; b.hidden = n === 0; }
    const d = E("dueDotMob");
    if (d) d.hidden = n === 0;
  }

  /* ---------------- code block renderer (Py + C# bridge) ---------------- */
  function renderCodePair(label, py, cs) {
    const mode = prefs.lang;
    let inner = "";
    if (mode === "both") {
      inner = `<div class="code-split two">
        <div><span class="code-pane-h">Python 3</span><pre>${esc(py)}</pre></div>
        <div><span class="code-pane-h">C#</span><pre>${esc(cs)}</pre></div>
      </div>`;
    } else if (mode === "py") {
      inner = `<div class="code-split"><div><span class="code-pane-h">Python 3</span><pre>${esc(py)}</pre></div></div>`;
    } else {
      inner = `<div class="code-split"><div><span class="code-pane-h">C#</span><pre>${esc(cs)}</pre></div></div>`;
    }
    return `<p class="codelabel"><span>${esc(label)}</span></p>${inner}`;
  }

  /* ---------------- problem row ---------------- */
  function probRow(p, t, showTopic) {
    const r = prec(p.id);
    const url = `https://leetcode.com/problems/${p.s}/`;
    const bestTxt = r.best
      ? `<span class="best${r.best > p.tgt * 60 ? " over" : ""}">best ${fmtTime(r.best)}</span>`
      : "";
    const coreBadge = p.core ? `<span class="core-pill">CORE</span>` : "";
    const noteSection = r.note
      ? (peekedNotes[p.id]
          ? `<div class="note-shown"><b>My takeaway:</b> ${esc(r.note)} <button class="timebtn" data-editnote="${p.id}" style="margin-left:6px">edit</button></div>`
          : `<button class="note-peek" data-peek="${p.id}">Peek my 1-line takeaway</button>`)
      : `<button class="note-peek" data-editnote="${p.id}">+ add 1-line takeaway</button>`;

    return `<li class="prob">
      <div class="passes">
        <button class="pass" data-on="${r.p1 ? 1 : 0}" data-pass="${p.id}:1" title="Pass 1 — Learn deeply in Zed (Py + C#), no clock">1</button>
        <button class="pass" data-on="${r.p2 ? 1 : 0}" data-pass="${p.id}:2" title="Pass 2 — Solo recall + hand dry-run, no clock">2</button>
        <button class="pass p3" data-on="${r.p3 ? 1 : 0}" data-pass="${p.id}:3" title="Pass 3 — Cold timed speed + senior trade-offs">★</button>
      </div>
      <div class="pbody">
        <div class="ptitle">
          <span class="pno">#${p.id}</span>
          <a href="${url}" target="_blank" rel="noopener">${esc(p.t)}</a>
        </div>
        ${showTopic ? `<div class="pwhy" style="color:var(--indigo)">${esc(t.name)}</div>` : ""}
        <div class="pwhy">${esc(p.why)}</div>
        <div class="pfoot">
          ${coreBadge}
          <span class="diff ${p.d}">${DIFF[p.d]}</span>
          <span class="tgt">target ${p.tgt}m</span>
          ${bestTxt}
          ${dueLabel(r)}
          <button class="timebtn" data-run="${t.id}|${p.id}">drill</button>
          <button class="timebtn" data-copyprob="${t.id}|${p.id}">copy for coach</button>
        </div>
        <div class="note-box" id="nb-${p.id}">${noteSection}</div>
      </div>
    </li>`;
  }

  /* ---------------- views ---------------- */
  function renderToday() {
    const due = dueList();
    const visibleDue = showAllDue ? due : due.slice(0, 5);
    const totalP = allProbs().length;
    const coreCount = allProbs().filter((x) => x.p.core).length;

    // weekly consistency count
    let weekDays = 0;
    for (let i = 0; i < 7; i++) if (state.activity[todayKey(-i)]) weekDays++;

    let h = `<header class="mast">
      <h1>Today &amp; Study Plan</h1>
      <p>All 20 DSA topics (${totalP} unique problems · ${coreCount} Core anchors). Built for a calm 1-year consistency rhythm — learn deeply in Python using your C# intuition, and drill for Senior rounds.</p>
      <div class="targets">
        <span class="tchip"><b>This week</b> ${weekDays}/7 active days</span>
        <span class="tchip"><b>Due today</b> ${due.length} reviews</span>
        <span class="tchip"><b>Busy-day floor</b> 15 min (1 review or 90s quiz)</span>
      </div>
    </header>`;

    // Due Today card
    h += `<section class="block"><h2>Due Today (Spaced Repetition)</h2>`;
    if (!due.length) {
      h += `<div class="card green"><p><b>Queue clear!</b> Mark any problem's <b>Pass 1</b> when you learn it and it will automatically resurface here in +3 days for Pass 2, then +14 days for timed Pass 3.</p></div>`;
    } else {
      h += `<p>Showing your top ${visibleDue.length} of ${due.length} due reviews. Solve cold + hand dry-run before running.</p>
        <ul class="plist">${visibleDue.map((x) => probRow(x.p, x.t, true)).join("")}</ul>`;
      if (due.length > 5) {
        h += `<div class="btnrow"><button class="btn sm ghost" data-toggle-due="1">${showAllDue ? "Show top 5 only" : `Show all ${due.length} due`}</button></div>`;
      }
    }
    h += `</section>`;

    // Signal lookup
    h += `<section class="lookup"><div class="lookup-head">
      <h2>What pattern is this?</h2>
      <p>Type a cue from any problem — <em>negatives</em>, <em>contiguous</em>, <em>k stops</em>, <em>all subsets</em>, <em>median</em>, <em>O(1)</em>.</p>
      <input id="sigq" type="search" placeholder="Search problem signal..." autocomplete="off">
    </div><div id="sigList">${sigRows("")}</div></section>`;

    // 20-topic roadmap
    h += `<section class="block">
      <h2>All 20 DSA Topics</h2>
      <p>Every topic has equal depth: Brute Force → Optimal, Mental Model, Senior "Say Out Loud", Python + C# templates, and Mastery Gate.</p>
      <div class="order-bar">
        <button data-order="weak" aria-pressed="${prefs.order === "weak"}">Weakness-First (Recursion → Graphs → DP → Speed)</button>
        <button data-order="classic" aria-pressed="${prefs.order === "classic"}">Classic Order (By 6 Families)</button>
      </div>`;

    if (prefs.order === "weak") {
      const sorted = TOPICS.slice().sort((a, b) => a.weakOrder - b.weakOrder);
      h += `<ul class="ladder">${sorted.map((t) => topicRowHTML(t)).join("")}</ul>`;
    } else {
      FAMILIES.forEach((f) => {
        const list = TOPICS.filter((t) => t.fam === f.id);
        h += `<div class="fam-hd"><h3>${f.id}. ${esc(f.name)}</h3><span>${esc(f.desc)}</span></div>
          <ul class="ladder">${list.map((t) => topicRowHTML(t)).join("")}</ul>`;
      });
    }
    h += `</section>`;

    // 3-pass + Zed vs Hand-trace guide
    h += `<section class="block"><h2>The 3-Pass Learning Loop (Zed → Hand-Trace → Speed)</h2>
      <div class="card">
        <div class="tblwrap"><table><thead><tr><th>Pass</th><th>Editor &amp; Rule</th><th>Schedule</th></tr></thead><tbody>
          <tr><td class="m">1 · Learn</td><td><b>Zed + Python debugger/prints OK.</b> Read Py+C# side-by-side, derive Brute Force → Optimal, retype cleanly, write 1-line takeaway.</td><td class="m">Day 0</td></tr>
          <tr><td class="m">2 · Recall</td><td><b>Zed (autocomplete OFF, no debugger).</b> Solve cold from invariant + <b>hand dry-run</b> 1 normal &amp; 1 edge case before running.</td><td class="m">+3 days</td></tr>
          <tr><td class="m">★ · Speed</td><td><b>Plain editor / LeetCode + Timer.</b> Beat target + verbalize trade-offs &amp; follow-ups. Over target? Tag failure mode → retry +7d.</td><td class="m">+14 days</td></tr>
        </tbody></table></div>
      </div></section>`;

    E("v-today").innerHTML = h;
    const q = E("sigq");
    if (q) q.addEventListener("input", () => { E("sigList").innerHTML = sigRows(q.value.trim()); });
  }

  function topicRowHTML(t) {
    const s = topicStats(t), st = topicState(t);
    return `<li class="lrow"><button data-topic="${t.id}">
      <span class="lpin"><span class="st">${t.n < 10 ? "0" : ""}${t.n}</span><span class="dot ${st}"></span></span>
      <span class="lmeta">
        <span class="lname">${esc(t.name)}</span>
        <span class="lgloss">${esc(t.gloss)}</span>
      </span>
      <span class="ldays">P2 ${s.p2}/${s.total}<br>★ ${s.p3}</span>
    </button></li>`;
  }

  function sigRows(q) {
    const ql = q.toLowerCase();
    const f = ql ? SIGNALS.filter((s) => (s[0] + " " + s[1]).toLowerCase().includes(ql)) : SIGNALS.slice(0, 7);
    if (!f.length) return `<div class="sig-empty">No match. Try: negatives, contiguous, sorted, shortest, k stops, subsets, median, O(1).</div>`;
    return f.map((s) => `<button class="sig" data-topic="${s[2]}"><span class="cue">${esc(s[0])}</span><span class="pat">${esc(s[1])}</span></button>`).join("");
  }

  function renderTopic(id) {
    const t = TOPICS.find((x) => x.id === id);
    if (!t) return;
    const s = topicStats(t);
    const fam = FAMILIES.find((f) => f.id === t.fam);

    const secs = [
      ["Brute Force → Optimal & Mental Model",
        `<div class="bf-box"><p class="lbl">Brute Force → Bottleneck → Optimal</p><p>${esc(t.bfToOpt)}</p></div>
         <p><b>Mental model &amp; invariant:</b> ${esc(t.model)}</p>
         <div class="senior-box"><p class="lbl">Senior "Say Out Loud"</p><p>${esc(t.seniorSay)}</p></div>
         <p style="font-size:14.5px;color:var(--ink-2)"><b>Likely Senior Follow-Up:</b> ${esc(t.followUp)}</p>`, true],
      ["When to use (and when not to)",
        `<ul class="cues">${t.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
         <p style="color:var(--ink-2);margin-top:4px">And when NOT to:</p>
         <ul class="cues no">${t.no.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>`, false],
      ["Templates (Python 3 & C#)",
        t.templates.map((c) => renderCodePair(c.label, c.py, c.cs)).join("") +
        `<div class="bigo">${t.bigo.map((b) => `<span>${esc(b)}</span>`).join("")}</div>`, true],
      ["Pitfalls & Edge Cases",
        t.pitfalls.map((p) => `<div class="pitfall"><p><b>${esc(p[0])}</b></p><p>${esc(p[1])}</p></div>`).join(""), false]
    ];

    let h = `<div class="crumb" style="display:flex;justify-content:space-between;align-items:center">
        <button class="backbtn" data-goto="today">← all 20 topics</button>
        <button class="timebtn" data-copytopic="${t.id}">copy topic context for coach</button>
      </div>
      <header class="stage-head">
        <span class="kicker">Topic ${t.n < 10 ? "0" : ""}${t.n} of 20 · ${esc(fam ? fam.name : "")} · Pass 2: ${s.p2}/${s.total} · ★ ${s.p3}</span>
        <h1>${esc(t.name)}</h1>
        <p class="gloss">${esc(t.gloss)}</p>
      </header>`;

    h += secs.map((sec, i) => `<div class="sec${sec[2] ? " open" : ""}">
      <button class="sec-btn" data-sec="${i}">${sec[0]}<span class="caret">›</span></button>
      <div class="sec-body">${sec[1]}</div>
    </div>`).join("");

    h += `<section class="block">
      <h2>Problem Ladder</h2>
      <p><b>CORE</b> problems are the highest-signal senior anchors; all problems build depth. Click <code>1</code> / <code>2</code> / <code>★</code> to advance passes and auto-schedule reviews.</p>
      <ul class="plist">${t.probs.map((p) => probRow(p, t, false)).join("")}</ul>
      <p class="plegend">1 · learned in Zed (+3d) &nbsp; 2 · solo recall + hand dry-run (+14d) &nbsp; ★ · timed speed mastered (+30d)</p>
    </section>`;

    h += `<div class="gate">
      <h3>Mastery Gate (${s.g}/${s.gTotal})</h3>
      <p>Tick honestly when each habit feels automatic.</p>
      ${t.gate.map((g, i) => {
        const k = t.id + ":" + i, on = state.gates[k] ? 1 : 0;
        return `<div class="gitem"><button class="gbox" data-on="${on}" data-gate="${k}">${on ? "✓" : ""}</button><span>${esc(g)}</span></div>`;
      }).join("")}
      ${s.g === s.gTotal ? `<p class="gdone">Gate cleared — solid mastery of ${esc(t.name)}.</p>` : ""}
    </div>`;

    E("v-topic").innerHTML = h;
    window.scrollTo(0, 0);
  }

  function renderModels() {
    let h = `<header class="mast">
      <h1>The 4 Mental Models</h1>
      <p>Deep DSA mastery isn't memorizing 200 solutions — it's recognizing which of these 4 invariant families governs the problem, then deriving the code cleanly.</p>
    </header>`;

    h += `<section class="block"><div class="shapes">` +
      MODELS.map((m, i) => `<div class="shape${i === 0 ? " open" : ""}">
        <button class="shape-btn" data-shape="${i}">
          <span class="shape-n">${m.num}</span>
          <span class="shape-t"><b>${esc(m.name)}</b><span>${esc(m.tag)}</span><em>${esc(m.summary)}</em></span>
          <span class="caret">›</span>
        </button>
        <div class="shape-body">
          <ul class="cues">${m.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
          ${renderCodePair("Canonical pattern", m.py, m.cs)}
        </div>
      </div>`).join("") + `</div></section>`;

    E("v-models").innerHTML = h;
  }

  /* ---------------- 90s Recognition Quiz ---------------- */
  let quiz = { cur: null, picked: null, left: 90, tick: null };

  function startQuizCard() {
    if (quiz.tick) clearInterval(quiz.tick);
    const pool = QUIZZES.filter((q) => !quiz.cur || q.id !== quiz.cur.id);
    quiz.cur = pool[Math.floor(Math.random() * pool.length)];
    quiz.picked = null;
    quiz.left = 90;
    quiz.tick = setInterval(() => {
      quiz.left = Math.max(0, quiz.left - 1);
      const el = E("quizTimer");
      if (el) {
        el.textContent = fmtTime(quiz.left);
        el.className = "clock" + (quiz.left <= 15 ? " over" : quiz.left <= 30 ? " warn" : "");
      }
      if (quiz.left === 0) clearInterval(quiz.tick);
    }, 1000);
    renderQuiz();
  }

  function renderQuiz() {
    const acc = state.quizStats.total ? Math.round((state.quizStats.right / state.quizStats.total) * 100) + "%" : "—";
    let h = `<header class="mast">
      <h1>90-Second Recognition</h1>
      <p>Read the constraints first. Name the pattern, invariant, and Big-O out loud before tapping an answer — no coding. Great for 10-minute phone sessions.</p>
      <div class="targets">
        <span class="tchip"><b>Accuracy</b> ${acc} (${state.quizStats.right}/${state.quizStats.total})</span>
        <span class="tchip"><b>Bank</b> ${QUIZZES.length} senior scenarios</span>
      </div>
    </header>`;

    h += `<div class="drill-card">`;
    if (!quiz.cur) {
      h += `<h3>Ready for a 90-second sprint?</h3>
        <p style="color:var(--ink-2)">You'll get a realistic interview prompt + constraints. Pick the right approach before the countdown ends.</p>
        <div class="btnrow"><button class="btn primary" data-qnext="1">Start Recognition Card</button></div>`;
    } else {
      const q = quiz.cur;
      h += `<div style="display:flex;justify-content:space-between;align-items:baseline">
          <span class="tgt">RECOGNITION COUNTDOWN</span>
          <div class="clock" id="quizTimer" style="font-size:32px">${fmtTime(quiz.left)}</div>
        </div>
        <div class="quiz-prompt">${esc(q.prompt)}</div>
        <div class="quiz-cons">Constraints: ${esc(q.constraints)}</div>
        <div class="quiz-opts">${q.opts.map((o, i) => {
          let cls = "qopt";
          if (quiz.picked !== null) {
            if (i === q.ans) cls += " correct";
            else if (i === quiz.picked) cls += " wrong";
          }
          return `<button class="${cls}" data-qopt="${i}" ${quiz.picked !== null ? "disabled" : ""}>${esc(o)}</button>`;
        }).join("")}</div>`;

      if (quiz.picked !== null) {
        h += `<div class="quiz-reveal">
          <p><b>Why:</b> ${esc(q.why)}</p>
          <p><b>Say out loud:</b> ${esc(q.say)}</p>
        </div>
        <div class="btnrow">
          <button class="btn primary" data-qnext="1">Next Card →</button>
          <button class="btn ghost" data-topic="${q.topic}">Review Topic</button>
        </div>`;
      }
    }
    h += `</div>`;
    E("v-quiz").innerHTML = h;
  }

  /* ---------------- Persistent Timed Drill + Senior Checklist ---------------- */
  let drill = { p: null, t: null, start: 0, elapsed: 0, tick: null, fails: [], habits: {} };

  function saveDrillSession() {
    if (!drill.p) { localStorage.removeItem(LS_DRILL); return; }
    try {
      localStorage.setItem(LS_DRILL, JSON.stringify({
        tid: drill.t.id, pid: drill.p.id, start: drill.start, fails: drill.fails, habits: drill.habits
      }));
    } catch (_) {}
  }

  function restoreDrillSession() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_DRILL) || "null");
      if (!raw) return;
      const t = TOPICS.find((x) => x.id === raw.tid);
      const p = t && t.probs.find((x) => x.id === raw.pid);
      if (t && p) {
        drill.t = t; drill.p = p; drill.start = raw.start;
        drill.fails = raw.fails || []; drill.habits = raw.habits || {};
        startTick();
      }
    } catch (_) {}
  }

  function startTick() {
    if (drill.tick) clearInterval(drill.tick);
    const update = () => {
      drill.elapsed = Math.max(0, Math.floor((Date.now() - drill.start) / 1000));
      const cls = clockClass();
      const c = E("clock"); if (c) { c.textContent = fmtTime(drill.elapsed); c.className = "clock" + cls; }
      const d = E("dockClock"); if (d) { d.textContent = fmtTime(drill.elapsed); d.className = "dk" + cls; }
    };
    update();
    drill.tick = setInterval(update, 500);
    E("dockLabel").textContent = `#${drill.p.id} · ${drill.p.t} (${drill.p.tgt}m)`;
    E("dock").classList.toggle("on", route.cur !== "drill");
  }

  function clockClass() {
    if (!drill.p) return "";
    const lim = drill.p.tgt * 60;
    if (drill.elapsed > lim) return " over";
    if (drill.elapsed > lim * 0.75) return " warn";
    return "";
  }

  function startDrill(t, p) {
    drill = { p, t, start: Date.now(), elapsed: 0, tick: drill.tick, fails: [], habits: {} };
    saveDrillSession();
    startTick();
    route.to("drill");
  }

  function finishDrill(solved) {
    if (!drill.p) return;
    const id = drill.p.id;
    const r = prec(id);
    const noteEl = E("drillNote");
    if (noteEl && noteEl.value.trim()) r.note = noteEl.value.trim();

    const within = drill.elapsed <= drill.p.tgt * 60;
    r.lastAt = Date.now();
    if (solved) {
      r.p1 = 1; r.p2 = 1;
      if (within) { r.p3 = 1; r.nextDue = Date.now() + 30 * DAY_MS; }
      else { r.nextDue = Date.now() + 7 * DAY_MS; }
      r.best = r.best ? Math.min(r.best, drill.elapsed) : drill.elapsed;
    } else {
      r.p1 = 1;
      r.nextDue = Date.now() + 3 * DAY_MS;
    }
    if (drill.fails.length) {
      r.fails = (r.fails || []).concat(drill.fails).slice(-12);
    }
    state.probs[id] = r;
    recordActivity();
    saveState();
    discardDrill();
    toast(solved ? (within ? "★ Beat target! Next review in 30d." : "Logged! Retry scheduled in 7d.") : "Logged for +3d recall.");
    updateBadges();
    renderDrill();
  }

  function discardDrill() {
    if (drill.tick) clearInterval(drill.tick);
    drill = { p: null, t: null, start: 0, elapsed: 0, tick: null, fails: [], habits: {} };
    saveDrillSession();
    E("dock").classList.remove("on");
  }

  function pickRandom(mode) {
    const dueIds = new Set(dueList().map((x) => x.p.id));
    const pool = allProbs().filter((x) => {
      if (prefs.scope[x.t.id] === false) return false;
      const r = prec(x.p.id);
      if (mode === "due") return dueIds.has(x.p.id);
      if (mode === "new") return !r.p1;
      if (mode === "slow") return r.p1 && !r.p3;
      if (mode === "core") return x.p.core;
      return true;
    });
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  function renderDrill() {
    let h = `<header class="mast">
      <h1>Timed Senior Drill</h1>
      <p>Timer persists across page reloads. Use this for Pass 3 (and Pass 2 recall) — stop at 2× target, tag any bottleneck, and jot a 1-line takeaway.</p>
    </header><div class="drill-card">`;

    if (drill.p) {
      const p = drill.p, t = drill.t, r = prec(p.id);
      h += `<div class="picked">
          <div class="ptopic" style="font-family:var(--f-mono);font-size:12px;color:var(--indigo)">${esc(t.name)}</div>
          <div class="ptitle" style="font-size:20px;font-family:var(--f-display);font-weight:700;margin:4px 0">
            <a href="https://leetcode.com/problems/${p.s}/" target="_blank" rel="noopener">#${p.id}. ${esc(p.t)}</a>
          </div>
          <div class="pwhy" style="margin-bottom:14px">${esc(p.why)}</div>
        </div>
        <div class="clock${clockClass()}" id="clock">${fmtTime(drill.elapsed)}</div>
        <div class="clock-sub">target ${p.tgt} min · hard stop ${p.tgt * 2} min · ${DIFF[p.d]}</div>

        <div class="habit-list">
          <p class="codelabel" style="margin-top:14px">SENIOR ROUND HABITS (TICK AS YOU GO)</p>
          ${HABITS.map((hb) => `<label class="habit-item">
            <input type="checkbox" data-habit="${hb.id}" ${drill.habits[hb.id] ? "checked" : ""}>
            <span>${esc(hb.label)}</span>
            <span class="habit-sec">${hb.sec}</span>
          </label>`).join("")}
        </div>

        <p class="codelabel" style="margin-top:12px">IF SLOW OR STUCK, WHERE DID TIME GO?</p>
        <div class="fail-tags">
          ${FAIL_MODES.map((m) => `<button class="ftag${drill.fails.includes(m) ? " on" : ""}" data-fail="${m}">${m}</button>`).join("")}
        </div>

        <div class="note-row" style="margin-top:12px">
          <input id="drillNote" class="note-input" placeholder="1-line personal takeaway (e.g. 'Forgot seen[0]=1')" value="${esc(r.note || "")}">
        </div>

        <div class="btnrow">
          <button class="btn primary" data-dact="solved">Solved — log time</button>
          <button class="btn ghost" data-dact="stuck">Couldn't finish (+3d)</button>
          <button class="btn ghost" data-copyprob="${t.id}|${p.id}">Copy for coach</button>
          <button class="btn ghost" data-dact="discard">Discard</button>
        </div>`;
    } else {
      h += `<h3>Start a timed rep</h3>
        <p style="color:var(--ink-2);font-size:15px">Picks randomly from enabled topics below.</p>
        <div class="btnrow">
          <button class="btn primary" data-pick="due">Due Today (${dueList().length})</button>
          <button class="btn ghost" data-pick="slow">Re-drill unmastered</button>
          <button class="btn ghost" data-pick="core">Random Core</button>
          <button class="btn ghost" data-pick="new">Something new</button>
        </div>`;
    }
    h += `</div>`;

    if (!drill.p) {
      h += `<section class="block"><h2>Topics in Scope</h2>
        <div class="scope">${TOPICS.map((t) => {
          const on = prefs.scope[t.id] !== false;
          return `<label><input type="checkbox" data-scope="${t.id}"${on ? " checked" : ""}><span>${esc(t.name)}</span></label>`;
        }).join("")}</div></section>`;
    }

    E("v-drill").innerHTML = h;
    if (drill.p) E("dock").classList.remove("on");
  }

  /* ---------------- Cheatsheet + C#->Python Rosetta Stone ---------------- */
  function renderCheat() {
    let h = `<header class="mast">
      <h1>Cheatsheet &amp; C# → Python Bridge</h1>
      <p>Constraints → Big-O, C# to Python 3 DSA mappings, and pattern disambiguation.</p>
    </header>`;

    h += `<section class="block"><h2>C# → Python 3 DSA Rosetta Stone</h2>
      <p>Use your C# intuition to write clean Python as you go.</p>
      <div class="tblwrap"><table><thead><tr><th>C# you know</th><th>Python 3 equivalent</th><th>DSA tip</th></tr></thead><tbody>
        ${ROSETTA.mappings.map((m) => `<tr><td class="m">${esc(m[0])}</td><td class="m">${esc(m[1])}</td><td>${esc(m[2])}</td></tr>`).join("")}
      </tbody></table></div>
      <h3>6 Python Gotchas for C# Engineers</h3>
      ${ROSETTA.gotchas.map((g) => `<div class="pitfall"><p><b>${esc(g[0])}</b></p><p>${esc(g[1])}</p></div>`).join("")}
    </section>`;

    h += `<section class="block"><h2>Read the Constraints First</h2>
      <div class="tblwrap"><table><thead><tr><th>n up to</th><th>Budget</th><th>Intended Pattern</th></tr></thead><tbody>
        <tr><td class="m">10–12</td><td class="m">O(n!)</td><td>Permutations, N-Queens backtracking</td></tr>
        <tr><td class="m">15–20</td><td class="m">O(2ⁿ · n)</td><td>Subsets, backtracking, bitmask DP</td></tr>
        <tr><td class="m">100–500</td><td class="m">O(n³)</td><td>Interval DP (Burst Balloons), Floyd-Warshall</td></tr>
        <tr><td class="m">1,000–5,000</td><td class="m">O(n²)</td><td>2-D DP, LIS, all pairs</td></tr>
        <tr><td class="m">10⁵–10⁶</td><td class="m">O(n log n)</td><td>Sort, Heap, Binary Search, Sweep Line, Dijkstra</td></tr>
        <tr><td class="m">10⁶–10⁷</td><td class="m">O(n)</td><td>Hash Map, Prefix Sum, Two Pointers, Sliding Window, Monotonic Stack</td></tr>
        <tr><td class="m">10⁹+</td><td class="m">O(log n)</td><td>Binary Search on Answer, Fast Power</td></tr>
      </tbody></table></div></section>`;

    h += `<section class="block"><h2>When Two Patterns Look Plausible</h2>
      <div class="tblwrap"><table><thead><tr><th>Confusion</th><th>How to Decide</th></tr></thead><tbody>
        <tr><td>Sliding Window vs Prefix Sums</td><td>Any negatives or exact-sum non-monotone target? Prefix Sums. Otherwise Window.</td></tr>
        <tr><td>Two Pointers vs Hash Map</td><td>Sorted (or free to sort) &amp; want O(1) space? Two Pointers. Unsorted indices? Hash Map.</td></tr>
        <tr><td>BFS vs DFS</td><td>Shortest unweighted steps / waves? BFS. Reachability / flood fill / enumerate paths? DFS.</td></tr>
        <tr><td>Dijkstra vs Bellman-Ford</td><td>Negative edges or max-K-hops limit? Bellman-Ford. Non-negative unlimited hops? Dijkstra.</td></tr>
        <tr><td>DFS vs Union-Find</td><td>Static one-shot count? DFS. Streaming edges or equivalence merging? Union-Find.</td></tr>
        <tr><td>Backtracking vs DP</td><td>Need all actual arrangements? Backtracking. Only count/optimum with overlap? DP.</td></tr>
        <tr><td>Greedy vs DP</td><td>Try to break Greedy for 60s. Found a counterexample? DP. Exchange proof holds? Greedy.</td></tr>
      </tbody></table></div></section>`;

    E("v-cheat").innerHTML = h;
  }

  /* ---------------- Progress, 12-Week Heatmap & Sync ---------------- */
  function renderProgress() {
    const all = allProbs();
    let p1 = 0, p2 = 0, p3 = 0, coreDone = 0, coreTotal = 0;
    const failCounts = {};
    FAIL_MODES.forEach((m) => failCounts[m] = 0);

    all.forEach(({ p }) => {
      const r = prec(p.id);
      if (r.p1) p1++;
      if (r.p2) p2++;
      if (r.p3) p3++;
      if (p.core) { coreTotal++; if (r.p2) coreDone++; }
      (r.fails || []).forEach((f) => { if (failCounts[f] !== undefined) failCounts[f]++; });
    });

    // 12-week heatmap (84 days)
    let hmap = `<div class="hmap">`;
    for (let w = 11; w >= 0; w--) {
      hmap += `<div class="hcol">`;
      for (let d = 6; d >= 0; d--) {
        const key = todayKey(-(w * 7 + d));
        const c = state.activity[key] || 0;
        const lv = c >= 3 ? "l3" : c === 2 ? "l2" : c === 1 ? "l1" : "";
        hmap += `<div class="hcell ${lv}" title="${key}: ${c} reps"></div>`;
      }
      hmap += `</div>`;
    }
    hmap += `</div>`;

    let h = `<header class="mast">
      <h1>Progress &amp; Sync</h1>
      <p>Consistency over speed. Aim for 5 active days a week — even one 15-minute review counts.</p>
    </header>`;

    h += `<div class="stat-grid">
      <div class="stat"><b>${p1}/${all.length}</b><span>Pass 1 (learned)</span></div>
      <div class="stat"><b>${p2}/${all.length}</b><span>Pass 2 (solo recall)</span></div>
      <div class="stat"><b>${p3}/${all.length}</b><span>★ Mastered (timed)</span></div>
      <div class="stat"><b>${coreDone}/${coreTotal}</b><span>Core anchors at Pass 2</span></div>
    </div>`;

    h += `<section class="block"><h2>12-Week Consistency Grid</h2>
      <div class="card">${hmap}
        <p style="font-size:13.5px;color:var(--ink-2);margin-top:10px">Each square is a day (oldest left → today right). No streak resets — just build steady green density.</p>
      </div></section>`;

    h += `<section class="block"><h2>Where Your Clock Goes (Failure Modes)</h2>
      <div class="card"><div class="stat-grid" style="margin-top:0">
        ${FAIL_MODES.map((m) => `<div class="stat"><b>${failCounts[m]}</b><span>${m}</span></div>`).join("")}
      </div></div></section>`;

    h += `<section class="block"><h2>Weakest Topics First</h2>
      <ul class="ladder">${TOPICS.slice().sort((a, b) => {
        const sa = topicStats(a), sb = topicStats(b);
        return (sa.p2 / sa.total) - (sb.p2 / sb.total);
      }).map((t) => {
        const s = topicStats(t), pct = Math.round((s.p2 / s.total) * 100);
        return `<li class="lrow"><button data-topic="${t.id}">
          <span class="lpin"><span class="st">${t.n < 10 ? "0" : ""}${t.n}</span><span class="dot ${topicState(t)}"></span></span>
          <span class="lmeta"><span class="lname">${esc(t.name)}</span>
          <span class="lgloss">Pass 2: ${s.p2}/${s.total} · ★ ${s.p3} · Gate: ${s.g}/${s.gTotal}</span>
          <span class="bar"><i style="width:${pct}%"></i></span></span>
        </button></li>`;
      }).join("")}</ul></section>`;

    h += `<section class="block"><h2>Antigravity Coach &amp; Backup Sync</h2>
      <div class="card">
        <p id="syncStatus" style="font-size:14.5px;color:var(--ink-2)">Checking local server…</p>
        <div class="btnrow">
          <button class="btn primary sm" data-copyprogress="1">Copy Progress Summary for Coach</button>
          <button class="btn ghost sm" data-export="1">Export progress.json</button>
          <label class="btn ghost sm" style="display:inline-flex;align-items:center">Import JSON<input type="file" id="importFile" accept=".json" hidden></label>
        </div>
      </div>
      <div class="card">
        <h3>Optional: GitHub Gist Sync (Phone ↔ Desktop)</h3>
        <p style="font-size:14px;color:var(--ink-2)">Create a GitHub Personal Access Token with <code>gist</code> scope to sync progress if you host this app on GitHub Pages.</p>
        <div class="input-row">
          <input id="gistToken" type="password" placeholder="GitHub PAT (gist scope)" value="${esc(prefs.gistToken || "")}">
          <input id="gistId" placeholder="Gist ID (auto-created on first push)" value="${esc(prefs.gistId || "")}">
        </div>
        <div class="btnrow">
          <button class="btn sm ghost" data-gist="push">Push to Gist</button>
          <button class="btn sm ghost" data-gist="pull">Pull from Gist</button>
        </div>
      </div>
    </section>`;

    E("v-progress").innerHTML = h;
    updateSyncNote();
  }

  /* ---------------- GitHub Gist Sync ---------------- */
  async function syncGist(dir) {
    prefs.gistToken = (E("gistToken")?.value || "").trim();
    prefs.gistId = (E("gistId")?.value || "").trim();
    savePrefs();
    if (!prefs.gistToken) { toast("Enter a GitHub PAT with gist scope first."); return; }
    const headers = { Authorization: "Bearer " + prefs.gistToken, "Content-Type": "application/json" };
    try {
      if (dir === "push") {
        const body = JSON.stringify({
          description: "DSA Mastery Progress Sync",
          public: false,
          files: { "progress.json": { content: JSON.stringify(state, null, 2) } }
        });
        const url = prefs.gistId ? `https://api.github.com/gists/${prefs.gistId}` : "https://api.github.com/gists";
        const r = await fetch(url, { method: prefs.gistId ? "PATCH" : "POST", headers, body });
        if (!r.ok) throw new Error("GitHub returned " + r.status);
        const data = await r.json();
        prefs.gistId = data.id;
        savePrefs();
        if (E("gistId")) E("gistId").value = data.id;
        toast("Pushed progress to Gist!");
      } else {
        if (!prefs.gistId) { toast("Enter your Gist ID to pull."); return; }
        const r = await fetch(`https://api.github.com/gists/${prefs.gistId}`, { headers });
        if (!r.ok) throw new Error("GitHub returned " + r.status);
        const data = await r.json();
        const txt = data.files?.["progress.json"]?.content;
        if (!txt) throw new Error("progress.json not found in Gist");
        state = Object.assign(state, JSON.parse(txt));
        saveState();
        repaint();
        toast("Pulled progress from Gist!");
      }
    } catch (err) {
      toast("Gist sync failed: " + err.message);
    }
  }

  /* ---------------- Copy Context for Antigravity Coach ---------------- */
  function copyText(txt) {
    navigator.clipboard?.writeText(txt).then(() => toast("Copied context — paste in Antigravity chat!"))
      .catch(() => prompt("Copy this context:", txt));
  }

  function copyProblemContext(tid, pid) {
    const t = TOPICS.find((x) => x.id === tid);
    const p = t?.probs.find((x) => String(x.id) === String(pid));
    if (!t || !p) return;
    const r = prec(p.id);
    const txt = `Coach me on LeetCode #${p.id} (${p.t}) — Topic: ${t.name} [${DIFF[p.d]}, target ${p.tgt}m].
My background: Proficient in C#, learning Python 3 as I go, preparing for Senior Engineer rounds.
My status: Pass1=${r.p1}, Pass2=${r.p2}, Pass3=${r.p3}, Best=${r.best ? fmtTime(r.best) : "none"}, Past fails=[${(r.fails || []).join(", ")}].
My 1-line takeaway: "${r.note || "none yet"}"
Please give me a Socratic hint (no spoilers) or review my code when I paste it.`;
    copyText(txt);
  }

  function copyProgressContext() {
    const due = dueList();
    const weakest = TOPICS.slice().sort((a, b) => {
      const sa = topicStats(a), sb = topicStats(b);
      return (sa.p2 / sa.total) - (sb.p2 / sb.total);
    }).slice(0, 4).map((t) => `${t.name} (${topicStats(t).p2}/${t.probs.length})`);
    const txt = `Review my DSA progress (C# dev learning Python 3 for Senior rounds):
- Due Today (${due.length}): ${due.slice(0, 6).map((x) => `#${x.p.id} ${x.p.t}`).join(", ") || "none"}
- Weakest topics: ${weakest.join(", ")}
- 90s Recognition accuracy: ${state.quizStats.right}/${state.quizStats.total}
What should I focus on in my next 45-minute session?`;
    copyText(txt);
  }

  /* ---------------- routing & chrome ---------------- */
  const route = {
    cur: "today", curTopic: null,
    to(v, arg) {
      ["today", "topic", "models", "quiz", "drill", "cheat", "progress"].forEach((n) => {
        E("v-" + n).classList.toggle("on", n === v);
      });
      route.cur = v;
      if (v === "today") renderToday();
      if (v === "topic") { route.curTopic = arg; renderTopic(arg); }
      if (v === "models") renderModels();
      if (v === "quiz") renderQuiz();
      if (v === "drill") renderDrill();
      if (v === "cheat") renderCheat();
      if (v === "progress") renderProgress();

      const tabTarget = v === "topic" ? "today" : v;
      document.querySelectorAll(".tabs button").forEach((b) => {
        b.setAttribute("aria-current", b.dataset.goto === tabTarget ? "page" : "false");
      });
      document.querySelectorAll(".side .navgrp button").forEach((b) => {
        const on = (b.dataset.goto && b.dataset.goto === v) || (b.dataset.topic && v === "topic" && b.dataset.topic === arg);
        b.setAttribute("aria-current", on ? "true" : "false");
      });
      if (v !== "topic") window.scrollTo(0, 0);
      if (drill.p) E("dock").classList.toggle("on", v !== "drill");
    }
  };

  function repaint() {
    updateBadges();
    if (route.cur === "today") renderToday();
    if (route.cur === "topic" && route.curTopic) renderTopic(route.curTopic);
    if (route.cur === "models") renderModels();
    if (route.cur === "progress") renderProgress();
  }

  function applyTheme() {
    if (prefs.theme) document.documentElement.setAttribute("data-theme", prefs.theme);
    else document.documentElement.removeAttribute("data-theme");
  }

  function applyLangButtons() {
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.lang === prefs.lang ? "true" : "false");
    });
  }

  /* ---------------- events ---------------- */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-goto],[data-topic],[data-sec],[data-shape],[data-pass],[data-gate],[data-run],[data-lang],[data-order],[data-qnext],[data-qopt],[data-pick],[data-dact],[data-fail],[data-peek],[data-editnote],[data-copyprob],[data-copytopic],[data-copyprogress],[data-export],[data-gist],[data-toggle-due]");
    if (!el) return;

    if (el.dataset.lang) {
      prefs.lang = el.dataset.lang;
      savePrefs(); applyLangButtons(); repaint();
      return;
    }
    if (el.dataset.order) {
      prefs.order = el.dataset.order;
      savePrefs(); renderToday();
      return;
    }
    if (el.dataset.toggleDue) {
      showAllDue = !showAllDue; renderToday(); return;
    }
    if (el.dataset.pass) {
      const [idStr, numStr] = el.dataset.pass.split(":");
      const id = Number(idStr), n = Number(numStr);
      const r = prec(id);
      const field = "p" + n;
      r[field] = r[field] ? 0 : 1;
      if (r[field]) {
        if (n >= 2) r.p1 = 1;
        if (n === 3) r.p2 = 1;
        r.lastAt = Date.now();
        r.nextDue = Date.now() + (n === 1 ? 3 : n === 2 ? 14 : 30) * DAY_MS;
        recordActivity();
      }
      state.probs[id] = r;
      saveState(); repaint();
      return;
    }
    if (el.dataset.gate) {
      const k = el.dataset.gate;
      if (state.gates[k]) delete state.gates[k]; else state.gates[k] = 1;
      saveState(); repaint();
      return;
    }
    if (el.dataset.peek) {
      peekedNotes[el.dataset.peek] = true; repaint(); return;
    }
    if (el.dataset.editnote) {
      const id = Number(el.dataset.editnote);
      const r = prec(id);
      const val = prompt("1-line personal takeaway (what unlocked this or tripped you up?):", r.note || "");
      if (val !== null) {
        r.note = val.trim();
        state.probs[id] = r;
        peekedNotes[id] = true;
        saveState(); repaint();
      }
      return;
    }
    if (el.dataset.run) {
      const [tid, pid] = el.dataset.run.split("|");
      const t = TOPICS.find((x) => x.id === tid);
      const p = t?.probs.find((x) => String(x.id) === pid);
      if (t && p) startDrill(t, p);
      return;
    }
    if (el.dataset.qnext) { startQuizCard(); return; }
    if (el.dataset.qopt !== undefined && quiz.cur && quiz.picked === null) {
      quiz.picked = Number(el.dataset.qopt);
      if (quiz.tick) clearInterval(quiz.tick);
      state.quizStats.total++;
      if (quiz.picked === quiz.cur.ans) state.quizStats.right++;
      recordActivity(); saveState(); renderQuiz();
      return;
    }
    if (el.dataset.pick) {
      const hit = pickRandom(el.dataset.pick);
      if (!hit) { toast("No matching problems in current scope."); return; }
      startDrill(hit.t, hit.p);
      return;
    }
    if (el.dataset.fail) {
      const m = el.dataset.fail;
      const idx = drill.fails.indexOf(m);
      if (idx >= 0) drill.fails.splice(idx, 1); else drill.fails.push(m);
      saveDrillSession();
      el.classList.toggle("on");
      return;
    }
    if (el.dataset.dact) {
      if (el.dataset.dact === "solved") finishDrill(true);
      else if (el.dataset.dact === "stuck") finishDrill(false);
      else { discardDrill(); renderDrill(); }
      return;
    }
    if (el.dataset.copyprob) {
      const [tid, pid] = el.dataset.copyprob.split("|");
      copyProblemContext(tid, pid); return;
    }
    if (el.dataset.copytopic) {
      const t = TOPICS.find((x) => x.id === el.dataset.copytopic);
      if (t) copyText(`I'm studying ${t.name} (C# dev learning Python 3 for Senior rounds). My Pass 2 progress is ${topicStats(t).p2}/${t.probs.length}. Can you quiz me on the core invariant or explain a tricky edge case?`);
      return;
    }
    if (el.dataset.copyprogress) { copyProgressContext(); return; }
    if (el.dataset.export) {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "progress.json"; a.click();
      return;
    }
    if (el.dataset.gist) { syncGist(el.dataset.gist); return; }
    if (el.dataset.sec !== undefined || el.dataset.shape !== undefined) {
      el.parentElement.classList.toggle("open"); return;
    }
    if (el.dataset.topic) { route.to("topic", el.dataset.topic); return; }
    if (el.dataset.goto) { route.to(el.dataset.goto); return; }
  });

  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset?.scope) {
      prefs.scope[t.dataset.scope] = t.checked;
      savePrefs();
    } else if (t.dataset?.habit && drill.p) {
      drill.habits[t.dataset.habit] = t.checked;
      saveDrillSession();
    } else if (t.id === "importFile" && t.files?.[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = Object.assign(state, JSON.parse(reader.result));
          saveState(); repaint(); toast("Imported progress.json!");
        } catch (_) { toast("Invalid JSON file."); }
      };
      reader.readAsText(t.files[0]);
    }
  });

  ["themeToggle", "themeToggleMob"].forEach((id) => {
    const btn = E(id);
    if (btn) btn.addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark" ||
        (!prefs.theme && matchMedia("(prefers-color-scheme:dark)").matches);
      prefs.theme = isDark ? "light" : "dark";
      savePrefs(); applyTheme();
    });
  });

  E("dockOpen")?.addEventListener("click", () => route.to("drill"));
  E("dockCancel")?.addEventListener("click", () => { discardDrill(); if (route.cur === "drill") renderDrill(); });

  /* ---------------- boot ---------------- */
  const sideFam = E("sideFamilies");
  FAMILIES.forEach((f) => {
    const grp = document.createElement("div");
    grp.className = "navgrp";
    grp.innerHTML = `<p>${f.id}. ${esc(f.name)}</p>`;
    TOPICS.filter((t) => t.fam === f.id).forEach((t) => {
      const b = document.createElement("button");
      b.dataset.topic = t.id;
      b.innerHTML = `<span class="n">${t.n < 10 ? "0" : ""}${t.n}</span>${esc(t.name)}`;
      grp.appendChild(b);
    });
    sideFam.appendChild(grp);
  });

  loadLocal();
  applyTheme();
  applyLangButtons();
  restoreDrillSession();
  updateBadges();
  renderToday();
  initServerSync();
})();
