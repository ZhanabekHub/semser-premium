(() => {
  "use strict";

  const CFG = window.SEMSER_CONFIG;
  const DICT = window.SEMSER_I18N;
  const PAGE = document.body.dataset.page || "home";
  const LANGS = ["kk", "ru", "en"];
  const CATS = ["classic", "sport", "casual"];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* Киім фотосының өлшемі — бос орында жазылып тұрады */
  const PRODUCT_PH = "Фото: 1600 × 2000 px · 4:5";

  /* ---------- Деректер ----------
     Каталог Supabase-тен (админ басқарады), болмаса js/products.js-тен.
     Ішкі пішім: sizes = [{s, ok}], photos = [сілтемелер]. */
  const fromLocal = (p) => ({
    ...p,
    sizes: p.sizes.map((s) => (typeof s === "string" ? { s, ok: true } : s)),
    photos: Array.from({ length: p.photos || 1 }, (_, i) => `assets/img/products/${p.id}-${i + 1}.jpg`)
  });
  /* орысша/ағылшынша мәтін жоқ болса — қазақшасы */
  const tri = (o = {}) => ({ kk: o.kk || "", ru: o.ru || o.kk || "", en: o.en || o.kk || "" });
  const fromDb = (r) => ({
    id: r.id, cat: r.cat, name: r.name, price: r.price, isNew: r.is_new,
    type: tri(r.type), desc: tri(r.descr), fabric: tri(r.fabric), color: tri(r.color),
    sizes: r.sizes || [], photos: (r.photos || []).filter(Boolean)
  });

  let PRODUCTS = null;   // null — әлі жүктелуде
  let SETTINGS = {};     // settings кестесі: whatsapp, img.hero, img.cat.classic ...

  const phoneText = (d) =>
    d.length === 11 ? `+${d[0]} ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : "+" + d;

  const sbGet = async (q) => {
    const res = await fetch(`${CFG.supabaseUrl}/rest/v1/${q}`, {
      headers: { apikey: CFG.supabaseKey, Authorization: `Bearer ${CFG.supabaseKey}` }
    });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  };

  async function loadData() {
    if (CFG.supabaseUrl && CFG.supabaseKey) {
      const [products, settings] = await Promise.allSettled([
        sbGet("products?select=*&visible=eq.true&order=sort.asc,name.asc"),
        sbGet("settings?select=key,value")
      ]);
      if (products.status === "fulfilled" && Array.isArray(products.value)) PRODUCTS = products.value.map(fromDb);
      else console.warn("Каталог Supabase-тен жүктелмеді, жергілікті нұсқа көрсетіледі.", products.reason);
      if (settings.status === "fulfilled" && Array.isArray(settings.value))
        SETTINGS = Object.fromEntries(settings.value.map((r) => [r.key, r.value]));
    }
    if (!PRODUCTS) PRODUCTS = window.SEMSER_PRODUCTS.map(fromLocal);
    const wa = (SETTINGS.whatsapp || "").replace(/\D/g, "");
    if (wa.length >= 10) {
      CFG.whatsapp = wa;
      CFG.phoneText = phoneText(wa);
    }
  }

  const state = {
    lang: (() => {
      const saved = localStorage.getItem("semser-lang");
      return LANGS.includes(saved) ? saved : CFG.defaultLang;
    })(),
    cat: (() => {
      const c = new URLSearchParams(location.search).get("cat");
      return CATS.includes(c) ? c : "all";
    })(),
    product: null,
    size: null
  };

  const t = (key) => (DICT[state.lang] && DICT[state.lang][key]) ?? DICT.kk[key] ?? key;
  const fmtPrice = (n) => Number(n || 0).toLocaleString("ru-RU").replace(/ |,/g, " ") + " ₸";
  const waUrl = (text) => `https://wa.me/${CFG.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  const soldOut = (p) => !p.sizes.some((x) => x.ok);
  /* Карточкадағы негізгі атау — киімнің түрі («Костюм»), бренд атауы астында */
  const title = (p) => p.type[state.lang] || p.name;
  const label = (p) => p.name + (p.type[state.lang] ? ` (${p.type[state.lang]})` : "");
  const productUrl = (p) => `product.html?id=${encodeURIComponent(p.id)}`;

  /* фото жоқ немесе ашылмаса — бос орын өлшемімен */
  const watchImg = (img) => img.addEventListener("error", () => img.closest(".slot")?.classList.add("is-empty"), { once: true });

  /* =========================================================
     ОРТАҚ БӨЛІКТЕР: header, footer, өтінім терезесі (екі бетте бірдей)
     ========================================================= */
  const SPRITE = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-mark" viewBox="0 0 40 56"><path fill="currentColor" fill-rule="evenodd" d="M20 1 L25 11 L25 37 L15 37 L15 11 Z M19.3 8 L20.7 8 L20.7 34 L19.3 34 Z"/><rect fill="currentColor" x="7" y="39" width="26" height="3.2"/><rect fill="currentColor" x="18" y="44" width="4" height="7"/><path fill="currentColor" d="M20 51.5 L23 54 L20 56 L17 54 Z"/>
  </symbol>
  <symbol id="i-close" viewBox="0 0 16 16"><path d="M3 3 L13 13 M13 3 L3 13" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
  <symbol id="i-wa" viewBox="0 0 24 24"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/></symbol>
  <symbol id="i-ig" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/></symbol>
  <symbol id="i-tg" viewBox="0 0 24 24"><path fill="currentColor" d="M21.4 4.2 2.9 11.3c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.5zM8.7 13.9l9.4-5.9c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2-2-4.4z"/></symbol>
  <symbol id="i-tt" viewBox="0 0 24 24"><path fill="currentColor" d="M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.4 6.4 0 1 0 5.4 6.3V8.6a8 8 0 0 0 4.6 1.5V6.7a4.6 4.6 0 0 1-4.6-4.7z"/></symbol>
</svg>`;

  const LANG_BTNS = `<div class="lang" role="group" data-i18n-attr="aria-label:lang.label">
      <button type="button" data-lang="kk">KZ</button><button type="button" data-lang="ru">RU</button><button type="button" data-lang="en">EN</button>
    </div>`;

  const catHref = (c) => (PAGE === "home" ? `?cat=${c}#catalog` : `./?cat=${c}#catalog`);
  const home = PAGE === "home" ? "" : "./";

  const HEADER = `
<a class="skip" href="#main" data-i18n="skip">Skip to content</a>
<header class="header" id="top">
  <div class="header__inner wrap">
    <button class="burger" type="button" aria-expanded="false" aria-controls="mnav" data-i18n-attr="aria-label:nav.menu"><span></span><span></span></button>
    <a class="logo" href="${home || "#top"}" aria-label="SEMSER PREMIUM">
      <svg class="logo__mark" aria-hidden="true"><use href="#i-mark"/></svg>
      <span class="logo__word">SEMSER<small>PREMIUM</small></span>
    </a>
    <nav class="nav" aria-label="Main">
      ${CATS.map((c) => `<a href="${catHref(c)}" data-cat-link="${c}" data-i18n="nav.${c}"></a>`).join("")}
      <a href="${home}#about" data-i18n="nav.about"></a>
      <a href="${home}#contact" data-i18n="nav.contact"></a>
    </nav>
    <div class="header__tools">
      ${LANG_BTNS}
      <a class="tlink header__cta" href="${home}#contact" data-i18n="header.cta"></a>
    </div>
  </div>
</header>
<nav class="mnav" id="mnav" aria-label="Mobile">
  ${CATS.map((c) => `<a href="${catHref(c)}" data-cat-link="${c}" data-i18n="nav.${c}"></a>`).join("")}
  <a href="${home}#about" data-i18n="nav.about"></a>
  <a href="${home}#contact" data-i18n="nav.contact"></a>
  <div class="mnav__foot">
    ${LANG_BTNS}
    <a class="btn btn--ink btn--block js-wa" href="#" target="_blank" rel="noopener"><svg class="ico ico--wa"><use href="#i-wa"/></svg><span data-i18n="wa.float"></span></a>
  </div>
</nav>`;

  const FOOTER = `
<footer class="footer">
  <div class="wrap">
    <div class="footer__cols">
      <a class="logo logo--foot" href="${home || "#top"}" aria-label="SEMSER PREMIUM">
        <svg class="logo__mark" aria-hidden="true"><use href="#i-mark"/></svg>
        <span class="logo__word">SEMSER<small>PREMIUM</small></span>
      </a>
      <div>
        <h3 data-i18n="foot.catalog"></h3>
        <ul>${CATS.map((c) => `<li><a href="${catHref(c)}" data-cat-link="${c}" data-i18n="nav.${c}"></a></li>`).join("")}</ul>
      </div>
      <div>
        <h3 data-i18n="foot.contact"></h3>
        <ul>
          <li><a class="js-wa" href="#" target="_blank" rel="noopener" data-phone-text></a></li>
          <li data-i18n="foot.city"></li>
          <li data-i18n="foot.hours"></li>
        </ul>
      </div>
      <div>
        <h3 data-i18n="foot.social"></h3>
        <ul class="socials">
          <li><a class="js-social" data-social="instagram" href="#" target="_blank" rel="noopener" aria-label="Instagram"><svg><use href="#i-ig"/></svg></a></li>
          <li><a class="js-social" data-social="tiktok" href="#" target="_blank" rel="noopener" aria-label="TikTok"><svg><use href="#i-tt"/></svg></a></li>
          <li><a class="js-social" data-social="telegram" href="#" target="_blank" rel="noopener" aria-label="Telegram"><svg><use href="#i-tg"/></svg></a></li>
          <li><a class="js-wa" href="#" target="_blank" rel="noopener" aria-label="WhatsApp"><svg><use href="#i-wa"/></svg></a></li>
        </ul>
      </div>
    </div>
    <div class="footer__bar">© <span id="year">2026</span> SEMSER PREMIUM</div>
  </div>
</footer>
<a class="wa-float js-wa" href="#" target="_blank" rel="noopener" data-i18n-attr="aria-label:wa.float"><svg><use href="#i-wa"/></svg></a>

<dialog class="rmodal" id="request-modal" aria-labelledby="r-title">
  <div class="rmodal__box">
    <header class="rmodal__head">
      <img class="rmodal__thumb" id="r-thumb" alt="">
      <div>
        <p class="rmodal__type" id="r-type"></p>
        <p class="rmodal__name" id="r-name"></p>
        <p class="rmodal__price" id="r-price"></p>
      </div>
    </header>
    <form class="rform" id="r-form" novalidate>
      <h2 class="rform__title" id="r-title" data-i18n="modal.request"></h2>
      <p class="rform__lead" data-i18n="modal.form.lead"></p>
      <div class="field">
        <label for="mf-name" data-i18n="form.name"></label>
        <input id="mf-name" name="name" type="text" autocomplete="name" required>
        <p class="field__err" id="mf-name-err" data-i18n="form.err.name" hidden></p>
      </div>
      <div class="field">
        <label for="mf-phone" data-i18n="form.phone"></label>
        <input id="mf-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 7__ ___ __ __" required>
        <p class="field__err" id="mf-phone-err" data-i18n="form.err.phone" hidden></p>
      </div>
      <div class="field" id="mf-size-field">
        <span class="field__label" id="mf-size-label" data-i18n="form.size"></span>
        <div class="rsizes" id="mf-size" role="radiogroup" aria-labelledby="mf-size-label"></div>
        <p class="field__err" id="mf-size-err" data-i18n="form.err.size" hidden></p>
      </div>
      <button class="btn btn--ink rform__submit" type="submit"><svg class="ico ico--wa"><use href="#i-wa"/></svg><span data-i18n="form.submit"></span></button>
    </form>
    <div class="rdone" id="r-done" hidden>
      <span class="rdone__ico"><svg><use href="#i-wa"/></svg></span>
      <h2 class="rform__title" data-i18n="req.done.title"></h2>
      <p class="rform__lead" data-i18n="form.done"></p>
      <button class="btn btn--line rform__submit" type="button" data-rclose data-i18n="modal.close"></button>
    </div>
  </div>
</dialog>`;

  $("[data-part=top]").outerHTML = SPRITE + HEADER;
  $("[data-part=bottom]").outerHTML = FOOTER;

  /* =========================================================
     ТІЛ
     ========================================================= */
  function applyLang() {
    document.documentElement.lang = state.lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$("[data-i18n-attr]").forEach((el) =>
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        el.setAttribute(attr, t(key));
      })
    );
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
    $$(".js-wa").forEach((a) => (a.href = waUrl(t("wa.hello"))));
    $$("[data-phone-text]").forEach((a) => (a.textContent = CFG.phoneText));
    if (PAGE === "home") {
      document.title = t("meta.title");
      renderGrid();
      fillInterest();
    } else renderProduct();
    if (rmodal.open && state.product) fillRequest();
  }

  $$(".lang button").forEach((b) =>
    b.addEventListener("click", () => {
      state.lang = b.dataset.lang;
      localStorage.setItem("semser-lang", state.lang);
      applyLang();
    })
  );

  $$(".js-social").forEach((a) => (a.href = CFG.socials[a.dataset.social] || "#"));
  $("#year").textContent = new Date().getFullYear();

  /* =========================================================
     HEADER
     ========================================================= */
  const header = $(".header");
  const hasHero = !!$(".hero");
  const onScroll = () => header.classList.toggle("is-over", hasHero && window.scrollY < 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $(".burger");
  const closeMenu = () => {
    burger.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  };
  burger.addEventListener("click", () => {
    const open = burger.getAttribute("aria-expanded") !== "true";
    burger.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
  });
  $$("#mnav a").forEach((a) => a.addEventListener("click", closeMenu));

  /* =========================================================
     САЙТ ФОТОЛАРЫ (админнен): data-slot="hero" → settings["img.hero"]
     ========================================================= */
  function applySlots() {
    $$("[data-slot]").forEach((el) => {
      const main = SETTINGS["img." + el.dataset.slot] || "";
      const mob = el.dataset.slotM ? SETTINGS["img." + el.dataset.slotM] || "" : "";
      const img = $("img", el);
      const src = $("source", el);
      const url = main || mob;
      el.classList.toggle("is-empty", !url);
      if (src) src.srcset = mob || main || "";
      if (url) {
        watchImg(img);
        img.src = url;
      } else img.removeAttribute("src");
    });
  }

  /* =========================================================
     КАРТОЧКА
     ========================================================= */
  function cardHtml(p) {
    const [a, b] = p.photos;
    const tag = soldOut(p)
      ? `<span class="card__tag card__tag--out">${t("card.out")}</span>`
      : p.isNew ? `<span class="card__tag">${t("card.new")}</span>` : "";
    return `
      <a class="card" href="${productUrl(p)}">
        <div class="card__media slot${a ? "" : " is-empty"}${b ? " has-alt" : ""}" data-size="${PRODUCT_PH}">
          ${tag}
          <img class="card__img" ${a ? `src="${esc(a)}"` : ""} alt="${esc(label(p))}" loading="lazy">
          ${b ? `<img class="card__img card__img--alt" src="${esc(b)}" alt="" loading="lazy">` : ""}
        </div>
        <div class="card__body">
          <h3 class="card__title">${esc(title(p))}</h3>
          ${p.type[state.lang] ? `<p class="card__brand">${esc(p.name)}</p>` : ""}
          <p class="card__price">${fmtPrice(p.price)}</p>
        </div>
      </a>`;
  }
  const skeleton = (n) =>
    Array.from({ length: n }, () => `<div class="card card--skel" aria-hidden="true"><div class="card__media"></div><div class="card__body"><span></span><span></span></div></div>`).join("");
  const bindCards = (root) => $$(".card__img", root).forEach(watchImg);

  /* =========================================================
     БАСТЫ БЕТ
     ========================================================= */
  const grid = $("#grid");

  function setCat(cat, scroll = false) {
    state.cat = CATS.includes(cat) ? cat : "all";
    $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.cat === state.cat)));
    const url = new URL(location.href);
    if (state.cat === "all") url.searchParams.delete("cat");
    else url.searchParams.set("cat", state.cat);
    history.replaceState(null, "", url);
    renderGrid();
    if (scroll) $("#catalog").scrollIntoView();
  }

  function renderGrid() {
    if (!grid) return;
    if (!PRODUCTS) return (grid.innerHTML = skeleton(6));
    const items = PRODUCTS.filter((p) => state.cat === "all" || p.cat === state.cat);
    grid.innerHTML = items.length ? items.map(cardHtml).join("") : `<p class="empty">${t("col.empty")}</p>`;
    bindCards(grid);
  }

  if (PAGE === "home") {
    $$(".chip").forEach((c) => c.addEventListener("click", () => setCat(c.dataset.cat)));
    /* бөлімге апаратын сілтемелер: бетті қайта жүктемей сүзгіні ауыстырамыз */
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-cat-link]");
      if (!a) return;
      e.preventDefault();
      closeMenu();
      setCat(a.dataset.catLink, true);
    });
    $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.cat === state.cat)));
  }

  /* =========================================================
     КИІМ БЕТІ
     ========================================================= */
  const pid = new URLSearchParams(location.search).get("id");
  let ctaObserver = null;

  function renderProduct() {
    const root = $("#pdp");
    if (!root) return;
    if (!PRODUCTS) return;
    const p = PRODUCTS.find((x) => x.id === pid);
    if (!p) {
      document.title = t("pdp.notfound") + " — SEMSER PREMIUM";
      root.innerHTML = `<div class="wrap notfound"><h1 class="serif h-section">${t("pdp.notfound")}</h1><a class="tlink" href="./#catalog">${t("pdp.back")}</a></div>`;
      return;
    }
    state.product = p;
    const L = state.lang;
    if (state.size && !p.sizes.some((x) => x.s === state.size && x.ok)) state.size = null;
    document.title = `${label(p)} — SEMSER PREMIUM`;

    const shots = p.photos.length ? p.photos : [""];
    const details = [
      p.fabric[L] && `<dt>${t("modal.fabric")}</dt><dd>${esc(p.fabric[L])}</dd>`,
      p.color[L] && `<dt>${t("modal.color")}</dt><dd>${esc(p.color[L])}</dd>`
    ].filter(Boolean);
    const out = soldOut(p);

    root.innerHTML = `
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumbs">
          <a href="./">${t("pdp.home")}</a><span aria-hidden="true">/</span>
          <a href="./?cat=${p.cat}#catalog">${t("nav." + p.cat)}</a><span aria-hidden="true">/</span>
          <span>${esc(title(p))}</span>
        </nav>
        <div class="pdp__grid">
          <div class="gal-wrap">
            <div class="gal" id="gal">
              ${shots
                .map(
                  (u, i) => `<figure class="gal__shot slot${u ? "" : " is-empty"}" data-size="${PRODUCT_PH}">
                    <img ${u ? `src="${esc(u)}"` : ""} alt="${esc(label(p))} — ${t("modal.photo")} ${i + 1}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} data-i="${i}">
                  </figure>`
                )
                .join("")}
            </div>
            ${shots.length > 1 ? `<span class="gal__count" id="gal-count">1 / ${shots.length}</span>` : ""}
          </div>

          <div class="pinfo">
            ${p.isNew || out ? `<div class="pinfo__tags">${out ? `<span class="is-out">${t("card.out")}</span>` : `<span>${t("card.new")}</span>`}</div>` : ""}
            <h1 class="serif pinfo__title">${esc(title(p))}</h1>
            ${p.type[L] ? `<p class="eyebrow pinfo__brand">${esc(p.name)}</p>` : ""}
            <p class="pinfo__price">${fmtPrice(p.price)}</p>

            ${p.color[L] ? `<div class="pinfo__row"><p class="pinfo__label">${t("modal.color")}<em>${esc(p.color[L])}</em></p></div>` : ""}

            ${p.sizes.length ? `
            <div class="pinfo__row">
              <p class="pinfo__label" id="sz-label">${t("modal.sizes")}<em id="sz-picked">${esc(state.size || "")}</em></p>
              <div class="sizes" role="radiogroup" aria-labelledby="sz-label">
                ${p.sizes
                  .map(
                    ({ s, ok }) =>
                      `<label class="size${ok ? "" : " is-out"}"${ok ? "" : ` title="${t("size.out")}"`}><input type="radio" name="size" value="${esc(s)}" ${ok ? "" : "disabled"} ${state.size === s ? "checked" : ""} aria-label="${esc(s)}${ok ? "" : " — " + t("size.out")}"><span>${esc(s)}</span></label>`
                  )
                  .join("")}
              </div>
            </div>` : ""}

            <div class="pinfo__cta" id="pdp-cta">
              <button class="btn btn--ink btn--block" type="button" data-request>${t("modal.request")}</button>
              <a class="btn btn--line btn--block" id="pdp-wa" href="#" target="_blank" rel="noopener"><svg class="ico ico--wa"><use href="#i-wa"/></svg>${t("modal.wa")}</a>
            </div>
            <p class="pinfo__note">${t(out ? "pdp.outNote" : "pdp.note")}</p>

            <div class="acc">
              ${p.desc[L] ? `<details open><summary>${t("pdp.desc")}</summary><div class="acc__body"><p>${esc(p.desc[L])}</p></div></details>` : ""}
              ${details.length ? `<details${p.desc[L] ? "" : " open"}><summary>${t("pdp.details")}</summary><div class="acc__body"><dl>${details.join("")}</dl></div></details>` : ""}
              <details><summary>${t("pdp.service")}</summary><div class="acc__body"><p>${t("about.f2.d")}</p><p>${t("about.f3.d")}</p></div></details>
            </div>
          </div>
        </div>
      </div>

      <section class="section related" aria-labelledby="rel-title">
        <div class="wrap">
          <div class="section__head"><h2 class="serif h-section" id="rel-title">${t("pdp.related")}</h2>
            <a class="tlink" href="./?cat=${p.cat}#catalog">${t("pdp.all")}</a></div>
          <div class="grid grid--4" id="related"></div>
        </div>
      </section>`;

    /* фото */
    $$("#gal img").forEach((img) => {
      watchImg(img);
      img.addEventListener("click", () => img.getAttribute("src") && openZoom(img.src));
    });
    const gal = $("#gal");
    gal.addEventListener("scroll", () => {
      const i = Math.round(gal.scrollLeft / gal.clientWidth);
      if ($("#gal-count")) $("#gal-count").textContent = `${i + 1} / ${shots.length}`;
    }, { passive: true });

    /* өлшем */
    $$(".pinfo input[name=size]").forEach((r) =>
      r.addEventListener("change", () => {
        state.size = r.value;
        $("#sz-picked").textContent = r.value;
        updateWa();
      })
    );

    /* ұқсас киімдер: сол бөлімнен, болмаса басқалары */
    const same = PRODUCTS.filter((x) => x.id !== p.id && x.cat === p.cat);
    const rest = PRODUCTS.filter((x) => x.id !== p.id && x.cat !== p.cat);
    const rel = [...same, ...rest].slice(0, 4);
    $("#related").innerHTML = rel.map(cardHtml).join("");
    bindCards($("#related"));
    $(".related").hidden = !rel.length;

    /* төменгі бекітілген жолақ */
    $("#pbar-thumb").src = p.photos[0] || "";
    $("#pbar-thumb").hidden = !p.photos[0];
    $("#pbar-name").textContent = title(p);
    $("#pbar-price").textContent = fmtPrice(p.price);
    ctaObserver?.disconnect();
    ctaObserver = new IntersectionObserver(([e]) => {
      const on = !e.isIntersecting && e.boundingClientRect.top < 0;
      $("#pbar").classList.toggle("is-on", on);
      document.body.classList.toggle("has-bar", on);
    });
    ctaObserver.observe($("#pdp-cta"));

    updateWa();
  }

  function updateWa() {
    const p = state.product;
    if (!p) return;
    let msg = `${t("wa.hello")}\n${t("wa.product").replace("{name}", p.name).replace(" ({type})", p.type[state.lang] ? ` (${p.type[state.lang]})` : "").replace("{price}", fmtPrice(p.price))}`;
    msg += `\n${location.origin}${location.pathname}?id=${encodeURIComponent(p.id)}`;
    if (state.size) msg += `\n${t("wa.size")}${state.size}`;
    $$("#pdp-wa, #pbar-wa").forEach((a) => (a.href = waUrl(msg)));
  }

  /* фотоны толық экранда көру */
  const zoom = $("#zoom");
  function openZoom(src) {
    if (!zoom) return;
    $("img", zoom).src = src;
    zoom.showModal();
  }
  if (zoom) zoom.addEventListener("click", () => zoom.close());

  /* =========================================================
     ӨТІНІМ ТЕРЕЗЕСІ
     ========================================================= */
  const rmodal = $("#request-modal");
  const rform = $("#r-form");

  function fillRequest() {
    const p = state.product;
    const L = state.lang;
    const thumb = $("#r-thumb");
    thumb.classList.toggle("is-empty", !p.photos[0]);
    if (p.photos[0]) thumb.src = p.photos[0];
    else thumb.removeAttribute("src");
    $("#r-type").textContent = title(p);
    $("#r-name").textContent = p.type[L] ? p.name : "";
    $("#r-price").textContent = fmtPrice(p.price);
    $("#mf-size-field").hidden = soldOut(p) || !p.sizes.length;
    $("#mf-size").innerHTML = p.sizes
      .map(
        ({ s, ok }) =>
          `<label class="rsize${ok ? "" : " is-out"}"${ok ? "" : ` title="${t("size.out")}"`}><input type="radio" name="rsize" value="${esc(s)}" ${ok ? "" : "disabled"} aria-label="${esc(s)}${ok ? "" : " — " + t("size.out")}" ${state.size === s ? "checked" : ""}><span>${esc(s)}</span></label>`
      )
      .join("");
    $$("#mf-size input").forEach((r) =>
      r.addEventListener("change", () => {
        state.size = r.value;
        setErr($("#mf-size"), false);
        $$(".pinfo input[name=size]").forEach((x) => (x.checked = x.value === state.size));
        if ($("#sz-picked")) $("#sz-picked").textContent = state.size;
        updateWa();
      })
    );
  }

  function openRequest() {
    if (!state.product) return;
    rform.reset();
    ["mf-name", "mf-phone", "mf-size"].forEach((id) => setErr($("#" + id), false));
    rform.hidden = false;
    $("#r-done").hidden = true;
    fillRequest();
    rmodal.showModal();
    $("#mf-name").focus();
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-request]")) openRequest();
  });
  $$("[data-rclose]", rmodal).forEach((b) => b.addEventListener("click", () => rmodal.close()));
  rmodal.addEventListener("click", (e) => e.target === rmodal && rmodal.close());

  const setErr = (input, show) => {
    const err = $("#" + input.id + "-err");
    if (!err) return;
    err.hidden = !show;
    input.setAttribute("aria-invalid", String(show));
    if (show) input.setAttribute("aria-describedby", err.id);
    else input.removeAttribute("aria-describedby");
  };

  rform.addEventListener("submit", (e) => {
    e.preventDefault();
    const p = state.product;
    const name = $("#mf-name");
    const phone = $("#mf-phone");
    const badName = name.value.trim().length < 2;
    const badPhone = phone.value.replace(/\D/g, "").length < 11;
    const badSize = !state.size && !soldOut(p) && p.sizes.length > 0;
    setErr(name, badName);
    setErr(phone, badPhone);
    setErr($("#mf-size"), badSize);
    if (badName) return name.focus();
    if (badPhone) return phone.focus();
    if (badSize) return $("#mf-size input:not(:disabled)").focus();

    const lines = [
      `${t("wa.req")} — SEMSER PREMIUM`,
      `${t("wa.req.name")}: ${name.value.trim()}`,
      `${t("wa.req.phone")}: ${phone.value.trim()}`,
      `${t("wa.req.interest")}: ${label(p)}, ${fmtPrice(p.price)}`,
      `${t("wa.size")}${state.size || t("card.out")}`
    ];
    window.open(waUrl(lines.join("\n")), "_blank", "noopener");
    rform.hidden = true;
    $("#r-done").hidden = false;
    $("#r-done .btn").focus();
  });

  ["mf-name", "mf-phone"].forEach((id) =>
    $("#" + id).addEventListener("input", (e) => {
      if (e.target.getAttribute("aria-invalid") === "true") setErr(e.target, false);
    })
  );

  /* =========================================================
     БАСТЫ БЕТТЕГІ ФОРМА
     ========================================================= */
  const form = $("#request-form");

  function fillInterest() {
    const sel = $("#f-interest");
    if (!sel || !PRODUCTS) return;
    const cur = sel.value;
    sel.innerHTML =
      `<option value="">${t("form.interest.any")}</option>` +
      CATS.map(
        (c) =>
          `<optgroup label="${t("tab." + c)}">${PRODUCTS.filter((p) => p.cat === c)
            .map((p) => `<option value="${esc(p.id)}">${esc(label(p))}</option>`)
            .join("")}</optgroup>`
      ).join("");
    sel.value = cur;
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#f-name");
      const phone = $("#f-phone");
      const badName = name.value.trim().length < 2;
      const badPhone = phone.value.replace(/\D/g, "").length < 11;
      setErr(name, badName);
      setErr(phone, badPhone);
      if (badName) return name.focus();
      if (badPhone) return phone.focus();

      const p = PRODUCTS?.find((x) => x.id === $("#f-interest").value);
      const lines = [
        `${t("wa.req")} — SEMSER PREMIUM`,
        `${t("wa.req.name")}: ${name.value.trim()}`,
        `${t("wa.req.phone")}: ${phone.value.trim()}`,
        `${t("wa.req.interest")}: ${p ? `${label(p)}, ${fmtPrice(p.price)}` : t("form.interest.any")}`
      ];
      const c = $("#f-comment").value.trim();
      if (c) lines.push(`${t("wa.req.comment")}: ${c}`);
      window.open(waUrl(lines.join("\n")), "_blank", "noopener");
      $(".form__done").textContent = t("form.done");
    });
    ["f-name", "f-phone"].forEach((id) =>
      $("#" + id).addEventListener("input", (e) => {
        if (e.target.getAttribute("aria-invalid") === "true") setErr(e.target, false);
      })
    );
  }

  /* ---------- Телефон: автоматты түрде "+7 7" деп басталады ---------- */
  const PHONE_PREFIX = "+7 7";
  function formatPhone(value) {
    let d = value.replace(/\D/g, "");
    if (d[0] === "7" || d[0] === "8") d = d.slice(1); // ел коды
    if (d[0] !== "7") d = "7" + d;
    d = d.slice(0, 10);
    return "+7 " + [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean).join(" ");
  }
  ["f-phone", "mf-phone"].forEach((id) => {
    const el = $("#" + id);
    if (!el) return;
    el.addEventListener("focus", () => {
      if (!el.value) el.value = PHONE_PREFIX;
      requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
    });
    el.addEventListener("input", () => (el.value = formatPhone(el.value)));
    el.addEventListener("blur", () => {
      if (el.value === PHONE_PREFIX) el.value = "";
    });
  });

  /* =========================================================
     БАСТАУ
     ========================================================= */
  applyLang();
  document.documentElement.classList.add("is-ready");
  loadData().then(() => {
    applySlots();
    applyLang();
    /* ?cat=… сілтемесімен келгенде каталогқа түсеміз */
    if (PAGE === "home" && location.hash === "#catalog") $("#catalog").scrollIntoView({ behavior: "instant" });
  });
})();
