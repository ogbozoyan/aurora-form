(() => {
  const screen = document.body.dataset.screen;
  const query = new URLSearchParams(location.search);
  const main = document.getElementById("main");
  const demoMedia = {
    "AF-1042": {floor: "5 из 12", photo: "newbuild.svg", alt: "Иллюстрация жилого корпуса"},
    "AF-1031": {floor: "3 из 9", photo: "living.svg", alt: "Иллюстрация гостиной"}
  };
  const numbers = new Intl.NumberFormat("ru-RU");

  function inquiryKey(tenant) {
    return "aurora-design:site-inquiry:" + tenant;
  }

  function readInquiry(tenant) {
    try {
      const item = JSON.parse(localStorage.getItem(inquiryKey(tenant)));
      return item?.tenant === tenant ? item : null;
    } catch {
      return null;
    }
  }

  function renderInbox() {
    const tenant = query.get("tenant") || (query.size === 0 ? "WS-001" : "");
    const publication = tenant && window.getAgencyPublication(tenant);
    const company = publication?.name || query.get("name") || tenant;
    const inWorkspace = !query.has("name") || !publication || publication.name === query.get("name");
    document.getElementById("workspace-name").textContent = company;
    const refresh = () => {
      const item = tenant && inWorkspace && readInquiry(tenant);
      document.getElementById("inbox-empty").hidden = Boolean(item);
      document.getElementById("inbox-inquiry").hidden = !item;
      if (!item) return;
      const fields = {
        name: item.buyer, email: item.email, subject: item.subject, note: item.note,
        domain: item.domain + ".aurora.test", date: new Date(item.date).toLocaleString("ru-RU")
      };
      for (const [field, value] of Object.entries(fields)) {
        document.getElementById("inbox-" + field).textContent = value;
      }
      document.getElementById("inbox-note-row").hidden = !item.note;
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
  }

  if (screen === "4.5") {
    renderInbox();
    return;
  }

  const site = window.readPublishedAgencySite(query);
  const detailsById = new Map();
  for (const item of site?.listings || []) {
    if (!site.lots.includes(item.id)) continue;
    const media = site.tenant === "WS-001" && Object.hasOwn(demoMedia, item.id) ? demoMedia[item.id] : {};
    const rooms = Number(item.rooms) > 0 ? String(item.rooms) : "";
    const type = ({"1": "Однокомнатная квартира", "2": "Двухкомнатная квартира", "3": "Трёхкомнатная квартира"})[rooms] || (rooms ? rooms + "-комнатная квартира" : "");
    detailsById.set(item.id, {
      ...media, name: item.name, address: item.address, type, rooms,
      size: Number(item.area) > 0 ? numbers.format(item.area) + " м²" : "",
      price: Number(item.price) > 0 ? numbers.format(item.price) + " ₽" : "Цена по запросу"
    });
  }
  const publishedLots = Array.from(detailsById.keys());
  const lotId = query.has("lot") ? query.get("lot") : publishedLots[0];
  const lot = detailsById.get(lotId);
  const general = query.get("about") === "agency" || (!query.has("lot") && publishedLots.length === 0);

  function contentVisible() {
    for (const element of main.querySelectorAll("[data-site-content]")) element.hidden = false;
  }

  function fill(selector, value, root = document) {
    for (const element of root.querySelectorAll(selector)) element.textContent = value;
  }

  function publicUrl(filename, extras = {}) {
    const address = new URL(filename, location.href);
    const context = new URLSearchParams();
    const domain = site?.domain || query.get("domain");
    context.set("domain", domain || "");
    for (const [key, value] of Object.entries(extras)) {
      if (value) context.set(key, value);
    }
    address.search = context.toString();
    return address.href;
  }

  function applyNavigation() {
    for (const link of document.querySelectorAll("a[href]")) {
      const address = new URL(link.href);
      const filename = address.pathname.split("/").pop();
      if (!/^17[.-].*\.html$/.test(filename) || link.hash) continue;
      const extras = {};
      for (const key of ["lot", "selection", "about", "receipt"]) extras[key] = address.searchParams.get(key);
      if (link.hasAttribute("data-current-lot")) extras.lot = lotId;
      link.href = publicUrl(filename, extras);
    }
  }

  function unavailable(title, message, showHome) {
    const panel = document.createElement("section");
    panel.className = "screen-panel";
    const heading = document.createElement("h2");
    const detail = document.createElement("p");
    heading.textContent = title;
    detail.textContent = message;
    panel.append(heading, detail);
    if (showHome) {
      const back = document.createElement("a");
      back.className = "button";
      back.href = publicUrl("17-agency-site.html");
      back.textContent = "На сайт агентства";
      panel.append(back);
    }
    main.querySelector(".mast").after(panel);
  }

  function lotFields(details, id, root) {
    for (const [field, value] of Object.entries({...details, id})) fill("[data-lot-" + field + "]", value, root);
    const image = root.querySelector("img");
    if (image && !details.photo) image.remove();
    else if (image) {
      image.src = "../assets/property/" + details.photo;
      image.alt = details.alt;
    }
    for (const key of ["rooms", "floor", "size"]) {
      const row = root.querySelector("dd[data-lot-" + key + "]");
      if (row && !details[key]) row.parentElement.hidden = true;
    }
  }

  function makeCard(template, id) {
    const card = template.content.firstElementChild.cloneNode(true);
    const details = detailsById.get(id);
    lotFields(details, id, card);
    card.dataset.rooms = details.rooms;
    card.dataset.lot = id;
    fill("[data-lot-type]", [details.type, details.size].filter(Boolean).join(" · "), card);
    card.querySelector("a").href = "17.1-property.html?lot=" + encodeURIComponent(id);
    return card;
  }

  function renderHome() {
    contentVisible();
    const landing = site.template === "landing";
    fill("#site-title", site.siteTitle);
    fill("#site-description", site.description);
    fill("#catalogue-heading", landing ? "Предложения агентства" : "Каталог квартир");
    document.getElementById("landing-intro").hidden = !landing;
    document.getElementById("catalogue-contact").hidden = landing;
    document.getElementById("room-filter").hidden = landing || !publishedLots.length;
    document.getElementById("catalogue-empty").hidden = publishedLots.length > 0;
    const cards = document.getElementById("property-cards");
    const template = document.getElementById("property-card");
    const rooms = document.getElementById("rooms");
    const roomCounts = [...new Set([...detailsById.values()].map(item => item.rooms).filter(Boolean))];
    for (const count of roomCounts.sort((a, b) => Number(a) - Number(b))) rooms.add(new Option(count, count));
    for (const id of publishedLots) cards.append(makeCard(template, id));
    document.getElementById("rooms").addEventListener("change", event => {
      let count = 0;
      for (const card of cards.children) {
        card.hidden = Boolean(event.target.value) && card.dataset.rooms !== event.target.value;
        if (!card.hidden) count++;
      }
      document.getElementById("filter-empty").hidden = count > 0;
    });
  }

  function renderInquiry() {
    contentVisible();
    const subject = general ? "Консультация по недвижимости" : lot.name;
    fill("#inquiry-subject", subject);
    fill("#inquiry-address", general ? "Запрос в агентство" : lot.address);
    fill("[data-lot-price]", general ? "" : lot.price);
    document.getElementById("return-lot").hidden = general;
    const form = document.getElementById("inquiry-form");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const buyer = document.getElementById("buyer-name").value.trim();
      if (!buyer) {
        document.getElementById("buyer-name").focus();
        return;
      }
      const receipt = crypto.randomUUID();
      const entry = {
        receipt, tenant: site.tenant, domain: site.domain, date: new Date().toISOString(),
        subject, buyer, email: document.getElementById("buyer-email").value.trim(),
        note: document.getElementById("buyer-note").value.trim()
      };
      try {
        localStorage.setItem(inquiryKey(site.tenant), JSON.stringify(entry));
      } catch {
        const error = document.getElementById("inquiry-error");
        error.textContent = "Браузер не сохранил заявку. Разрешите локальное хранение данных и повторите отправку.";
        error.hidden = false;
        return;
      }
      location.assign(publicUrl("17.3-received.html", {receipt, lot: general ? "" : lotId, about: general ? "agency" : ""}));
    });
  }

  function renderReceived() {
    contentVisible();
    fill("#inquiry-subject", general ? "Консультация по недвижимости" : lot.name);
    document.getElementById("return-lot").hidden = general;
    const entry = readInquiry(site.tenant);
    const submitted = entry && entry.receipt === query.get("receipt");
    if (general) fill("#received-heading", "Запрос на консультацию принят");
    if (submitted) {
      fill("#inquiry-status", "Получено агентством");
      fill("#confirmation-text", "Сотрудник агентства ответит по электронной почте, указанной в заявке.");
    }
  }

  function renderSelection() {
    contentVisible();
    const requested = query.getAll("lot");
    const name = query.get("selection")?.trim().slice(0, 120) || (site.tenant === "WS-001" ? "Квартиры у парка" : "Подборка квартир");
    const selected = publishedLots.filter(id => !requested.length || requested.includes(id));
    fill("#selection-name", name);
    document.getElementById("empty-selection").hidden = selected.length > 0;
    const template = document.getElementById("selection-card");
    const cards = document.getElementById("selection-cards");
    for (const id of selected) {
      const card = makeCard(template, id);
      cards.append(card);
      const form = card.querySelector("form");
      const output = form.querySelector("output");
      const key = JSON.stringify(["aurora-public-selection", site.tenant, name, card.dataset.lot]);
      try {
        const saved = JSON.parse(sessionStorage.getItem(key));
        if (saved) {
          form.elements.reaction.value = saved.reaction;
          form.elements.comment.value = saved.comment;
          output.textContent = "Отклик сохранён в этой вкладке.";
        }
      } catch {}
      form.addEventListener("submit", event => {
        event.preventDefault();
        const feedback = {reaction: form.elements.reaction.value, comment: form.elements.comment.value.trim()};
        try {
          sessionStorage.setItem(key, JSON.stringify(feedback));
          output.textContent = "Отклик сохранён в этой вкладке.";
        } catch {
          output.textContent = "Отклик отмечен до обновления страницы.";
        }
      });
    }
  }

  if (!site) {
    fill("[data-site-brand]", "Сайт агентства");
    unavailable("Сайт недоступен", "По этому адресу нет опубликованного сайта агентства.", false);
    applyNavigation();
    return;
  }
  fill("[data-agency-name]", site.name);
  fill("[data-agency-contact]", site.contact);
  const wordmark = document.querySelector(".audience-bar .wordmark");
  if (wordmark) {
    const brand = wordmark.querySelector("[data-site-brand]");
    const mark = document.createElement("span");
    mark.textContent = window.agencySiteLogo(site);
    mark.setAttribute("aria-hidden", "true");
    brand.textContent = site.name;
    wordmark.prepend(mark);
  }

  if (screen === "17") renderHome();
  else if (screen === "17.4") renderSelection();
  else if (!lot && (screen === "17.1" || !general)) {
    unavailable("Объявление недоступно", "Объект отсутствует в опубликованном каталоге этого агентства.", true);
  } else if (screen === "17.1") {
    contentVisible();
    lotFields(lot, lotId, main);
  } else if (screen === "17.2") renderInquiry();
  else if (screen === "17.3") renderReceived();
  applyNavigation();
})();
