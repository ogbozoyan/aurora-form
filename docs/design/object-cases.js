(() => {
  const parameters = new URLSearchParams(location.search);
  for (const field of document.querySelectorAll("[data-query]")) {
    const value = parameters.get(field.dataset.query);
    if (value) field.textContent = value;
  }
  const price = Number(parameters.get("price"));
  if (Number.isFinite(price) && price > 0) {
    for (const field of document.querySelectorAll("[data-price]")) {
      field.textContent = new Intl.NumberFormat("ru-RU").format(price) + " ₽";
    }
  }
  const searchBox = document.querySelector("#global-search");
  if (searchBox) {
    const applySearch = () => {
      const term = searchBox.value.trim().toLocaleLowerCase("ru");
      const records = document.querySelectorAll("#global-results .record");
      let count = 0;
      for (const record of records) {
        record.hidden = !record.textContent.toLocaleLowerCase("ru").includes(term);
        if (!record.hidden) count++;
      }
      document.querySelector("#global-count").textContent = count ? "Найдено: " + count : "Ничего не найдено";
    };
    searchBox.addEventListener("input", applySearch);
    applySearch();
  }
  const period = document.querySelector("#period");
  if (period) period.addEventListener("change", () => {
    const month = period.value === "month";
    document.querySelector("#new-count").textContent = month ? 5 : 2;
    document.querySelector("#visit-count").textContent = month ? 23 : 6;
    document.querySelector("#lead-count").textContent = month ? 31 : 9;
  });
  const cover = document.querySelector("#cover");
  if (cover) cover.addEventListener("change", () => {
    document.querySelector("#cover-note").textContent = "Главная иллюстрация — " + cover.value.toLocaleLowerCase("ru") + ".";
    const gallery = document.querySelector(".screen-grid");
    const selected = [...gallery.children].find(figure => figure.textContent.trim() === cover.value);
    if (selected) gallery.prepend(selected);
  });
})();
