const designRoot = new URL(".", document.currentScript.src);
const designStoragePath = new URL("pages/", designRoot).pathname;

const i18n = (() => {
  const dictionaries = {ru: globalThis.auroraRu, en: globalThis.auroraEn};
  const storageKey = "aurora-design:language:" + designRoot.pathname;
  const requested = new URL(location.href).searchParams.get("lang");
  let stored;
  try { stored = localStorage.getItem(storageKey); } catch {}
  const preferred = Object.hasOwn(dictionaries, requested) ? requested :
    Object.hasOwn(dictionaries, stored) ? stored : "ru";
  const language = dictionaries[preferred] ? preferred : preferred === "ru" ? "en" : "ru";
  if (preferred !== stored) {
    try { localStorage.setItem(storageKey, preferred); } catch {}
  }
  document.documentElement.lang = language;
  const manifest = document.querySelector('link[rel="manifest"]');
  if (manifest && language === "en") manifest.href = new URL("manifest.en.webmanifest", designRoot).href;
  const messages = dictionaries[language];
  const rubles = new Intl.NumberFormat(language === "en" ? "en-US" : "ru-RU", {maximumFractionDigits: 2});
  function money(value) {
    return t("common.rubleAmount", {amount: rubles.format(value)});
  }
  const hydrated = new WeakSet();
  const attributes = ["aria-label", "aria-description", "aria-valuetext", "title", "alt", "placeholder", "content", "value", "data-online-action"];
  const selector = ["[data-i18n]", ...attributes.map(name => "[data-i18n-" + name + "]"), "template"].join(",");

  function t(key, values = {}) {
    if (!Object.hasOwn(messages, key)) throw new Error("Missing translation: " + key);
    return messages[key].replace(/\{(\w+)\}/g, (token, name) => Object.hasOwn(values, name) ? values[name] : token);
  }

  function render(root) {
    for (const node of root.querySelectorAll(selector)) {
      if (hydrated.has(node)) continue;
      hydrated.add(node);
      if (node.tagName === "TEMPLATE") render(node.content);
      if (node.dataset.i18n) node.textContent = t(node.dataset.i18n);
      for (const name of attributes) {
        const key = node.getAttribute("data-i18n-" + name);
        if (key) node.setAttribute(name, t(key));
      }
    }
  }

  function choice(value, allowed) {
    for (const key of allowed) {
      if (key === value || Object.values(dictionaries).some(dict => dict?.[key] === value)) return t(key);
    }
    return value;
  }

  const fields = new Set();
  const editable = 'input:not([type=hidden], [type=password], [type=file], [autocomplete~="new-password"], [autocomplete~="current-password"], [data-no-draft]),textarea,select';
  function track(event) {
    if (event.target.matches(editable) && !event.target.matches(".language-switch")) fields.add(event.target);
  }
  document.addEventListener("input", track);
  document.addEventListener("change", track);

  function link(value) {
    const target = new URL(value, location.href);
    if ((Object.hasOwn(dictionaries, requested) || preferred !== "ru") && target.origin === designRoot.origin &&
        target.pathname.startsWith(designRoot.pathname) && !target.searchParams.has("lang")) {
      target.searchParams.set("lang", preferred);
    }
    return target.href;
  }

  document.addEventListener("click", event => {
    const anchor = event.target.closest?.("a[href]");
    if (!anchor || anchor.getAttribute("href").startsWith("#")) return;
    const target = new URL(anchor.href);
    if (target.pathname.endsWith(".html") && target.protocol === designRoot.protocol) anchor.href = link(anchor.href);
  }, true);
  document.addEventListener("submit", event => {
    const form = event.target;
    if (form.method.toLowerCase() !== "get" || !form.hasAttribute("action") || form.elements.namedItem("lang")) return;
    const target = new URL(link(form.action));
    if (target.origin !== designRoot.origin || !target.pathname.startsWith(designRoot.pathname) || !target.searchParams.has("lang")) return;
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "lang";
    input.value = preferred;
    form.append(input);
  }, true);

  function changeLanguage(next) {
    const all = [...document.querySelectorAll(editable)];
    const draft = [];
    for (const field of fields) {
      const index = all.indexOf(field);
      if (index < 0) continue;
      const value = field.type === "select-multiple" ? Array.from(field.selectedOptions, option => option.index) :
        field.tagName === "SELECT" ? field.selectedIndex :
        ["checkbox", "radio"].includes(field.type) ? field.checked : field.value;
      draft.push({index, id: field.id, name: field.name, type: field.type, value});
    }
    const address = new URL(location.href);
    address.searchParams.set("lang", next);
    history.replaceState({...history.state, auroraLocale: {draft, x: scrollX, y: scrollY}}, "", address);
    location.reload();
  }

  function mount(parent) {
    const field = document.createElement("select");
    field.className = "language-switch";
    field.setAttribute("aria-label", t("language.label"));
    field.title = t("language.label");
    for (const code of Object.keys(dictionaries)) {
      const option = new Option(t("language." + code), code);
      option.setAttribute("aria-label", t("language.name." + code));
      field.add(option);
    }
    field.value = language;
    field.addEventListener("change", () => changeLanguage(field.value));
    if (parent.matches(".visitor-shell .audience-bar")) {
      const label = document.createElement("label");
      label.className = "site-language";
      label.append(t("language.label"), field);
      parent.append(label);
    } else parent.append(field);
  }

  document.addEventListener("DOMContentLoaded", () => {
    render(document);
    if (language !== preferred) {
      const notice = document.createElement("div");
      notice.className = "language-notice";
      notice.setAttribute("role", "status");
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "button";
      retry.textContent = t("guide.retryDownload");
      retry.addEventListener("click", () => changeLanguage(preferred));
      notice.append(t("language.unavailable"), retry);
      document.querySelector("main").prepend(notice);
    }
    const target = document.querySelector("#section-menu nav") || document.querySelector(".map-header, #guide-menu nav, .audience-bar");
    if (target) mount(target);
    const state = history.state?.auroraLocale;
    if (!state) return;
    const rest = {...history.state};
    delete rest.auroraLocale;
    history.replaceState(rest, "");
    const all = document.querySelectorAll(editable);
    const restored = [];
    for (const item of state.draft) {
      const field = item.id ? document.getElementById(item.id) : all[item.index];
      if (!field?.matches(editable) || field.name !== item.name || field.type !== item.type) continue;
      if (field.type === "select-multiple" && Array.isArray(item.value)) {
        for (const option of field.options) option.selected = item.value.includes(option.index);
      } else if (field.tagName === "SELECT") field.selectedIndex = item.value;
      else if (["checkbox", "radio"].includes(field.type)) field.checked = item.value;
      else field.value = item.value;
      restored.push(field);
    }
    for (const field of restored) {
      const change = field.tagName === "SELECT" || ["checkbox", "radio"].includes(field.type);
      field.dispatchEvent(new Event(change ? "change" : "input", {bubbles: true}));
    }
    requestAnimationFrame(() => scrollTo(state.x, state.y));
  });

  return {t, render, choice, money, link, mount, language, localeTag: language === "en" ? "en-US" : "ru-RU"};
})();
