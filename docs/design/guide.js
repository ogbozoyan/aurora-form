const referenceState = document.querySelector("#reference-state");

referenceState.addEventListener("change", () => {
  const stateLabel = referenceState.selectedOptions[0].textContent;
  for (const figure of document.querySelectorAll("[data-source]")) {
    const source = figure.dataset.source;
    const file = "assets/references/" + source + "-" + referenceState.value + ".webp";
    const image = figure.querySelector("img");
    figure.querySelector("a").href = file;
    image.src = file;
    image.alt = (source === "gpt" ? "GPT" : "Qwen") + ". " + stateLabel;
  }
});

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
  ["AF-1042", ["ЖК «Северный парк»", "Парковая ул., 7, корпус 2"]],
  ["AF-1031", ["Квартал «Маяк»", "Маячная ул., 18"]]
]);
const guidance = new Map([
  ["ready", "Введите номер и нажмите Enter или «Найти объект»."],
  ["hover", "При наведении указателя синий фон темнеет."],
  ["active", "Во время нажатия фон становится ещё темнее."],
  ["focus", "Обводка показывает, какая кнопка сработает при нажатии Enter."],
  ["disabled", "Недоступная кнопка пропускается при обходе клавишей Tab."],
  ["busy", "Пока идёт поиск, повторная отправка заблокирована. Для поиска выберите «Доступна»."]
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
  action.textContent = value === "busy" ? "Поиск…" : "Найти объект";
  stateNote.textContent = guidance.get(value);
});
form.addEventListener("submit", event => {
  event.preventDefault();
  if (action.disabled || state.value === "busy") return;
  clearLookup();
  const id = number.value.trim().toUpperCase();
  if (!/^AF-\d{4}$/.test(id)) {
    error.textContent = id ? "Номер начинается с AF- и содержит четыре цифры." : "Укажите номер объекта, например AF-1042.";
    error.hidden = false;
    number.setAttribute("aria-invalid", "true");
    number.setAttribute("aria-describedby", "object-error object-hint");
    number.focus();
    return;
  }
  if (!examples.has(id)) {
    result.textContent = "Объектов с таким номером нет. Попробуйте AF-1031.";
    return;
  }
  const [name, address] = examples.get(id);
  const link = document.createElement("a");
  link.href = "pages/2-objects.html#" + id;
  link.textContent = name + " · " + id;
  result.replaceChildren(link, document.createTextNode(address));
});

const checks = document.querySelector(".review-list");
checks.addEventListener("change", () => {
  const total = checks.querySelectorAll("input").length;
  const checked = checks.querySelectorAll(":checked").length;
  document.getElementById("review-count").textContent = "Проверено " + checked + " из " + total;
});
