/*
 * Password dictionary checker.
 *
 * Privacy design:
 *  - The password list is downloaded once and searched in this browser.
 *  - Strength is computed locally by zxcvbn.
 *  - The breach check (Have I Been Pwned) uses k-anonymity: only the first
 *    5 hex characters of the password's SHA-1 hash are sent.
 *  - Nothing is stored, logged, or sent anywhere else.
 */
import { I18N } from "./i18n.js";
import { createScene, COLORS } from "./scene.js";

const LIST_URL = "data/top100k.txt";
const HIBP_URL = "https://api.pwnedpasswords.com/range/";

const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduceMotion) gsap.globalTimeline.timeScale(8);

let lang = localStorage.getItem("lang") === "en" ? "en" : "ar";
let words = [];
const index = new Map();
let last = null;
let busy = false;

// ---------- text ----------
function t(key, vars) {
  let s = I18N[lang][key] ?? I18N.en[key];
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ""));
  return s;
}
const num = (n) => Number(n).toLocaleString("en-US");

function applyLang() {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = t("pageTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n, { n: num(words.length || 99839) });
  });
  // title in two lines, each masked so it can rise into view
  const tw = t("title").split(" ");
  const mid = Math.ceil(tw.length / 2);
  $("title").replaceChildren(...[tw.slice(0, mid), tw.slice(mid)].map((part) => {
    const outer = document.createElement("span");
    outer.className = "ln";
    const inner = document.createElement("span");
    inner.textContent = part.join(" ");
    outer.append(inner);
    return outer;
  }));
  $("pw").placeholder = t("placeholder");
  $("eye").textContent = $("pw").type === "password" ? t("show") : t("hide");
  $("eye").setAttribute("aria-label", $("eye").textContent);
  const btn = $("langBtn");
  btn.textContent = lang === "ar" ? "EN" : "عربي";
  btn.setAttribute("aria-label", lang === "ar" ? "English" : "العربية");
  if (!busy) $("checkBtn").textContent = t("check");
  if (last) renderResults(last, false);
  scene?.resize();
}

// ---------- scene ----------
let scene = null;
try {
  scene = createScene($("scene"), { reduceMotion });
} catch (e) {
  document.body.classList.add("no-webgl");
}

function placeOverlays() {
  if (scene) {
    const a = scene.anchor();
    for (const id of ["ticker", "big"]) {
      const el = $(id);
      el.style.left = a.x + "px";
      el.style.top = a.y + "px";
    }
  }
  requestAnimationFrame(placeOverlays);
}
requestAnimationFrame(placeOverlays);

function setAccent(hex) {
  gsap.to(document.documentElement, { "--glow": hex, duration: 0.6 });
}

// ---------- checks ----------
async function sha1Hex(text) {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

async function breachCheck(pw) {
  if (!window.isSecureContext || !crypto.subtle) return { state: "error" };
  const hash = await sha1Hex(pw);
  const suffix = hash.slice(5);
  try {
    const res = await fetch(HIBP_URL + hash.slice(0, 5), { headers: { "Add-Padding": "true" }, referrerPolicy: "no-referrer" });
    if (!res.ok) throw new Error(res.status);
    let count = 0;
    for (const line of (await res.text()).split("\n")) {
      const [suf, c] = line.trim().split(":");
      if (suf === suffix) count = parseInt(c, 10);
    }
    return { state: count > 0 ? "found" : "missing", count, hash };
  } catch {
    return { state: "error", hash };
  }
}

function formatTime(sec) {
  if (sec < 1) return t("tInstant");
  const units = [
    [60, "tSeconds", 1],
    [3600, "tMinutes", 60],
    [86400, "tHours", 3600],
    [86400 * 31, "tDays", 86400],
    [86400 * 365, "tMonths", 86400 * 30.4],
    [86400 * 365 * 100, "tYears", 86400 * 365]
  ];
  for (const [limit, key, div] of units) {
    if (sec < limit) return t(key, { n: num(Math.max(1, Math.round(sec / div))) });
  }
  return t("tCenturies");
}

const withTimeout = (p, ms, fallback) => Promise.race([p, new Promise((r) => setTimeout(() => r(fallback), ms))]);

async function runCheck(pw) {
  let line = index.get(pw);
  if (line === undefined) line = index.get(pw.toLowerCase());
  const breachP = breachCheck(pw);
  const z = zxcvbn(pw.slice(0, 100));

  // reset the stage
  gsap.to(["#big", "#results"], { autoAlpha: 0, duration: 0.25 });
  if (scene) await scene.reset();
  setAccent(COLORS.idle);

  // the attack: flick through the dictionary until we hit it or run out
  const target = line ?? words.length - 1;
  const duration = Math.min(3.4, 1.1 + 2.3 * Math.sqrt(target / words.length));
  const ticker = $("ticker");
  const tw = $("tickerWord"), tn = $("tickerNum");
  gsap.set(ticker, { autoAlpha: 1 });
  const scan = { i: 0 };
  const scanDone = gsap.to(scan, {
    i: target, duration, ease: "power2.in",
    onUpdate: () => {
      const i = Math.floor(scan.i);
      tw.textContent = words[i];
      tn.textContent = "#" + num(i + 1);
    }
  }).then();
  await Promise.all([scanDone, scene ? scene.attack(duration) : null]);

  const breach = await withTimeout(breachP, 4000, { state: "error" });
  const inDict = line !== undefined;
  const breached = breach.state === "found";

  let kind;
  if (inDict || breached || z.score <= 1) kind = "bad";
  else if (z.score === 2) kind = "ok";
  else kind = "good";

  last = {
    kind, line, inDict, breach,
    crack: inDict || breached ? 0 : z.crack_times_seconds.offline_fast_hashing_1e10_per_second,
    verdict: inDict || breached ? "verdictBad" : z.score <= 1 ? "verdictWeak" : z.score === 2 ? "verdictOk" : "verdictGood"
  };

  gsap.to(ticker, { autoAlpha: 0, duration: 0.2 });
  if (scene) ({ bad: scene.shatter, ok: scene.strain, good: scene.seal })[kind]();
  setAccent(COLORS[kind]);
  renderResults(last, true);
}

// ---------- rendering ----------
function renderResults(r, animate) {
  $("verdict").textContent = t(r.verdict);
  $("big").textContent = r.inDict ? t("bigLine", { n: num(r.line + 1) }) : formatTime(r.crack);
  $("big").dataset.kind = r.kind;

  const dictEl = $("sDict"), brEl = $("sBreach"), crEl = $("sCrack");
  crEl.textContent = formatTime(r.crack);
  dictEl.textContent = r.inDict ? "#" + num(r.line + 1) : t("no");
  if (r.breach.state === "found") brEl.textContent = t("times", { n: num(r.breach.count) });
  else if (r.breach.state === "missing") brEl.textContent = "0";
  else brEl.textContent = t("offline");
  dictEl.dataset.bad = r.inDict;
  brEl.dataset.bad = r.breach.state === "found";
  crEl.dataset.bad = r.crack < 86400 * 30;

  const sent = $("sent");
  if (r.breach.hash) {
    $("hashSent").textContent = r.breach.hash.slice(0, 5);
    $("hashKept").textContent = r.breach.hash.slice(5);
    sent.hidden = false;
  } else {
    sent.hidden = true;
  }

  if (!animate) {
    gsap.set(["#results", "#big"], { autoAlpha: 1 });
    return;
  }
  const tl = gsap.timeline({ delay: 0.25 });
  tl.set("#results", { autoAlpha: 1 })
    .fromTo("#big", { autoAlpha: 0, scale: 2.2, filter: "blur(12px)" }, { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.6, ease: "expo.out" }, 0)
    .fromTo("#verdict", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out" }, 0.15)
    .fromTo(".stat", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power3.out" }, 0.25)
    .fromTo("#sent", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.55);

  // on phones the results sit below the fold: bring them up after the lock's moment
  if (window.innerWidth < 900) {
    setTimeout(() => $("results").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "end" }), 1400);
  }

  // count numbers up
  if (r.inDict) countUp(dictEl, r.line + 1, "#");
  if (r.breach.state === "found") countUp(brEl, r.breach.count, "", (v) => t("times", { n: v }));
}

function countUp(el, to, prefix = "", wrap = (v) => v) {
  const o = { v: 0 };
  gsap.to(o, {
    v: to, duration: 1.2, ease: "power3.out", delay: 0.3,
    onUpdate: () => { el.textContent = prefix + wrap(num(Math.round(o.v))); }
  });
}

// ---------- wiring ----------
const listReady = fetch(LIST_URL)
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
  .then((text) => {
    words = text.split("\n").map((w) => w.replace(/\r$/, "")).filter(Boolean);
    words.forEach((w, i) => { if (!index.has(w)) index.set(w, i); });
    applyLang();
  })
  .catch(() => { $("error").textContent = t("listError"); });

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  const pw = $("pw").value;
  if (!pw) {
    $("error").textContent = t("empty");
    gsap.fromTo(".field", { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.3)" });
    $("pw").focus();
    return;
  }
  $("error").textContent = "";
  busy = true;
  const btn = $("checkBtn");
  btn.disabled = true;
  btn.textContent = t("checking");
  try {
    await listReady;
    if (words.length) await runCheck(pw);
  } finally {
    busy = false;
    btn.disabled = false;
    btn.textContent = t("check");
  }
});

$("pw").addEventListener("input", () => { $("error").textContent = ""; });

$("eye").addEventListener("click", () => {
  const input = $("pw");
  input.type = input.type === "password" ? "text" : "password";
  $("eye").setAttribute("aria-pressed", String(input.type === "text"));
  $("eye").textContent = input.type === "password" ? t("show") : t("hide");
});

$("langBtn").addEventListener("click", () => {
  lang = lang === "ar" ? "en" : "ar";
  localStorage.setItem("lang", lang);
  applyLang();
});

// ---------- start ----------
applyLang();
gsap.set(["#results", "#big", "#ticker"], { autoAlpha: 0 });
gsap.timeline({ defaults: { ease: "expo.out" } })
  .from("#scene", { autoAlpha: 0, duration: 1.6 })
  .from(".title .ln > span", { yPercent: 110, duration: 1.1, stagger: 0.12 }, 0.2)
  .from([".sub", ".checker"], { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.1 }, 0.6)
  .from(".top", { autoAlpha: 0, duration: 0.8 }, 0.8);
