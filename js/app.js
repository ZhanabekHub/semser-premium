(() => {
  "use strict";

  const CFG = window.SEMSER_CONFIG;
  const DICT = window.SEMSER_I18N;
  /* Каталог: Supabase-тен (админ басқарады), болмаса js/products.js-тен.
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
    sizes: r.sizes || [], photos: r.photos && r.photos.length ? r.photos : [""]
  });
  let PRODUCTS = window.SEMSER_PRODUCTS.map(fromLocal);

  /* "77001234567" -> "+7 700 123 45 67" */
  const phoneText = (d) =>
    d.length === 11 ? `+${d[0]} ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : "+" + d;

  const sbGet = async (q) => {
    const res = await fetch(`${CFG.supabaseUrl}/rest/v1/${q}`, {
      headers: { apikey: CFG.supabaseKey, Authorization: `Bearer ${CFG.supabaseKey}` }
    });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  };

  async function loadCatalog() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey) return;
    const [products, settings] = await Promise.allSettled([
      sbGet("products?select=*&visible=eq.true&order=sort.asc,name.asc"),
      sbGet("settings?select=key,value")
    ]);
    if (products.status === "fulfilled" && Array.isArray(products.value)) PRODUCTS = products.value.map(fromDb);
    else console.warn("Каталог Supabase-тен жүктелмеді, жергілікті нұсқа көрсетіледі.", products.reason);
    if (settings.status === "fulfilled" && Array.isArray(settings.value)) {
      const wa = (settings.value.find((r) => r.key === "whatsapp")?.value || "").replace(/\D/g, "");
      if (wa.length >= 10) {
        CFG.whatsapp = wa;
        CFG.phoneText = phoneText(wa);
      }
    }
  }

  const soldOut = (p) => !p.sizes.some((x) => x.ok);
  /* "SEMSER ALATAU (Жүн пальто)" — түрі бос болса, тек атауы */
  const label = (p) => p.name + (p.type[state.lang] ? ` (${p.type[state.lang]})` : "");
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const LANGS = ["kk", "ru", "en"];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const state = {
    lang: (() => {
      const saved = localStorage.getItem("semser-lang");
      return LANGS.includes(saved) ? saved : CFG.defaultLang;
    })(),
    cat: "classic",
    product: null,
    photo: 0,
    size: null
  };

  const t = (key) => (DICT[state.lang] && DICT[state.lang][key]) ?? DICT.kk[key] ?? key;

  const fmtPrice = (n) => n.toLocaleString("ru-RU").replace(/ |,/g, " ") + " ₸";

  const waUrl = (text) =>
    `https://wa.me/${CFG.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;

  const photos = (p) => p.photos;

  /* Фото жоқ болса — тоналды бос орын көрсетеміз (генерацияға дейін) */
  const markMissing = (img) => {
    img.addEventListener("error", () => img.classList.add("is-missing"), { once: true });
  };
  $$("img").forEach(markMissing);

  /* ---------- i18n ---------- */
  function applyLang() {
    document.documentElement.lang = state.lang === "kk" ? "kk" : state.lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$("[data-i18n-attr]").forEach((el) => {
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        el.setAttribute(attr, t(key));
      });
    });
    document.title = t("meta.title");
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
    $$(".js-wa").forEach((a) => (a.href = waUrl(t("wa.hello"))));
    renderGrid();
    fillInterest();
    if (state.product) fillModal();
  }

  $$(".lang button").forEach((b) =>
    b.addEventListener("click", () => {
      state.lang = b.dataset.lang;
      localStorage.setItem("semser-lang", state.lang);
      applyLang();
    })
  );

  /* ---------- Contacts ---------- */
  const fillPhone = () => $$("[data-phone-text]").forEach((a) => (a.textContent = CFG.phoneText));
  fillPhone();
  $$(".js-social").forEach((a) => (a.href = CFG.socials[a.dataset.social] || "#"));
  $("#year").textContent = new Date().getFullYear();

  /* ---------- Header ---------- */
  const header = $(".header");
  const onScroll = () => header.classList.toggle("is-solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $(".burger");
  const nav = $("#nav");
  const closeMenu = () => {
    burger.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  };
  burger.addEventListener("click", () => {
    const open = burger.getAttribute("aria-expanded") !== "true";
    burger.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
  });
  $$("a", nav).forEach((a) => a.addEventListener("click", closeMenu));

  /* ---------- Tabs & grid ---------- */
  const tabs = $$(".tab");
  const grid = $("#grid");

  function setCat(cat, focus = false) {
    state.cat = cat;
    tabs.forEach((tab) => {
      const on = tab.dataset.cat === cat;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on) {
        grid.setAttribute("aria-labelledby", tab.id);
        if (focus) tab.focus();
      }
    });
    renderGrid();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => setCat(tab.dataset.cat));
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      setCat(next.dataset.cat, true);
    });
  });

  $$("[data-cat-link]").forEach((a) => a.addEventListener("click", () => setCat(a.dataset.catLink)));

  function renderGrid() {
    const items = PRODUCTS.filter((p) => p.cat === state.cat);
    grid.innerHTML = items
      .map(
        (p) => `
      <article class="card">
        <button class="card__hit" type="button" data-id="${esc(p.id)}" aria-label="${esc(p.name)} — ${t("card.open")}"></button>
        ${soldOut(p) ? `<span class="card__tag card__tag--out">${t("card.out")}</span>` : p.isNew ? `<span class="card__tag">${t("card.new")}</span>` : ""}
        <div class="card__media"><img src="${esc(photos(p)[0])}" alt="${esc(p.name)}${p.type[state.lang] ? ", " + esc(p.type[state.lang]) : ""}" loading="lazy"></div>
        <div class="card__body">
          <div>
            <h3 class="card__name">${esc(p.name)}</h3>
            ${p.type[state.lang] ? `<p class="card__type">${esc(p.type[state.lang])}</p>` : ""}
            <p class="card__price">${fmtPrice(p.price)}</p>
          </div>
        </div>
      </article>`
      )
      .join("");
    $$("img", grid).forEach(markMissing);
    $$(".card__hit", grid).forEach((b) => b.addEventListener("click", () => openModal(b.dataset.id, b)));
  }

  /* ---------- Modal ---------- */
  const modal = $("#product-modal");
  let opener = null;

  function openModal(id, from) {
    state.product = PRODUCTS.find((p) => p.id === id);
    state.photo = 0;
    state.size = null;
    opener = from;
    fillModal();
    modal.showModal();
    document.body.classList.add("modal-open");
  }

  function closeModal() {
    modal.close();
  }
  modal.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    state.product = null;
    if (opener) opener.focus();
  });
  $("[data-close]", modal).addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  function fillModal() {
    const p = state.product;
    const L = state.lang;
    /* бос мәтін сайтта көрсетілмейді */
    const put = (id, text, box = $(id)) => {
      $(id).textContent = text || "";
      box.hidden = !text;
    };
    put("#m-type", p.type[L]);
    $("#m-name").textContent = p.name;
    $("#m-price").textContent = fmtPrice(p.price);
    put("#m-desc", p.desc[L]);
    put("#m-fabric", p.fabric[L], $("#m-fabric").parentElement);
    put("#m-color", p.color[L], $("#m-color").parentElement);
    $(".specs", modal).hidden = !p.fabric[L] && !p.color[L];

    const sizes = $("#m-sizes");
    sizes.innerHTML = p.sizes
      .map(
        ({ s, ok }) =>
          `<label class="size${ok ? "" : " is-out"}"${ok ? "" : ` title="${t("size.out")}"`}><input type="radio" name="size" value="${esc(s)}" ${ok ? "" : "disabled"} ${state.size === s ? "checked" : ""} aria-label="${esc(s)}${ok ? "" : " — " + t("size.out")}"><span>${esc(s)}</span></label>`
      )
      .join("");
    $$("input", sizes).forEach((r) =>
      r.addEventListener("change", () => {
        state.size = r.value;
        updateWa();
      })
    );

    const thumbs = $("#m-thumbs");
    thumbs.innerHTML = photos(p)
      .map(
        (src, i) =>
          `<button type="button" class="thumb" data-i="${i}" aria-label="${esc(p.name)} — ${t("modal.photo")} ${i + 1}" aria-current="${i === state.photo}"><img src="${esc(src)}" alt=""></button>`
      )
      .join("");
    $$("img", thumbs).forEach(markMissing);
    $$(".thumb", thumbs).forEach((b) => b.addEventListener("click", () => showPhoto(+b.dataset.i)));

    showPhoto(state.photo);
    updateWa();
    if (rmodal.open) fillRequest();
  }

  function showPhoto(i) {
    const list = photos(state.product);
    state.photo = (i + list.length) % list.length;
    const img = $("#m-img");
    img.classList.remove("is-missing");
    img.src = list[state.photo];
    img.alt = `${state.product.name} — ${t("modal.photo")} ${state.photo + 1}`;
    $$(".thumb", modal).forEach((b, n) => b.setAttribute("aria-current", String(n === state.photo)));
  }
  $("#m-img").addEventListener("error", (e) => e.target.classList.add("is-missing"));
  $("#m-img").addEventListener("load", (e) => e.target.classList.remove("is-missing"));

  $$(".gallery__nav", modal).forEach((b) => b.addEventListener("click", () => showPhoto(state.photo + +b.dataset.step)));
  modal.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    if (e.key === "ArrowRight") showPhoto(state.photo + 1);
    if (e.key === "ArrowLeft") showPhoto(state.photo - 1);
  });

  /* свайп */
  let x0 = null;
  const stage = $(".gallery__stage");
  stage.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) showPhoto(state.photo + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  function productLine(p) {
    return t("wa.product")
      .replace("{name}", p.name)
      .replace(" ({type})", p.type[state.lang] ? ` (${p.type[state.lang]})` : "")
      .replace("{price}", fmtPrice(p.price));
  }

  function updateWa() {
    const p = state.product;
    let msg = `${t("wa.hello")}\n${productLine(p)}`;
    if (state.size) msg += `\n${t("wa.size")}${state.size}`;
    $("#m-wa").href = waUrl(msg);
  }

  /* ---------- Бөлек өтінім терезесі ---------- */
  const rmodal = $("#request-modal");
  const rform = $("#r-form");

  function fillRequest() {
    const p = state.product;
    const L = state.lang;
    $("#r-thumb").src = photos(p)[0];
    $("#r-type").textContent = p.type[L] || "";
    $("#r-type").hidden = !p.type[L];
    $("#r-name").textContent = p.name;
    $("#r-price").textContent = fmtPrice(p.price);
    $("#mf-size").innerHTML = p.sizes
      .map(
        ({ s, ok }) =>
          `<label class="rsize${ok ? "" : " is-out"}"${ok ? "" : ` title="${t("size.out")}"`}><input type="radio" name="rsize" value="${esc(s)}" ${ok ? "" : "disabled"} aria-label="${esc(s)}${ok ? "" : " — " + t("size.out")}" ${state.size === s ? "checked" : ""}><span>${esc(s)}</span></label>`
      )
      .join("");
    $$("#mf-size input").forEach((r) =>
      r.addEventListener("change", () => {
        state.size = r.value || null;
        setErr($("#mf-size"), false);
        $$("#m-sizes input").forEach((x) => (x.checked = x.value === state.size));
        updateWa();
      })
    );
  }

  function openRequest() {
    rform.reset();
    ["mf-name", "mf-phone", "mf-size"].forEach((id) => setErr($("#" + id), false));
    rform.hidden = false;
    $("#r-done").hidden = true;
    fillRequest();
    rmodal.showModal();
    $("#mf-name").focus();
  }

  $("#m-req").addEventListener("click", openRequest);
  $$("[data-rclose]", rmodal).forEach((b) => b.addEventListener("click", () => rmodal.close()));
  rmodal.addEventListener("click", (e) => {
    if (e.target === rmodal) rmodal.close();
  });
  rmodal.addEventListener("close", () => {
    if (modal.open) $("#m-req").focus();
  });

  rform.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#mf-name");
    const phone = $("#mf-phone");
    const badName = name.value.trim().length < 2;
    const badPhone = phone.value.replace(/\D/g, "").length < 10;
    const badSize = !state.size && !soldOut(state.product);
    setErr(name, badName);
    setErr(phone, badPhone);
    setErr($("#mf-size"), badSize);
    if (badName) return name.focus();
    if (badPhone) return phone.focus();
    if (badSize) return $("#mf-size input:not(:disabled)").focus();

    const p = state.product;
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

  /* ---------- Form ---------- */
  const form = $("#request-form");

  function fillInterest() {
    const sel = $("#f-interest");
    const cur = sel.value;
    const groups = ["classic", "sport", "casual"]
      .map(
        (c) =>
          `<optgroup label="${t("tab." + c)}">${PRODUCTS.filter((p) => p.cat === c)
            .map((p) => `<option value="${esc(p.id)}">${esc(p.name)}${p.type[state.lang] ? " — " + esc(p.type[state.lang]) : ""}</option>`)
            .join("")}</optgroup>`
      )
      .join("");
    sel.innerHTML = `<option value="">${t("form.interest.any")}</option>${groups}`;
    sel.value = cur;
  }

  const setErr = (input, show) => {
    const err = $("#" + input.id + "-err");
    err.hidden = !show;
    input.setAttribute("aria-invalid", String(show));
    if (show) input.setAttribute("aria-describedby", err.id);
    else input.removeAttribute("aria-describedby");
  };

  /* ---------- Телефон: автоматты түрде "+7 7" деп басталады ---------- */
  const PHONE_PREFIX = "+7 7";
  function formatPhone(value) {
    let d = value.replace(/\D/g, "");
    if (d[0] === "7" || d[0] === "8") d = d.slice(1); // ел коды
    if (d[0] !== "7") d = "7" + d;
    d = d.slice(0, 10);
    const parts = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean);
    return "+7 " + parts.join(" ");
  }
  ["f-phone", "mf-phone"].forEach((id) => {
    const el = $("#" + id);
    el.addEventListener("focus", () => {
      if (!el.value) el.value = PHONE_PREFIX;
      requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
    });
    el.addEventListener("input", () => {
      el.value = formatPhone(el.value);
    });
    el.addEventListener("blur", () => {
      if (el.value === PHONE_PREFIX) el.value = "";
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#f-name");
    const phone = $("#f-phone");
    const badName = name.value.trim().length < 2;
    const badPhone = phone.value.replace(/\D/g, "").length < 10;
    setErr(name, badName);
    setErr(phone, badPhone);
    if (badName) return name.focus();
    if (badPhone) return phone.focus();

    const p = PRODUCTS.find((x) => x.id === $("#f-interest").value);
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

  /* ---------- Start ---------- */
  applyLang();
  document.documentElement.classList.add("is-ready");
  loadCatalog().then(() => {
    fillPhone();
    applyLang(); // каталог пен WhatsApp сілтемелерін жаңартады
  });
})();
