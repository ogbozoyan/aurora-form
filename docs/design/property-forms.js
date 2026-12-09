(() => {
  const parameters = new URLSearchParams(location.search);
  for (const field of document.querySelectorAll("[data-query]")) {
    const value = parameters.get(field.dataset.query);
    if (value) field.textContent = field.dataset.query === "area" && Number.isFinite(Number(value)) ? new Intl.NumberFormat(i18n.localeTag).format(Number(value)) : value;
  }
  const price = Number(parameters.get("price"));
  const floorRow = document.getElementById("preview-floor");
  if (floorRow) {
    floorRow.hidden = !parameters.get("floor")?.trim();
    document.querySelector("[data-query=description]").hidden = !parameters.get("description")?.trim();
  }
  if (Number.isFinite(price) && price > 0) {
    for (const field of document.querySelectorAll("[data-price]")) {
      field.textContent = i18n.money(price);
    }
  }
  const searchBox = document.querySelector("#global-search");
  if (searchBox) {
    const applySearch = () => {
      const term = searchBox.value.trim().toLocaleLowerCase(i18n.localeTag);
      const records = document.querySelectorAll("#global-results .record");
      let count = 0;
      for (const record of records) {
        record.hidden = !record.textContent.toLocaleLowerCase(i18n.localeTag).includes(term);
        if (!record.hidden) count++;
      }
      document.querySelector("#global-count").textContent = count ? (i18n.t("property.found") + " ") + count : i18n.t("property.noResults");
    };
    searchBox.addEventListener("input", applySearch);
    applySearch();
  }
  const cover = document.querySelector("#cover");
  if (cover) cover.addEventListener("change", () => {
    document.querySelector("#cover-note").textContent = (i18n.t("property.coverImage") + " ") + cover.value.toLocaleLowerCase(i18n.localeTag) + ".";
    const gallery = document.querySelector(".screen-grid");
    const selected = [...gallery.children].find(figure => figure.textContent.trim() === cover.value);
    if (selected) gallery.prepend(selected);
  });
})();

(() => {
  const params = new URLSearchParams(location.search);
  const tenant = params.get("tenant");
  if (!tenant || !params.get("name")) return;
  const context = new URLSearchParams();
  for (const key of ["tenant", "name", "admin", "configured", "site", "feed", "published"]) {
    if (params.has(key)) context.set(key, params.get(key));
  }
  const form = document.querySelector('form[action="../../crm/02-objects/02.16-object-preview.html"]');
  if (form) {
    form.elements.namedItem("name").name = "lotName";
    context.set("draft", crypto.randomUUID());
    for (const [name, value] of context) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }
    return;
  }

  const back = document.querySelector("#return-to-catalog");
  if (!back) return;
  back.href = "../../crm/01-overview/01.04-new-workspace.html?" + context;
  back.textContent = i18n.t("property.agencyWorkspace");
  const button = document.querySelector("#save-lot");
  const lot = {
    id: "LOT-" + tenant + "/" + params.get("draft"),
    name: params.get("lotName")?.trim(),
    address: params.get("address")?.trim(),
    area: Number(params.get("area")),
    rooms: Number(params.get("rooms")),
    price: Number(params.get("price"))
  };
  const validDraft = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(params.get("draft") || "");
  const complete = validDraft && lot.name && lot.address && lot.area >= 1 && lot.area <= 10000 &&
    Number.isInteger(lot.rooms) && lot.rooms >= 1 && lot.rooms <= 30 &&
    Number.isInteger(lot.price) && lot.price >= 1 && lot.price <= 99999999999;
  const title = document.querySelector('[data-query="name"]');
  title.textContent = complete ? lot.name : i18n.t("property.enterThePropertyDetailsFirst");
  document.querySelector(".facts").hidden = !complete;
  if (!complete) return;
  button.hidden = false;
  button.addEventListener("click", () => {
    const status = document.querySelector("#lot-status");
    try {
      workspaceLots.save(tenant, lot);
      button.hidden = true;
      status.textContent = i18n.t("property.propertyAddedToTheCrmFor") + params.get("name") + "».";
    } catch {
      status.textContent = i18n.t("property.theBrowserCouldNotSaveThePropertyAllow");
    }
  });
})();
