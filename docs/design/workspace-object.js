(() => {
  const params = new URLSearchParams(location.search);
  const tenant = params.get("tenant");
  if (!tenant || !params.get("name")) return;
  const context = new URLSearchParams();
  for (const key of ["tenant", "name", "admin", "configured", "site", "feed", "published"]) {
    if (params.has(key)) context.set(key, params.get(key));
  }
  const form = document.querySelector('form[action="2.16-object-preview.html"]');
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
  back.href = "1.4-new-workspace.html?" + context;
  back.textContent = "В кабинет агентства";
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
  title.textContent = complete ? lot.name : "Сначала заполните данные объекта";
  document.querySelector(".facts").hidden = !complete;
  if (!complete) return;
  button.hidden = false;
  button.addEventListener("click", () => {
    const status = document.querySelector("#lot-status");
    try {
      workspaceLots.save(tenant, lot);
      button.hidden = true;
      status.textContent = "Объект добавлен в CRM агентства «" + params.get("name") + "».";
    } catch {
      status.textContent = "Браузер не смог сохранить объект. Разрешите локальное хранение и повторите попытку.";
    }
  });
})();
