/* SEMSER PREMIUM — админ панелі (Supabase). */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const CFG = window.SEMSER_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const STD_SIZES = ["S", "M", "L", "XL", "XXL"];
const CATS = { classic: "Классикалық", sport: "Спорттық", casual: "Еркін" };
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
  $("#l-err").textContent = "Supabase кілттері js/config.js файлында көрсетілмеген.";
  $("#l-err").hidden = false;
  $("#login-form button").disabled = true;
  throw new Error("Supabase config missing");
}
const sb = createClient(CFG.supabaseUrl, CFG.supabaseKey);

let products = [];
let filter = "";
let saved = {};      // сақталған күйі: id -> JSON (өлшемдер мен көрінуі)
let waSaved = "";    // сақталған WhatsApp нөмірі (тек цифрлар)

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
  const n = products.filter(isDirty).length + (waDirty() ? 1 : 0);
  $("#savebar").hidden = n === 0;
  $("#savebar-text").textContent = `Сақталмаған өзгеріс: ${n}`;
  $(".settings").classList.toggle("is-dirty", waDirty());
}

$("#discard").addEventListener("click", () => {
  for (const p of products) if (isDirty(p)) Object.assign(p, JSON.parse(saved[p.id]));
  waInput.value = waFormat(waSaved);
  $("#s-wa-err").hidden = true;
  render();
  toast("Өзгерістер болдырылмады");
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
  const results = await Promise.allSettled(jobs);
  btn.disabled = false;
  render();
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length) toast("Кейбірі сақталмады — " + failed[0].reason.message, true);
  else toast("Сақталды. Сайтта бірден көрінеді.");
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
    showLogin(error ? "Байланыс қатесі: " + error.message : "Бұл email админдер тізімінде жоқ.");
    return;
  }
  $("#login").hidden = true;
  $("#app").hidden = false;
  await load();
}

function showLogin(msg = "") {
  $("#app").hidden = true;
  $("#login").hidden = false;
  $("#l-err").textContent = msg;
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
  if (error) return showLogin("Email немесе құпиясөз қате.");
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
  if (error) return toast("Каталог жүктелмеді: " + error.message, true);
  products = data;
  saved = Object.fromEntries(products.map((p) => [p.id, snap(p)]));
  if (st.error) toast("Баптаулар кестесі жоқ: supabase/settings.sql файлын орындаңыз.", true);
  waSaved = waDigits(st.data?.find((r) => r.key === "whatsapp")?.value || "");
  waInput.value = waFormat(waSaved);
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
          <p class="row__meta">${esc(p.type?.kk)} · ${CATS[p.cat] || p.cat}</p>
          <p class="row__price">${fmtPrice(p.price)}</p>
          <div class="row__badges">
            ${p.is_new ? `<span class="badge">Жаңа</span>` : ""}
            ${out ? `<span class="badge badge--out">Таусылды</span>` : ""}
            ${p.visible ? "" : `<span class="badge">Жасырын</span>`}
          </div>
        </div>
        <div class="row__sizes">
          ${p.sizes
            .map(
              (x, i) =>
                `<button type="button" class="chip ${x.ok ? "chip--ok" : "chip--out"}" data-size="${i}" title="${x.ok ? "Бар — басып «жоқ» қылу" : "Жоқ — басып «бар» қылу"}">${esc(x.s)}</button>`
            )
            .join("")}
        </div>
        <div class="row__actions">
          <label class="switch" title="Сайтта көрсету"><input type="checkbox" data-visible ${p.visible ? "checked" : ""}> Сайтта</label>
          <button class="icon-btn" type="button" data-edit aria-label="Өңдеу">✎</button>
          <button class="icon-btn icon-btn--bad" type="button" data-del aria-label="Өшіру">🗑</button>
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
  if (!confirm(`«${p.name}» біржола өшірілсін бе?\nФотоларымен бірге жойылады, қайтару мүмкін емес.\n\nУақытша алып тастау үшін «Сайтта» қосқышын өшірген дұрыс.`)) return;
  const { error } = await sb.from("products").delete().eq("id", p.id);
  if (error) return toast("Өшірілмеді: " + error.message, true);
  await deleteFiles(p.photos);
  products = products.filter((x) => x !== p);
  delete saved[p.id];
  render();
  toast(`${p.name} өшірілді`);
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

async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, "image/jpeg", 0.86));
}

/* ---------- Өңдеу терезесі ---------- */
const ed = $("#editor");
let draft = null;      // өңделіп жатқан киім
let sizeState = [];    // [{s, st: "ok" | "out" | "off"}]
let lang = "kk";
let uploaded = [];     // осы сессияда жүктелген фотолар
let removed = [];      // алынып тасталған фотолар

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

  $("#ed-title").textContent = isNew ? "Жаңа киім" : draft.name;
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
  setLang("kk");
  ed.showModal();
  $("#e-name").focus();
}

function renderSizes() {
  const label = { ok: "бар", out: "қазір жоқ", off: "сатылмайды" };
  $("#e-sizes").innerHTML = sizeState
    .map((x, i) => `<button type="button" class="chip chip--${x.st}" data-i="${i}" title="${label[x.st]}">${esc(x.s)}</button>`)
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
        ${i === 0 ? `<span class="ph__tag">Негізгі</span>` : ""}
        <div class="ph__tools">
          <button type="button" data-move="-1" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="Солға">←</button>
          <button type="button" data-rm data-i="${i}" aria-label="Фотоны алып тастау">✕</button>
          <button type="button" data-move="1" data-i="${i}" ${i === list.length - 1 ? "disabled" : ""} aria-label="Оңға">→</button>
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
    note.textContent = `Жүктелуде: ${n + 1} / ${files.length}…`;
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
      toast(`«${file.name}» жүктелмеді: ${err.message || err}`, true);
    }
  }
  note.hidden = true;
});

function setLang(l) {
  saveLangFields();
  lang = l;
  $$("#e-langs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
  for (const [f, id] of Object.entries(TEXT_FIELDS)) $("#" + id).value = draft[f]?.[l] || "";
}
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
  if (!name) return err("Атауын жазыңыз."), $("#e-name").focus();
  if (!(price >= 0)) return err("Бағасын жазыңыз."), $("#e-price").focus();
  if (!draft.type.kk) return setLang("kk"), err("Қазақша «Түрі» өрісін толтырыңыз."), $("#e-type").focus();
  const sizes = sizeState.filter((x) => x.st !== "off").map((x) => ({ s: x.s, ok: x.st === "ok" }));
  if (!sizes.length) return err("Кемінде бір өлшем белгілеңіз.");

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
  const { data, error } = await sb.from("products").upsert(row).select().single();
  $("#e-save").disabled = false;
  if (error) return err("Сақталмады: " + error.message);

  await deleteFiles(removed);
  uploaded = [];
  const i = products.findIndex((x) => x.id === id);
  if (i >= 0) products[i] = data;
  else products.push(data);
  saved[id] = snap(data);
  products.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
  render();
  closeEditor();
  toast(`${name} сақталды`);
});

$("#add").addEventListener("click", () => openEditor());

/* ---------- Бастау ---------- */
const { data: { session } } = await sb.auth.getSession();
if (session) showApp();
else showLogin();
