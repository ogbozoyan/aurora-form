(() => {
  const daily = [
    ["2026-11-10", 1, 4, 0], ["2026-11-13", 1, 3, 0], ["2026-11-17", 0, 3, 1],
    ["2026-11-21", 1, 4, 1], ["2026-11-26", 0, 3, 0], ["2026-12-01", 0, 0, 20],
    ["2026-12-02", 1, 1, 2], ["2026-12-03", 0, 1, 1], ["2026-12-04", 0, 1, 1],
    ["2026-12-05", 0, 1, 2], ["2026-12-06", 0, 0, 1], ["2026-12-07", 0, 1, 1],
    ["2026-12-08", 1, 1, 1]
  ];
  const period = document.querySelector("#period");
  const from = document.querySelector("#period-from");
  const to = document.querySelector("#period-to");
  const results = document.querySelector("#period-results");
  const error = document.querySelector("#period-error");
  function update() {
    let message = "";
    if (!from.value || !to.value) message = i18n.t("period.selectAStartAndEndDate");
    else if (!from.validity.valid || !to.validity.valid) message = i18n.t("period.chooseDatesWithinTheAvailableRange");
    else if (from.value > to.value) message = i18n.t("period.theEndDateMustBeOnOrAfter");
    error.textContent = message;
    error.hidden = !message;
    from.setAttribute("aria-invalid", String(!from.validity.valid));
    to.setAttribute("aria-invalid", String(!to.validity.valid || from.value > to.value));
    results.hidden = Boolean(message);
    if (message) return;
    let objects = 0, visits = 0, leads = 0;
    for (const [day, newObjects, shows, inquiries] of daily) {
      if (day < from.value || day > to.value) continue;
      objects += newObjects;
      visits += shows;
      leads += inquiries;
    }
    document.querySelector("#new-count").textContent = objects;
    document.querySelector("#visit-count").textContent = visits;
    document.querySelector("#lead-count").textContent = leads;
  }
  period.addEventListener("change", () => {
    if (period.value === "custom") {
      from.focus();
    } else {
      from.value = period.value === "week" ? "2026-12-02" : from.min;
      to.value = to.max;
    }
    update();
  });
  for (const field of [from, to]) {
    field.addEventListener("input", () => {
      period.value = "custom";
      update();
    });
  }
  update();
})();
