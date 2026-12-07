(() => {
  const query = new URLSearchParams(location.search);
  const screen = document.body.dataset.screen;
  const group = screen.split(".")[0];
  const paramsByGroup = {
    3: ["client", "agent", "deal", "stage", "created", "channel"],
    4: ["client", "role", "contactChannel", "agent", "created", "rooms", "area", "budget"],
    5: ["client", "slot"],
    6: [],
    8: ["client", "selection", "lot", "created"]
  };

  function carryParams(destination, names) {
    for (const name of names) {
      for (const value of query.getAll(name)) destination.append(name, value);
    }
  }

  for (const element of document.querySelectorAll("[data-value]")) {
    const value = query.get(element.dataset.value);
    if (value) element.textContent = value;
  }
  const created = query.get("created") === "yes";
  for (const node of document.querySelectorAll("[data-created-only]")) node.hidden = !created;
  for (const node of document.querySelectorAll("[data-existing-only]")) node.hidden = created;

  for (const link of document.querySelectorAll("main a[href]")) {
    if (link.closest(".case-nav") || link.classList.contains("screen-parent")) continue;
    const target = link.getAttribute("href");
    const targetScreen = target.match(/^(\d+(?:\.\d+)?)-/)?.[1];
    if (!targetScreen) continue;
    const sameGroup = targetScreen.startsWith(group + ".");
    const url = new URL(target, location.href);
    if (targetScreen === "17.4" && group === "8") carryParams(url.searchParams, ["selection", "lot"]);
    else if (sameGroup) carryParams(url.searchParams, paramsByGroup[group]);
    else if (targetScreen === "8.2" || targetScreen === "4.1" || targetScreen === "5.2") carryParams(url.searchParams, ["client"]);
    link.href = url.href;
  }

  for (const form of document.querySelectorAll("form")) {
    for (const input of form.querySelectorAll("input[name], select[name]")) {
      const value = query.get(input.name);
      if (value && input.type !== "hidden" && input.type !== "checkbox" && input.name !== "stage" && input.name !== "slot") {
        input.value = value;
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
        const occupied = ["11:00", "13:00"].includes(data.get("slot"));
        const target = form.hasAttribute("data-booking") && occupied ? "5.3-viewing-conflict.html" : form.getAttribute("action");
        const url = new URL(target, location.href);
        url.search = data.toString();
        location.href = url.href;
      });
    }
  }

  if (screen === "4.4") {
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
    document.querySelector("#match-count").textContent = "Подходит объектов — " + visible;
    document.querySelector("#no-matches").hidden = visible > 0;
  }

  if (screen === "5.3" && query.get("slot") === "11:00") {
    document.querySelector("#conflict-reason").textContent = "Агент занят в личном календаре с 11:00 до 11:45.";
  }

  const chat = document.querySelector("#chat-form");
  if (chat) {
    function appendMessage(message) {
      if (!message) return;
      const item = document.createElement("li");
      item.className = "outgoing";
      const sender = document.createElement("strong");
      sender.textContent = "Анна · сейчас";
      const body = document.createElement("p");
      body.textContent = message;
      item.append(sender, body);
      document.querySelector("#chat-history").append(item);
      document.querySelector("#chat-result").textContent = "Ответ добавлен в локальную переписку.";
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
      document.querySelector("#channel-result").textContent = channel.elements.channel.value +
        " · «" + channel.elements.name.value + "» готов к приёму обращений в демонстрационном режиме.";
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
      choices[0].setCustomValidity(choices.some(item => item.checked) ? "" : "Выберите хотя бы один объект.");
    }
    selection.addEventListener("change", validateSelection);
    validateSelection();
  }
  const share = document.querySelector("#collection-url");
  if (share) {
    share.value = document.querySelector('a[href*="17.4-public-selection"]').href;
    document.querySelector("#copy-selection").addEventListener("click", async () => {
      const result = document.querySelector("#copy-result");
      try {
        await navigator.clipboard.writeText(share.value);
        result.textContent = "Ссылка скопирована.";
      } catch {
        share.focus();
        share.select();
        result.textContent = "Ссылка выделена. Скопируйте её сочетанием клавиш.";
      }
    });
  }
})();
