(() => {
  const main = document.getElementById("main");
  const current = screenMap.find(screen => screen.id === document.body.dataset.screen);
  if (!main || !current) return;

  const link = (href, text) => {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = text;
    return anchor;
  };
  const number = current.id.split(".")[0];
  const parent = screenMap.find(screen => screen.id === number);
  const group = screenMap.filter(screen => screen.id.split(".")[0] === number);
  const visitor = document.body.dataset.audience === "visitor" || number === "17";
  const crm = Number(number) <= 14 && !visitor;
  const operator = number === "16";
  const signedOut = ["16.8", "16.9"].includes(current.id);
  const params = new URLSearchParams(location.search);
  let workspace = new URLSearchParams();
  for (const key of ["tenant", "name", "admin", "configured", "site", "feed", "published"]) {
    if (params.has(key)) workspace.set(key, params.get(key));
  }
  if (window.AuroraWorkspaces && (current.id === "1.4" || (workspace.has("tenant") && workspace.has("name")))) {
    const company = AuroraWorkspaces.current("WS-002");
    workspace = new URLSearchParams(AuroraWorkspaces.url("", company));
  }
  const scoped = Boolean(workspace.get("tenant") && workspace.get("name"));
  const inWorkspace = file => scoped ? file + "?" + workspace : file;
  const seeded = workspace.get("tenant") === "WS-001";
  const crmHome = scoped && !seeded ? inWorkspace("1.4-new-workspace.html") : "1-overview.html";
  const workspaceScreens = ["1.4", "2.2"];
  if (workspace.get("site") === "on") workspaceScreens.push("12.5", "4.5");
  const skip = link("#main", "К содержанию");
  skip.className = "skip";
  const shell = document.createElement("div");
  shell.className = crm ? "shell screen-shell" : "screen-shell external-shell";
  if (operator) shell.classList.add("operator-shell");
  if (visitor) shell.classList.add("visitor-shell");
  const rail = document.createElement("aside");
  rail.className = crm ? "rail screen-rail" : "audience-bar";
  const home = crm ? crmHome : visitor ? "17-agency-site.html" : signedOut ? "15-sign-in.html" : parent.file;
  const wordmark = link(home, "");
  const brand = document.createElement("span");
  if (visitor) brand.dataset.siteBrand = "";
  brand.textContent = visitor ? (current.id === "17.4" ? "Северный парк" : "Сайт агентства") : crm ? "Aurora" : "Aurora Form";
  wordmark.append(brand);
  wordmark.className = "wordmark";
  const label = document.createElement("small");
  label.textContent = crm ? "CRM" : visitor ? "Недвижимость" : operator ? "Backoffice" : "Вход";
  wordmark.append(label);
  rail.append(wordmark);

  if (crm) {
    const agency = document.createElement("p");
    agency.className = "workspace-label";
    agency.textContent = scoped ? workspace.get("name") : current.id === "1.4" ? "Линия берега" : "Северный парк";
    rail.append(agency);
    const menu = document.createElement("details");
    menu.className = "screen-menu";
    const compact = matchMedia("(max-width: 900px), (max-width: 1024px) and (max-height: 480px)");
    menu.open = !compact.matches;
    const caption = document.createElement("summary");
    caption.textContent = "Разделы CRM";
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Разделы CRM");
    compact.addEventListener("change", () => {
      menu.open = !compact.matches || nav.contains(document.activeElement);
    });
    const limitedMenu = scoped && !seeded;
    const menuScreens = limitedMenu ? workspaceScreens.map(id => screenMap.find(item => item.id === id)) : screenMap.filter(entry => !entry.id.includes(".") && Number(entry.id) <= 14);
    for (const screen of menuScreens) {
      const item = link(limitedMenu ? inWorkspace(screen.file) : screen.file, screen.title);
      if (screen.id === current.id || screen.id === number) item.setAttribute("aria-current", screen.id === current.id ? "page" : "location");
      nav.append(item);
    }
    menu.append(caption, nav);
    rail.append(menu);
  }
  if (operator && !signedOut) {
    const nav = document.createElement("nav");
    nav.className = "platform-nav";
    nav.setAttribute("aria-label", "Backoffice платформы");
    const registry = link(scoped ? inWorkspace(parent.file) : parent.file, "Компании и пространства");
    const core = link("16.4-core.html", "Настройки платформы");
    const settingsPage = ["16.4", "16.5", "16.6", "16.7"].includes(current.id);
    (settingsPage ? core : registry).setAttribute("aria-current", current.id === "16" || current.id === "16.4" ? "page" : "location");
    nav.append(registry, core);
    rail.append(nav);
  }
  const catalogue = link("../screens.html#group-" + number, "Все макеты");
  catalogue.className = "rail-footer";
  if (!visitor) rail.append(catalogue);
  main.before(skip, shell);
  shell.append(rail, main);
  if (current.id !== number && !(operator && signedOut)) {
    const target = scoped && !seeded && crm ? screenMap.find(item => item.id === "1.4") : parent;
    const back = link(!visitor && scoped ? inWorkspace(target.file) : target.file, "← " + target.id + (target.id.includes(".") ? " " : ". ") + target.title);
    back.className = "screen-parent";
    if (target.id !== current.id) main.prepend(back);
  }
  const footer = document.createElement("details");
  footer.className = "case-nav";
  const summary = document.createElement("summary");
  summary.textContent = "Страница " + number + " и её кейсы";
  const links = document.createElement("nav");
  links.setAttribute("aria-label", "Кейсы страницы " + number);
  const caseScreens = scoped && crm ? group.filter(item => item.id === current.id || workspaceScreens.includes(item.id)) : group;
  for (const item of caseScreens) {
    const anchor = link(scoped && !visitor ? inWorkspace(item.file) : item.file, item.id + (item.id.includes(".") ? " " : ". ") + item.title);
    if (item.id === current.id) anchor.setAttribute("aria-current", "page");
    links.append(anchor);
  }
  footer.append(summary, links);
  main.append(footer);
  if (visitor) {
    catalogue.className = "guide-return";
    catalogue.textContent = "К справочнику макетов";
    main.append(catalogue);
  }

  document.addEventListener("DOMContentLoaded", () => {
    for (const viewport of main.querySelectorAll(".table-wrap:not([tabindex])")) {
      const table = viewport.querySelector("table");
      if (!table) continue;
      const update = () => {
        if (viewport.scrollWidth <= viewport.clientWidth + 1) {
          viewport.removeAttribute("tabindex");
          return;
        }
        viewport.tabIndex = 0;
        if (!viewport.hasAttribute("aria-label") && !viewport.hasAttribute("aria-labelledby")) {
          const heading = viewport.closest("section")?.querySelector("h2, h3") || main.querySelector("h1");
          viewport.setAttribute("aria-label", table.caption?.textContent || heading.textContent);
        }
        if (!viewport.hasAttribute("role")) viewport.setAttribute("role", "region");
      };
      const observer = new ResizeObserver(update);
      observer.observe(viewport);
      observer.observe(table);
      update();
    }
  });
})();
