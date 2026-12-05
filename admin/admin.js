/* SEMSER PREMIUM — админ панелі (Supabase). */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const CFG = window.SEMSER_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const STD_SIZES = ["S", "M", "L", "XL", "XXL"];

/* ---------- Интерфейс тілі (kk / ru) ---------- */
const DICT = window.ADMIN_I18N;
const ed = $("#editor");
const UI_LANGS = ["kk", "ru"];
let ui = UI_LANGS.includes(localStorage.getItem("semser-admin-lang")) ? localStorage.getItem("semser-admin-lang") : "kk";
const tr = (key, vars = {}) =>
  (DICT[ui][key] ?? DICT.kk[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

let loginMsg = null; // [кілт, мәндер] — тіл ауысқанда қайта аудару үшін

function applyUi() {
  document.documentElement.lang = ui;
  document.title = tr("title");
  $$("[data-t]").forEach((el) => (el.textContent = tr(el.dataset.t)));
  $$("[data-t-html]").forEach((el) => (el.innerHTML = tr(el.dataset.tHtml)));
  $$("[data-t-attr]").forEach((el) => {
    const [attr, key] = el.dataset.tAttr.split(":");
    el.setAttribute(attr, tr(key));
  });
  $$(".lang__code").forEach((el) => (el.textContent = ui === "kk" ? "KZ" : "RU"));
  $$("[data-set-lang]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.setLang === ui)));
  if (loginMsg) $("#l-err").textContent = tr(...loginMsg);
}

/* тіл батырмасын екі жерге қоямыз: кіру беті мен жоғарғы жолақ */
$$("[data-lang-slot]").forEach((slot) => slot.replaceWith($("#lang-tpl").content.cloneNode(true)));
const closeLangMenus = () =>
  $$(".lang").forEach((l) => {
    $(".lang__menu", l).hidden = true;
    $(".lang__btn", l).setAttribute("aria-expanded", "false");
  });
$$(".lang").forEach((l) => {
  $(".lang__btn", l).addEventListener("click", (e) => {
    e.stopPropagation();
    const open = $(".lang__menu", l).hidden;
    closeLangMenus();
    $(".lang__menu", l).hidden = !open;
    $(".lang__btn", l).setAttribute("aria-expanded", String(open));
  });
});
$$("[data-set-lang]").forEach((b) =>
  b.addEventListener("click", () => {
    ui = b.dataset.setLang;
    localStorage.setItem("semser-admin-lang", ui);
    closeLangMenus();
    applyUi();
    if (!$("#app").hidden) {
      render();
      renderPics();
    }
    if (ed.open) {
      renderSizes();
      renderPhotos();
      if (!draft.id) $("#ed-title").textContent = tr("ed.newTitle");
    }
  })
);
document.addEventListener("click", closeLangMenus);
document.addEventListener("keydown", (e) => e.key === "Escape" && closeLangMenus());
applyUi();
const BUCKET = "products";
const LANGS = ["kk", "ru", "en"];
const TEXT_FIELDS = { type: "e-type", descr: "e-desc", fabric: "e-fabric", color: "e-color" };

const fmtPrice = (n) => Number(n || 0).toLocaleString("ru-RU").replace(/ |,/g, " ") + " ₸";
const imgUrl = (u) => (!u ? "" : /^(https?:|data:|blob:)/.test(u) ? u : "../" + u);

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, bad = false) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.toggle("is-bad", bad);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), bad ? 5000 : 2200);
}

/* ---------- Supabase ---------- */
if (!CFG.supabaseUrl || !CFG.supabaseKey) {
  $("#login").hidden = false;
  loginMsg = ["login.noConfig"];
  $("#l-err").textContent = tr("login.noConfig");
  $("#l-err").hidden = false;
  $("#login-form button").disabled = true;
  throw new Error("Supabase config missing");
}
const sb = createClient(CFG.supabaseUrl, CFG.supabaseKey);

let products = [];
let filter = "";
let saved = {};      // сақталған күйі: id -> JSON (өлшемдер мен көрінуі)
let waSaved = "";    // сақталған WhatsApp нөмірі (тек цифрлар)

/* ---------- Сайт фотолары: settings кестесінде "img.<кілт>" ---------- */
const SLOTS = [
  { key: "hero", w: 2400, h: 1350, r: "16:9" },
  { key: "hero_m", w: 1080, h: 1350, r: "4:5" },
  { key: "cat.classic", w: 1200, h: 1600, r: "3:4" },
  { key: "cat.sport", w: 1200, h: 1600, r: "3:4" },
  { key: "cat.casual", w: 1200, h: 1600, r: "3:4" },
  { key: "story", w: 1600, h: 2000, r: "4:5" }
];
let picsSaved = {};   // сақталғаны: key -> url
let pics = {};        // қазіргісі (сақталмаған өзгерістермен)
let picsNew = [];     // осы сессияда жүктелген, әлі сақталмаған файлдар
const picDirty = (k) => (pics[k] || "") !== (picsSaved[k] || "");
const picsDirtyCount = () => SLOTS.filter((s) => picDirty(s.key)).length;

function renderPics() {
  $("#pics").innerHTML = SLOTS.map((s) => {
    const url = pics[s.key];
    return `
      <div class="pic${picDirty(s.key) ? " is-dirty" : ""}">
        <div class="pic__frame">
          ${url ? `<img src="${esc(url)}" alt="">` : `<span>${s.w} × ${s.h}<br>${s.r}</span>`}
        </div>
        <p class="pic__name">${tr("pics." + s.key)}</p>
        <p class="pic__size">${tr("pics.size", { w: s.w, h: s.h, r: s.r })}</p>
        <div class="pic__acts">
          <label class="upload upload--sm"><input type="file" accept="image/*" data-pic="${s.key}"><span>${tr(url ? "pics.replace" : "pics.upload")}</span></label>
          ${url ? `<button class="link link--sm" type="button" data-pic-rm="${s.key}">${tr("pics.remove")}</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

$("#pics").addEventListener("change", async (e) => {
  const input = e.target.closest("[data-pic]");
  if (!input || !input.files[0]) return;
  const s = SLOTS.find((x) => x.key === input.dataset.pic);
  const file = input.files[0];
  const span = input.nextElementSibling;
  span.textContent = tr("pics.uploading");
  input.disabled = true;
  try {
    const blob = await shrink(file, Math.max(s.w, s.h));
    const path = `site/${s.key}-${Date.now()}.jpg`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    const url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    pics[s.key] = url;
    picsNew.push(url);
  } catch (err) {
    toast(tr("ed.uploadErr", { file: file.name, msg: err.message || err }), true);
  }
  renderPics();
  updateBar();
});
$("#pics").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pic-rm]");
  if (!b) return;
  delete pics[b.dataset.picRm];
  renderPics();
  updateBar();
});

const snap = (p) => JSON.stringify({ sizes: p.sizes, visible: p.visible });
const isDirty = (p) => saved[p.id] !== snap(p);

/* ---------- WhatsApp нөмірі ---------- */
const waDigits = (v) => {
  let d = v.replace(/\D/g, "");
  if (d[0] === "8") d = "7" + d.slice(1);
  if (d && d[0] !== "7") d = "7" + d;
  return d.slice(0, 11);
};
const waFormat = (d) => {
  if (!d) return "";
  const r = d.slice(1);
  return "+7 " + [r.slice(0, 3), r.slice(3, 6), r.slice(6, 8), r.slice(8, 10)].filter(Boolean).join(" ");
};
const waInput = $("#s-wa");
waInput.addEventListener("focus", () => {
  if (!waInput.value) waInput.value = "+7 7";
});
waInput.addEventListener("input", () => {
  waInput.value = waFormat(waDigits(waInput.value));
  $("#s-wa-err").hidden = true;
  updateBar();
});
waInput.addEventListener("blur", () => {
  if (waDigits(waInput.value).length <= 2) waInput.value = waFormat(waSaved);
  updateBar();
});
const waDirty = () => waDigits(waInput.value) !== waSaved && waDigits(waInput.value).length > 2;

/* ---------- Сақтау жолағы ---------- */
function updateBar() {
  const n = products.filter(isDirty).length + (waDirty() ? 1 : 0) + picsDirtyCount();
  $("#savebar").hidden = n === 0;
  $("#savebar-text").textContent = tr("save.count", { n });
  $(".settings").classList.toggle("is-dirty", waDirty());
}

$("#discard").addEventListener("click", () => {
  for (const p of products) if (isDirty(p)) Object.assign(p, JSON.parse(saved[p.id]));
  waInput.value = waFormat(waSaved);
  $("#s-wa-err").hidden = true;
  const unused = picsNew.filter((u) => !Object.values(picsSaved).includes(u));
  if (unused.length) deleteFiles(unused);
  picsNew = [];
  pics = { ...picsSaved };
  renderPics();
  render();
  toast(tr("save.discarded"));
});

$("#save-all").addEventListener("click", async () => {
  const wa = waDigits(waInput.value);
  if (waDirty() && wa.length !== 11) {
    $("#s-wa-err").hidden = false;
    waInput.focus();
    return;
  }
  const btn = $("#save-all");
  btn.disabled = true;
  const now = new Date().toISOString();
  const jobs = products.filter(isDirty).map((p) =>
    sb.from("products").update({ sizes: p.sizes, visible: p.visible, updated_at: now }).eq("id", p.id).select().single()
      .then(({ data, error }) => {
        if (error) throw new Error(`${p.name}: ${error.message}`);
        Object.assign(p, data);
        saved[p.id] = snap(p);
      })
  );
  if (waDirty())
    jobs.push(
      sb.from("settings").upsert({ key: "whatsapp", value: wa, updated_at: now })
        .then(({ error }) => {
          if (error) throw new Error("WhatsApp: " + error.message);
          waSaved = wa;
        })
    );
  for (const s of SLOTS.filter((x) => picDirty(x.key))) {
    const k = s.key;
    const url = pics[k] || "";
    const old = picsSaved[k] || "";
    const q = url
      ? sb.from("settings").upsert({ key: "img." + k, value: url, updated_at: now })
      : sb.from("settings").delete().eq("key", "img." + k);
    jobs.push(
      q.then(({ error }) => {
        if (error) throw new Error(tr("pics." + k) + ": " + error.message);
        if (url) picsSaved[k] = url;
        else delete picsSaved[k];
        if (old) deleteFiles([old]); // ауыстырылған ескі файл қоймадан өшеді
      })
    );
  }
  const results = await Promise.allSettled(jobs);
  /* сақталмай қалған жаңа файлдар — келесі «Болдырмау» кезінде тазаланады */
  picsNew = picsNew.filter((u) => !Object.values(picsSaved).includes(u));
  btn.disabled = false;
  renderPics();
  render();
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length) toast(tr("save.partial", { msg: failed[0].reason.message }), true);
  else toast(tr("save.done"));
});

window.addEventListener("beforeunload", (e) => {
  if (!$("#savebar").hidden) {
    e.preventDefault();
    e.returnValue = "";
  }
});

/* ---------- Кіру / шығу ---------- */
async function showApp() {
  const { data: ok, error } = await sb.rpc("is_admin");
  if (error || !ok) {
    await sb.auth.signOut();
    showLogin(error ? ["login.netErr", { msg: error.message }] : ["login.notAdmin"]);
    return;
  }
  $("#login").hidden = true;
  $("#app").hidden = false;
  await load();
}

function showLogin(msg = null) {
  $("#app").hidden = true;
  $("#login").hidden = false;
  loginMsg = msg;
  $("#l-err").textContent = msg ? tr(...msg) : "";
  $("#l-err").hidden = !msg;
}

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#login-form button");
  btn.disabled = true;
  const { error } = await sb.auth.signInWithPassword({
    email: $("#l-email").value.trim(),
    password: $("#l-pass").value
  });
  btn.disabled = false;
  if (error) return showLogin(["login.bad"]);
  $("#l-pass").value = "";
  showApp();
});

$("#logout").addEventListener("click", async () => {
  await sb.auth.signOut();
  showLogin();
});

/* ---------- Тізім ---------- */
async function load() {
  const [{ data, error }, st] = await Promise.all([
    sb.from("products").select("*").order("sort").order("name"),
    sb.from("settings").select("key,value")
  ]);
  if (error) return toast(tr("list.loadErr", { msg: error.message }), true);
  products = data;
  saved = Object.fromEntries(products.map((p) => [p.id, snap(p)]));
  if (st.error) toast(tr("set.noTable"), true);
  waSaved = waDigits(st.data?.find((r) => r.key === "whatsapp")?.value || "");
  waInput.value = waFormat(waSaved);
  picsSaved = Object.fromEntries((st.data || []).filter((r) => r.key.startsWith("img.") && r.value).map((r) => [r.key.slice(4), r.value]));
  pics = { ...picsSaved };
  renderPics();
  render();
}

function render() {
  const items = products.filter((p) => !filter || p.cat === filter);
  $("#empty").hidden = items.length > 0;
  $("#list").innerHTML = items
    .map((p) => {
      const out = !p.sizes.some((x) => x.ok);
      return `
      <article class="row${p.visible ? "" : " is-hidden"}${isDirty(p) ? " is-dirty" : ""}" data-id="${esc(p.id)}">
        <img class="row__img" src="${esc(imgUrl(p.photos[0]))}" alt="">
        <div>
          <p class="row__name">${esc(p.name)}</p>
          <p class="row__meta">${[p.type?.[ui] || p.type?.kk, tr("cat." + p.cat)].filter(Boolean).map(esc).join(" · ")}</p>
          <p class="row__price">${fmtPrice(p.price)}</p>
          <div class="row__badges">
            ${p.is_new ? `<span class="badge">${tr("badge.new")}</span>` : ""}
            ${out ? `<span class="badge badge--out">${tr("badge.out")}</span>` : ""}
            ${p.visible ? "" : `<span class="badge">${tr("badge.hidden")}</span>`}
          </div>
        </div>
        <div class="row__sizes">
          ${p.sizes
            .map(
              (x, i) =>
                `<button type="button" class="chip ${x.ok ? "chip--ok" : "chip--out"}" data-size="${i}" title="${tr(x.ok ? "size.okTitle" : "size.outTitle")}">${esc(x.s)}</button>`
            )
            .join("")}
        </div>
        <div class="row__actions">
          <label class="switch" title="${tr("row.visibleTitle")}"><input type="checkbox" data-visible ${p.visible ? "checked" : ""}> ${tr("row.visible")}</label>
          <button class="icon-btn" type="button" data-edit aria-label="${tr("row.edit")}" title="${tr("row.edit")}">✎</button>
          <button class="icon-btn icon-btn--bad" type="button" data-del aria-label="${tr("row.del")}" title="${tr("row.del")}">🗑</button>
        </div>
      </article>`;
    })
    .join("");
  updateBar();
}

$$("#cat-tabs button").forEach((b) =>
  b.addEventListener("click", () => {
    filter = b.dataset.cat;
    $$("#cat-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  })
);

$("#list").addEventListener("click", async (e) => {
  const row = e.target.closest(".row");
  if (!row) return;
  const p = products.find((x) => x.id === row.dataset.id);

  const chip = e.target.closest("[data-size]");
  if (chip) {
    p.sizes = p.sizes.map((x, i) => (i === +chip.dataset.size ? { ...x, ok: !x.ok } : x));
    return render();
  }
  if (e.target.closest("[data-edit]")) return openEditor(p);
  if (e.target.closest("[data-del]")) return remove(p);
});

$("#list").addEventListener("change", (e) => {
  if (!e.target.matches("[data-visible]")) return;
  const p = products.find((x) => x.id === e.target.closest(".row").dataset.id);
  p.visible = e.target.checked;
  render();
});

async function remove(p) {
  if (!confirm(tr("del.confirm", { name: p.name }))) return;
  const { error } = await sb.from("products").delete().eq("id", p.id);
  if (error) return toast(tr("del.err", { msg: error.message }), true);
  await deleteFiles(p.photos);
  products = products.filter((x) => x !== p);
  delete saved[p.id];
  render();
  toast(tr("del.done", { name: p.name }));
}

/* ---------- Фото қоймасы ---------- */
const storagePath = (url) => {
  const m = /\/storage\/v1\/object\/public\/products\/(.+)$/.exec(url || "");
  return m ? decodeURIComponent(m[1]) : null;
};
async function deleteFiles(urls) {
  const paths = urls.map(storagePath).filter(Boolean);
  if (paths.length) await sb.storage.from(BUCKET).remove(paths);
}

async function shrink(file, max = 2000) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, "image/jpeg", 0.86));
}

/* ---------- Өңдеу терезесі ---------- */
let draft = null;      // өңделіп жатқан киім
let sizeState = [];    // [{s, st: "ok" | "out" | "off"}]
let lang = "kk";
let uploaded = [];     // осы сессияда жүктелген фотолар
let removed = [];      // алынып тасталған фотолар
let origKk = {};       // ашқандағы қазақша мәтіндер (не өзгергенін білу үшін)

/* ---------- Аударма (MyMemory, тегін: күніне ~5000 таңба) ---------- */
async function translate(text, to) {
  // сервис бір сұрауда ~500 таңба қабылдайды — сөйлемдер бойынша бөлеміз
  const parts = [];
  let cur = "";
  for (const sent of text.split(/(?<=[.!?…])\s+/)) {
    if ((cur + " " + sent).trim().length > 450 && cur) {
      parts.push(cur);
      cur = sent;
    } else cur = (cur + " " + sent).trim();
  }
  if (cur) parts.push(cur);
  const out = [];
  for (const q of parts) {
    const url = "https://api.mymemory.translated.net/get?" + new URLSearchParams({ q, langpair: "kk|" + to });
    const res = await fetch(url);
    const d = await res.json();
    if (!res.ok || d.responseStatus != 200 || !d.responseData?.translatedText) throw new Error(d.responseDetails || res.status);
    out.push(d.responseData.translatedText);
  }
  return out.join(" ");
}

/* қазақша мәтінді орысша мен ағылшыншаға аударады; fields — қай өрістер */
/* Қазақша — негізгі мәтін. Әр өрісте src = аударма жасалған қазақша мәтін.
   kk бос → ru/en тазаланады; kk ≠ src (немесе force) → қайта аударылады;
   kk өзгермесе — орысша/ағылшынша түзетулер сақталады. */
async function syncTexts(item, force = false) {
  let failed = false;
  let changed = false;
  for (const f of Object.keys(TEXT_FIELDS)) {
    const o = (item[f] = { ...(item[f] || {}) });
    const kk = o.kk || "";
    if (!kk) {
      if (o.ru || o.en || o.src) changed = true;
      delete o.ru; delete o.en; delete o.src;
      continue;
    }
    if (!force && o.src === kk) continue;
    changed = true;
    try {
      const [ru, en] = [await translate(kk, "ru"), await translate(kk, "en")];
      Object.assign(o, { ru, en, src: kk });
    } catch {
      delete o.ru; delete o.en; delete o.src; // аударылмаса — сайтта қазақшасы шығады, ескі мәтін қалмайды
      failed = true;
    }
  }
  return { ok: !failed, changed };
}
async function translateFields(_fields, force = false) {
  const r = await syncTexts(draft, force);
  return r.ok;
}

const slug = (name) =>
  name.toLowerCase().replace(/^semser\s+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") ||
  "item-" + Math.random().toString(36).slice(2, 7);

function openEditor(p = null) {
  const isNew = !p;
  draft = p
    ? structuredClone(p)
    : {
        id: null, cat: filter || "classic", name: "", price: "", is_new: true, visible: true,
        sort: Math.max(0, ...products.map((x) => x.sort)) + 10,
        type: {}, descr: {}, fabric: {}, color: {}, sizes: STD_SIZES.map((s) => ({ s, ok: true })), photos: []
      };
  draft._key = p ? p.id : "new-" + Date.now().toString(36);
  uploaded = [];
  removed = [];

  $("#ed-title").textContent = isNew ? tr("ed.newTitle") : draft.name;
  $("#e-name").value = draft.name;
  $("#e-price").value = draft.price;
  $("#e-cat").value = draft.cat;
  $("#e-visible").checked = draft.visible;
  $("#e-new").checked = draft.is_new;
  $("#e-err").hidden = true;

  const offered = new Map(draft.sizes.map((x) => [x.s, x.ok]));
  const all = [...STD_SIZES, ...draft.sizes.map((x) => x.s).filter((s) => !STD_SIZES.includes(s))];
  sizeState = all.map((s) => ({ s, st: offered.has(s) ? (offered.get(s) ? "ok" : "out") : "off" }));
  renderSizes();
  renderPhotos();
  // қазақша — негізгі тіл, қалғандары одан аударылады; алдыңғы киімнің өрістерін сақтамай, бірден толтырамыз
  origKk = Object.fromEntries(Object.keys(TEXT_FIELDS).map((f) => [f, draft[f]?.kk || ""]));
  setLang("kk", false);
  ed.showModal();
  $("#e-name").focus();
}

function renderSizes() {
  $("#e-sizes").innerHTML = sizeState
    .map((x, i) => `<button type="button" class="chip chip--${x.st}" data-i="${i}" title="${tr("ed.st." + x.st)}">${esc(x.s)}</button>`)
    .join("");
}
$("#e-sizes").addEventListener("click", (e) => {
  const b = e.target.closest("[data-i]");
  if (!b) return;
  const x = sizeState[+b.dataset.i];
  x.st = { ok: "out", out: "off", off: "ok" }[x.st];
  renderSizes();
});
function addSize() {
  const v = $("#e-size-new").value.trim().toUpperCase();
  if (!v) return;
  if (!sizeState.some((x) => x.s === v)) sizeState.push({ s: v, st: "ok" });
  $("#e-size-new").value = "";
  renderSizes();
}
$("#e-size-add").addEventListener("click", addSize);
$("#e-size-new").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); addSize(); }
});

function renderPhotos() {
  const list = draft.photos;
  $("#e-photos").innerHTML = list
    .map(
      (u, i) => `
      <div class="ph">
        <img src="${esc(imgUrl(u))}" alt="">
        ${i === 0 ? `<span class="ph__tag">${tr("ed.photoMain")}</span>` : ""}
        <div class="ph__tools">
          <button type="button" data-move="-1" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="${tr("ed.photoLeft")}">←</button>
          <button type="button" data-rm data-i="${i}" aria-label="${tr("ed.photoRm")}">✕</button>
          <button type="button" data-move="1" data-i="${i}" ${i === list.length - 1 ? "disabled" : ""} aria-label="${tr("ed.photoRight")}">→</button>
        </div>
      </div>`
    )
    .join("");
}
$("#e-photos").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const i = +b.dataset.i;
  const list = draft.photos;
  if (b.hasAttribute("data-rm")) removed.push(...list.splice(i, 1));
  else {
    const j = i + +b.dataset.move;
    [list[i], list[j]] = [list[j], list[i]];
  }
  renderPhotos();
});

$("#e-files").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  const note = $("#e-up");
  for (const [n, file] of files.entries()) {
    note.hidden = false;
    note.textContent = tr("ed.uploading", { i: n + 1, n: files.length });
    try {
      const blob = await shrink(file);
      const path = `${draft._key}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      const url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      draft.photos.push(url);
      uploaded.push(url);
      renderPhotos();
    } catch (err) {
      toast(tr("ed.uploadErr", { file: file.name, msg: err.message || err }), true);
    }
  }
  note.hidden = true;
});

function setLang(l, keep = true) {
  if (keep) saveLangFields(); // ашқанда (keep=false) өрістерде алдыңғы киімнің мәтіні тұрады — оны сақтамаймыз
  lang = l;
  $$("#e-langs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
  for (const [f, id] of Object.entries(TEXT_FIELDS)) $("#" + id).value = draft[f]?.[l] || "";
  markLangs();
}
/* қай тілде мәтін бар — қойындыдағы нүкте */
function markLangs() {
  if (!draft) return;
  saveLangFields();
  $$("#e-langs button").forEach((b) =>
    b.classList.toggle("has-text", Object.keys(TEXT_FIELDS).some((f) => draft[f]?.[b.dataset.lang]))
  );
}
Object.values(TEXT_FIELDS).forEach((id) => $("#" + id).addEventListener("input", markLangs));
$("#e-translate").addEventListener("click", async () => {
  saveLangFields();
  const b = $("#e-translate");
  b.disabled = true;
  b.textContent = tr("ed.translating");
  const ok = await translateFields(null, true);
  b.disabled = false;
  b.textContent = tr("ed.translate");
  origKk = Object.fromEntries(Object.keys(TEXT_FIELDS).map((f) => [f, draft[f]?.kk || ""]));
  setLang(lang, false);
  toast(tr(ok ? "ed.translated" : "ed.translateErr"), !ok);
});
$("#e-lang-clear").addEventListener("click", () => {
  Object.values(TEXT_FIELDS).forEach((id) => ($("#" + id).value = ""));
  markLangs();
  $("#e-type").focus();
});
function saveLangFields() {
  if (!draft) return;
  for (const [f, id] of Object.entries(TEXT_FIELDS)) {
    draft[f] = draft[f] || {};
    const v = $("#" + id).value.trim();
    if (v) draft[f][lang] = v;
    else delete draft[f][lang];
  }
}
$$("#e-langs button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

function closeEditor() {
  ed.close();
}
$$("[data-close]", ed).forEach((b) => b.addEventListener("click", closeEditor));
ed.addEventListener("close", () => {
  // сақталмай жабылса, жаңа жүктелген фотоларды тазалаймыз
  if (draft && uploaded.length) deleteFiles(uploaded);
  draft = null;
});

$("#ed-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  saveLangFields();
  const err = (m) => {
    $("#e-err").textContent = m;
    $("#e-err").hidden = false;
  };
  const name = $("#e-name").value.trim();
  const price = parseInt($("#e-price").value, 10);
  if (!name) return err(tr("ed.errName")), $("#e-name").focus();
  if (!(price >= 0)) return err(tr("ed.errPrice")), $("#e-price").focus();
  const sizes = sizeState.filter((x) => x.st !== "off").map((x) => ({ s: x.s, ok: x.st === "ok" }));
  if (!sizes.length) return err(tr("ed.errSizes"));

  let id = draft.id;
  if (!id) {
    id = slug(name);
    let n = 2;
    while (products.some((x) => x.id === id)) id = `${slug(name)}-${n++}`;
  }

  const row = {
    id, name, price, cat: $("#e-cat").value,
    visible: $("#e-visible").checked, is_new: $("#e-new").checked, sort: draft.sort,
    type: draft.type, descr: draft.descr, fabric: draft.fabric, color: draft.color,
    sizes, photos: draft.photos, updated_at: new Date().toISOString()
  };

  $("#e-save").disabled = true;
  $("#e-save").textContent = tr("ed.translating");
  const trOk = await translateFields();
  $("#e-save").textContent = tr("btn.save");
  Object.assign(row, { type: draft.type, descr: draft.descr, fabric: draft.fabric, color: draft.color });
  const { data, error } = await sb.from("products").upsert(row).select().single();
  $("#e-save").disabled = false;
  if (error) return err(tr("ed.errSave", { msg: error.message }));

  await deleteFiles(removed);
  uploaded = [];
  const i = products.findIndex((x) => x.id === id);
  if (i >= 0) products[i] = data;
  else products.push(data);
  saved[id] = snap(data);
  products.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
  render();
  closeEditor();
  if (trOk) toast(tr("ed.saved", { name }));
  else toast(tr("ed.savedNoTr", { name }), true);
});

$("#add").addEventListener("click", () => openEditor());


/* ---------- Бастау ---------- */
const { data: { session } } = await sb.auth.getSession();
if (session) showApp();
else showLogin();
