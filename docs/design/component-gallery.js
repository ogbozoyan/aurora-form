(() => {
  const gallery = document.querySelector("#gallery");
  const search = document.querySelector("#gallery-search");
  const groups = [...gallery.querySelectorAll(".sample-group")];
  const specimens = [...gallery.querySelectorAll(".specimen")];
  const t = i18n.t;

  function normalize(value) {
    return value.trim().toLocaleLowerCase(i18n.localeTag).replaceAll("ё", "е");
  }

  function filterGallery() {
    const query = normalize(search.value);
    let count = 0;
    for (const group of groups) {
      const groupMatches = normalize(t(group.querySelector("h2").dataset.i18n)).includes(query);
      let visible = 0;
      for (const card of group.querySelectorAll(".specimen")) {
        card.hidden = !groupMatches && !normalize(t(card.querySelector("h3").dataset.i18n)).includes(query);
        if (!card.hidden) visible++;
      }
      group.hidden = visible === 0;
      group.querySelector(".sample-total").textContent = visible;
      count += visible;
    }
    document.querySelector("#gallery-matches").textContent = query ? t("gallery.matches", {count, total: specimens.length}) : "";
    document.querySelector("#gallery-empty").hidden = count !== 0;
  }

  function clearSearch() {
    search.value = "";
    filterGallery();
  }

  search.addEventListener("input", filterGallery);
  document.querySelector("#gallery-reset").addEventListener("click", () => {
    clearSearch();
    search.focus();
  });
  document.addEventListener("click", event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor && document.getElementById(anchor.hash.slice(1))?.closest("[hidden]")) clearSearch();
  });

  function sample(id) {
    return document.getElementById("sample-" + id);
  }

  function report(card, message) {
    let output = card.querySelector("output");
    if (!output) {
      output = document.createElement("output");
      card.querySelector(".sample-stage").append(output);
    }
    output.textContent = message;
    return output;
  }

  const address = document.querySelector("#dialog-editor input");
  function saveAddress() {
    address.defaultValue = address.value;
    sample("editor").querySelector(".sample-window small").textContent = address.value;
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (address.value !== address.defaultValue) saveAddress();
  });
  const dialogMessages = {
    "dialog-editor": "catalog.saved",
    "dialog-form": "gallery.inviteSent",
    "dialog-confirm": "gallery.confirmed",
    "dialog-dangerDialog": "gallery.removed",
    "dialog-unsaved": "gallery.discarded"
  };
  for (const button of gallery.querySelectorAll("[data-cancel-dialog]")) {
    button.addEventListener("click", () => button.closest("dialog").close("cancel"));
  }
  for (const trigger of gallery.querySelectorAll("[data-dialog]")) {
    const dialog = document.getElementById(trigger.dataset.dialog);
    trigger.addEventListener("click", () => {
      dialog.returnValue = "";
      trigger.focus({preventScroll: true});
      dialog.showModal();
      dialog.addEventListener("close", () => {
        if (dialog.returnValue === "accept") {
          if (dialog.id === "dialog-editor") saveAddress();
          report(trigger.closest(".specimen"), t(dialogMessages[dialog.id]));
        } else {
          dialog.querySelector("form").reset();
        }
      }, {once: true});
    });
  }

  function positionPopover(popover) {
    const trigger = gallery.querySelector('[popovertarget="' + popover.id + '"]');
    const bounds = trigger.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    popover.style.left = Math.max(8, Math.min(bounds.left, width - popover.offsetWidth - 8)) + "px";
    const top = bounds.bottom + 4 + popover.offsetHeight < height ? bounds.bottom + 4 : bounds.top - popover.offsetHeight - 4;
    popover.style.top = Math.max(8, top) + "px";
  }

  for (const popover of gallery.querySelectorAll("[popover]")) {
    popover.addEventListener("toggle", () => {
      if (popover.matches(":popover-open")) positionPopover(popover);
    });
  }
  function reposition() {
    gallery.querySelectorAll(":popover-open").forEach(positionPopover);
  }
  window.addEventListener("resize", reposition);
  window.addEventListener("scroll", reposition, {passive: true});
  sample("context").addEventListener("contextmenu", event => {
    event.preventDefault();
    sample("context").querySelector("button").focus();
    document.getElementById("pop-context").showPopover();
  });

  const tooltip = sample("tooltip").querySelector(".sample-tooltip");
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") tooltip.dataset.dismissed = "";
  });
  for (const name of ["pointerenter", "focusin"]) tooltip.addEventListener(name, () => delete tooltip.dataset.dismissed);

  const archive = sample("toast").querySelector("[data-archive]");
  const snack = sample("toast").querySelector(".sample-snack");
  let toastTimeout;
  function dismissToast() {
    clearTimeout(toastTimeout);
    snack.hidden = true;
    archive.disabled = false;
  }
  function startToastTimer() {
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(dismissToast, 7000);
  }
  archive.addEventListener("click", () => {
    archive.disabled = true;
    snack.hidden = false;
    startToastTimer();
  });
  snack.addEventListener("focusin", () => clearTimeout(toastTimeout));
  snack.addEventListener("pointerenter", () => clearTimeout(toastTimeout));
  snack.addEventListener("pointerleave", () => { if (!snack.matches(":focus-within")) startToastTimer(); });
  snack.addEventListener("focusout", startToastTimer);
  snack.querySelector("[data-undo]").addEventListener("click", () => {
    dismissToast();
    archive.focus();
  });

  const photos = [
    ["af-1042-living-780.webp", "guide.livingRoomOfTheSampleApartment"],
    ["af-1031.webp", "guide.diningRoom"],
    ["af-1038.webp", "guide.building"]
  ];
  let currentPhoto = 0;
  for (const button of gallery.querySelectorAll("[data-photo]")) {
    button.addEventListener("click", () => {
      currentPhoto = (currentPhoto + Number(button.dataset.photo) + photos.length) % photos.length;
      const [file, alt] = photos[currentPhoto];
      const dialog = button.closest("dialog");
      const image = dialog.querySelector(".lightbox-photo");
      image.src = "assets/" + file;
      image.alt = t(alt);
      dialog.querySelector("output").textContent = (currentPhoto + 1) + " / " + photos.length;
    });
  }

  for (const button of gallery.querySelectorAll("[data-copy]")) {
    button.addEventListener("click", async () => {
      let key = "gallery.copied";
      try { await navigator.clipboard.writeText("AF-1042"); } catch { key = "gallery.copyFailed"; }
      report(button.closest(".specimen"), t(key));
    });
  }
  gallery.querySelector("[data-save]").addEventListener("click", () => report(sample("primary"), t("catalog.saved")));
  for (const clear of gallery.querySelectorAll("[data-clear-field]")) {
    clear.addEventListener("click", () => {
      const input = clear.closest(".specimen").querySelector("input");
      input.value = "";
      clear.closest(".specimen").querySelector("output")?.replaceChildren();
      input.focus();
    });
  }

  function togglePair(first, second) {
    first.addEventListener("click", () => {
      first.hidden = true;
      second.hidden = false;
      second.focus();
    });
    second.addEventListener("click", () => {
      second.hidden = true;
      first.hidden = false;
      first.focus();
    });
  }
  for (const button of gallery.querySelectorAll("[data-remove]")) togglePair(button, button.nextElementSibling);
  const windowButtons = sample("windowButtons").querySelector(".sample-row");
  const reopen = sample("windowButtons").querySelector("[data-reopen-preview]");
  windowButtons.querySelector("[data-close-preview]").addEventListener("click", () => {
    windowButtons.hidden = true;
    reopen.hidden = false;
    reopen.focus();
  });
  reopen.addEventListener("click", () => {
    reopen.hidden = true;
    windowButtons.hidden = false;
    windowButtons.querySelector("button").focus();
  });

  for (const id of ["choice", "segment", "cover"]) {
    const card = sample(id);
    const options = [...card.querySelectorAll("[aria-pressed]")];
    for (const option of options) option.addEventListener("click", () => {
      options.forEach(peer => peer.setAttribute("aria-pressed", String(peer === option)));
      if (id === "cover") report(card, option.getAttribute("aria-label"));
    });
  }
  const opaque = document.querySelector("#opaque-panels");
  const demoOpaque = sample("switch").querySelector("input");
  function syncOpacity() { demoOpaque.checked = opaque.checked; }
  document.addEventListener("DOMContentLoaded", syncOpacity);
  new MutationObserver(syncOpacity).observe(document.documentElement, {attributes: true, attributeFilter: ["data-opaque-panels"]});
  demoOpaque.addEventListener("change", () => {
    opaque.checked = demoOpaque.checked;
    opaque.dispatchEvent(new Event("change", {bubbles: true}));
  });

  const sampleProperties = {"AF-1042": "common.northParkApartments", "AF-1031": "common.mayakQuarter"};

  function findProperty(field) {
    const card = field.closest(".specimen");
    const result = report(card, "");
    const id = field.value.trim().toUpperCase();
    if (Object.hasOwn(sampleProperties, id)) {
      const link = document.createElement("a");
      link.href = "crm/02-objects/02-objects.html#" + id;
      link.textContent = t(sampleProperties[id]);
      result.replaceChildren(link);
    } else result.textContent = field.value ? t("gallery.label.noMatchingProperty") : "";
  }
  const lookup = gallery.querySelector("[data-lookup]");
  lookup.addEventListener("input", () => findProperty(lookup));
  gallery.querySelector("[data-find-property]").addEventListener("click", () => findProperty(sample("buttonGroup").querySelector("input")));
  for (const input of gallery.querySelectorAll("[data-list-search]")) {
    const card = input.closest(".specimen");
    input.addEventListener("input", () => {
      let count = 0;
      for (const link of card.querySelectorAll(".sample-stack a")) {
        link.hidden = !normalize(link.textContent).includes(normalize(input.value));
        if (!link.hidden) count++;
      }
      report(card, count ? "" : t("property.noResults"));
    });
  }
  const price = document.getElementById("sample-price");
  const priceError = document.getElementById("sample-price-error");
  const groupSpace = " ";

  function formatPrice() {
    const value = price.value;
    const compact = value.replace(/\s/g, "").replace(/^₽|₽$/g, "");
    const commaGroups = /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(compact) &&
      (compact.includes(".") || compact.indexOf(",") !== compact.lastIndexOf(",") || i18n.language === "en");
    const number = commaGroups ? compact.replaceAll(",", "") : compact.replace(",", ".");
    const valid = /^\d*(\.\d*)?$/.test(number);
    priceError.hidden = valid;
    price.setCustomValidity(valid ? "" : t("gallery.priceFormat"));
    price.setAttribute("aria-invalid", String(!valid));
    if (!valid) return;

    const [digits, fraction] = number.split(".");
    const addZero = !digits && fraction !== undefined;
    const integer = addZero ? "0" : digits;
    const firstGroup = integer.length % 3 || 3;
    const groups = [integer.slice(0, firstGroup), ...(integer.slice(firstGroup).match(/\d{3}/g) || [])];
    const formatted = groups.join(groupSpace) + (fraction === undefined ? "" : "." + fraction);
    if (value === formatted) return;

    function caretAfterFormat(position) {
      const ignored = commaGroups ? /[\s₽,]/g : /[\s₽]/g;
      let remaining = value.slice(0, position).replace(ignored, "").length + Number(addZero);
      let offset = 0;
      while (remaining > 0 && offset < formatted.length) {
        if (formatted[offset] !== groupSpace) remaining--;
        offset++;
      }
      return offset;
    }
    const start = caretAfterFormat(price.selectionStart);
    const end = caretAfterFormat(price.selectionEnd);
    const direction = price.selectionDirection;
    price.value = formatted;
    price.setSelectionRange(start, end, direction);
  }

  price.addEventListener("beforeinput", event => {
    const caret = price.selectionStart;
    if (caret !== price.selectionEnd) return;
    if (event.inputType === "deleteContentBackward" && price.value[caret - 1] === groupSpace) {
      price.setSelectionRange(caret - 1, caret - 1);
    } else if (event.inputType === "deleteContentForward" && price.value[caret] === groupSpace) {
      price.setSelectionRange(caret + 1, caret + 1);
    }
  });
  price.addEventListener("input", event => { if (!event.isComposing) formatPrice(); });
  price.addEventListener("compositionend", formatPrice);
  price.addEventListener("blur", () => {
    if (price.validity.valid) {
      price.value = price.value.replaceAll(groupSpace, "").replace(/^0+(?=\d)/, "").replace(/\.$/, "");
      formatPrice();
    }
  });
  const propertyInput = document.getElementById("sample-property-input");
  const noProperty = document.getElementById("sample-property-empty");
  bindCombobox(propertyInput, value => {
    const query = normalize(value);
    const options = Object.entries(sampleProperties).map(([id, name]) => ({title: t(name), detail: id}));
    const selected = options.find(option => normalize(option.title) === query);
    const matches = selected ? options : options.filter(option => normalize(option.title + " " + option.detail).includes(query));
    if (selected) selected.current = true;
    else if (query && matches.length === 1) matches[0].current = true;
    noProperty.hidden = matches.length > 0;
    return matches;
  }, option => {
    propertyInput.value = option.title;
    propertyInput.dispatchEvent(new Event("change", {bubbles: true}));
  }, list => {
    const bounds = propertyInput.getBoundingClientRect();
    list.toggleAttribute("data-above", bounds.bottom + list.offsetHeight + 5 > window.innerHeight && bounds.top > list.offsetHeight);
  });
  propertyInput.addEventListener("blur", () => { noProperty.hidden = true; });
  propertyInput.addEventListener("keydown", event => {
    if (event.key === "Escape") noProperty.hidden = true;
  });

  const password = sample("password").querySelector('input[type=password]');
  gallery.querySelector("[data-show-password]").addEventListener("change", event => {
    password.type = event.target.checked ? "text" : "password";
  });

  const all = gallery.querySelector("[data-all]");
  const children = [...gallery.querySelectorAll("[data-child]")];
  function updateSelection() {
    all.checked = children.every(child => child.checked);
    all.indeterminate = !all.checked && children.some(child => child.checked);
  }
  all.addEventListener("change", () => {
    for (const child of children) {
      child.checked = all.checked;
      child.dispatchEvent(new Event("input", {bubbles: true}));
    }
    updateSelection();
  });
  children.forEach(child => child.addEventListener("change", updateSelection));
  updateSelection();

  const zoom = gallery.querySelector("[data-zoom]");
  zoom.addEventListener("input", () => {
    zoom.style.setProperty("--range-fill", (zoom.valueAsNumber - zoom.min) / (zoom.max - zoom.min) * 100 + "%");
    zoom.setAttribute("aria-valuetext", zoom.value + "%");
    report(sample("slider"), zoom.value + "%");
  });
  const lower = gallery.querySelector('[data-bound="min"]');
  const upper = gallery.querySelector('[data-bound="max"]');
  for (const input of [lower, upper]) input.addEventListener("input", () => {
    if (lower.valueAsNumber > upper.valueAsNumber) input.value = input === lower ? upper.value : lower.value;
    lower.parentElement.style.setProperty("--price-min", (lower.valueAsNumber * 2) + "%");
    upper.parentElement.style.setProperty("--price-max", (upper.valueAsNumber * 2) + "%");
    report(sample("range"), t("gallery.priceRange", {min: lower.value, max: upper.value}));
  });
  const start = gallery.querySelector("[data-start]");
  const end = gallery.querySelector("[data-end]");
  function updatePeriod() {
    end.min = start.value;
    if (end.validity.rangeUnderflow) end.value = start.value;
  }
  for (const input of [start, end]) input.addEventListener("input", updatePeriod);
  const upload = gallery.querySelector("[data-upload]");
  function showFile(file) {
    if (file) report(sample("upload"), file.type.startsWith("image/") ? file.name : t("gallery.fileWrong"));
  }
  upload.addEventListener("change", () => showFile(upload.files[0]));
  const drop = upload.closest("label");
  drop.addEventListener("dragover", event => event.preventDefault());
  drop.addEventListener("drop", event => {
    event.preventDefault();
    showFile(event.dataTransfer.files[0]);
  });
  const attachment = sample("attachment");
  const fileRow = attachment.querySelector(".sample-row");
  const retry = attachment.querySelector("[data-file-retry]");
  const remove = attachment.querySelector("[data-remove-file]");
  const restore = attachment.querySelector("[data-restore-file]");
  retry.addEventListener("click", () => {
    const badge = fileRow.querySelector(".status");
    badge.dataset.status = "published";
    badge.textContent = t("gallery.fileOk");
    retry.hidden = true;
  });
  remove.addEventListener("click", () => {
    fileRow.hidden = retry.hidden = remove.hidden = true;
    restore.hidden = false;
    restore.focus();
  });
  restore.addEventListener("click", () => {
    fileRow.hidden = remove.hidden = false;
    retry.hidden = fileRow.querySelector(".status").dataset.status === "published";
    restore.hidden = true;
    remove.focus();
  });
  function bindValidation(selector, errorId, valid) {
    const field = gallery.querySelector(selector);
    field.addEventListener("input", () => {
      const ok = valid(field);
      field.setAttribute("aria-invalid", String(!ok));
      document.getElementById(errorId).hidden = ok;
    });
  }
  bindValidation("[data-id-format]", "sample-format-error", field => /^AF-\d{4}$/i.test(field.value));
  bindValidation("[data-email-error]", "sample-email-error", field => field.value && field.validity.valid);
  for (const field of sample("errors").querySelectorAll("input")) {
    const link = sample("errors").querySelector('a[href="#' + field.id + '"]');
    function update() {
      link.hidden = field.validity.valid;
      field.setAttribute("aria-invalid", String(!field.validity.valid));
    }
    field.addEventListener("input", update);
    update();
  }

  i18n.mount(gallery.querySelector("[data-sample-language]"));
  const productContexts = {
    crm: ["screen.s1_4.auroraCrm", "gallery.label.overview", "crm/01-overview/01-overview.html"],
    platform: ["brand.form", "screen.s16.title", "platform/02-backoffice/02-backoffice.html"],
    site: ["common.northPark", "screen.s17.title", "site/01-agency-site/01-agency-site.html"]
  };
  const productBar = sample("appBar").querySelector(".sample-appbar");
  const contexts = [...gallery.querySelectorAll("[data-app-context]")];
  for (const button of contexts) button.addEventListener("click", () => {
    const [brand, section, href] = productContexts[button.dataset.appContext];
    productBar.querySelector("strong").textContent = t(brand);
    const link = productBar.querySelector("a");
    link.textContent = t(section);
    link.href = href;
    contexts.forEach(peer => peer.setAttribute("aria-pressed", String(peer === button)));
  });

  const tabs = [...gallery.querySelectorAll('[role="tab"]')];
  function activateTab(tab) {
    for (const peer of tabs) {
      peer.tabIndex = peer === tab ? 0 : -1;
      peer.setAttribute("aria-selected", String(peer === tab));
      document.getElementById(peer.getAttribute("aria-controls")).hidden = peer !== tab;
    }
    tab.focus();
  }
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => activateTab(tab));
    tab.addEventListener("keydown", event => {
      const next = {ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1};
      if (Object.hasOwn(next, event.key)) {
        event.preventDefault();
        activateTab(tabs[next[event.key]]);
      }
    });
  }
  gallery.querySelector("[data-load-more]").addEventListener("click", event => {
    event.target.previousElementSibling.hidden = false;
    event.target.previousElementSibling.querySelector("a").focus();
    event.target.hidden = true;
  });

  gallery.querySelector("[data-columns]").addEventListener("change", event => {
    for (const cell of sample("columns").querySelectorAll("tr > :last-child")) cell.hidden = !event.target.checked;
  });
  gallery.querySelector("[data-density]").addEventListener("change", event => {
    sample("density").querySelector("table").classList.toggle("compact", event.target.checked);
  });
  gallery.querySelector("[data-sort]").addEventListener("click", event => {
    const header = event.target.closest("th");
    const asc = header.getAttribute("aria-sort") !== "ascending";
    header.setAttribute("aria-sort", asc ? "ascending" : "descending");
    event.target.textContent = t("gallery.label.id") + (asc ? " ↑" : " ↓");
    const body = sample("sort").querySelector("tbody");
    body.append(...[...body.rows].sort((a, b) => a.cells[0].textContent.localeCompare(b.cells[0].textContent) * (asc ? 1 : -1)));
  });
  const bulk = sample("bulk");
  const bulkAction = bulk.querySelector("[data-bulk-action]");
  bulk.addEventListener("change", () => { bulkAction.disabled = !bulk.querySelector(":checked"); });
  bulkAction.addEventListener("click", () => {
    const checked = bulk.querySelectorAll(":checked");
    report(bulk, t("gallery.bulkDone", {count: checked.length}));
    for (const box of checked) {
      box.checked = false;
      box.closest("label").hidden = true;
    }
    bulkAction.disabled = true;
  });
  sample("filters").querySelector("select").addEventListener("change", event => {
    const index = event.target.selectedIndex;
    for (const result of sample("filters").querySelectorAll("[data-filter-row]")) result.hidden = index > 0 && index !== Number(result.dataset.filterRow);
  });
  sample("savedView").querySelector("select").addEventListener("change", event => {
    sample("savedView").querySelector("[data-view-row]").hidden = event.target.selectedIndex > 0;
  });
  gallery.querySelector("[data-count-search]").addEventListener("input", event => {
    const count = ["AF-1042", "AF-1031"].filter(id => id.includes(event.target.value.trim().toUpperCase())).length;
    report(sample("resultCount"), t("gallery.count", {count}));
  });
  gallery.querySelector("[data-clear-filters]").addEventListener("click", event => {
    event.target.hidden = true;
    sample("emptyFilters").querySelector("strong").textContent = t("common.northParkApartments");
  });
  gallery.querySelector("[data-retry]").addEventListener("click", event => {
    event.target.hidden = true;
    sample("retry").querySelector(".sample-banner").hidden = true;
    report(sample("retry"), t("common.northParkApartments"));
  });
  const calendar = gallery.querySelector("[data-calendar-grid]");
  const calendarButtons = [...gallery.querySelectorAll("[data-calendar]")];
  const weekday = new Intl.DateTimeFormat(i18n.localeTag, {weekday: "short"});
  const month = new Intl.DateTimeFormat(i18n.localeTag, {month: "long", year: "numeric"});
  function showCalendar(view) {
    calendar.replaceChildren();
    calendar.dataset.view = view;
    const date = new Date(2026, 11, 10);
    const caption = document.createElement("strong");
    caption.textContent = view === "day" ? date.toLocaleDateString(i18n.localeTag, {day: "numeric", month: "long"}) : month.format(date);
    calendar.append(caption);
    if (view === "day") {
      for (const label of ["13:00", "14:00 · " + t("common.viewing"), "15:00"]) {
        const slot = document.createElement("span");
        slot.textContent = label;
        calendar.append(slot);
      }
    } else {
      for (let day = 7; day < 14; day++) {
        const label = document.createElement("small");
        label.textContent = weekday.format(new Date(2026, 11, day));
        calendar.append(label);
      }
      const start = view === "week" ? 7 : 1;
      const end = view === "week" ? 13 : 31;
      for (let day = start; day <= end; day++) {
        const cell = document.createElement("span");
        cell.textContent = day;
        if (day === 1) cell.style.gridColumnStart = 2;
        if (day === 10) cell.className = "sample-booked";
        calendar.append(cell);
      }
      const legend = document.createElement("small");
      legend.className = "sample-calendar-legend";
      legend.textContent = t("gallery.label.1400Viewing");
      calendar.append(legend);
    }
    calendarButtons.forEach(peer => peer.setAttribute("aria-pressed", String(peer.dataset.calendar === view)));
  }
  calendarButtons.forEach(button => button.addEventListener("click", () => showCalendar(button.dataset.calendar)));
  showCalendar("day");

  sample("slot").querySelector("select").addEventListener("change", event => {
    sample("slot").querySelector(".sample-banner").hidden = event.target.selectedIndex !== 0;
  });
  gallery.querySelector("[data-chat]").addEventListener("submit", event => {
    event.preventDefault();
    const field = event.target.querySelector("input");
    if (!field.value.trim()) return;
    const message = document.createElement("span");
    message.className = "sample-bubble";
    message.textContent = field.value;
    event.target.before(message);
    field.value = "";
    field.focus();
  });
  gallery.querySelector("[data-inquiry]").addEventListener("submit", event => {
    event.preventDefault();
    report(sample("publicForm"), t("gallery.receipt"));
    event.target.reset();
  });
})();
