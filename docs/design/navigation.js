i18n.render(document);
const screenMap = designScreens.map(screen => {
  const [area, number] = screen.id.split("/");
  const section = number.split(".")[0];
  return {
    ...screen, area, number, section,
    anchor: "group-" + area + "-" + section,
    title: i18n.t(screen.title),
    file: new URL(screen.file, designRoot).href
  };
});
const screenByPath = new Map(screenMap.map(screen => [new URL(screen.file).pathname, screen]));

const crmPeople = {
  anna: {name: "common.annaLebedeva", photo: "avatar-anna.jpg", email: "anna@example.test"},
  mikhail: {name: "common.mikhailOrlov", email: "mikhail@example.test"},
  marina: {name: "catalog.marinaSokolova", email: "marina@example.test"},
  kotova: {name: "nav.elenaKotova", email: "kotova@example.test", role: "nav.officeManager"},
  elena: {name: "common.elenaVlasova", photo: "avatar-elena.jpg", email: "elena@example.test", client: true},
  inna: {name: "screen.s3.innaMarkova", email: "inna@example.test", client: true},
  ivan: {name: "screen.s4.ivanLarin", email: "ivan@example.test", client: true}
};

const crmProperties = {
  "AF-1042": {name: "common.northParkApartments", address: "common.7ParkovayaStBuilding2"},
  "AF-1038": {name: "catalog.riversideHouse", address: "catalog.14RiverEmbankment"},
  "AF-1031": {name: "common.mayakQuarter", address: "catalog.18MayachnayaSt"},
  "AF-1026": {name: "catalog.quietGardenApartments", address: "catalog.6SadovyLane"},
  "AF-1018": {name: "catalog.parkResidence", address: "catalog.11KashtanovyBoulevard"}
};

function propertyEdits(id, tenant = "WS-001") {
  const key = ["aurora.design.property", designStoragePath, tenant, id].join(":");
  const values = {};
  try {
    const record = JSON.parse(localStorage.getItem(key));
    for (const field of ["name", "address", "rooms", "area", "price", "floor", "description"]) {
      if (typeof record?.[field] === "string" || Number.isFinite(record?.[field])) values[field] = record[field];
    }
  } catch {}
  return {values, save: patch => localStorage.setItem(key, JSON.stringify({...values, ...patch}))};
}

function siteInquiries(tenant) {
  const key = "aurora-design:site-inquiry:" + tenant;
  function list() {
    const stored = JSON.parse(localStorage.getItem(key));
    return (Array.isArray(stored) ? stored : [stored]).filter(item => item?.tenant === tenant && item.receipt);
  }
  function read() {
    try { return list(); } catch { return []; }
  }
  function save(item) {
    const records = list();
    const index = records.findIndex(entry => entry.receipt === item.receipt);
    if (index < 0) records.unshift(item);
    else records[index] = item;
    localStorage.setItem(key, JSON.stringify(records));
  }
  return {read, save, find: receipt => read().find(item => item.receipt === receipt)};
}

function personAvatar(id) {
  const image = new Image(32, 32);
  const fallback = new URL("assets/avatar-person.svg", designRoot);
  const photo = Object.hasOwn(crmPeople, id) ? crmPeople[id].photo : undefined;
  image.className = "member-avatar person-avatar";
  image.alt = "";
  if (photo) image.addEventListener("error", () => { image.src = fallback; }, {once: true});
  image.src = photo ? new URL("assets/" + photo, designRoot) : fallback;
  return image;
}

function staffButton(id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "staff-link person-line";
  button.dataset.staff = id;
  button.setAttribute("aria-haspopup", "dialog");
  const name = document.createElement("span");
  name.textContent = i18n.t(crmPeople[id].name);
  button.setAttribute("aria-label", i18n.t("nav.profileFor", {name: name.textContent}));
  button.append(personAvatar(id), name);
  return button;
}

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
  const {area, section: number} = current;
  const group = screenMap.filter(screen => screen.area === area && screen.section === number);
  const parent = group.find(screen => screen.number === number);
  const visitor = area === "site";
  const crm = area === "crm";
  const operator = area === "platform" && number === "02";
  const signedOut = ["platform/02.08", "platform/02.09"].includes(current.id);
  const params = new URLSearchParams(location.search);
  let workspace = new URLSearchParams();
  for (const key of ["tenant", "name", "admin", "configured", "site", "feed", "published"]) {
    if (params.has(key)) workspace.set(key, params.get(key));
  }
  if (window.AuroraWorkspaces && (current.id === "crm/01.04" || (workspace.has("tenant") && workspace.has("name")))) {
    const company = AuroraWorkspaces.current("WS-002");
    workspace = new URLSearchParams(AuroraWorkspaces.url("", company));
  }
  const scoped = Boolean(workspace.get("tenant") && workspace.get("name"));
  const inWorkspace = file => scoped ? file + "?" + workspace : file;
  const seeded = workspace.get("tenant") === "WS-001";
  const crmHome = inWorkspace(scoped && !seeded ? "../../crm/01-overview/01.04-new-workspace.html" : "../../crm/01-overview/01-overview.html");
  const workspaceScreens = ["crm/01.04", "crm/02.02"];
  if (workspace.get("site") === "on") workspaceScreens.push("crm/12.05", "crm/04.05");
  const skip = link("#main", i18n.t("guide.skipToContent"));
  skip.className = "skip";
  const shell = document.createElement("div");
  shell.className = "screen-shell external-shell";
  if (crm) shell.classList.add("crm-shell");
  if (operator) shell.classList.add("operator-shell");
  if (visitor) shell.classList.add("visitor-shell");
  const header = document.createElement("header");
  header.className = "audience-bar";
  const home = crm ? crmHome : visitor ? "../../site/01-agency-site/01-agency-site.html" : signedOut ? "../../platform/01-sign-in/01-sign-in.html" : parent.file;
  const wordmark = link(home, "");
  const brand = document.createElement("span");
  if (visitor) brand.dataset.siteBrand = "";
  const agencyName = scoped ? workspace.get("name") : current.id === "crm/01.04" ? i18n.t("common.shoreline") : i18n.t("common.northPark");
  brand.textContent = visitor ? i18n.t("screen.s17.title") : crm ? agencyName : i18n.t("brand.form");
  wordmark.append(brand);
  wordmark.className = "wordmark";
  if (!operator && !visitor) {
    const label = document.createElement("small");
    label.textContent = crm ? i18n.t("screen.s1_4.auroraCrm") : i18n.t("screen.s15.title");
    wordmark.append(label);
  }
  header.append(wordmark);

  function createPanel(id, title, body) {
    const panel = document.createElement("dialog");
    panel.id = id;
    panel.className = "shell-panel";
    const head = document.createElement("header");
    const heading = document.createElement("h2");
    heading.id = id + "-title";
    heading.textContent = title;
    panel.setAttribute("aria-labelledby", heading.id);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "glass-action icon-close";
    close.setAttribute("aria-label", i18n.t("catalog.close"));
    close.title = i18n.t("catalog.close");
    head.append(heading, close);
    panel.append(head, body);
    shell.append(panel);
    close.addEventListener("click", () => panel.close());
    panel.addEventListener("click", event => {
      if (event.target !== panel) return;
      const box = panel.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) panel.close();
    });
    return panel;
  }

  function connectPanel(trigger, id, title, body) {
    const panel = createPanel(id, title, body);
    trigger.type = "button";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", id);
    trigger.addEventListener("click", () => {
      panel.showModal();
      trigger.setAttribute("aria-expanded", "true");
    });
    panel.addEventListener("close", () => {
      trigger.setAttribute("aria-expanded", "false");
      trigger.focus({preventScroll: true});
    });
  }

  function menuFor(title, nav) {
    const trigger = document.createElement("button");
    trigger.className = "menu-toggle";
    trigger.setAttribute("aria-label", title);
    trigger.title = title;
    connectPanel(trigger, "section-menu", title, nav);
    header.prepend(trigger);
  }
  if (crm) {
    for (const placeholder of main.querySelectorAll("[data-person-avatar]")) {
      placeholder.replaceWith(personAvatar(placeholder.dataset.personAvatar));
    }
    let staffPanel;
    let staffTrigger;
    const staffProfile = document.createElement("div");
    staffProfile.className = "profile-body";
    main.addEventListener("click", event => {
      const trigger = event.target.closest("button[data-staff]");
      if (!trigger || !Object.hasOwn(crmPeople, trigger.dataset.staff)) return;
      const person = crmPeople[trigger.dataset.staff];
      if (person.client) return;
      if (!staffPanel) {
        staffPanel = createPanel("staff-profile", i18n.t("nav.profile"), staffProfile);
        staffPanel.addEventListener("close", () => staffTrigger?.focus({preventScroll: true}));
      }
      const name = document.createElement("h3");
      name.append(personAvatar(trigger.dataset.staff), i18n.t(person.name));
      const facts = document.createElement("dl");
      for (const [label, value] of [[i18n.t("common.role"), i18n.t(person.role || "common.agent")], [i18n.t("finance.agency"), agencyName], [i18n.t("common.email"), person.email]]) {
        const term = document.createElement("dt");
        const description = document.createElement("dd");
        term.textContent = label;
        description.textContent = value;
        facts.append(term, description);
      }
      staffProfile.replaceChildren(name, facts);
      staffTrigger = trigger;
      staffPanel.showModal();
    });
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", i18n.t("nav.crmSections"));
    const limitedMenu = scoped && !seeded;
    const menuScreens = limitedMenu ? workspaceScreens.map(id => screenMap.find(item => item.id === id)) : screenMap.filter(entry => entry.area === "crm" && entry.number === entry.section);
    for (const screen of menuScreens) {
      const item = link(inWorkspace(screen.file), screen.title);
      if (screen.id === current.id || screen.id === parent.id) item.setAttribute("aria-current", screen.id === current.id ? "page" : "location");
      nav.append(item);
    }
    menuFor(i18n.t("nav.crmSections"), nav);
  }
  if (operator && !signedOut) {
    const nav = document.createElement("nav");
    nav.className = "platform-nav";
    nav.setAttribute("aria-label", i18n.t("nav.platformBackoffice"));
    const registry = link(scoped ? inWorkspace(parent.file) : parent.file, i18n.t("nav.companiesAndWorkspaces"));
    const core = link("../../platform/02-backoffice/02.04-core.html", i18n.t("nav.platformSettings"));
    const settingsPage = ["platform/02.04", "platform/02.05", "platform/02.06", "platform/02.07"].includes(current.id);
    (settingsPage ? core : registry).setAttribute("aria-current", current.id === "platform/02" || current.id === "platform/02.04" ? "page" : "location");
    nav.append(registry, core);
    menuFor(i18n.t("nav.platformSections"), nav);
  }
  const areaName = {crm: i18n.t("guide.crmPrototypes"), site: i18n.t("guide.websitePrototypes"), platform: i18n.t("common.platformPrototypes")}[area];
  const catalogue = link("../../screens.html?area=" + area + "#" + parent.anchor, areaName);
  if (crm || (operator && !signedOut)) {
    const account = document.createElement("button");
    account.className = "account-label";
    const member = scoped && !seeded ? workspace.get("admin") : "anna";
    const demo = crm && (!workspace.has("tenant") || seeded);
    const profileKey = "aurora.design.demo-profile:" + designStoragePath;
    const agents = Object.keys(crmPeople).filter(id => !crmPeople[id].client && !crmPeople[id].role && id !== "anna");
    let role = "agent";
    let user = member;
    if (demo) {
      let stored;
      try { stored = sessionStorage.getItem(profileKey); } catch {}
      const wanted = params.get("demoRole") || stored;
      role = wanted === "manager" || (!wanted && number === "11") ? "manager" : "agent";
      user = agents.includes(wanted) ? wanted : role === "manager" ? "kotova" : "anna";
      try { sessionStorage.setItem(profileKey, agents.includes(user) ? user : role); } catch {}
    }
    document.body.dataset.crmRole = demo ? role : "workspace";
    document.body.dataset.crmUser = user || "anna";
    const name = operator ? i18n.t("guide.platformOperator") : demo ? i18n.t(crmPeople[user].name) :
      member === "superadmin" ? i18n.t("nav.superadmin") : member === "oleg" ? i18n.t("nav.olegMironov") : i18n.t("common.annaLebedeva");
    const roleName = operator ? i18n.t("nav.platformAdministrator") : !demo ? i18n.t("nav.administrator") :
      role === "manager" ? i18n.t("nav.officeManager") : i18n.t("common.agent");
    const avatar = personAvatar(operator ? null : user);
    const identity = document.createElement("span");
    identity.textContent = name;
    if (crm) {
      const subtitle = document.createElement("small");
      subtitle.textContent = roleName;
      identity.append(subtitle);
    }
    account.append(avatar, identity);
    account.setAttribute("aria-label", i18n.t("nav.profileFor", {name}));
    const profile = document.createElement("div");
    profile.className = "profile-body";
    const person = document.createElement("h3");
    person.append(avatar.cloneNode(true), document.createTextNode(name));
    const facts = document.createElement("dl");
    const entries = [[i18n.t("common.role"), roleName], [operator ? i18n.t("nav.product") : i18n.t("finance.agency"), operator ? i18n.t("brand.form") : agencyName]];
    if (crm) entries.push([i18n.t("nav.workspace"), workspace.get("tenant") || "WS-001"]);
    if (crm && crmPeople[user]?.email) entries.push([i18n.t("common.email"), crmPeople[user].email]);
    for (const [key, value] of entries) {
      const label = document.createElement("dt");
      const field = document.createElement("dd");
      label.textContent = key;
      field.textContent = value;
      facts.append(label, field);
    }
    profile.append(person, facts);
    if (demo) {
      const label = document.createElement("label");
      label.className = "select-label";
      label.textContent = i18n.t("nav.prototypeProfile");
      const select = document.createElement("select");
      select.add(new Option(i18n.t("nav.annaLebedevaAgent"), "agent"));
      select.add(new Option(i18n.t("nav.elenaKotovaOfficeManager"), "manager"));
      for (const id of agents) select.add(new Option(i18n.t(crmPeople[id].name) + " · " + i18n.t("common.agent"), id));
      select.value = agents.includes(user) ? user : role;
      select.addEventListener("change", () => {
        const url = new URL(location.href);
        url.searchParams.set("demoRole", select.value);
        location.replace(url);
      });
      label.append(select);
      profile.append(label);
    }
    connectPanel(account, "member-profile", i18n.t("nav.profile"), profile);
    header.append(account);
  }
  main.before(skip, shell);
  shell.append(header, main);
  const standalone = ["site/01.01", "crm/05.06", "crm/05.07"].includes(current.id);
  if (current.id !== parent.id && !standalone && !(operator && signedOut)) {
    const target = scoped && !seeded && crm ? screenMap.find(item => item.id === "crm/01.04") : parent;
    const back = link(!visitor && scoped ? inWorkspace(target.file) : target.file, "← " + target.title);
    if (crm && ["03", "05"].includes(number) && params.has("inquiry")) {
      const inbox = new URL(inWorkspace("../../crm/04-clients/04.05-site-inquiry.html"), location.href);
      inbox.searchParams.set("inquiry", params.get("inquiry"));
      back.href = inbox.href;
      back.textContent = "← " + i18n.t("inbox.return");
    }
    back.className = "screen-parent";
    if (target.id !== current.id) main.prepend(back);
  }
  const menu = shell.querySelector("#section-menu nav");
  if (menu) {
    const shortcuts = document.createElement("div");
    shortcuts.className = "prototype-links";
    shortcuts.append(link("../../screens.html", i18n.t("prototype.home")), catalogue);
    menu.append(shortcuts);
  }
  if (crm) {
    const staff = new Map(Object.entries(crmPeople).filter(([, person]) => !person.client).map(([id, person]) => [person.name, id]));
    for (const cell of main.querySelectorAll("td[data-i18n], dd[data-i18n]")) {
      const id = staff.get(cell.dataset.i18n);
      if (id && !cell.id && !cell.hasAttribute("data-value") && cell.textContent === i18n.t(crmPeople[id].name)) cell.replaceChildren(staffButton(id));
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    for (const viewport of main.querySelectorAll(".table-wrap")) {
      const table = viewport.querySelector("table");
      if (!table) continue;
      if (!viewport.matches(".communications-table, .finance-table") && !table.querySelector("#property-rows, #companies") && table.tHead) {
        const headings = [...table.tHead.rows[0].cells].map(cell => cell.textContent.trim());
        table.classList.add("record-table");
        for (const body of table.tBodies) {
          for (const row of body.rows) {
            for (const cell of row.cells) cell.dataset.label = headings[cell.cellIndex] || "";
          }
        }
      }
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
