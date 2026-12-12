if (document.querySelector("#screen-list")) {
  const directory = document.querySelector("#screen-list");
  const searchPages = document.querySelector("#screen-search");
  const roots = screenMap.filter(screen => screen.number === screen.section);
  const sections = [
    ["crm", i18n.t("guide.crmPrototypes")],
    ["platform", i18n.t("common.platformPrototypes")],
    ["site", i18n.t("guide.websitePrototypes")]
  ];
  const area = new URLSearchParams(location.search).get("area");
  const activeSection = sections.find(([id]) => id === area);
  if (activeSection) {
    document.querySelector("#prototype-home").hidden = true;
    const heading = document.createElement("h1");
    heading.id = "catalogue-title";
    heading.textContent = activeSection[1];
    document.querySelector("#catalogue-title").replaceWith(heading);
    document.querySelector('[data-area="' + area + '"]').setAttribute("aria-current", "page");
    document.querySelector("#all-areas").hidden = false;
    document.title = activeSection[1] + " · " + i18n.t("brand.form");
  }

  function screenLink(screen) {
    const anchor = document.createElement("a");
    anchor.href = screen.file;
    const id = document.createElement("span");
    id.className = "map-id";
    id.textContent = screen.number + (screen.number === screen.section ? "." : "");
    anchor.append(id, document.createTextNode(" " + screen.title));
    return anchor;
  }

  function showDirectory() {
    const term = searchPages.value.trim().toLocaleLowerCase(i18n.localeTag);
    const numeric = /^\d+(?:\.\d*)?$/.test(term);
    const number = numeric ? term.replace(/\.$/, "").split(".").map(part => part.padStart(2, "0")).join(".") : "";
    const matches = screen => numeric
      ? screen.number === number
      : (screen.number + (screen.number === screen.section ? ". " : " ") + screen.title).toLocaleLowerCase(i18n.localeTag).includes(term);
    directory.replaceChildren();
    let count = 0;
    for (const [id, name] of sections) {
      if (activeSection && id !== area) continue;
      const section = document.createElement("section");
      section.id = id;
      section.className = "section";
      const heading = document.createElement(activeSection ? "h2" : "h3");
      heading.textContent = name;
      const grid = document.createElement("div");
      grid.className = "map-grid";
      for (const parent of roots.filter(screen => screen.area === id)) {
        const showAll = matches(parent) || (!numeric && name.toLocaleLowerCase(i18n.localeTag).includes(term));
        const children = screenMap.filter(screen => screen.id.startsWith(parent.id + ".") && (showAll || matches(screen)));
        if (!showAll && !children.length) continue;
        const card = document.createElement("article");
        card.className = "surface map-group";
        card.id = parent.anchor;
        const title = document.createElement(activeSection ? "h3" : "h4");
        title.append(screenLink(parent));
        const list = document.createElement("ul");
        for (const child of children) {
          const row = document.createElement("li");
          row.append(screenLink(child));
          list.append(row);
        }
        card.append(title, list);
        grid.append(card);
        count += children.length + (showAll ? 1 : 0);
      }
      if (grid.children.length) {
        section.append(heading, grid);
        directory.append(section);
      }
    }
    document.querySelector("#map-count").textContent = term ? (i18n.t("directory.matchingScreens") + " ") + count : (i18n.t("directory.screens") + " ") + count;
  }
  searchPages.addEventListener("input", showDirectory);
  showDirectory();
  if (location.hash) {
    const fragment = location.hash.slice(1);
    const oldNumber = fragment === "access" ? "15" : fragment.match(/^group-(\d+)$/)?.[1];
    const previous = roots.find(screen => screen.legacy === oldNumber);
    document.getElementById(previous?.anchor || fragment)?.scrollIntoView();
  }
} else {
  const scene = document.getElementById("preview-scene");
  const photo = document.getElementById("preview-photo");
  const zoom = document.getElementById("preview-zoom");
  const percentage = document.querySelector('output[for="preview-zoom"]');
  function updateZoom() {
    photo.style.scale = zoom.valueAsNumber / 100;
    zoom.style.setProperty("--range-fill", (zoom.valueAsNumber - zoom.min) / (zoom.max - zoom.min) * 100 + "%");
    percentage.value = zoom.value + "%";
    zoom.setAttribute("aria-valuetext", percentage.value);
  }
  scene.addEventListener("change", () => {
    photo.src = "assets/" + scene.value + ".webp";
  });
  zoom.addEventListener("input", updateZoom);
  document.getElementById("preview-reset").addEventListener("click", () => {
    zoom.value = zoom.min;
    updateZoom();
  });
  updateZoom();

  const samplePanel = document.querySelector("#sample-panel");
  document.querySelector("#replay-motion").addEventListener("click", () => {
    samplePanel.classList.remove("play");
    void samplePanel.offsetWidth;
    samplePanel.classList.add("play");
  });

  const guideMenu = document.getElementById("guide-menu");
  const narrow = matchMedia("(max-width: 900px), (max-width: 1024px) and (max-height: 480px)");
  function syncMenu() {
    guideMenu.open = !narrow.matches || guideMenu.querySelector("nav").contains(document.activeElement);
  }
  syncMenu();
  narrow.addEventListener("change", syncMenu);
  function markSection() {
    for (const anchor of guideMenu.querySelectorAll("a")) {
      if (anchor.hash === location.hash) anchor.setAttribute("aria-current", "location");
      else anchor.removeAttribute("aria-current");
    }
  }
  markSection();
  window.addEventListener("hashchange", markSection);
  guideMenu.addEventListener("click", event => {
    if (narrow.matches && event.target.closest("a")) guideMenu.open = false;
  });
  guideMenu.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !narrow.matches || !guideMenu.open || event.defaultPrevented) return;
    guideMenu.open = false;
    guideMenu.querySelector("summary").focus();
  });

  const paletteStyle = getComputedStyle(document.documentElement);
  for (const node of document.querySelectorAll("[data-token]")) {
    const value = paletteStyle.getPropertyValue("--" + node.dataset.token).trim();
    if (value) node.textContent = value.toUpperCase();
  }

  const form = document.getElementById("lookup-form");
  const number = document.getElementById("object-number");
  const error = document.getElementById("object-error");
  const result = document.getElementById("lookup-output");
  const reset = document.getElementById("lookup-reset");
  const action = document.getElementById("lookup-action");
  const state = document.getElementById("action-state");
  const stateNote = document.getElementById("state-note");
  const examples = new Map([
    ["AF-1042", [i18n.t("common.northParkApartments"), i18n.t("common.7ParkovayaStBuilding2")]],
    ["AF-1031", [i18n.t("common.mayakQuarter"), i18n.t("catalog.18MayachnayaSt")]]
  ]);
  const guidance = new Map([
    ["ready", i18n.t("guide.enterAnIdAndPressEnterOrSelect")],
    ["hover", i18n.t("guide.theBlueBackgroundDarkensOnHover")],
    ["active", i18n.t("guide.theBackgroundDarkensFurtherWhileTheButtonIs")],
    ["focus", i18n.t("guide.theFocusRingShowsWhichButtonEnterWill")],
    ["disabled", i18n.t("guide.tabSkipsDisabledButtons")],
    ["busy", i18n.t("guide.waitForTheCurrentSearchToFinishSelect")]
  ]);

  function clearLookup() {
    number.removeAttribute("aria-invalid");
    number.setAttribute("aria-describedby", "object-hint");
    error.hidden = true;
    result.replaceChildren();
    reset.disabled = !number.value;
  }
  number.addEventListener("input", clearLookup);
  form.addEventListener("reset", () => {
    number.value = "";
    clearLookup();
    number.focus();
  });
  state.addEventListener("change", () => {
    const value = state.value;
    action.dataset.example = value;
    action.disabled = value === "disabled";
    action.setAttribute("aria-busy", String(value === "busy"));
    action.textContent = value === "busy" ? i18n.t("guide.searching") : i18n.t("guide.findProperty");
    stateNote.textContent = guidance.get(value);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (action.disabled || state.value === "busy") return;
    clearLookup();
    const id = number.value.trim().toUpperCase();
    if (!/^AF-\d{4}$/.test(id)) {
      error.textContent = id ? i18n.t("guide.theIdBeginsWithAfFollowedByFour") : i18n.t("guide.enterAPropertyIdForExampleAf1042");
      error.hidden = false;
      number.setAttribute("aria-invalid", "true");
      number.setAttribute("aria-describedby", "object-error object-hint");
      number.focus();
      return;
    }
    if (!examples.has(id)) {
      result.textContent = i18n.t("guide.noPropertyMatchesThatIdTryAf1031");
      return;
    }
    const [name, address] = examples.get(id);
    const link = document.createElement("a");
    link.href = "crm/02-objects/02-objects.html#" + id;
    link.textContent = name + " · " + id;
    result.replaceChildren(link, document.createTextNode(address));
  });

  const checks = document.querySelector(".review-list");
  checks.addEventListener("change", () => {
    const total = checks.querySelectorAll("input").length;
    const checked = checks.querySelectorAll(":checked").length;
    document.getElementById("review-count").textContent = (i18n.t("guide.checked") + " ") + checked + (" " + i18n.t("catalog.of") + " ") + total;
  });
}
