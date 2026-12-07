(() => {
  const registryKey = "aurora.design.agency-publications.v1:" + new URL(".", location.href).pathname;
  const demoTenant = "WS-001";
  const demoName = "Северный парк";
  const suffix = ".aurora.test";
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const allowedDomain = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  const fields = ["siteTitle", "description", "template", "contact", "domain", "logo"];
  const sample = [
    {id: "AF-1042", name: "ЖК «Северный парк»", address: "Парковая ул., 7, корпус 2", rooms: 2, area: 64.8, price: 18400000},
    {id: "AF-1031", name: "Квартал «Маяк»", address: "Маячная ул., 18", rooms: 1, area: 38.4, price: 12600000}
  ];
  const text = (value, max) => String(value ?? "").trim().slice(0, max);
  const validTenant = value => /^WS-[a-z0-9-]{1,64}$/i.test(value);
  const format = new Intl.NumberFormat("ru-RU");

  function getInventory(tenant) {
    const byId = new Map();
    if (tenant === demoTenant) sample.forEach(lot => byId.set(lot.id, lot));
    const prefix = "LOT-" + tenant + "/";
    const own = window.workspaceLots?.list(tenant) || [];
    for (const lot of own) {
      if (!lot || typeof lot.id !== "string" || !lot.id.startsWith(prefix) || !uuid.test(lot.id.slice(prefix.length))) continue;
      const record = {id: lot.id, name: text(lot.name, 160), address: text(lot.address, 240),
        rooms: Number(lot.rooms), area: Number(lot.area), price: Number(lot.price)};
      if (!record.name || !record.address || ![record.rooms, record.area, record.price].every(n => Number.isFinite(n) && n >= 0)) continue;
      byId.set(record.id, record);
    }
    return Array.from(byId.values());
  }

  function jsonArray(value) {
    try {
      const data = JSON.parse(value);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function defaults(tenant, name) {
    const demo = tenant === demoTenant;
    return {
      tenant, name, siteTitle: demo ? "Квартиры в продаже" : text("Недвижимость от агентства «" + name + "»", 72),
      description: demo ? "Объявления агентства с ценами и характеристиками. Выберите квартиру, чтобы договориться о просмотре." : "Поможем подобрать объект и договориться о просмотре.",
      template: demo ? "catalog" : "landing", logo: "initials", contact: demo ? "office@severny-park.example.test" : "",
      domain: demo ? "severny-park" : "", lots: demo ? sample.map(lot => lot.id) : [], listings: demo ? [...sample] : []
    };
  }

  function cleanDraft(base, params) {
    const site = {...base};
    const limits = {siteTitle: 72, description: 220, contact: 120, domain: 63, logo: 12, template: 12};
    for (const key of fields) {
      if (params.has(key)) site[key] = text(params.get(key), limits[key]);
    }
    if (!["catalog", "landing"].includes(site.template)) site.template = "catalog";
    if (!["initials", "arch", "roof"].includes(site.logo)) site.logo = "initials";
    const ids = params.has("lots") ? params.get("lots").split(",") : site.lots;
    const inventory = getInventory(site.tenant);
    site.listings = inventory.filter(lot => ids.includes(lot.id));
    site.lots = site.listings.map(lot => lot.id);
    return site;
  }

  function snapshots() {
    try { return jsonArray(localStorage.getItem(registryKey)).filter(site => site && validTenant(site.tenant)); }
    catch { return []; }
  }

  function getAgencyPublication(tenant) {
    const saved = snapshots().find(site => site.tenant === tenant);
    if (saved) return saved;
    return tenant === demoTenant ? {...defaults(demoTenant, demoName), published: true} : null;
  }

  function findByDomain(domain) {
    if (!allowedDomain.test(domain)) return null;
    const stored = snapshots().find(site => site.domain === domain);
    if (stored) return stored;
    const baseline = getAgencyPublication(demoTenant);
    return domain === baseline.domain ? baseline : null;
  }

  function issueFor(site) {
    if (!validTenant(site.tenant)) return "Рабочее пространство не определено. Откройте сайт из кабинета компании.";
    if (!allowedDomain.test(site.domain)) return "Укажите поддомен длиной до 63 символов. Первый и последний символы должны быть буквой или цифрой.";
    const existing = findByDomain(site.domain);
    if (existing && existing.tenant !== site.tenant) return "Этот адрес уже принадлежит другому агентству. Выберите другой поддомен.";
    if (!site.name || !site.siteTitle || !site.description) return "Заполните название и описание сайта.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.contact)) return "Укажите публичную электронную почту агентства.";
    if (site.template === "catalog" && !site.lots.length) return "Для каталога выберите хотя бы один объект. Чтобы опубликовать сайт без объектов, выберите лендинг.";
    return "";
  }

  function readPublishedAgencySite(params = new URLSearchParams(location.search)) {
    const domain = params.get("domain");
    if (params.has("domain")) return findByDomain(domain);
    if (["tenant", "name", "published", "site", "configured"].some(key => params.has(key))) return null;
    return getAgencyPublication(demoTenant);
  }

  function agencySiteLogo(site) {
    if (site.logo === "arch") return "⌒";
    if (site.logo === "roof") return "⌂";
    return site.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toLocaleUpperCase("ru");
  }

  window.getAgencyPublication = getAgencyPublication;
  window.readPublishedAgencySite = readPublishedAgencySite;
  window.agencySiteLogo = agencySiteLogo;

  const page = document.body?.dataset.screen;
  if (!["12.5", "12.6", "12.7"].includes(page)) return;

  const params = new URLSearchParams(location.search);
  const demoEntry = !["tenant", "name", "configured", "site"].some(key => params.has(key));
  const tenant = demoEntry ? demoTenant : text(params.get("tenant"), 70);
  const previous = getAgencyPublication(tenant);
  const workspace = () => window.AuroraWorkspaces?.all().find(company => company.tenant === tenant);
  const registered = workspace();
  const name = registered?.name || text(params.get("name"), 100) || previous?.name || "Агентство";
  function moduleEnabled() {
    const company = workspace();
    if (!validTenant(tenant) || (company && !company.site)) return false;
    if (params.has("configured")) return params.get("configured") === "1" && params.get("site") === "on";
    return demoEntry || Boolean(company?.site);
  }
  const company = document.querySelector("[data-company]");
  company.textContent = name + (tenant ? " · " + tenant : "");
  if (!moduleEnabled()) {
    document.querySelector("#unavailable").hidden = false;
    return;
  }

  const site = cleanDraft({...defaults(tenant, name), ...previous, name}, params);
  delete site.published;
  const context = new URLSearchParams({tenant, name, configured: "1", site: "on"});
  const admin = registered?.admin || text(params.get("admin"), 100);
  if (admin) context.set("admin", admin);
  if (registered ? registered.feed : params.get("feed") === "on") context.set("feed", "on");

  function destination(file, draft, published = false) {
    const target = new URL(file, location.href);
    const query = new URLSearchParams(context);
    if (draft) {
      for (const key of fields) query.set(key, draft[key]);
      query.set("lots", draft.lots.join(","));
    }
    if (published) query.set("published", "1");
    target.search = query;
    return target.href;
  }

  function showSite(site) {
    const values = {agency: site.name, title: site.siteTitle, description: site.description, contact: site.contact,
      logo: agencySiteLogo(site), address: site.domain + suffix, template: site.template === "catalog" ? "Каталог недвижимости" : "Лендинг агентства"};
    for (const [key, value] of Object.entries(values)) {
      for (const node of document.querySelectorAll("[data-" + key + "]")) node.textContent = value;
    }
  }

  function configureEditor() {
    const form = document.querySelector("#editor");
    form.hidden = false;
    const state = document.querySelector("#site-state");
    state.textContent = previous ? "Есть опубликованная версия" : "Черновик";
    state.dataset.status = previous ? "published" : "draft";
    for (const key of fields) form.elements.namedItem(key).value = site[key];
    const inventory = getInventory(tenant);
    const options = document.querySelector("#lot-options");
    for (const lot of inventory) {
      const label = document.createElement("label");
      label.className = "record";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.name = "lot";
      check.value = lot.id;
      check.checked = site.lots.includes(lot.id);
      const address = document.createElement("span");
      address.className = "section-note";
      address.textContent = lot.address + " · " + format.format(lot.price) + " ₽";
      label.append(check, " " + lot.name, document.createElement("br"), address);
      options.append(label);
    }
    document.querySelector("#empty-inventory").hidden = inventory.length > 0;
    const updateAddress = () => {
      document.querySelector("#address-preview").textContent = (form.elements.domain.value || "поддомен") + suffix;
      form.elements.domain.setCustomValidity("");
    };
    form.elements.domain.addEventListener("input", updateAddress);
    updateAddress();
    form.addEventListener("submit", event => {
      event.preventDefault();
      const entered = new URLSearchParams(new FormData(form));
      entered.set("lots", entered.getAll("lot").join(","));
      const draft = cleanDraft(site, entered);
      const owner = findByDomain(draft.domain);
      if (owner && owner.tenant !== tenant) {
        form.elements.domain.setCustomValidity("Этот поддомен уже занят другим агентством.");
        form.elements.domain.reportValidity();
        return;
      }
      location.assign(destination("12.6-site-preview.html", draft));
    });
  }

  function configurePreview() {
    document.querySelector("#draft").hidden = false;
    document.querySelector("#edit").href = destination("12.5-site-settings.html", site);
    showSite(site);
    document.querySelector("#catalog-section").hidden = !site.listings.length;
    if (site.template === "landing") {
      document.querySelector("#landing-intro").hidden = false;
      document.querySelector("#lots-heading").textContent = "Предложения агентства";
    }
    for (const lot of site.listings) {
      const article = document.createElement("article");
      article.className = "record";
      if (sample.some(item => item.id === lot.id)) {
        const image = document.createElement("img");
        image.src = "../assets/property/" + (lot.id === "AF-1042" ? "newbuild.svg" : "living.svg");
        image.alt = "";
        image.style.cssText = "display:block;width:100%;height:auto;max-height:205px;object-fit:cover;border-radius:var(--control-radius)";
        article.append(image);
      }
      const title = document.createElement("h3");
      title.textContent = lot.name;
      const address = document.createElement("p");
      address.textContent = lot.address + " · " + format.format(lot.area) + " м²";
      const price = document.createElement("strong");
      price.className = "amount number";
      price.textContent = format.format(lot.price) + " ₽";
      article.append(title, address, price);
      document.querySelector("#selected-lots").append(article);
    }
    const button = document.querySelector("#publish");
    const issue = document.querySelector("#issue");
    const validate = () => {
      const inventory = getInventory(tenant);
      let message = issueFor(site);
      if (site.lots.some(id => !inventory.some(lot => lot.id === id))) message = "Список объектов изменился. Проверьте состав сайта в настройках.";
      if (!moduleEnabled()) message = "Оператор отключил модуль «Сайт». Публикация недоступна.";
      issue.textContent = message;
      issue.hidden = !message;
      button.disabled = Boolean(message);
      return !message;
    };
    validate();
    button.addEventListener("click", () => {
      if (!validate()) return;
      const updated = snapshots().filter(entry => entry.tenant !== tenant);
      updated.push({...site, published: true});
      try {
        localStorage.setItem(registryKey, JSON.stringify(updated));
      } catch {
        issue.textContent = "Браузер не сохранил публикацию. Проверьте доступ к локальному хранилищу и повторите попытку.";
        issue.hidden = false;
        return;
      }
      location.assign(destination("12.7-site-published.html", site, true));
    });
  }

  function configureResult() {
    const result = demoEntry && !params.size ? previous : params.get("published") === "1" && readPublishedAgencySite(params);
    if (!result || result.tenant !== tenant) {
      document.querySelector("#unpublished").hidden = false;
      document.querySelector("#review").href = destination("12.6-site-preview.html", site);
      return;
    }
    document.querySelector("#published").hidden = false;
    showSite(result);
    document.querySelector("#lot-count").textContent = result.lots.length;
    const publicPage = new URL("17-agency-site.html", location.href);
    publicPage.searchParams.set("domain", result.domain);
    document.querySelector("#visit").href = publicPage.href;
    document.querySelector("#edit").href = destination("12.5-site-settings.html", result);
    document.querySelector("#inquiries").href = destination("4.5-site-inquiry.html");
  }

  if (page === "12.5") configureEditor();
  if (page === "12.6") configurePreview();
  if (page === "12.7") configureResult();
})();
