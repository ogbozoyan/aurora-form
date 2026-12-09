(() => {
  const host = document.querySelector("[data-calendar]");
  if (!host) return;

  const t = i18n.t;
  const dayMinutes = 24 * 60;
  const step = 15;
  const dayMillis = 86400000;
  const demoDate = "2026-12-08";
  const query = new URLSearchParams(location.search);
  const workspace = query.get("tenant") || "WS-001";
  const storageKey = ["aurora.design.calendar.v1", designStoragePath, workspace].join(":");
  const page = host.dataset.calendar;
  const booking = ["book", "conflict", "move"].includes(page);
  const manager = document.body.dataset.crmRole === "manager";
  const user = document.body.dataset.crmUser;
  const eventTypes = {
    meeting: {label: "calendar.meeting"},
    viewing: {label: "common.viewing", needsClient: true},
    online: {label: "calendar.onlineViewing", needsClient: true},
    call: {label: "calendar.clientCalls", needsClient: true}
  };
  const directory = workspace === "WS-001" ? crmPeople : {
    [user]: {name: {oleg: "nav.olegMironov", superadmin: "nav.superadmin"}[user] || "common.annaLebedeva", email: user + "@example.test"}
  };
  const roster = {clients: [], users: []};
  for (const [id, person] of Object.entries(directory)) roster[person.client ? "clients" : "users"].push(id);
  const requests = query.has("inquiry") || workspace !== "WS-001" ? siteInquiries(workspace).read() : [];
  const inquiry = requests.find(item => item.receipt === query.get("inquiry"));
  const lots = {};
  if (workspace === "WS-001") {
    for (const [id, keys] of Object.entries(crmProperties)) {
      const changes = propertyEdits(id).values;
      lots[id] = {name: changes.name || t(keys.name), address: changes.address || t(keys.address)};
    }
  }
  for (const request of requests) {
    if (request.lot && !Object.hasOwn(lots, request.lot)) lots[request.lot] = {name: request.subject, address: request.address};
  }
  const propertyName = id => lots[id]?.name || "";
  const propertyAddress = id => lots[id]?.address || "";
  const mapAddresses = ["calendar.lomonosova5", "calendar.lomonosova12", "calendar.parkovaya20", "calendar.tverskaya8"];
  const modes = {day: "timeGridDay", week: "timeGridWeek", month: "dayGridMonth"};
  const dateFormat = new Intl.DateTimeFormat(i18n.localeTag, {dateStyle: "full", timeZone: "UTC"});
  const weekdayFormat = new Intl.DateTimeFormat(i18n.localeTag, {weekday: "short", timeZone: "UTC"});
  const timeFormat = {hour: "2-digit", minute: "2-digit", hourCycle: "h23"};
  const shortTime = new Intl.DateTimeFormat(i18n.localeTag, timeFormat);
  const demoEvents = [
    {id: "team", day: "2026-12-07", start: 600, end: 645, kind: "meeting", label: "screen.s5.departmentMeeting", users: [{id: "anna"}, {id: "mikhail"}, {id: "kotova"}]},
    {id: "papers", day: "2026-12-07", start: 840, end: 900, kind: "meeting", label: "screen.s5.paperwork"},
    {id: "follow-up", day: demoDate, start: 600, end: 645, kind: "call", label: "calendar.followUp", clients: [{id: "elena"}, {id: "inna"}], users: [{id: "anna"}]},
    {id: "external", day: demoDate, start: 660, end: 705, kind: "meeting", external: true, label: "calendar.designer", mapAddress: "calendar.lomonosova5"},
    {id: "reserved", day: demoDate, start: 780, end: 825, kind: "viewing", lot: "AF-1042", organizer: "marina", users: [{id: "marina"}], clients: [{id: "ivan"}]},
    {id: "park", day: demoDate, start: 900, end: 945, kind: "viewing", lot: "AF-1042", clients: [{id: "elena"}], users: [{id: "anna"}, {id: "mikhail"}]},
    {id: "shortlist", day: "2026-12-09", start: 630, end: 675, kind: "meeting", label: "screen.s5.prepareShortlist"},
    {id: "mayak", day: "2026-12-09", start: 960, end: 1005, kind: "online", lot: "AF-1031", videoUrl: "https://meet.example.test/mayak", clients: [{id: "inna"}], users: [{id: "anna"}]},
    {id: "owner", day: "2026-12-10", start: 720, end: 765, kind: "meeting", label: "screen.s5.ownerConsultation"},
    {id: "deposit", day: "2026-12-11", start: 930, end: 975, kind: "meeting", label: "screen.s5.depositMeeting"}
  ];

  function dateKey(date) { return date.toISOString().slice(0, 10); }
  function fromKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key || "")) return null;
    const date = new Date(key + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && dateKey(date) === key ? date : null;
  }
  function addDays(date, days) { return new Date(date.getTime() + days * dayMillis); }
  function startOfWeek(date) { return addDays(date, -((date.getUTCDay() + 6) % 7)); }
  function clock(minute) {
    const hour = String(Math.floor(minute / 60) % 24).padStart(2, "0");
    return hour + ":" + String(minute % 60).padStart(2, "0");
  }
  function minuteOf(time) {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute;
  }
  function personFrom(value, group) {
    const id = roster[group].find(id => {
      const key = directory[id].name;
      return value === id || i18n.choice(value, [key]) === t(key);
    });
    return id ? {id} : {name: value};
  }
  function normalizeEvent(record) {
    const event = {...record};
    if (event.kind === "busy" || event.kind === "reserved") {
      const original = demoEvents.find(item => item.id === record.id);
      Object.assign(event, original || {kind: "meeting", label: "calendar.busy", external: true});
    }
    const legacyClient = event.clientLabel || event.client;
    event.clients ??= legacyClient ? [personFrom(legacyClient, "clients")] : [];
    event.organizer ??= workspace === "WS-001" ? "anna" : user;
    event.users ??= [{id: event.organizer}];
    return event;
  }
  function readEvents() {
    try {
      const records = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(records)) return records.map(normalizeEvent);
    } catch {}
    return workspace === "WS-001" ? demoEvents.map(normalizeEvent) : [];
  }
  function eventURL(file, item) {
    const url = new URL(file, location.href);
    for (const key of ["tenant", "name", "admin", "configured", "site", "feed", "published", "demoRole"]) {
      if (query.has(key)) url.searchParams.set(key, query.get(key));
    }
    if (inquiry && file.startsWith("05.")) url.searchParams.set("inquiry", inquiry.receipt);
    if (item?.id) url.searchParams.set("event", item.id);
    if (item?.day) url.searchParams.set("date", item.day);
    return i18n.link(url);
  }
  function suggestedViewingDay() {
    if (fromKey(query.get("date"))) return query.get("date");
    if (!inquiry) return demoDate;
    const format = new Intl.DateTimeFormat("en", {timeZone: "Europe/Moscow", year: "numeric", month: "numeric", day: "numeric"});
    const parts = Object.fromEntries(format.formatToParts().map(({type, value}) => [type, Number(value)]));
    return dateKey(new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1)));
  }
  function viewingRecord() {
    if (page === "card" || page === "move") {
      const current = events.find(event => event.id === (query.get("event") || "park"));
      const available = current && ["viewing", "online"].includes(current.kind) && canRead(current);
      if (query.has("event") && (!available || (page === "move" && !canEdit(current)))) return null;
      if (available && (query.has("event") || (!query.has("slot") && !query.has("client")))) return current;
    }
    const slot = query.get("slot");
    const times = {book: 990, conflict: 780, move: 900, card: 900};
    const start = validTime(slot) ? minuteOf(slot) : times[page];
    const clients = query.getAll("client").filter(Boolean).map(value => personFrom(value, "clients"));
    const users = query.getAll("agent").map(value => personFrom(value, "users")).filter(person => person.id);
    if (inquiry) {
      clients.splice(0, clients.length, {name: inquiry.buyer, email: inquiry.email});
      if (!users.length && roster.users.includes(inquiry.agent)) users.push({id: inquiry.agent});
    }
    return {
      kind: "viewing", day: suggestedViewingDay(),
      start, end: Math.min(start + 45, dayMinutes), organizer: user,
      lot: inquiry ? inquiry.lot || "" : Object.hasOwn(lots, query.get("lot")) ? query.get("lot") : Object.keys(lots)[0],
      clients: clients.length || !roster.clients.length ? clients : [{id: "elena"}],
      users: users.length ? users : [{id: user}]
    };
  }
  function eventSubject(event) { return event.label ? t(event.label) : event.title || ""; }
  function eventPlace(event) {
    if (mapAddresses.includes(event.mapAddress)) return t(event.mapAddress);
    return event.place || propertyAddress(event.lot);
  }
  function eventTitle(event) {
    if (!canRead(event)) return event.lot ? t("calendar.objectReserved", {property: propertyName(event.lot)}) : t("calendar.busy");
    if (event.kind === "meeting") return eventSubject(event);
    return t(eventTypes[event.kind].label) + " · " + (propertyName(event.lot) || eventSubject(event) || eventPlace(event));
  }
  function interval(start, end) { return clock(start) + "–" + clock(end); }
  function eventTime(event) { return dateFormat.format(fromKey(event.day)) + " · " + interval(event.start, event.end) + " " + t("screen.s5_1.msk"); }
  function invitation(item) { return item.users.find(person => person.id === user && person.response); }
  function canRead(item) {
    return manager || (!item.external && (item.organizer === user || item.users.some(person => person.id === user)));
  }
  function canEdit(item) { return !item.external && (item.organizer === user || manager); }
  function activeUsers(event) {
    if (!event.users.length) return [event.organizer];
    return event.users.filter(person => person.response !== "declined").map(person => person.id);
  }
  function sharedResource(event, other) {
    if (event.lot && event.lot === other.lot) return true;
    const assigned = activeUsers(other);
    return activeUsers(event).some(id => assigned.includes(id));
  }
  function overlaps(event, other) {
    return event.id !== other.id && event.day === other.day &&
      other.start < event.end && event.start < other.end && sharedResource(event, other);
  }
  function overlapNotices() {
    const relevant = event => manager || event.organizer === user || activeUsers(event).includes(user);
    const notices = [];
    const sorted = [...events].sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start);
    for (const [index, first] of sorted.entries()) {
      for (let i = index + 1; i < sorted.length; i++) {
        const second = sorted[i];
        if (second.day !== first.day || second.start >= first.end) break;
        if (overlaps(first, second) && (relevant(first) || relevant(second))) notices.push([first, second]);
      }
    }
    return notices;
  }
  function showOverlapLink(link, item) {
    const count = overlapNotices().filter(pair => !item || pair.some(event => event.id === item.id)).length;
    link.hidden = count === 0;
    link.textContent = count ? t("calendar.overlapCount", {count}) : "";
    link.href = eventURL("../01-overview/01.02-notifications.html");
  }
  function responsible(event) {
    return activeUsers(event)[0] || event.organizer;
  }
  function appendEventSummary(row, item, time, member = responsible(item)) {
    const text = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = eventTitle(item);
    const info = document.createElement("small");
    info.textContent = personName({id: member}) + " · " + time;
    text.append(name, info);
    row.append(personAvatar(member), text);
  }
  function renderNotices() {
    const list = host.querySelector(".calendar-notices");
    const notices = overlapNotices();
    const date = new Intl.DateTimeFormat(i18n.localeTag, {dateStyle: "medium", timeZone: "UTC"});
    host.hidden = !notices.length;
    list.replaceChildren();
    for (const [first, second] of notices) {
      const article = document.createElement("article");
      const title = document.createElement("h3");
      const time = interval(second.start, Math.min(first.end, second.end));
      title.textContent = date.format(fromKey(first.day)) + " · " + time + " " + t("screen.s5_1.msk");
      article.append(title);
      for (const item of [first, second]) {
        const visible = canRead(item);
        const row = document.createElement(visible ? "a" : "span");
        if (visible) {
          row.href = eventURL("../05-calendar/05.07-calendar-day.html", item);
          appendEventSummary(row, item, interval(item.start, item.end));
        } else row.textContent = t("calendar.privateEvent");
        article.append(row);
      }
      list.append(article);
    }
  }
  function personName(person) {
    return Object.hasOwn(directory, person.id) ? t(directory[person.id].name) : person.name || person.id;
  }
  function personInfo(person, organizer) {
    const info = document.createElement("span");
    info.className = "calendar-person";
    const name = document.createElement("strong");
    name.textContent = personName(person);
    const email = document.createElement("small");
    email.textContent = directory[person.id]?.email || person.email || t("calendar.noEmail");
    info.append(name, email);
    const status = person.id && person.id === organizer ? "organizer" : person.response;
    if (status) {
      const response = document.createElement("small");
      response.className = "calendar-response";
      response.dataset.response = status;
      response.textContent = t("calendar." + status);
      info.append(response);
    }
    return info;
  }
  function showDetails(container, item) {
    container.innerHTML = `
      <div class="calendar-description">
        <h3></h3>
        <p class="section-note" data-time></p>
        <p data-place></p>
        <a class="calendar-overlaps" hidden></a>
        <a data-video target="_blank" rel="noopener noreferrer" data-i18n="calendar.join" hidden></a>
      </div>
      <div class="calendar-detail-people"></div>
      <div class="button-row"></div>
      <p role="alert" hidden></p>`;
    i18n.render(container);
    showOverlapLink(container.querySelector(".calendar-overlaps"), item);
    container.querySelector("h3").textContent = eventTitle(item);
    container.querySelector("[data-time]").textContent = eventTime(item) + " · " + t("calendar.minutes", {count: item.end - item.start});
    const place = container.querySelector("[data-place]");
    const address = eventPlace(item);
    if (workspace === "WS-001" && Object.hasOwn(crmProperties, item.lot)) {
      const link = document.createElement("a");
      link.href = eventURL("../02-objects/02-objects.html#" + item.lot);
      link.textContent = propertyName(item.lot);
      if (item.kind === "meeting") place.append(link, " · ");
      else {
        link.textContent = t("screen.s2_1.title");
        place.after(link);
      }
    }
    const originalViewing = address === t("common.7ParkovayaStBuilding2") && item.id === "park" && item.lot === "AF-1042" && item.kind === "viewing" && !item.place && !item.mapAddress;
    place.append(originalViewing ? t("screen.s5_1.7ParkovayaStBuilding2MeetOutsideThe") : address);
    place.hidden = !place.textContent;
    if (/^https?:\/\//i.test(item.videoUrl)) {
      const link = container.querySelector("[data-video]");
      link.href = item.videoUrl;
      link.hidden = false;
    }
    const groups = container.querySelector(".calendar-detail-people");
    const users = [...item.users];
    if (!users.some(person => person.id === item.organizer)) users.unshift({id: item.organizer});
    for (const [label, people] of [["calendar.clients", item.clients], ["crm.assignedStaff", users]]) {
      if (!people.length) continue;
      const section = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = t(label);
      section.append(heading);
      for (const person of people) {
        const row = document.createElement("div");
        row.className = "calendar-attendee";
        row.append(personAvatar(person.id), personInfo(person, item.organizer));
        if (person.id === "elena") {
          const link = document.createElement("a");
          link.href = eventURL("../04-clients/04.01-client-card.html");
          const name = row.querySelector("strong");
          link.textContent = name.textContent;
          name.replaceChildren(link);
        }
        section.append(row);
      }
      groups.append(section);
    }
    if (originalViewing && item.clients.some(client => client.id === "elena")) {
      const reminder = document.createElement("dl");
      reminder.className = "facts";
      reminder.innerHTML = `
        <div><dt data-i18n="screen.s5_1.reminder"></dt><dd data-i18n="screen.s5_1.1HourBeforeTheStart"></dd></div>
        <div><dt data-i18n="common.channel"></dt><dd data-i18n="common.telegram"></dd></div>
        <div><dt data-i18n="screen.s5_1.clientAttendance"></dt><dd data-i18n="screen.s5_1.confirmed"></dd></div>`;
      i18n.render(reminder);
      groups.after(reminder);
    }
    const actions = container.querySelector(".button-row");
    const invited = invitation(item);
    if (invited) {
      for (const answer of ["accepted", "declined"]) {
        const button = document.createElement("button");
        button.className = answer === "accepted" ? "button primary" : "button";
        button.type = "button";
        button.textContent = t(answer === "accepted" ? "calendar.accept" : "calendar.decline");
        button.disabled = invited.response === answer;
        button.dataset.i18nDataOnlineAction = "calendar.replyOffline";
        button.addEventListener("click", () => respond(item, answer, container));
        actions.append(button);
      }
      i18n.render(actions);
    }
    if (page === "card" && canEdit(item)) {
      const change = document.createElement("a");
      const destination = new URL(eventURL("05.04-viewing-move.html", item));
      if (!item.id) {
        for (const key of ["client", "agent", "slot", "lot"]) {
          for (const value of query.getAll(key)) destination.searchParams.append(key, value);
        }
      }
      change.href = destination;
      change.className = "button primary";
      change.textContent = t("screen.s5_1.rescheduleViewing");
      actions.append(change);
    }
    actions.hidden = !actions.children.length;
  }

  const compact = matchMedia("(max-width: 670px)");
  const view = query.get("view");
  const baseView = page === "week" && compact.matches ? "day" : page;
  let activeView = booking ? modes.day : modes[Object.hasOwn(modes, view) ? view : baseView];
  let events = readEvents();
  let editing;
  let returnFocus;
  let calendar;
  window.addEventListener("storage", event => {
    if (event.key !== storageKey) return;
    events = readEvents();
    if (page === "notifications") return renderNotices();
    if (page === "card") return loadViewing();
    if (!calendar) return;
    if (!booking) refreshCalendar();
    if (booking || editor.open) updateDraft();
  });
  if (page === "notifications") return renderNotices();
  function loadViewing() {
    const item = viewingRecord();
    if (!item) {
      host.textContent = t("calendar.unavailable");
      return;
    }
    const back = document.querySelector(".screen-parent");
    if (back && !inquiry && workspace === "WS-001") back.href = eventURL("05-calendar.html", {day: item.day});
    if (page === "card") {
      host.className = "screen-panel calendar-details";
      showDetails(host, item);
    }
    return item;
  }
  const viewing = booking || page === "card" ? loadViewing() : null;
  if (page === "card" || (booking && !viewing)) return;

  const grid = `<div id="calendar-grid" class="calendar-viewport" role="region" data-i18n-aria-label="screen.s5.heading"></div>`;
  const toolbar = `
    <div class="calendar-toolbar">
      <p class="section-note" data-i18n="calendar.moscowTime"></p>
      <a class="calendar-overlaps" aria-live="polite" hidden></a>
      <div class="calendar-actions">
        <details class="calendar-picker"><summary class="button" data-i18n="calendar.goToDate"></summary>
          <label class="calendar-date-field"><span data-i18n="finance.date"></span><input id="calendar-jump" type="date"></label>
        </details>
        <button class="button primary" id="calendar-new" type="button" aria-haspopup="dialog" data-i18n="calendar.addEvent"></button>
      </div>
    </div>
    <section class="calendar-invitations" hidden>
      <h2 data-i18n="calendar.invitations"></h2>
      <div></div>
    </section>
    <p id="calendar-result" role="status" hidden></p>
    <div id="calendar-dates" class="calendar-date-strip" role="group" data-i18n-aria-label="calendar.chooseDay" hidden></div>
    ${grid}
    <ul class="calendar-legend" role="list" data-i18n-aria-label="calendar.eventTypes">
      ${Object.entries(eventTypes).map(([kind, type]) => `<li class="calendar-${kind}" data-i18n="${type.label}"></li>`).join("")}
    </ul>
    <p class="calendar-help section-note" data-i18n="calendar.selectTime"></p>
    <dialog id="calendar-details" class="shell-panel calendar-editor" aria-labelledby="calendar-details-title">
      <header><h2 id="calendar-details-title" data-i18n="calendar.details"></h2>
        <button type="button" class="glass-action icon-close" data-i18n-aria-label="catalog.close"></button>
      </header>
      <div class="calendar-details"></div>
    </dialog>`;
  const availability = `
    <section class="calendar-availability">
      <h2 data-i18n="calendar.availability"></h2>
      <p class="section-note" data-i18n="calendar.selectTime"></p>
      ${grid}
    </section>`;
  function timeField(name, label) {
    return `<div class="calendar-combo">
      <label for="calendar-${name}" data-i18n="${label}"></label>
      <div class="calendar-clock">
        <input id="calendar-${name}" name="${name}" role="combobox" aria-expanded="false" aria-autocomplete="list"
          aria-controls="${name}-options" autocomplete="off" maxlength="5" inputmode="numeric" required>
      </div>
      <div class="calendar-options" id="${name}-options" role="listbox" data-i18n-aria-label="${label}" hidden></div>
    </div>`;
  }
  const editorForm = `
    <form class="calendar-form" data-i18n-data-online-action="calendar.offline">
      <div class="calendar-fields">
        <label ${booking ? "hidden" : ""}><span data-i18n="calendar.eventType"></span>
          <span class="select-chevron"><select name="kind">${Object.entries(eventTypes).map(([kind, type]) =>
            `<option value="${kind}" data-i18n="${type.label}"></option>`).join("")}</select></span>
        </label>
        <label class="${booking ? "calendar-field-wide" : ""}"><span data-i18n="finance.date"></span><input type="date" name="date" required></label>
        ${timeField("start", "calendar.from")}
        ${timeField("end", "calendar.until")}
        <p class="calendar-field-wide calendar-overlap-note" role="status" hidden></p>
        <label class="calendar-field-wide" data-event-field="title"><span data-event-subject></span><input name="title" maxlength="100"></label>
        <div class="calendar-format calendar-field-wide" role="group" data-i18n-aria-label="calendar.format">
          <button type="button" data-format="offline" data-i18n="calendar.inPerson"></button>
          <button type="button" data-format="online" data-i18n="calendar.remote"></button>
        </div>
        <label class="calendar-field-wide" data-event-field="lot" hidden>
          <span data-i18n="common.property"></span>
          <span class="select-chevron"><select name="lot"><option value="" data-i18n="calendar.chooseProperty"></option></select></span>
          <small class="section-note" data-property-address hidden></small>
        </label>
        <div class="calendar-field-wide calendar-combo" data-event-field="place">
          <label for="calendar-place" data-i18n="calendar.meetingPlace"></label>
          <input name="place" id="calendar-place" maxlength="160" autocomplete="off" data-i18n-placeholder="calendar.placeHint"
            role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="place-options">
          <div class="calendar-options" id="place-options" role="listbox" data-i18n-aria-label="calendar.meetingPlace" hidden></div>
          <small class="section-note" id="place-source" hidden></small>
        </div>
        <label class="calendar-field-wide" data-event-field="videoUrl" hidden><span data-i18n="calendar.videoUrl"></span><input name="videoUrl" type="url" autocapitalize="off" spellcheck="false"></label>
      </div>
      ${booking ? availability : ""}
      <div class="calendar-participants" aria-labelledby="calendar-participants-title" role="group">
        <h3 id="calendar-participants-title" data-i18n="calendar.participants"></h3>
        <div class="calendar-participant-pickers">
          <details class="calendar-participant-picker" id="calendar-clients">
            <summary><span id="calendar-clients-label" data-i18n="calendar.clients"></span><small data-selected-people hidden></small></summary>
            <p id="calendar-client-error" role="alert" hidden></p>
            <div class="calendar-people" role="group" aria-labelledby="calendar-clients-label"></div>
            <div class="calendar-add-client">
              <label><span data-i18n="calendar.otherClient"></span><input name="extraClient" maxlength="70"></label>
              <label><span data-i18n="common.email"></span><input name="extraEmail" type="email" autocomplete="off"></label>
              <button type="button" class="button" data-add-client data-i18n="calendar.addClient"></button>
            </div>
          </details>
          <details class="calendar-participant-picker" id="calendar-users">
            <summary><span id="calendar-users-label" data-i18n="${booking ? "crm.assignedStaff" : "calendar.users"}"></span><small data-selected-people hidden></small></summary>
            <p id="calendar-user-error" role="alert" hidden></p>
            <div class="calendar-people" role="group" aria-labelledby="calendar-users-label"></div>
          </details>
        </div>
        <p class="section-note" data-invite-note hidden></p>
      </div>
      <p id="calendar-error" role="alert" tabindex="-1" hidden></p>
      <footer class="calendar-editor-actions">
        <div class="button-row"><button class="button primary" type="submit" data-i18n="${page === "move" ? "screen.s5_4.confirmTime" : booking ? "screen.s3_1.scheduleViewing" : "calendar.save"}"></button></div>
      </footer>
    </form>`;
  host.innerHTML = booking ? `
    <section class="screen-panel calendar-booking">
      <p class="section-note" data-booking-time></p>
      ${editorForm}
    </section>` : `
    ${toolbar}
    <dialog id="calendar-editor" class="shell-panel calendar-editor" aria-labelledby="calendar-editor-title">
      <header><h2 id="calendar-editor-title" tabindex="-1"></h2><button type="button" class="glass-action icon-close" data-close-calendar data-i18n-aria-label="catalog.close"></button></header>
      ${editorForm}
    </dialog>`;
  i18n.render(host);

  const viewport = host.querySelector("#calendar-grid");
  const strip = host.querySelector("#calendar-dates");
  const picker = host.querySelector(".calendar-picker");
  const jump = host.querySelector("#calendar-jump");
  const editor = host.querySelector("#calendar-editor");
  const editorTitle = host.querySelector("#calendar-editor-title");
  const form = host.querySelector(".calendar-form");
  const inputs = form.elements;
  const error = form.querySelector("#calendar-error");
  const overlapNote = form.querySelector(".calendar-overlap-note");
  const result = host.querySelector("#calendar-result");
  const create = host.querySelector("#calendar-new");
  const fields = form.querySelectorAll("[data-event-field]");
  const pickers = {clients: form.querySelector("#calendar-clients"), users: form.querySelector("#calendar-users")};
  const choices = {clients: new Map(), users: new Map()};
  const clientError = form.querySelector("#calendar-client-error");
  const details = host.querySelector("#calendar-details");
  const inviteNote = form.querySelector("[data-invite-note]");
  const format = form.querySelector(".calendar-format");
  const placeSource = form.querySelector("#place-source");
  const addressNote = form.querySelector("[data-property-address]");
  const userError = form.querySelector("#calendar-user-error");
  let remote = false;
  let mapAddress;
  for (const id of Object.keys(lots)) inputs.lot.add(new Option(propertyName(id), id));

  function renderInvitations() {
    const inbox = host.querySelector(".calendar-invitations");
    if (!inbox) return;
    showOverlapLink(host.querySelector(".calendar-toolbar .calendar-overlaps"));
    const pending = events.filter(item => invitation(item)?.response === "pending");
    inbox.hidden = !pending.length;
    const list = inbox.querySelector("div");
    list.replaceChildren();
    for (const item of pending) {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-haspopup", "dialog");
      appendEventSummary(button, item, eventTime(item), item.organizer);
      button.addEventListener("click", () => openEvent(item.id, button));
      list.append(button);
    }
  }
  function respond(item, answer, container) {
    const latest = readEvents();
    const record = latest.find(event => event.id === item.id);
    const recipient = record && invitation(record);
    const alert = container.querySelector("[role=alert]");
    if (!recipient || record.revision !== item.revision) {
      alert.hidden = false;
      alert.textContent = t("calendar.changed");
      return;
    }
    recipient.response = answer;
    try { localStorage.setItem(storageKey, JSON.stringify(latest)); }
    catch {
      alert.hidden = false;
      alert.textContent = t("calendar.replyFailed");
      return;
    }
    events = latest;
    if (page === "card") {
      showDetails(container, record);
      return;
    }
    details.close();
    refreshCalendar();
    result.hidden = false;
    result.textContent = t(answer === "accepted" ? "calendar.youAccepted" : "calendar.youDeclined", {title: eventTitle(record)});
  }
  function refreshCalendar() {
    renderInvitations();
    calendar.setOption("events", calendarEvents());
  }
  function timestamp(event, minute) {
    const day = minute === dayMinutes ? dateKey(addDays(fromKey(event.day), 1)) : event.day;
    return day + "T" + clock(minute) + ":00";
  }
  function initials(event) {
    return personName({id: responsible(event)}).split(/\s+/).slice(0, 2).map(word => word[0]).join("").toLocaleUpperCase(i18n.localeTag);
  }
  function groupLabel(items) {
    const count = items.length;
    const kind = items.every(item => canRead(item) && ["viewing", "online"].includes(item.kind)) ? "groupViewing" : "groupEvent";
    const plural = new Intl.PluralRules(i18n.localeTag).select(count);
    return t("calendar." + kind + "." + (plural === "many" ? "other" : plural), {count});
  }
  function capacity() {
    if (booking) return Infinity;
    if (activeView === modes.month) return viewport.clientWidth < 1050 ? 0 : Infinity;
    return Math.max(1, Math.floor((viewport.clientWidth - 60) / (activeView === modes.week ? 7 : 1) / 88));
  }
  let visibleColumns = capacity();
  function resizeEvents() {
    const columns = capacity();
    if (columns === visibleColumns) return;
    visibleColumns = columns;
    calendar.setOption("events", calendarEvents());
  }
  function timeGroups(records) {
    if (!Number.isFinite(visibleColumns)) return records.map(item => [item]);
    const groups = [];
    let end = 0;
    for (const item of [...records].sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)) {
      const group = groups.at(-1);
      if (!group || group[0].day !== item.day || (visibleColumns > 0 && item.start >= end)) {
        groups.push([item]);
        end = item.end;
      } else {
        group.push(item);
        end = Math.max(end, item.end);
      }
    }
    return groups;
  }
  function calendarEvents() {
    const draft = booking && draftEvent();
    const records = draft ? events.filter(event => event.id !== draft.id && sharedResource(draft, event)) : events;
    const entries = [];
    const daily = visibleColumns === 0;
    for (const group of timeGroups(records)) {
      const crowded = daily || group.some((item, index) => index >= visibleColumns &&
        group.slice(0, index).filter(other => other.end > item.start).length >= visibleColumns);
      if (crowded) {
        const first = group[0];
        const end = Math.max(...group.map(item => item.end));
        const names = [...new Set(group.filter(canRead).map(initials))];
        const title = groupLabel(group);
        const when = daily ? dateFormat.format(fromKey(first.day)) : interval(first.start, end);
        const kind = group.every(item => canRead(item) && item.kind === first.kind) ? first.kind : "busy";
        entries.push({
          id: "group-" + first.id, title: daily ? String(group.length) : names.length ? title + "\n" + names.slice(0, 3).join(" · ") : title,
          start: timestamp(first, first.start), end: timestamp(first, end),
          extendedProps: {kind, daily, duration: end - first.start, group: group.map(item => item.id), label: when + " · " + title}
        });
        continue;
      }
      for (const event of group) {
        const declined = invitation(event)?.response === "declined";
        const kind = canRead(event) && !declined ? event.kind : "busy";
        let title = !canRead(event) && event.lot && event.lot === draft?.lot ? t("calendar.propertyBusy") : eventTitle(event);
        if (declined) title = t("calendar.declined") + " · " + title;
        const full = manager ? title + " · " + personName({id: responsible(event)}) : title;
        const compactTitle = canRead(event) && (group.length > 1 || (manager && activeView === modes.week));
        entries.push({
          id: event.id, title: compactTitle ? initials(event) + " · " + title : full,
          start: timestamp(event, event.start), end: timestamp(event, event.end),
          extendedProps: {kind, duration: event.end - event.start, label: interval(event.start, event.end) + " · " + full}
        });
      }
    }
    if (draft) entries.push({
      id: "proposal", title: t("calendar.chosenTime"),
      start: timestamp(draft, draft.start), end: timestamp(draft, draft.end),
      extendedProps: {kind: "proposal", duration: draft.end - draft.start}
    });
    return entries;
  }
  function datePart(date) {
    if (typeof date === "string") return date.slice(0, 10);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }
  function selectedDate() { return datePart(calendar.getOption("date")); }
  function showDay(day) { calendar.setOptions({date: day, view: modes.day}); }
  function updateDates(type) {
    activeView = type;
    resizeEvents();
    const day = selectedDate();
    const selected = fromKey(day);
    const mode = Object.keys(modes).find(key => modes[key] === type);
    jump.value = day;
    host.querySelector(".calendar-help").textContent = t(mode === "month" ? "calendar.monthHelp" : "calendar.selectTime");
    for (const view of Object.values(modes)) {
      viewport.querySelector(".ec-button.ec-" + view)?.setAttribute("aria-pressed", String(view === type));
    }
    strip.hidden = !compact.matches || mode !== "day";
    if (!strip.hidden) {
      const week = startOfWeek(selected);
      strip.replaceChildren(...Array.from({length: 7}, (_, offset) => {
        const date = addDays(week, offset);
        const key = dateKey(date);
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.day = key;
        button.setAttribute("aria-label", dateFormat.format(date));
        if (key === day) button.setAttribute("aria-current", "date");
        const label = document.createElement("span");
        label.textContent = weekdayFormat.format(date);
        const number = document.createElement("strong");
        number.textContent = date.getUTCDate();
        button.append(label, number);
        return button;
      }));
    }
  }
  function openGroup(ids, trigger) {
    const items = ids.map(id => events.find(event => event.id === id)).filter(Boolean);
    if (!items.length) return;
    returnFocus = trigger;
    const body = details.querySelector(".calendar-details");
    const heading = details.querySelector("h2");
    heading.textContent = activeView === modes.month ? dateFormat.format(fromKey(items[0].day)) : groupLabel(items);
    const list = document.createElement("div");
    list.className = "calendar-invitations";
    for (const item of items) {
      const row = document.createElement(canRead(item) ? "button" : "span");
      const time = interval(item.start, item.end);
      if (canRead(item)) {
        row.type = "button";
        appendEventSummary(row, item, [time, eventPlace(item)].filter(Boolean).join(" · "));
        row.addEventListener("click", () => openEvent(item.id, trigger, ids));
      } else {
        row.textContent = time + " · " + eventTitle(item);
      }
      list.append(row);
    }
    body.replaceChildren(list);
    if (!details.open) details.showModal();
    list.querySelector("button")?.focus();
  }
  function openEvent(id, trigger, group) {
    const item = events.find(event => event.id === id);
    if (!item) return;
    if (booking) {
      setIntervalFields(item.day, item.start, item.end);
      return;
    }
    if (!canRead(item)) return;
    returnFocus = trigger;
    const body = details.querySelector(".calendar-details");
    details.querySelector("h2").textContent = t("calendar.details");
    showDetails(body, item);
    const actions = body.querySelector(".button-row");
    if (canEdit(item)) {
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "button primary";
      edit.textContent = t("catalog.edit");
      edit.addEventListener("click", () => {
        details.close();
        openEditor(item.day, item.start, item.end, item, trigger);
      });
      actions.hidden = false;
      actions.append(edit);
    }
    if (group) {
      const back = document.createElement("button");
      back.type = "button";
      back.className = "button";
      back.textContent = t("calendar.toList");
      back.addEventListener("click", () => openGroup(group, trigger));
      actions.hidden = false;
      actions.append(back);
    }
    if (!details.open) details.showModal();
    details.scrollTop = 0;
    details.querySelector("header button").focus({preventScroll: true});
  }

  function putParticipant(group, person, selected = false) {
    const value = person.id || "name:" + (person.email || person.name);
    let option = choices[group].get(value);
    if (!option) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = group;
      input.value = value;
      const name = personName(person);
      input.setAttribute("aria-label", name);
      const info = personInfo(person, editing?.organizer || user);
      const descriptions = Array.from(info.querySelectorAll("small"), (line, index) => {
        line.id = group + "-" + choices[group].size + "-" + index;
        return line.id;
      });
      input.setAttribute("aria-describedby", descriptions.join(" "));
      label.append(input, personAvatar(person.id), info);
      pickers[group].querySelector(".calendar-people").append(label);
      option = {input, name, person};
      choices[group].set(value, option);
    }
    if (selected) option.input.checked = true;
    return option.input;
  }
  function selectedPeople(group) {
    return [...choices[group].values()].filter(({input}) => input.checked);
  }
  function showParticipantSelection(group) {
    const selected = selectedPeople(group);
    const selection = pickers[group].querySelector("[data-selected-people]");
    selection.textContent = selected.map(({name}) => name).join(", ");
    selection.hidden = !selected.length;
    if (group === "users") {
      const invited = selected.filter(({person}) =>
        person.id !== (editing?.organizer || user) && (!editing?.id || !editing.users.some(member => member.id === person.id)));
      inviteNote.hidden = !invited.length;
      inviteNote.textContent = t("calendar.willInvite", {count: invited.length});
    }
  }
  function fillParticipants(item) {
    for (const [group, picker] of Object.entries(pickers)) {
      picker.open = false;
      picker.querySelector(".calendar-people").replaceChildren();
      choices[group].clear();
      const people = item?.[group] || (group === "users" ? [{id: user}] : []);
      for (const id of roster[group]) {
        const selected = people.find(person => person.id === id);
        putParticipant(group, selected || {id}, Boolean(selected));
      }
      for (const person of people) if (!roster[group].includes(person.id)) putParticipant(group, person, true);
      showParticipantSelection(group);
    }
  }
  function addEnteredClient() {
    const name = inputs.extraClient.value.trim();
    const email = inputs.extraEmail.value.trim();
    if (!name && !email) return;
    if (!name) {
      inputs.extraClient.setCustomValidity(t("calendar.enterName"));
      inputs.extraClient.reportValidity();
      return;
    }
    if (!inputs.extraEmail.reportValidity()) return;
    const existing = [...choices.clients.values()].find(option => {
      const address = directory[option.person.id]?.email || option.person.email;
      if (email) return address?.toLowerCase() === email.toLowerCase();
      return name.localeCompare(option.name, i18n.localeTag, {sensitivity: "accent"}) === 0;
    });
    const checkbox = putParticipant("clients", existing?.person || {name, email}, true);
    inputs.extraClient.value = "";
    inputs.extraEmail.value = "";
    showParticipantSelection("clients");
    clearError();
    return checkbox;
  }
  function requirePeople(group, message) {
    const picker = pickers[group];
    const note = picker.querySelector("[role=alert]");
    note.textContent = t(message);
    note.hidden = false;
    picker.open = true;
    const summary = picker.querySelector("summary");
    summary.setAttribute("aria-describedby", note.id);
    summary.focus();
  }
  function clearError() {
    error.hidden = true;
    error.textContent = "";
    clientError.hidden = true;
    userError.hidden = true;
    for (const picker of Object.values(pickers)) picker.querySelector("summary").removeAttribute("aria-describedby");
  }
  function showError(message) {
    error.textContent = t(message);
    error.hidden = false;
    error.focus();
  }
  function setKind() {
    const kind = inputs.kind.value;
    const showing = kind === "viewing" || kind === "online";
    if (showing) remote = kind === "online";
    const video = remote && kind !== "call";
    format.hidden = kind === "call";
    for (const button of format.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String((button.dataset.format === "online") === remote));
    }
    const visible = {title: !showing, lot: showing, place: !video && kind !== "call", videoUrl: video};
    form.querySelector("[data-event-subject]").textContent = t(kind === "call" ? "calendar.callGoal" : "calendar.subject");
    for (const label of fields) {
      const field = label.dataset.eventField;
      label.hidden = !visible[field];
      inputs[field].disabled = label.hidden;
      inputs[field].required = !label.hidden && (field !== "place" || showing) && (field !== "lot" || video);
    }
    updateSource();
  }
  function updateSource() {
    const id = inputs.lot.value;
    const address = propertyAddress(id);
    addressNote.textContent = address;
    addressNote.hidden = !address || (!inputs.place.disabled && inputs.place.value === address);
    placeSource.textContent = "";
    if (mapAddress) placeSource.textContent = t(mapAddress === "provider" ? "calendar.fromMap" : "calendar.mapSource");
    else if (id && inputs.place.value === address) {
      if (inputs.kind.value === "meeting") placeSource.textContent = propertyName(id) + " · " + id;
    } else if (inputs.place.value.trim()) placeSource.textContent = t("calendar.manualSource");
    placeSource.hidden = !placeSource.textContent;
  }
  function chooseProperty(id) {
    inputs.lot.value = id;
    inputs.place.value = propertyAddress(id);
    mapAddress = undefined;
    updateSource();
  }

  function comboBox(input, getOptions, choose) {
    const list = document.getElementById(input.getAttribute("aria-controls"));
    let cursor = -1;
    let options = [];
    let request;
    function close() {
      request?.abort();
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      cursor = -1;
    }
    function highlight(index) {
      list.children[cursor]?.removeAttribute("aria-selected");
      cursor = index;
      const row = list.children[index];
      if (!row) return;
      row.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", row.id);
      list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
    }
    async function show() {
      close();
      request = new AbortController();
      const {signal} = request;
      const matches = await getOptions(input.value.trim(), signal);
      if (signal.aborted || !matches.length) return;
      options = matches;
      const rows = options.map(({title, detail}, index) => {
        const row = document.createElement("div");
        row.setAttribute("role", "option");
        row.id = list.id + "-" + index;
        row.textContent = title;
        if (detail) {
          const note = document.createElement("small");
          note.textContent = detail;
          row.append(note);
        }
        return row;
      });
      list.replaceChildren(...rows);
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
      const current = options.findIndex(option => option.current);
      if (current >= 0) highlight(current);
      else list.scrollTop = 0;
      const bounds = list.getBoundingClientRect();
      const bottom = editor ? editor.getBoundingClientRect().bottom - form.querySelector("footer").offsetHeight : window.innerHeight;
      if (bounds.bottom > bottom) (editor || window).scrollBy(0, bounds.bottom - bottom + 8);
    }
    function select(index) {
      close();
      choose(options[index]);
      clearError();
      updateDraft();
    }
    input.addEventListener("click", () => list.hidden ? show() : close());
    input.addEventListener("input", show);
    input.addEventListener("blur", close);
    input.addEventListener("keydown", event => {
      if (event.key === "Escape" && !list.hidden) {
        event.preventDefault();
        event.stopPropagation();
        close();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (list.hidden) show();
        else highlight(Math.max(0, Math.min(options.length - 1, cursor + (event.key === "ArrowDown" ? 1 : -1))));
      } else if (event.key === "Enter" && !list.hidden) {
        event.preventDefault();
        if (cursor === -1) close();
        else select(cursor);
      }
    });
    list.addEventListener("mousedown", event => event.preventDefault());
    list.addEventListener("click", event => {
      const row = event.target.closest("[role=option]");
      if (row) select([...list.children].indexOf(row));
    });
  }
  function validTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  }
  function useTime(input, time) {
    const prior = draftEvent();
    input.value = time;
    if (input === inputs.start && validTime(time)) {
      const duration = prior ? prior.end - prior.start : 45;
      inputs.end.value = clock(Math.min(minuteOf(time) + duration, dayMinutes));
    }
  }
  for (const input of [inputs.start, inputs.end]) {
    const ending = input === inputs.end;
    input.addEventListener("input", () => {
      if (/^\d{3,4}$/.test(input.value)) input.value = input.value.slice(0, 2) + ":" + input.value.slice(2);
    });
    comboBox(input, value => {
      const start = ending && validTime(inputs.start.value) ? minuteOf(inputs.start.value) : -1;
      const selected = ending && value === "00:00" ? dayMinutes : minuteOf(value);
      const options = [];
      for (let minute = 0; minute < dayMinutes + (ending ? step : 0); minute += step) {
        if (minute <= start || (ending && minute === 0)) continue;
        options.push({
          title: clock(minute),
          detail: start >= 0 ? t("calendar.minutes", {count: minute - start}) : "",
          current: validTime(value) && minute === selected
        });
      }
      return options;
    }, option => useTime(input, option.title));
  }
  function searchText(value) {
    return value.toLocaleLowerCase(i18n.localeTag).replaceAll("ё", "е").replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  }
  async function addressOptions(value, signal) {
    const words = searchText(value).split(" ").filter(word => !["улица", "ул", "street", "st"].includes(word));
    const matches = text => words.every(word => searchText(text).includes(word));
    let options = Object.keys(lots).filter(id => matches([id, propertyName(id), propertyAddress(id)].join(" ")))
      .map(id => ({id, title: propertyName(id), detail: id + " · " + propertyAddress(id)}));
    if (!value) return options;
    if (!options.length) {
      if (window.auroraMaps?.search) {
        try {
          const addresses = await window.auroraMaps.search(value, {signal, language: i18n.language});
          options = addresses.slice(0, 5).map(title => ({key: "provider", title, detail: t("calendar.fromMap")}));
        } catch {}
      } else {
        options = mapAddresses.filter(key => matches(t(key))).map(key => ({key, title: t(key), detail: t("calendar.mapSource")}));
      }
    }
    options.push({title: value, detail: t("calendar.useManual")});
    return options;
  }
  inputs.place.addEventListener("input", () => {
    mapAddress = undefined;
    if (inputs.kind.value === "meeting") inputs.lot.value = "";
    updateSource();
  });
  comboBox(inputs.place, addressOptions, option => {
    if (option.id) {
      chooseProperty(option.id);
      return;
    }
    inputs.place.value = option.title;
    mapAddress = option.key;
    if (inputs.kind.value === "meeting") inputs.lot.value = "";
    updateSource();
  });

  function setIntervalFields(day, start, end) {
    inputs.date.value = day;
    inputs.start.value = clock(start);
    inputs.end.value = clock(end);
    clearError();
    updateDraft();
  }
  function openEditor(day, start, end, item, trigger = create) {
    if (editor?.open) return;
    editing = item;
    returnFocus = trigger;
    form.reset();
    if (editor) editorTitle.textContent = t(item ? "calendar.editEvent" : "calendar.newEvent");
    inputs.kind.value = item?.kind || "meeting";
    inputs.title.value = item ? eventSubject(item) : "";
    inputs.lot.value = item?.lot || "";
    inputs.place.value = item ? eventPlace(item) : "";
    mapAddress = item?.mapAddress;
    inputs.videoUrl.value = item?.videoUrl || "";
    remote = Boolean(item?.videoUrl);
    inputs.videoUrl.setCustomValidity("");
    inputs.extraClient.setCustomValidity("");
    fillParticipants(item);
    setKind();
    setIntervalFields(day, start, end);
    if (booking) return;
    editor.showModal();
    editor.scrollTop = 0;
    const first = inputs.title.disabled ? inputs.lot : inputs.title;
    (compact.matches ? editorTitle : first).focus({preventScroll: true});
  }
  function draftEvent() {
    const day = inputs.date.value;
    if (!fromKey(day) || !validTime(inputs.start.value) || !validTime(inputs.end.value)) return null;
    const start = minuteOf(inputs.start.value);
    const end = minuteOf(inputs.end.value) || dayMinutes;
    if (start >= end || inputs.start.value === inputs.end.value) return null;
    const kind = inputs.kind.value;
    const draft = {
      id: editing?.id, day, start, end, kind, organizer: editing?.organizer || user,
      lot: kind === "call" || (kind === "meeting" && remote) ? "" : inputs.lot.value,
      users: selectedPeople("users").map(({person}) => person)
    };
    if (!inputs.videoUrl.disabled) draft.videoUrl = inputs.videoUrl.value.trim();
    if (!inputs.place.disabled) {
      const place = inputs.place.value.trim();
      if (mapAddress) draft.mapAddress = mapAddress;
      if ((!mapAddress || mapAddress === "provider") && place && place !== propertyAddress(draft.lot)) draft.place = place;
    }
    prepareInvitations(draft, draft.id && events.find(item => item.id === draft.id));
    return draft;
  }
  function updateDraft() {
    const draft = draftEvent();
    const count = draft ? events.filter(event => overlaps(draft, event)).length : 0;
    const message = count ? t("calendar.overlapHint", {count}) : "";
    overlapNote.hidden = !count;
    if (overlapNote.textContent !== message) overlapNote.textContent = message;
    if (!booking || !calendar) return;
    const day = inputs.date.value;
    if (fromKey(day) && selectedDate() !== day) calendar.setOption("date", day);
    calendar.unselect();
    calendar.setOption("events", calendarEvents());
    if (draft) requestAnimationFrame(() => {
      const selected = viewport.querySelector(".calendar-proposal");
      const scroller = viewport.querySelector(".ec-main");
      if (!selected || !scroller) return;
      const slot = selected.getBoundingClientRect();
      const bounds = scroller.getBoundingClientRect();
      const top = bounds.top + viewport.querySelector(".ec-header").offsetHeight;
      if (slot.top < top) scroller.scrollTop += slot.top - top - 24;
      else if (slot.bottom > bounds.bottom) scroller.scrollTop += slot.bottom - bounds.bottom + 24;
    });
  }
  function selectSlot(day, start, end) {
    if (booking) setIntervalFields(day, start, end);
    else openEditor(day, start, end);
  }
  function restoreFocus() {
    calendar.unselect();
    (returnFocus?.isConnected ? returnFocus : create).focus({preventScroll: true});
  }

  strip?.addEventListener("click", event => {
    const day = event.target.closest("button")?.dataset.day;
    if (day) {
      showDay(day);
      requestAnimationFrame(() => strip.querySelector("[aria-current]")?.focus());
    }
  });
  jump?.addEventListener("change", () => {
    if (!fromKey(jump.value)) return;
    calendar.setOption("date", jump.value);
    picker.open = false;
    picker.querySelector("summary").focus();
  });
  create?.addEventListener("click", () => openEditor(selectedDate(), 540, 585, null));
  editor?.querySelector("[data-close-calendar]").addEventListener("click", () => editor.close());
  editor?.addEventListener("close", restoreFocus);
  details?.querySelector("button").addEventListener("click", () => details.close());
  details?.addEventListener("close", () => { if (!editor.open) restoreFocus(); });
  inputs.kind.addEventListener("change", () => {
    setKind();
    updateDraft();
  });
  inputs.lot.addEventListener("change", () => {
    chooseProperty(inputs.lot.value);
    updateDraft();
  });
  format.addEventListener("click", event => {
    const mode = event.target.dataset.format;
    if (!mode) return;
    remote = mode === "online";
    if (["viewing", "online"].includes(inputs.kind.value)) inputs.kind.value = remote ? "online" : "viewing";
    clearError();
    setKind();
    updateDraft();
  });
  inputs.videoUrl.addEventListener("input", () => inputs.videoUrl.setCustomValidity(""));
  for (const picker of Object.values(pickers)) {
    picker.addEventListener("toggle", () => {
      if (!picker.open || !editor?.open) return;
      const top = picker.getBoundingClientRect().top;
      const bottom = editor.querySelector("footer").getBoundingClientRect().top;
      if (top > bottom - 190) editor.scrollTop += top - (editor.querySelector("header").getBoundingClientRect().bottom + 12);
    });
  }
  form.querySelector("[data-add-client]").addEventListener("click", () => addEnteredClient()?.focus());
  for (const input of [inputs.extraClient, inputs.extraEmail]) {
    input.addEventListener("input", () => inputs.extraClient.setCustomValidity(""));
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      addEnteredClient()?.focus();
    });
    input.addEventListener("invalid", () => { pickers.clients.open = true; });
  }
  form.addEventListener("input", event => {
    clearError();
    const group = event.target.name;
    if (Object.hasOwn(pickers, group)) showParticipantSelection(group);
    if (["start", "end", "date", "users", "place", "videoUrl"].includes(group)) updateDraft();
  });
  function prepareInvitations(values, previous) {
    const changed = previous && ["day", "start", "end", "kind", "lot", "place", "mapAddress", "videoUrl"]
      .some(key => (previous[key] || "") !== (values[key] || ""));
    values.users = values.users.map(({id}) => {
      if (id === values.organizer) return {id};
      const existing = previous?.users.find(person => person.id === id);
      if (existing && !changed) return existing;
      return {id, response: "pending"};
    });
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    clearError();
    events = readEvents();
    const values = draftEvent();
    if (!values) {
      showError("calendar.invalidTime");
      return;
    }
    const {kind} = values;
    if (!values.lot) delete values.lot;
    if (!inputs.title.disabled) {
      values.title = inputs.title.value.trim();
      if (!values.title) {
        inputs.title.value = "";
        inputs.title.reportValidity();
        return;
      }
      if (editing?.label && values.title === t(editing.label)) values.label = editing.label;
    }
    if (!inputs.videoUrl.disabled && !/^https?:\/\//i.test(values.videoUrl)) {
      inputs.videoUrl.setCustomValidity(t("calendar.invalidVideoUrl"));
      inputs.videoUrl.reportValidity();
      return;
    }
    if (inputs.place.required && !inputs.place.value.trim()) {
      inputs.place.value = "";
      inputs.place.reportValidity();
      return;
    }
    if ((inputs.extraClient.value.trim() || inputs.extraEmail.value.trim()) && !addEnteredClient()) return;
    values.clients = selectedPeople("clients").map(({person}) => person);
    if (eventTypes[kind].needsClient && !values.clients.length) {
      requirePeople("clients", "calendar.clientRequired");
      return;
    }
    if (booking && !values.users.length) {
      requirePeople("users", "calendar.userRequired");
      return;
    }
    const previous = values.id && events.find(item => item.id === values.id);
    if (values.id && (!previous || !canEdit(previous) || previous.revision !== editing.revision)) {
      showError("calendar.changed");
      return;
    }
    values.id ||= globalThis.crypto?.randomUUID?.() ?? String(Date.now());
    values.revision = (previous?.revision || 0) + 1;
    const saved = events.filter(item => item.id !== values.id).concat(values);
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); }
    catch { showError("calendar.storageError"); return; }
    if (booking) {
      location.href = eventURL("05.01-viewing-card.html", values);
      return;
    }
    events = saved;
    refreshCalendar();
    if (selectedDate() !== values.day) calendar.setOption("date", values.day);
    editor.close();
    result.hidden = false;
    result.textContent = t("calendar.saved", {time: interval(values.start, values.end)});
    const pending = values.users.filter(person => person.response === "pending");
    if (pending.length) result.textContent += " · " + t("calendar.invited", {count: pending.length});
  });

  if (booking) {
    const start = page === "move" && viewing.id === "park" && viewing.start === 900 ? 990 : viewing.start;
    const note = host.querySelector("[data-booking-time]");
    note.textContent = page === "move" ? t("screen.s5_4.currentTime") + " · " + eventTime(viewing) : t("calendar.moscowTime");
    openEditor(viewing.day, start, start + viewing.end - viewing.start, viewing);
  }
  calendar = EventCalendar.create(viewport, {
    view: activeView,
    date: viewing?.day || (fromKey(query.get("date")) ? query.get("date") : demoDate),
    locale: i18n.localeTag,
    timeZone: "Europe/Moscow",
    firstDay: 1,
    height: booking ? "clamp(360px, 56dvh, 580px)" : "clamp(450px, 62dvh, 710px)",
    allDaySlot: false,
    scrollTime: "09:00",
    slotDuration: "00:30",
    slotLabelInterval: "01:00",
    slotHeight: 36,
    snapDuration: "00:15",
    slotLabelFormat: timeFormat,
    eventTimeFormat: (start, end) => end ? shortTime.format(start) + "–" + shortTime.format(end) : shortTime.format(start),
    nowIndicator: true,
    editable: false,
    slotEventOverlap: false,
    selectable: true,
    selectLongPressDelay: 450,
    unselectAuto: false,
    headerToolbar: booking ? false : {start: "prev,today,next", center: "title", end: "timeGridDay,timeGridWeek,dayGridMonth"},
    buttonText: text => ({
      ...text,
      prev: t("calendar.previous"),
      next: t("calendar.next"),
      today: t("calendar.today"),
      timeGridDay: t("screen.s5.day"),
      timeGridWeek: t("screen.s5_6.week"),
      dayGridMonth: t("screen.s5.month"),
      close: t("catalog.close")
    }),
    views: {timeGridWeek: {columnWidth: "minmax(90px, 1fr)"}, dayGridMonth: {height: "auto"}},
    events: calendarEvents(),
    datesSet: ({view: {type}}) => { if (!booking) queueMicrotask(() => updateDates(type)); },
    selectConstraint: ({startStr, endStr, allDay}) => {
      if (allDay) return false;
      const day = startStr.slice(0, 10);
      return day === endStr.slice(0, 10) || endStr.slice(0, 16) === dateKey(addDays(fromKey(day), 1)) + "T00:00";
    },
    select: ({startStr, endStr}) => selectSlot(startStr.slice(0, 10), minuteOf(startStr.slice(11, 16)), minuteOf(endStr.slice(11, 16)) || dayMinutes),
    dateClick: ({dateStr, allDay}) => {
      const day = dateStr.slice(0, 10);
      if (allDay) showDay(day);
      else {
        const start = minuteOf(dateStr.slice(11, 16));
        selectSlot(day, start, Math.min(start + 45, dayMinutes));
      }
    },
    eventClassNames: ({event: {extendedProps: {kind, duration, group, daily}}}) => [
      daily ? "calendar-day-count" : "",
      group ? "calendar-group" : "",
      "calendar-" + kind,
      duration < 30 ? "calendar-short-event" : ""
    ],
    eventClick: ({event, el}) => event.extendedProps.group ? openGroup(event.extendedProps.group, el) : openEvent(event.id, el),
    eventDidMount: ({event, el}) => {
      const item = events.find(record => record.id === event.id);
      const label = event.extendedProps.label;
      if (label) el.title = label;
      if (event.extendedProps.group || (item && (booking || canRead(item)))) {
        el.setAttribute("aria-label", label);
        if (!booking) el.setAttribute("aria-haspopup", "dialog");
      } else {
        el.removeAttribute("role");
        el.removeAttribute("tabindex");
      }
    }
  });

  if (booking) updateDraft();
  else {
    renderInvitations();
    if (page === "day" && query.has("event")) openEvent(query.get("event"), create);
    new ResizeObserver(resizeEvents).observe(viewport);
    compact.addEventListener("change", () => updateDates(calendar.getOption("view")));
  }
})();
