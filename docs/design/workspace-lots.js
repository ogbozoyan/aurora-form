window.workspaceLots = (() => {
  function key(tenant) {
    return "aurora-form.demo.lots." + tenant;
  }

  function list(tenant) {
    if (!tenant) return [];
    try {
      const stored = JSON.parse(localStorage.getItem(key(tenant)) || "[]");
      return Array.isArray(stored) ? stored.filter(lot => lot?.id?.startsWith("LOT-" + tenant + "/")) : [];
    } catch {
      return [];
    }
  }

  function save(tenant, lot) {
    if (!tenant || !lot.id.startsWith("LOT-" + tenant + "/")) throw new Error("Неизвестное пространство");
    const remaining = list(tenant).filter(record => record.id !== lot.id);
    localStorage.setItem(key(tenant), JSON.stringify([...remaining, lot]));
  }
  return { list, save };
})();
