const properties = [
  {
    id: "AF-1042", name: "ЖК «Северный парк»", address: "Парковая ул., 7, корпус 2",
    rooms: 2, area: 64.8, price: 18400000, floor: "5 из 12", agent: "Анна Лебедева", status: "published"
  },
  {
    id: "AF-1038", name: "Дом на Набережной", address: "Речная набережная, 14",
    rooms: 3, area: 91.2, price: 27900000, floor: "8 из 16", agent: "Михаил Орлов", status: "draft"
  },
  {
    id: "AF-1031", name: "Квартал «Маяк»", address: "Маячная ул., 18",
    rooms: 1, area: 38.4, price: 12600000, floor: "3 из 9", agent: "Анна Лебедева", status: "published"
  },
  {
    id: "AF-1026", name: "ЖК «Тихий сад»", address: "Садовый переулок, 6",
    rooms: 2, area: 54, price: 15950000, floor: "2 из 8", agent: "Марина Соколова", status: "review"
  },
  {
    id: "AF-1018", name: "Резиденция «Парк»", address: "Каштановый бульвар, 11",
    rooms: 3, area: 81.5, price: 24500000, floor: "7 из 11", agent: "Михаил Орлов", status: "published"
  }
];

const publicationNames = { published: "Опубликован", review: "На проверке", draft: "Черновик" };
const numberFormat = new Intl.NumberFormat("ru-RU");
const rowTemplate = document.querySelector("#property-row");
const rows = document.querySelector("#property-rows");
const search = document.querySelector("#search");
const statusFilter = document.querySelector("#status-filter");
const detail = document.querySelector("#property-detail");

function fillFields(container, property) {
  const fields = {
    ...property,
    area: numberFormat.format(property.area) + " м²",
    price: numberFormat.format(property.price) + " ₽",
    publication: publicationNames[property.status]
  };
  for (const node of container.querySelectorAll("[data-field]")) {
    node.textContent = fields[node.dataset.field];
  }
  container.querySelector(".status").dataset.status = property.status;
}

function showRows(list) {
  const fragment = document.createDocumentFragment();
  for (const property of list) {
    const row = rowTemplate.content.cloneNode(true);
    fillFields(row, property);
    row.querySelector(".property-name").href = (detail ? "" : "2-objects.html") + "#" + property.id;
    fragment.append(row);
  }
  rows.replaceChildren(fragment);
}

function filterCatalog() {
  const term = search.value.trim().toLocaleLowerCase("ru");
  const list = properties.filter(property => {
    const text = [property.name, property.address, property.id].join(" ").toLocaleLowerCase("ru");
    return text.includes(term) && (statusFilter.value === "all" || statusFilter.value === property.status);
  });
  showRows(list);
  document.querySelector("#result-count").textContent = "Показано " + list.length + " из " + properties.length;
  document.querySelector("#catalog-table").hidden = list.length === 0;
  document.querySelector("#empty").hidden = list.length > 0;
}

function setupDetail() {
  let opener;
  let awaitingBack = false;

  function syncDetail() {
    awaitingBack = false;
    const property = properties.find(item => "#" + item.id === location.hash);
    if (property) {
      detail.removeAttribute("data-closing");
      fillFields(detail, property);
      detail.querySelector("#property-actions").hidden = property.id !== "AF-1042";
      if (!detail.open) {
        opener = rows.querySelector('a[href="#' + property.id + '"]') || search;
        detail.showModal();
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
      opener.focus({ preventScroll: true });
    });
  }

  function closeDetail() {
    if (!detail.open || awaitingBack || detail.hasAttribute("data-closing")) return;
    if (document.body.dataset.screen === "2.1") {
      location.assign("2-objects.html");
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
    history.pushState({ auroraProperty: link.hash }, "", link.hash);
    syncDetail();
  });
  document.querySelector("#close-detail").addEventListener("click", closeDetail);
  detail.addEventListener("cancel", event => {
    event.preventDefault();
    closeDetail();
  });
  detail.addEventListener("click", event => {
    if (event.target === detail && event.clientX < detail.getBoundingClientRect().left) closeDetail();
  });
  window.addEventListener("hashchange", syncDetail);
  syncDetail();
}

if (detail) {
  if (document.body.dataset.screen === "2.1" && !location.hash) {
    history.replaceState(null, "", "#AF-1042");
  }
  if (document.body.dataset.screen === "2.8") search.value = "Пентхаус на Лунной";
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
  filterCatalog();
  setupDetail();
} else {
  for (const metric of document.querySelectorAll("[data-count]")) {
    const status = metric.dataset.count;
    metric.textContent = status === "all" ? properties.length : properties.filter(item => item.status === status).length;
  }
  showRows(properties.slice(0, 3));
}
