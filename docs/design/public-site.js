(() => {
  const screen = document.body.dataset.screen;
  const query = new URLSearchParams(location.search);
  const main = document.getElementById("main");
  const demoMedia = {
    "AF-1042": {floor: i18n.t("catalog.5Of12"), photo: "af-1042-living.jpg", alt: i18n.t("site.livingRoomWithABlueSofaAndWindows")},
    "AF-1031": {floor: i18n.t("catalog.3Of9"), photo: "af-1031.webp", alt: i18n.t("catalog.diningTableByLargeWindows")}
  };
  const numbers = new Intl.NumberFormat(i18n.localeTag);

  function renderInbox() {
    const tenant = query.get("tenant") || "WS-001";
    const publication = window.getAgencyPublication(tenant);
    const company = publication?.name || query.get("name") || tenant;
    const records = siteInquiries(tenant);
    const queue = document.getElementById("inbox-queue");
    const list = document.getElementById("inbox-list");
    const agent = document.getElementById("inbox-agent");
    const notice = document.getElementById("inbox-notice");
    const agents = tenant === "WS-001" ? Object.entries(crmPeople).filter(([, person]) => !person.client)
      .map(([id, person]) => [id, i18n.t(person.name)]) :
      [[document.body.dataset.crmUser, document.querySelector("#member-profile h3").textContent]];
    let selected;
    if (queue) {
      agent.add(new Option(i18n.t("inbox.unassigned"), ""));
      for (const [id, name] of agents) agent.add(new Option(name, id));
      agent.addEventListener("change", () => {
        try {
          records.save({...selected, agent: agent.value});
          refresh();
          notice.textContent = i18n.t("inbox.saved");
        } catch {
          agent.value = selected.agent || "";
          notice.textContent = i18n.t("catalog.saveFailed");
        }
      });
    }
    function destination(page, receipt) {
      const url = new URL(page, location.href);
      for (const key of ["tenant", "name", "admin", "configured", "site", "feed", "published"]) {
        if (query.has(key)) url.searchParams.set(key, query.get(key));
      }
      url.searchParams.set("inquiry", receipt);
      return i18n.link(url);
    }
    function refresh() {
      const entries = records.read();
      const requested = new URL(location.href).searchParams.get("inquiry");
      selected = entries.find(item => item.receipt === requested) || entries[0];
      main.querySelector("#inbox-empty").hidden = Boolean(selected);
      (queue || main.querySelector("#inbox-inquiry")).hidden = !selected;
      if (!selected) return;
      fill("#inbox-name", selected.buyer, main);
      fill("#inbox-subject", selected.subject, main);
      if (!queue) return;
      fill("#workspace-name", company, main);
      list.replaceChildren();
      for (const entry of entries) {
        const link = document.createElement("a");
        link.href = destination(location.pathname, entry.receipt);
        if (entry === selected) link.setAttribute("aria-current", "true");
        const name = document.createElement("strong");
        name.textContent = entry.buyer;
        const subject = document.createElement("span");
        subject.textContent = entry.subject;
        const info = document.createElement("small");
        const assigned = agents.find(([id]) => id === entry.agent);
        info.textContent = new Date(entry.date).toLocaleDateString(i18n.localeTag) + " · " + (assigned?.[1] || i18n.t("inbox.unassigned"));
        link.append(name, subject, info);
        link.addEventListener("click", event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (entry !== selected) history.pushState(null, "", link.href);
          refresh();
          document.getElementById("inbox-inquiry").focus();
        });
        list.append(link);
      }
      const fields = {
        email: selected.email, note: selected.note, domain: selected.domain + ".aurora.test",
        date: new Date(selected.date).toLocaleString(i18n.localeTag)
      };
      for (const [field, value] of Object.entries(fields)) fill("#inbox-" + field, value, main);
      main.querySelector("#inbox-note-row").hidden = !selected.note;
      agent.value = selected.agent || "";
      notice.textContent = "";
      const viewing = document.getElementById("inbox-viewing");
      viewing.hidden = !selected.lot;
      viewing.href = destination("../05-calendar/05.02-viewing-book.html", selected.receipt);
      document.getElementById("inbox-deal").href = destination("../03-deals/03.02-deal-create.html", selected.receipt);
      if (tenant === "WS-001" && Object.hasOwn(crmProperties, selected.lot)) {
        const link = document.createElement("a");
        link.href = destination("../02-objects/02-objects.html", selected.receipt) + "#" + selected.lot;
        link.textContent = selected.subject;
        document.getElementById("inbox-subject").replaceChildren(link);
      }
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("popstate", refresh);
    window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
  }

  if (screen === "crm/01" || screen === "crm/04.05") {
    renderInbox();
    return;
  }

  const site = window.readPublishedAgencySite(query);
  const detailsById = new Map();
  for (const item of site?.listings || []) {
    if (!site.lots.includes(item.id)) continue;
    const media = site.tenant === "WS-001" && Object.hasOwn(demoMedia, item.id) ? demoMedia[item.id] : {};
    const rooms = Number(item.rooms) > 0 ? String(item.rooms) : "";
    const type = ({"1": i18n.t("site.oneRoomApartment"), "2": i18n.t("site.twoRoomApartment"), "3": i18n.t("site.threeRoomApartment")})[rooms] || (rooms ? rooms + i18n.t("site.roomApartment") : "");
    detailsById.set(item.id, {
      ...media, floor: item.floor ?? media.floor, name: item.name, address: item.address, type, rooms,
      size: Number(item.area) > 0 ? numbers.format(item.area) + (" " + i18n.t("catalog.m")) : "",
      price: Number(item.price) > 0 ? i18n.money(item.price) : i18n.t("site.priceOnRequest")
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

  function publicUrl(target, extras = {}) {
    const address = new URL(target, location.href);
    const context = new URLSearchParams();
    const domain = site?.domain || query.get("domain");
    context.set("domain", domain || "");
    for (const [key, value] of Object.entries(extras)) {
      if (value) context.set(key, value);
    }
    if (query.get("rooms") && !Object.hasOwn(extras, "rooms")) context.set("rooms", query.get("rooms"));
    address.search = context.toString();
    return i18n.link(address);
  }

  function applyNavigation() {
    for (const link of document.querySelectorAll("a[href]")) {
      const address = new URL(link.href);
      const target = screenByPath.get(address.pathname);
      if (address.origin !== designRoot.origin || target?.area !== "site" || link.getAttribute("href").startsWith("#")) continue;
      const extras = {};
      for (const key of ["lot", "selection", "about", "receipt"]) extras[key] = address.searchParams.get(key);
      if (link.hasAttribute("data-current-lot")) extras.lot = lotId;
      extras.rooms = query.get("rooms");
      if (link.matches(".photo-back")) {
        extras.returnLot = lotId;
        address.hash = "";
      }
      link.href = publicUrl(address, extras);
    }
  }

  function unavailable(title, message, showHome) {
    const panel = document.createElement("section");
    panel.className = "screen-panel";
    const heading = document.createElement(["site/01", "site/01.01"].includes(screen) ? "h1" : "h2");
    const detail = document.createElement("p");
    heading.textContent = title;
    detail.textContent = message;
    panel.append(heading, detail);
    if (showHome) {
      const back = document.createElement("a");
      back.className = "button";
      back.href = publicUrl("../../site/01-agency-site/01-agency-site.html");
      back.textContent = i18n.t("site.agencyWebsite");
      panel.append(back);
    }
    if (screen === "site/01.01") main.querySelector(".property-stage").replaceWith(panel);
    else main.querySelector(".mast").after(panel);
  }

  function lotFields(details, id, root) {
    for (const [field, value] of Object.entries({...details, id})) fill("[data-lot-" + field + "]", value, root);
    const slot = root.querySelector("#lot-photo-slot, [data-photo]");
    if (slot && !details.photo) {
      const placeholder = document.createElement("p");
      placeholder.className = "missing-photo";
      placeholder.textContent = i18n.t("site.noPhotosYet");
      slot.replaceWith(placeholder);
    }
    else if (slot) {
      const image = new Image(1750, 1168);
      if (details.photo === "af-1042-living.jpg") {
        image.sizes = screen === "site/01.01" ? "(max-width: 720px) 100vw, (max-width: 1440px) 95vw, 1344px" : "(max-width: 720px) 100vw, 50vw";
        image.srcset = "../../assets/af-1042-living-780.webp 780w, ../../assets/af-1042-living.jpg 1750w";
      }
      image.alt = details.alt;
      image.src = "../../assets/" + details.photo;
      if (slot.id === "lot-photo-slot") image.id = "lot-photo";
      slot.replaceWith(image);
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
    card.querySelector("a").href = "../../site/01-agency-site/01.01-property.html?lot=" + encodeURIComponent(id);
    card.querySelector("a").setAttribute("aria-label", i18n.t("site.viewNamed", {name: details.name}));
    return card;
  }

  function renderHome() {
    contentVisible();
    const landing = site.template === "landing";
    fill("#site-title", site.siteTitle);
    fill("#site-description", site.description);
    document.title = site.siteTitle + " · " + site.name;
    document.getElementById("site-description").hidden = !landing && site.description === i18n.t("site.agencyListingsWithPricesAndDetailsChooseAn");
    document.getElementById("catalogue-heading").classList.toggle("visually-hidden", !landing);
    fill("#catalogue-heading", landing ? i18n.t("site.agencyListings") : i18n.t("site.apartmentCatalog"));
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
    const positionKey = id => ["aurora.site.position", site.domain, rooms.value, id].join(":");
    function filterRooms() {
      let count = 0;
      for (const card of cards.children) {
        card.hidden = Boolean(rooms.value) && card.dataset.rooms !== rooms.value;
        if (!card.hidden) count++;
        card.querySelector("a").href = publicUrl("01.01-property.html", {lot: card.dataset.lot, rooms: rooms.value});
      }
      document.getElementById("filter-empty").hidden = count > 0 || !rooms.value;
      const address = new URL(location.href);
      if (rooms.value) address.searchParams.set("rooms", rooms.value);
      else address.searchParams.delete("rooms");
      address.searchParams.delete("returnLot");
      history.replaceState(history.state, "", address);
    }
    rooms.value = !landing && roomCounts.includes(query.get("rooms")) ? query.get("rooms") : "";
    filterRooms();
    rooms.addEventListener("change", filterRooms);
    cards.addEventListener("click", event => {
      const card = event.target.closest("article");
      if (card) {
        try { sessionStorage.setItem(positionKey(card.dataset.lot), String(scrollY)); } catch {}
      }
    });
    const returning = [...cards.children].find(card => !card.hidden && card.dataset.lot === query.get("returnLot"));
    if (returning) {
      let top;
      try { top = sessionStorage.getItem(positionKey(returning.dataset.lot)); } catch {}
      document.fonts.ready.then(() => requestAnimationFrame(() => {
        if (top != null) scrollTo(0, Number(top));
        if (returning.getBoundingClientRect().bottom < 0 || returning.getBoundingClientRect().top >= innerHeight) returning.scrollIntoView({block: "center"});
        returning.querySelector("a").focus({preventScroll: true});
      }));
    }
  }

  function renderInquiry() {
    contentVisible();
    const subject = general ? i18n.t("site.realEstateConsultation") : lot.name;
    fill("#inquiry-subject", subject);
    fill("#inquiry-address", general ? i18n.t("site.contactTheAgency") : lot.address);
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
        lot: general ? null : lotId, address: general ? null : lot.address,
        price: general ? null : site.listings.find(record => record.id === lotId)?.price,
        subject, buyer, email: document.getElementById("buyer-email").value.trim(),
        note: document.getElementById("buyer-note").value.trim()
      };
      try {
        siteInquiries(site.tenant).save(entry);
      } catch {
        const error = document.getElementById("inquiry-error");
        error.textContent = i18n.t("site.theBrowserCouldNotSaveYourInquiryEnable");
        error.hidden = false;
        return;
      }
      location.assign(publicUrl("../../site/01-agency-site/01.03-received.html", {receipt, lot: general ? "" : lotId, about: general ? "agency" : ""}));
    });
  }

  function renderReceived() {
    contentVisible();
    fill("#inquiry-subject", general ? i18n.t("site.realEstateConsultation") : lot.name);
    document.getElementById("return-lot").hidden = general;
    const submitted = siteInquiries(site.tenant).find(query.get("receipt"));
    if (general) fill("#received-heading", i18n.t("site.consultationRequestReceived"));
    if (submitted) {
      fill("#inquiry-status", i18n.t("site.receivedByTheAgency"));
      fill("#confirmation-text", i18n.t("site.anAgentWillReplyToTheEmailAddress"));
    }
  }

  function renderSelection() {
    contentVisible();
    const requested = query.getAll("lot");
    const name = query.get("selection")?.trim().slice(0, 120) || (site.tenant === "WS-001" ? i18n.t("common.apartmentsNearThePark") : i18n.t("site.apartmentShortlist"));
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
          output.textContent = i18n.t("site.yourFeedbackWasSavedInThisTab");
        }
      } catch {}
      form.addEventListener("submit", event => {
        event.preventDefault();
        const feedback = {reaction: form.elements.reaction.value, comment: form.elements.comment.value.trim()};
        try {
          sessionStorage.setItem(key, JSON.stringify(feedback));
          output.textContent = i18n.t("site.yourFeedbackWasSavedInThisTab");
        } catch {
          output.textContent = i18n.t("site.feedbackIsAvailableUntilThePageIsRefreshed");
        }
      });
    }
  }

  if (!site) {
    fill("[data-site-brand]", i18n.t("screen.s17.title"));
    unavailable(i18n.t("site.websiteUnavailable"), i18n.t("site.noAgencyWebsiteHasBeenPublishedAtThis"), false);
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

  if (screen === "site/01") renderHome();
  else if (screen === "site/01.04") renderSelection();
  else if (!lot && (screen === "site/01.01" || !general)) {
    unavailable(i18n.t("site.listingUnavailable"), i18n.t("site.thisPropertyIsOutsideTheAgencySPublished"), true);
  } else if (screen === "site/01.01") {
    lotFields(lot, lotId, main);
    contentVisible();
    document.title = lot.name + " · " + lot.price + " · " + site.name;
    document.querySelector('meta[name="description"]').content = [lot.name, lot.address, lot.size, lot.price, site.name].filter(Boolean).join(" · ");
  } else if (screen === "site/01.02") renderInquiry();
  else if (screen === "site/01.03") renderReceived();
  applyNavigation();
})();
