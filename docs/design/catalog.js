const catalogHost = document.querySelector("[data-catalog]");
if (catalogHost) catalogHost.innerHTML = `
<section class="catalog-sheets" aria-label="${i18n.t("catalog.propertyCatalog")}">
        <div class="filters" role="search" aria-label="${i18n.t("catalog.searchTheCatalog")}">
          <label>${i18n.t("catalog.searchProperties")}
            <input type="search" id="search" placeholder="${i18n.t("catalog.propertyNameAddressOrId")}" autocomplete="off">
          </label>
          <label>${i18n.t("catalog.publication")}
            <span class="select-chevron"><select id="status-filter">
              <option value="all">${i18n.t("catalog.allStatuses")}</option>
              <option value="published">${i18n.t("common.published")}</option>
              <option value="review">${i18n.t("common.inReview")}</option>
              <option value="draft">${i18n.t("common.draft")}</option>
            </select></span>
          </label>
          <a class="button primary" href="../../crm/02-objects/02.02-object-create.html" aria-label="${i18n.t("catalog.addProperty")}"><span class="wide-label">${i18n.t("catalog.addProperty")}</span><span class="short-label">${i18n.t("catalog.addShort")}</span></a>
        </div>
        <div class="catalog-options">
          <details class="column-picker"><summary><svg aria-hidden="true" viewBox="0 0 20 20"><rect x="2.5" y="4" width="15" height="12" rx="2"/><path d="M8 4v12m5-12v12"/></svg>${i18n.t("catalog.columns")}</summary>
            <fieldset><legend>${i18n.t("catalog.catalogColumns")}</legend>
              <label class="density-label">${i18n.t("catalog.density")}
                <select id="row-density">
                  <option value="regular">${i18n.t("catalog.comfortable")}</option>
                  <option value="compact">${i18n.t("catalog.compact")}</option>
                </select>
              </label>
              <label><input type="checkbox" checked disabled> ${i18n.t("common.property")}</label>
              <div id="column-options"></div>
              <button class="button" type="button" id="reset-columns">${i18n.t("catalog.resetToDefaults")}</button>
            </fieldset>
          </details>
        <details class="catalog-tools"><summary><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M2.5 6h6m4 0h5M2.5 14h2m4 0h9"/><circle cx="10.5" cy="6" r="2"/><circle cx="6.5" cy="14" r="2"/></svg>${i18n.t("catalog.catalogTools")}</summary>
          <div class="button-row"><a href="../../crm/02-objects/02.05-listings.html">${i18n.t("catalog.listings")}</a><a href="../../crm/02-objects/02.06-locations.html">${i18n.t("screen.s2_6.title")}</a><a href="../../crm/02-objects/02.15-saved-view.html">${i18n.t("catalog.savedView")}</a></div>
        </details>
        </div>
        <p class="count" id="result-count" aria-live="polite"></p>
        <div class="table-wrap" id="catalog-table">
          <table>
            <thead><tr id="catalog-columns"><th scope="col">${i18n.t("common.property")}</th></tr></thead>
            <tbody id="property-rows"></tbody>
          </table>
        </div>
        <div class="empty" id="empty" hidden>
          <h2>${i18n.t("catalog.noPropertiesFound")}</h2>
          <p>${i18n.t("catalog.tryAnotherAddressOrIncludeAllPublicationStatuses")}</p>
          <button class="button" id="clear" type="button">${i18n.t("catalog.clearSearchAndFilter")}</button>
        </div>
      </section>
<template id="property-row">
    <tr>
      <td><a class="property-name lot-link"><span class="lot-thumb" aria-hidden="true"></span><span><strong data-field="name"></strong><span class="subline" data-field="address"></span></span></a></td>
    </tr>
  </template>
  <dialog class="drawer" id="property-detail" aria-labelledby="detail-name">
    <header class="drawer-head">
      <span class="spec-label"><span id="detail-agency">${i18n.t("common.northPark")}</span> · <span data-field="id"></span></span>
      <div class="drawer-controls">
        <button type="button" class="glass-action" id="expand-detail" aria-pressed="false">${i18n.t("catalog.expand")}</button>
        <button type="button" class="glass-action icon-close" id="close-detail" aria-label="${i18n.t("catalog.close")}" title="${i18n.t("catalog.close")}" autofocus></button>
      </div>
    </header>
    <div class="drawer-body">
      <p id="save-confirmation" class="creation-notice" role="status" hidden></p>
      <div>
        <span class="status" data-field="publication"></span>
        <h2 data-field="name" id="detail-name"></h2>
        <p class="lead" data-field="address"></p>
      </div>
      <div id="detail-media"></div>
      <div class="price-box">
        <p class="spec-label">${i18n.t("catalog.askingPrice")}</p>
        <p class="amount number" data-field="price"></p>
      </div>
      <section aria-labelledby="details-heading">
        <h3 id="details-heading">${i18n.t("catalog.propertyDetails")}</h3>
        <dl class="facts">
          <div><dt>${i18n.t("common.rooms")}</dt><dd data-field="rooms"></dd></div>
          <div><dt>${i18n.t("common.floorArea")}</dt><dd data-field="area"></dd></div>
          <div><dt>${i18n.t("common.floor")}</dt><dd data-field="floor"></dd></div>
          <div><dt>${i18n.t("common.assignedAgent")}</dt><dd data-property-agent></dd></div>
        </dl>
      </section>
      <p data-field="description"></p>
      <a class="button primary edit-property" id="edit-property" href="#AF-1042/edit">${i18n.t("catalog.edit")}</a>
      <nav class="glass-tools" aria-label="${i18n.t("catalog.propertyActions")}" id="property-actions" hidden><a href="../../crm/02-objects/02.04-media.html">${i18n.t("catalog.media")}</a><a href="../../crm/02-objects/02.05-listings.html">${i18n.t("catalog.listings")}</a><a href="../../crm/02-objects/02.07-price-history.html">${i18n.t("screen.s2_7.title")}</a></nav>
    </div>
    <form id="edit-property-form" hidden>
      <h2 id="edit-title" tabindex="-1">${i18n.t("screen.s2_3.title")}</h2>
      <div class="form-grid">
        <label><span>${i18n.t("catalog.name")}</span><input name="name" required maxlength="90"></label>
        <label><span>${i18n.t("common.address")}</span><input name="address" required maxlength="160"></label>
        <label><span>${i18n.t("common.rooms")}</span><input type="number" min="1" max="30" name="rooms" required></label>
        <label><span>${i18n.t("catalog.totalAreaM")}</span><input type="number" min="1" max="10000" step="0.1" name="area" required></label>
        <label><span>${i18n.t("catalog.price")}</span><input type="number" name="price" required min="1" max="99999999999"></label>
        <label><span>${i18n.t("common.floor")}</span><input name="floor" maxlength="40"></label>
        <label class="edit-description"><span>${i18n.t("catalog.description")}</span><textarea name="description" maxlength="2000" rows="2"></textarea></label>
      </div>
      <button class="button primary" type="submit" id="preview-changes">${i18n.t("catalog.previewChanges")}</button>
    </form>
    <section id="changes-preview" hidden aria-labelledby="changes-title">
      <h2 id="changes-title" tabindex="-1">${i18n.t("catalog.previewChanges")}</h2>
      <p id="changes-count"></p>
      <ul id="changes-list"></ul>
      <p id="save-error" role="alert" hidden></p>
      <div class="button-row">
        <button class="button primary" type="button" id="save-changes">${i18n.t("catalog.saveChanges")}</button>
        <button class="button" type="button" id="back-to-edit">${i18n.t("catalog.backToEditing")}</button>
      </div>
    </section>
  </dialog>
`;

const catalogTenant = new URLSearchParams(location.search).get("tenant") || "WS-001";
const properties = [
  {
    id: "AF-1042",
    photo: "af-1042-living-780.webp", alt: i18n.t("catalog.livingRoomWithABlueSofa"),
    rooms: 2, area: 64.8, price: 18400000, floor: i18n.t("catalog.5Of12"), agent: "anna", status: "published"
  },
  {
    id: "AF-1038",
    photo: "af-1038.webp", alt: i18n.t("catalog.lightColoredApartmentBuildingWithBalconies"),
    rooms: 3, area: 91.2, price: 27900000, floor: i18n.t("catalog.8Of16"), agent: "mikhail", status: "draft"
  },
  {
    id: "AF-1031",
    photo: "af-1031.webp", alt: i18n.t("catalog.diningTableByLargeWindows"),
    rooms: 1, area: 38.4, price: 12600000, floor: i18n.t("catalog.3Of9"), agent: "anna", status: "published"
  },
  {
    id: "AF-1026",
    photo: "af-1026.webp", alt: i18n.t("catalog.cornerTerracesOfAnApartmentBuilding"), description: i18n.t("catalog.theLivingRoomOverlooksTheCourtyard"),
    rooms: 2, area: 54, price: 15950000, floor: i18n.t("catalog.2Of8"), agent: "marina", status: "review"
  },
  {
    id: "AF-1018",
    photo: "af-1018.webp", alt: i18n.t("catalog.lightColoredInteriorStaircase"),
    rooms: 3, area: 81.5, price: 24500000, floor: i18n.t("catalog.7Of11"), agent: "mikhail", status: "published"
  }
].map(property => ({
  ...property,
  name: i18n.t(crmProperties[property.id].name),
  address: i18n.t(crmProperties[property.id].address),
  ...propertyEdits(property.id, catalogTenant).values
}));

const publicationNames = { published: i18n.t("common.published"), review: i18n.t("common.inReview"), draft: i18n.t("common.draft") };
const numberFormat = new Intl.NumberFormat(i18n.localeTag);
const rowTemplate = document.querySelector("#property-row");
const rows = document.querySelector("#property-rows");
const search = document.querySelector("#search");
const statusFilter = document.querySelector("#status-filter");
const detail = document.querySelector("#property-detail");
const columnDefinitions = [
  { key: "area", label: i18n.t("common.floorArea"), initial: true },
  { key: "price", label: i18n.t("common.price"), initial: true },
  { key: "publication", label: i18n.t("catalog.publication"), initial: true },
  { key: "rooms", label: i18n.t("common.rooms") },
  { key: "floor", label: i18n.t("common.floor") },
  { key: "agent", label: i18n.t("common.assignedAgent") }
];
let visibleColumns = columnDefinitions.filter(column => column.initial);

function setupColumns() {
  const member = document.body.dataset.crmUser;
  const key = ["aurora.catalog.columns.v1", designStoragePath, catalogTenant, member === "kotova" ? "elena" : member].join(":");
  const density = document.querySelector("#row-density");
  const sheet = document.querySelector(".catalog-sheets");
  function setDensity(value) {
    density.value = value === "compact" ? "compact" : "regular";
    sheet.dataset.density = density.value;
  }
  try { setDensity(localStorage.getItem(key + ":density")); } catch {}
  density.addEventListener("change", () => {
    setDensity(density.value);
    try { localStorage.setItem(key + ":density", density.value); } catch {}
  });
  const picker = document.querySelector(".column-picker");
  const options = picker.querySelector("#column-options");
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) visibleColumns = columnDefinitions.filter(column => saved.includes(column.key));
  } catch {}
  for (const column of columnDefinitions) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = column.key;
    input.checked = visibleColumns.includes(column);
    label.append(input, " " + column.label);
    options.append(label);
  }
  function applyColumns() {
    const selected = Array.from(options.querySelectorAll(":checked"), input => input.value);
    visibleColumns = columnDefinitions.filter(column => selected.includes(column.key));
    try { localStorage.setItem(key, JSON.stringify(selected)); } catch {}
    filterCatalog();
  }
  options.addEventListener("change", applyColumns);
  picker.querySelector("#reset-columns").addEventListener("click", () => {
    setDensity("regular");
    try { localStorage.removeItem(key + ":density"); } catch {}
    for (const input of options.querySelectorAll("input")) input.checked = columnDefinitions.some(column => column.key === input.value && column.initial);
    applyColumns();
  });
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      picker.open = false;
      picker.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", event => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  });
}

function fillFields(container, property) {
  const fields = {
    ...property,
    agent: i18n.t(crmPeople[property.agent].name),
    area: numberFormat.format(property.area) + (" " + i18n.t("catalog.m")),
    price: i18n.money(property.price),
    publication: publicationNames[property.status]
  };
  for (const node of container.querySelectorAll("[data-field]")) {
    node.textContent = fields[node.dataset.field] ?? "";
    if (node.dataset.field === "description") node.hidden = !property.description;
    if (node.dataset.field === "floor" && node.tagName === "DD") node.parentElement.hidden = !property.floor;
  }
  const status = container.querySelector(".status");
  if (status) status.dataset.status = property.status;
}

function showRows(list) {
  const fragment = document.createDocumentFragment();
  if (detail) {
    const head = document.querySelector("#catalog-columns");
    head.replaceChildren(head.firstElementChild);
    for (const column of visibleColumns) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = column.label;
      head.append(th);
    }
  }
  for (const property of list) {
    const row = rowTemplate.content.cloneNode(true);
    if (detail) {
      for (const column of visibleColumns) {
        const cell = row.firstElementChild.insertCell();
        cell.dataset.column = column.key;
        cell.dataset.label = column.label;
        if (column.key === "publication") {
          const badge = document.createElement("span");
          badge.className = "status";
          badge.dataset.field = column.key;
          cell.append(badge);
        } else if (column.key === "agent") {
          cell.append(staffButton(property.agent));
        } else {
          cell.dataset.field = column.key;
        }
      }
    }
    fillFields(row, property);
    const opener = row.querySelector(".property-name");
    opener.href = (detail ? "" : "../../crm/02-objects/02-objects.html") + "#" + property.id;
    opener.setAttribute("aria-label", property.name);
    const thumb = opener.querySelector(".lot-thumb");
    if (thumb && property.photo) {
      const image = new Image(64, 56);
      image.src = "../../assets/" + property.id.toLowerCase() + "-thumb.webp";
      image.alt = "";
      image.decoding = "async";
      thumb.append(image);
    }
    fragment.append(row);
  }
  rows.replaceChildren(fragment);
}

function filterCatalog() {
  const term = search.value.trim().toLocaleLowerCase(i18n.localeTag);
  const list = properties.filter(property => {
    const text = [property.name, property.address, property.id].join(" ").toLocaleLowerCase(i18n.localeTag);
    return text.includes(term) && (statusFilter.value === "all" || statusFilter.value === property.status);
  });
  showRows(list);
  document.querySelector("#result-count").textContent = i18n.t("catalog.results", {shown: list.length, total: properties.length});
  document.querySelector("#catalog-table").hidden = list.length === 0;
  document.querySelector("#empty").hidden = list.length > 0;
}

function setupEditComparison(form, preview) {
  const original = new Map();
  const fields = Array.from(form.querySelectorAll("input[name], textarea[name]"));
  const labels = {added: i18n.t("catalog.added"), changed: i18n.t("catalog.changed"), removed: i18n.t("catalog.removed")};
  for (const field of fields) {
    const caption = field.labels[0].querySelector("span");
    caption.id = "caption-" + field.name;
    field.setAttribute("aria-labelledby", caption.id);
    const note = document.createElement("small");
    note.className = "field-change visually-hidden";
    note.id = "change-" + field.name;
    note.hidden = true;
    field.setAttribute("aria-describedby", note.id);
    field.labels[0].append(note);
  }

  function valueOf(field) {
    if (field.type === "number" && Number.isFinite(field.valueAsNumber)) return String(field.valueAsNumber);
    return field.value.trim();
  }
  function changeOf(field) {
    const before = original.get(field.name);
    const after = valueOf(field);
    if (before === after) return "";
    return !after ? "removed" : !before ? "added" : "changed";
  }
  function mark(field) {
    const kind = changeOf(field);
    const label = field.labels[0];
    label.dataset.change = kind;
    const note = label.querySelector(".field-change");
    note.textContent = labels[kind] || "";
    note.hidden = !kind;
  }
  form.addEventListener("input", event => {
    if (fields.includes(event.target)) mark(event.target);
  });
  function load(property) {
    for (const field of fields) {
      field.value = property[field.name] ?? "";
      original.set(field.name, valueOf(field));
      mark(field);
    }
  }
  function formatted(field, value) {
    if (!value) return i18n.t("catalog.empty");
    if (field.type !== "number") return value;
    if (field.name === "price") return i18n.money(Number(value));
    const number = numberFormat.format(Number(value));
    return field.name === "area" ? number + " " + i18n.t("catalog.m") : number;
  }
  function showPreview() {
    const list = preview.querySelector("#changes-list");
    list.replaceChildren();
    const changed = fields.filter(field => changeOf(field));
    preview.querySelector("#save-changes").disabled = !changed.length;
    preview.querySelector("#save-error").hidden = true;
    preview.querySelector("#changes-count").textContent = changed.length
      ? (i18n.t("catalog.fieldsChanged") + " ") + changed.length : i18n.t("catalog.noChangesYet");
    for (const field of changed) {
      const item = document.createElement("li");
      const kind = changeOf(field);
      item.dataset.change = kind;
      const title = document.createElement("h3");
      title.textContent = field.labels[0].querySelector("span").textContent;
      const tag = document.createElement("span");
      tag.className = "field-change";
      tag.textContent = labels[kind];
      title.append(tag);
      const pair = document.createElement("dl");
      for (const [label, value] of [[i18n.t("catalog.before"), original.get(field.name)], [i18n.t("catalog.after"), valueOf(field)]]) {
        const group = document.createElement("div");
        const term = document.createElement("dt");
        const text = document.createElement("dd");
        term.textContent = label;
        text.textContent = formatted(field, value);
        group.append(term, text);
        pair.append(group);
      }
      item.append(title, pair);
      list.append(item);
    }
  }
  function patch() {
    return Object.fromEntries(fields.filter(field => changeOf(field)).map(field =>
      [field.name, field.type === "number" ? field.valueAsNumber : valueOf(field)]));
  }
  return { load, showPreview, patch };
}

function setupDetail() {
  let opener;
  let awaitingBack = false;
  let savedId;
  let wasExpanded = false;
  let readPosition = 0;
  let editing = false;
  let previewing = false;
  const expand = detail.querySelector("#expand-detail");
  const close = detail.querySelector("#close-detail");
  const edit = detail.querySelector("#edit-property");
  const form = detail.querySelector("#edit-property-form");
  const preview = detail.querySelector("#changes-preview");
  const previewButton = form.querySelector("#preview-changes");
  const editor = setupEditComparison(form, preview);
  const content = detail.querySelector(".drawer-body");
  const workspace = new URLSearchParams(location.search);
  if (workspace.has("tenant") && workspace.get("name")) detail.querySelector("#detail-agency").textContent = workspace.get("name");

  function setExpanded(expanded) {
    detail.toggleAttribute("data-expanded", expanded);
    expand.setAttribute("aria-pressed", String(expanded));
    expand.textContent = expanded ? i18n.t("catalog.collapse") : i18n.t("catalog.expand");
  }
  expand.addEventListener("click", () => setExpanded(!detail.hasAttribute("data-expanded")));
  edit.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState({...history.state, auroraEdit: edit.hash}, "", edit.hash);
    syncDetail();
  });
  form.addEventListener("input", event => event.target.setCustomValidity(""));
  form.addEventListener("submit", event => {
    event.preventDefault();
    for (const field of [form.elements.namedItem("name"), form.elements.address]) {
      if (field.value.trim()) continue;
      field.setCustomValidity(i18n.t("catalog.requiredText"));
      field.reportValidity();
      return;
    }
    const hash = "#" + form.dataset.lot + "/edit/preview";
    history.pushState({...history.state, auroraPreview: hash}, "", hash);
    syncDetail();
  });
  preview.querySelector("#back-to-edit").addEventListener("click", closeDetail);

  function openRow(link) {
    history.pushState({ ...history.state, auroraProperty: link.hash }, "", link.hash);
    syncDetail();
  }
  preview.querySelector("#save-changes").addEventListener("click", () => {
    if (!previewing || awaitingBack) return;
    const property = properties.find(item => item.id === form.dataset.lot);
    const patch = editor.patch();
    try {
      propertyEdits(property.id, catalogTenant).save(patch);
    } catch {
      const error = preview.querySelector("#save-error");
      error.textContent = i18n.t("catalog.saveFailed");
      error.hidden = false;
      return;
    }
    Object.assign(property, patch);
    savedId = property.id;
    filterCatalog();
    opener = rows.querySelector('a[href="#' + property.id + '"]') || search;
    if (history.state?.auroraEdit === "#" + property.id + "/edit" && history.state?.auroraPreview === location.hash) {
      awaitingBack = true;
      history.go(-2);
    } else {
      history.replaceState(null, "", "#" + property.id);
      syncDetail();
    }
  });

  function syncDetail() {
    awaitingBack = false;
    const [id, mode, submode] = location.hash.slice(1).split("/");
    const property = properties.find(item => item.id === id);
    if (property) {
      detail.removeAttribute("data-closing");
      const nextEditing = mode === "edit";
      const nextPreviewing = nextEditing && submode === "preview";
      const modeChanged = editing !== nextEditing;
      const previewChanged = previewing !== nextPreviewing;
      if (!detail.open) {
        wasExpanded = false;
        setExpanded(false);
      }
      if (nextEditing && (modeChanged || !detail.open || form.dataset.lot !== property.id)) {
        if (modeChanged || !detail.open) {
          wasExpanded = detail.hasAttribute("data-expanded");
          readPosition = detail.scrollTop;
        }
        form.dataset.lot = property.id;
        editor.load(property);
        setExpanded(true);
      } else if (modeChanged) {
        setExpanded(wasExpanded);
      }
      editing = nextEditing;
      previewing = nextPreviewing;
      content.hidden = editing;
      form.hidden = !editing || previewing;
      preview.hidden = !previewing;
      if (previewing) editor.showPreview();
      expand.hidden = editing;
      const closeLabel = previewing ? i18n.t("catalog.returnToEditing") : editing ? i18n.t("catalog.cancelEditing") : i18n.t("catalog.close");
      close.setAttribute("aria-label", closeLabel);
      close.title = closeLabel;
      detail.setAttribute("aria-labelledby", previewing ? "changes-title" : editing ? "edit-title" : "detail-name");
      fillFields(detail, property);
      const agent = detail.querySelector("[data-property-agent]");
      if (agent.firstElementChild?.dataset.staff !== property.agent) agent.replaceChildren(staffButton(property.agent));
      edit.href = "#" + property.id + "/edit";
      detail.querySelector("#property-actions").hidden = property.id !== "AF-1042";
      const media = detail.querySelector("#detail-media");
      if (media.dataset.lot !== property.id) {
        media.dataset.lot = property.id;
        media.replaceChildren();
        if (property.photo) {
          const photo = new Image(700, 230);
          photo.id = "detail-photo";
          photo.className = "drawer-photo";
          photo.src = "../../assets/" + property.photo;
          photo.alt = property.alt;
          media.append(photo);
        }
        media.hidden = !property.photo;
      }
      if (!detail.open) {
        opener = rows.querySelector('a[href="#' + property.id + '"]') || search;
        detail.showModal();
      }
      const confirmation = detail.querySelector("#save-confirmation");
      confirmation.hidden = savedId !== property.id || editing;
      if (!confirmation.hidden) {
        savedId = null;
        confirmation.textContent = i18n.t("catalog.saved");
        detail.scrollTop = 0;
        close.focus({preventScroll: true});
      } else if (modeChanged || previewChanged) {
        if (previewChanged && !previewing && editing) {
          previewButton.focus();
        } else {
          detail.scrollTop = editing ? 0 : readPosition;
          (previewing ? preview.querySelector("h2") : editing ? form.querySelector("h2") : edit).focus({preventScroll: true});
        }
      }
      return;
    }
    if (!detail.open || detail.hasAttribute("data-closing")) return;
    detail.setAttribute("data-closing", "");
    const leaving = detail.getAnimations().map(animation => animation.finished);
    Promise.allSettled(leaving).then(() => {
      if (!detail.hasAttribute("data-closing")) return;
      detail.close();
      detail.removeAttribute("data-closing");
      editing = false;
      previewing = false;
      (rows.contains(opener) ? opener : search).focus({ preventScroll: true });
    });
  }

  function closeDetail() {
    if (!detail.open || awaitingBack || detail.hasAttribute("data-closing")) return;
    if (previewing) {
      if (history.state?.auroraPreview === location.hash) {
        awaitingBack = true;
        history.back();
      } else {
        history.replaceState(history.state, "", location.hash.replace(/\/preview$/, ""));
        syncDetail();
      }
      return;
    }
    if (editing) {
      if (history.state?.auroraEdit === location.hash) {
        awaitingBack = true;
        history.back();
      } else if (document.body.dataset.screen === "crm/02.03") {
        location.replace("../../crm/02-objects/02.01-object-card.html" + location.search + location.hash.split("/")[0]);
      } else {
        history.replaceState(history.state, "", location.hash.split("/")[0]);
        syncDetail();
      }
      return;
    }
    if (["crm/02.01", "crm/02.03"].includes(document.body.dataset.screen)) {
      location.assign("../../crm/02-objects/02-objects.html" + location.search);
      return;
    }
    if (history.state?.auroraProperty === location.hash) {
      awaitingBack = true;
      history.back();
    } else {
      history.replaceState(null, "", location.href.split("#")[0]);
      syncDetail();
    }
  }

  rows.addEventListener("click", event => {
    const link = event.target.closest(".property-name");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openRow(link);
  });
  document.querySelector("#close-detail").addEventListener("click", closeDetail);
  detail.addEventListener("close", () => document.getElementById("staff-profile")?.close());
  detail.addEventListener("cancel", event => {
    event.preventDefault();
    closeDetail();
  });
  detail.addEventListener("click", event => {
    if (event.target !== detail) return;
    const bounds = detail.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDetail();
  });
  window.addEventListener("hashchange", syncDetail);
  syncDetail();
}

if (detail) {
  if (document.body.dataset.screen === "crm/02.01" && !location.hash) {
    history.replaceState(null, "", "#AF-1042");
  }
  if (document.body.dataset.screen === "crm/02.03" && !location.hash.slice(1).split("/").includes("edit")) {
    history.replaceState(null, "", (location.hash || "#AF-1042") + "/edit");
  }
  if (document.body.dataset.screen === "crm/02.08") search.value = i18n.t("catalog.penthouseOnLunnayaStreet");
  const initialStatus = new URLSearchParams(location.search).get("status");
  if (Object.hasOwn(publicationNames, initialStatus)) statusFilter.value = initialStatus;
  search.addEventListener("input", filterCatalog);
  statusFilter.addEventListener("change", filterCatalog);
  document.querySelector("#clear").addEventListener("click", () => {
    search.value = "";
    statusFilter.value = "all";
    filterCatalog();
    search.focus();
  });
  setupColumns();
  filterCatalog();
  setupDetail();
} else {
  for (const metric of document.querySelectorAll("[data-count]")) {
    const status = metric.dataset.count;
    metric.textContent = status === "all" ? properties.length : properties.filter(item => item.status === status).length;
  }
  showRows(properties.slice(0, 3));
}
