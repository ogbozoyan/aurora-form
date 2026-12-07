const directory = document.querySelector("#screen-list");
const searchPages = document.querySelector("#screen-search");
const roots = screenMap.filter(screen => !screen.id.includes("."));
const sections = [
  ["platform", "Платформа Aurora Form · Backoffice оператора", 16, 16],
  ["access", "Вход и выбор рабочего пространства", 15, 15],
  ["crm", "Aurora CRM · Кабинет агентства", 1, 14],
  ["site", "Публичный сайт агентства", 17, 17]
];

function screenLink(screen) {
  const anchor = document.createElement("a");
  anchor.href = "pages/" + screen.file;
  const id = document.createElement("span");
  id.className = "map-id";
  id.textContent = screen.id + (screen.id.includes(".") ? "" : ".");
  anchor.append(id, document.createTextNode(" " + screen.title));
  return anchor;
}

function showDirectory() {
  const term = searchPages.value.trim().toLocaleLowerCase("ru");
  const numeric = /^\d+(?:\.\d*)?$/.test(term);
  const matches = screen => numeric
    ? screen.id === term.replace(/\.$/, "")
    : (screen.id + (screen.id.includes(".") ? " " : ". ") + screen.title).toLocaleLowerCase("ru").includes(term);
  directory.replaceChildren();
  let count = 0;
  for (const [id, name, from, to] of sections) {
    const section = document.createElement("section");
    section.id = id;
    section.className = "section";
    const heading = document.createElement("h2");
    heading.textContent = name;
    const grid = document.createElement("div");
    grid.className = "map-grid";
    for (const parent of roots.filter(screen => Number(screen.id) >= from && Number(screen.id) <= to)) {
      const showAll = matches(parent) || (!numeric && name.toLocaleLowerCase("ru").includes(term));
      const children = screenMap.filter(screen => screen.id.startsWith(parent.id + ".") && (showAll || matches(screen)));
      if (!showAll && !children.length) continue;
      const card = document.createElement("article");
      card.className = "surface map-group";
      card.id = "group-" + parent.id;
      const title = document.createElement("h3");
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
  document.querySelector("#map-count").textContent = term ? "Найдено макетов: " + count : "Основных страниц: " + roots.length + " · Кейсов: " + (screenMap.length - roots.length);
}
searchPages.addEventListener("input", showDirectory);
document.querySelector(".map-jumps").addEventListener("click", event => {
  if (event.target.closest("a") && searchPages.value) {
    searchPages.value = "";
    showDirectory();
  }
});
showDirectory();
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
