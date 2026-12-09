(() => {
  const query = new URLSearchParams(location.search);
  const screen = document.body.dataset.screen;
  const group = screen.split(".")[0];
  const workspaceKeys = ["tenant", "name", "admin", "configured", "site", "feed", "published", "inquiry"];
  const tenant = query.get("tenant") || "WS-001";
  const inquiry = group === "crm/03" && query.has("inquiry") && siteInquiries(tenant).find(query.get("inquiry"));
  const paramsByGroup = {
    "crm/03": ["client", "agent", "deal", "stage", "created", "channel", "lot", ...workspaceKeys],
    "crm/04": ["client", "role", "contactChannel", "agent", "created", "rooms", "area", "budget", "request"],
    "crm/05": ["client", "slot"],
    "crm/06": [],
    "crm/08": ["client", "selection", "lot", "created"]
  };

  const options = {
    agent: ["common.annaLebedeva", "common.mikhailOrlov", "catalog.marinaSokolova", "nav.elenaKotova", "nav.superadmin", "nav.olegMironov"],
    stage: ["common.transaction", "common.viewing", "screen.s3.closed", "screen.s3.newLead", "screen.s3.reservationDeposit", "screen.s3.shortlisting"],
    channel: ["common.telegram", "screen.s17.title", "screen.s3_2.phone", "screen.s4_2.whatsapp", "screen.s6.voip"],
    contactChannel: ["common.telegram", "screen.s3_2.phone", "screen.s4_2.whatsapp"],
    role: ["common.agent", "common.buyer", "screen.s12_2.departmentManager", "screen.s4.businessPartner", "screen.s4.owner", "screen.s4_2.tenant"]
  };

  function carryParams(destination, names) {
    for (const name of names) {
      for (const value of query.getAll(name)) destination.append(name, value);
    }
  }

  if (inquiry) {
    const customer = document.querySelector("input[name=client]");
    const price = Number(inquiry.price) > 0 ? i18n.money(inquiry.price) : i18n.t("inbox.unknownPrice");
    const property = inquiry.lot ? inquiry.subject : i18n.t("inbox.noProperty");
    const assigned = inquiry.agent || document.body.dataset.crmUser;
    if (customer) {
      customer.value = inquiry.buyer;
      const {lot, agent, deal} = customer.form.elements;
      lot.replaceChildren(new Option(inquiry.lot ? property + " · " + price : property, inquiry.lot || ""));
      deal.value = "DL-" + inquiry.receipt.slice(0, 8).toUpperCase();
      const members = tenant === "WS-001" ? Object.entries(crmPeople).filter(([, person]) => !person.client)
        : [[document.body.dataset.crmUser, {name: {oleg: "nav.olegMironov", superadmin: "nav.superadmin"}[document.body.dataset.crmUser] || "common.annaLebedeva"}]];
      agent.replaceChildren(...members.map(([id, person]) => new Option(i18n.t(person.name), person.name, false, id === assigned)));
    }
    const buyer = document.querySelector("dd > a[href*='04.01-client-card']");
    if (buyer) {
      buyer.href = document.querySelector(".screen-parent").href;
      buyer.title = i18n.t("inbox.return");
    }
    const caption = document.querySelector("dd > a[href*='02-objects']");
    if (caption) {
      caption.textContent = property;
      if (tenant === "WS-001" && Object.hasOwn(crmProperties, inquiry.lot)) caption.hash = inquiry.lot;
      else caption.removeAttribute("href");
      document.querySelector("[data-i18n='screen.s3_1.commissionForecast']").closest("section").hidden = true;
    }
    const amount = document.querySelector("dd[data-i18n='common.18400000']");
    if (amount) amount.textContent = price;
  }

  for (const element of document.querySelectorAll("[data-value]")) {
    const field = element.dataset.value;
    const value = query.get(field);
    if (value) element.textContent = options[field] ? i18n.choice(value, options[field]) : value;
    if (field === "agent" && element.closest("dd")) {
      const member = Object.entries(crmPeople).find(([, person]) => !person.client && element.textContent === i18n.t(person.name));
      if (member) element.replaceChildren(staffButton(member[0]));
    }
  }
  const created = query.get("created") === "yes";
  for (const node of document.querySelectorAll("[data-created-only]")) node.hidden = !created;
  for (const node of document.querySelectorAll("[data-existing-only]")) node.hidden = created;

  const clientRequests = [
    {id: "park", title: "crm.requestNearPark", budget: 19000000, area: 38, rooms: 1},
    {id: "family", title: "crm.requestThreeRooms", budget: 29000000, area: 75, rooms: 3}
  ];

  if (screen === "crm/04.01") {
    const selected = query.getAll("agent").filter(Boolean);
    const assigned = selected.length ? selected : ["anna", ...(created ? [] : ["mikhail"])];
    const members = Object.entries(crmPeople).filter(([, person]) => !person.client);
    const staff = document.querySelector("#client-staff");
    const seen = new Set();
    for (const value of assigned) {
      const member = members.find(([id, person]) => id === value || i18n.choice(value, [person.name]) === i18n.t(person.name));
      const key = member?.[0] || value;
      if (seen.has(key)) continue;
      seen.add(key);
      const item = document.createElement("li");
      if (member) item.append(staffButton(member[0]));
      else item.textContent = value;
      staff.append(item);
    }
    if (!created) {
      const requests = document.querySelector("#client-requests");
      const numbers = new Intl.NumberFormat(i18n.localeTag);
      for (const request of clientRequests) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = "../../crm/04-clients/04.03-client-request.html?request=" + request.id;
        const title = document.createElement("strong");
        title.textContent = i18n.t(request.title);
        const meta = document.createElement("span");
        meta.className = "subline";
        meta.textContent = i18n.t("crm.requestCriteria", {price: i18n.money(request.budget), area: numbers.format(request.area)});
        const status = document.createElement("span");
        status.className = "status";
        status.dataset.status = "published";
        status.textContent = i18n.t("screen.s4_1.inProgress");
        link.append(title, meta, status);
        item.append(link);
        requests.append(item);
      }
    }
  }

  for (const link of document.querySelectorAll("main a[href]")) {
    if (link.classList.contains("screen-parent")) continue;
    if (link.getAttribute("href").startsWith("#")) continue;
    const url = new URL(link.href);
    const targetScreen = screenByPath.get(url.pathname)?.id;
    if (!targetScreen || url.origin !== designRoot.origin) continue;
    if (targetScreen === "site/01.04" && group === "crm/08") carryParams(url.searchParams, ["selection", "lot"]);
    else if (targetScreen.startsWith(group + ".")) carryParams(url.searchParams, paramsByGroup[group].filter(name => !url.searchParams.has(name)));
    else if (targetScreen === "crm/05.02") carryParams(url.searchParams, ["client", "agent", "lot", ...workspaceKeys]);
    else if (["crm/08.02", "crm/04.01"].includes(targetScreen)) carryParams(url.searchParams, ["client"]);
    link.href = url.href;
  }

  if (screen === "crm/04.03") {
    const request = clientRequests.find(item => item.id === query.get("request"));
    if (request) {
      document.querySelector("[data-request-caption]").textContent = "· " + i18n.t(request.title);
      const form = document.querySelector(".crm-form");
      for (const field of ["budget", "area", "rooms"]) form.elements[field].value = request[field];
    }
  }

  for (const form of document.querySelectorAll("form")) {
    for (const input of form.querySelectorAll("input[name], select[name]")) {
      const value = query.get(input.name);
      if (value && input.type !== "hidden" && input.type !== "checkbox" && input.name !== "stage" && input.name !== "slot") {
        if (input.tagName === "SELECT" && options[input.name]) {
          const label = i18n.choice(value, options[input.name]);
          const matched = Array.from(input.options).find(option => option.textContent === label);
          if (matched) input.value = matched.value;
        } else {
          input.value = value;
        }
      }
    }
    for (const key of (form.dataset.forward || "").split(" ").filter(Boolean)) {
      if (!query.has(key) || form.elements.namedItem(key)) continue;
      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = key;
      hidden.value = query.get(key);
      form.append(hidden);
    }
    if (form.hasAttribute("action")) {
      form.addEventListener("submit", event => {
        if (event.defaultPrevented) return;
        event.preventDefault();
        const data = new URLSearchParams(new FormData(form));
        if (inquiry) carryParams(data, [...workspaceKeys, "lot"].filter(key => !data.has(key)));
        const url = new URL(form.getAttribute("action"), location.href);
        url.search = data.toString();
        location.href = i18n.link(url);
      });
    }
  }

  if (screen === "crm/04.04") {
    const budget = Number(query.get("budget") || 19000000);
    const area = Number(query.get("area") || 38);
    const rooms = Number(query.get("rooms") || 1);
    let visible = 0;
    for (const item of document.querySelectorAll("[data-match-price]")) {
      const eligible = Number(item.dataset.matchPrice) <= budget &&
        Number(item.dataset.matchArea) >= area && Number(item.dataset.matchRooms) >= rooms;
      item.hidden = !eligible;
      if (eligible) visible++;
    }
    document.querySelector("#match-count").textContent = (i18n.t("crm.matchingProperties") + " ") + visible;
    document.querySelector("#no-matches").hidden = visible > 0;
  }

  const chat = document.querySelector("#chat-form");
  if (chat) {
    function appendMessage(message) {
      if (!message) return;
      const item = document.createElement("li");
      item.className = "outgoing";
      const sender = document.createElement("strong");
      sender.textContent = i18n.t("crm.senderNow", {name: i18n.t(crmPeople[document.body.dataset.crmUser]?.name || "nav.administrator")});
      const body = document.createElement("p");
      body.textContent = message;
      item.append(sender, body);
      document.querySelector("#chat-history").append(item);
      document.querySelector("#chat-result").textContent = i18n.t("crm.replyAddedToTheLocalConversation");
    }
    if (query.has("message")) appendMessage(query.get("message").trim().slice(0, 500));
    chat.addEventListener("submit", event => {
      event.preventDefault();
      appendMessage(chat.elements.message.value.trim());
      chat.reset();
    });
  }

  const channel = document.querySelector("#channel-form");
  if (channel) {
    channel.addEventListener("submit", event => {
      event.preventDefault();
      document.querySelector("#channel-result").textContent = i18n.t("crm.channelReady", {channel: channel.elements.channel.selectedOptions[0].textContent, name: channel.elements.name.value});
    });
  }

  const selected = query.getAll("lot");
  for (const item of document.querySelectorAll("[data-selected-lot]")) {
    item.hidden = selected.length > 0 && !selected.includes(item.dataset.selectedLot);
  }
  const selection = document.querySelector("#selection-form");
  if (selection) {
    const choices = [...selection.querySelectorAll('[name="lot"]')];
    function validateSelection() {
      choices[0].setCustomValidity(choices.some(item => item.checked) ? "" : i18n.t("crm.selectAtLeastOneProperty"));
    }
    selection.addEventListener("change", validateSelection);
    validateSelection();
  }
  const share = document.querySelector("#collection-url");
  if (share) {
    share.value = document.querySelector('a[href*="01.04-public-selection"]').href;
    document.querySelector("#copy-selection").addEventListener("click", async () => {
      const result = document.querySelector("#copy-result");
      try {
        await navigator.clipboard.writeText(share.value);
        result.textContent = i18n.t("crm.linkCopied");
      } catch {
        share.focus();
        share.select();
        result.textContent = i18n.t("crm.linkSelectedUseYourKeyboardShortcutToCopy");
      }
    });
  }
})();
