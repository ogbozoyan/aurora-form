(() => {
  const initial = [
    { tenant: "WS-001", name: i18n.t("common.northPark"), admin: "anna", site: true, feed: false, published: true },
    { tenant: "WS-002", name: i18n.t("common.shoreline"), admin: "anna", site: false, feed: false, published: false }
  ];
  const prefix = "aurora.workspaces.v1." + designStoragePath + ":";

  function saved(tenant) {
    try {
      const company = JSON.parse(localStorage.getItem(prefix + tenant));
      return company?.tenant === tenant && typeof company.name === "string" ? company : null;
    } catch { return null; }
  }

  function all() {
    const companies = new Map(initial.map(company => [company.tenant, company]));
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        const company = saved(key.slice(prefix.length));
        if (company) companies.set(company.tenant, company);
      }
    } catch {}
    return [...companies.values()].map(withPublication);
  }

  function withPublication(company) {
    const published = company.published || company.tenant === "WS-001" ||
      Boolean(window.getAgencyPublication?.(company.tenant));
    return { ...company, published, site: published || company.site };
  }

  function current(defaultTenant = "WS-001") {
    const params = new URLSearchParams(location.search);
    const tenant = params.get("tenant");
    const name = params.get("name")?.trim();
    if (!tenant || !name) return all().find(company => company.tenant === defaultTenant);
    const recorded = saved(tenant);
    if (recorded) return withPublication(recorded);
    const previous = initial.find(company => company.tenant === tenant);
    const configured = params.get("configured") === "1";
    return withPublication({
      tenant, name: previous ? i18n.choice(name, [previous.tenant === "WS-001" ? "common.northPark" : "common.shoreline"]) : name,
      admin: params.get("admin") || previous?.admin || "superadmin",
      site: configured ? params.get("site") === "on" : Boolean(previous?.site),
      feed: configured ? params.get("feed") === "on" : Boolean(previous?.feed),
      published: Boolean(previous?.published) ||
        (configured && params.get("site") === "on" && params.get("published") === "1")
    });
  }

  function save(company) {
    localStorage.setItem(prefix + company.tenant, JSON.stringify(company));
    return company;
  }

  function url(page, company) {
    const params = new URLSearchParams({
      tenant: company.tenant, name: company.name, admin: company.admin, configured: "1"
    });
    if (company.site) params.set("site", "on");
    if (company.feed) params.set("feed", "on");
    if (company.site && company.published) params.set("published", "1");
    if (!page) return "?" + params.toString();
    return i18n.link(page + "?" + params.toString());
  }

  function bindLinks(company) {
    for (const link of document.querySelectorAll("a[data-context]")) {
      link.href = url(link.getAttribute("href"), company);
    }
  }

  const adminNames = new Map([["anna", i18n.t("common.annaLebedeva")], ["oleg", i18n.t("nav.olegMironov")], ["superadmin", i18n.t("nav.superadmin")]]);
  const adminName = company => adminNames.get(company.admin) || i18n.t("common.annaLebedeva");
  const modules = company => [i18n.t("screen.s1_4.auroraCrm"), ...(company.site ? [i18n.t("workspace.website")] : []), ...(company.feed ? [i18n.t("workspace.listingExport")] : [])].join(", ");
  window.AuroraWorkspaces = { all, current, save, url, bindLinks, adminName, modules };
})();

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
    if (!tenant || !lot.id.startsWith("LOT-" + tenant + "/")) throw new Error(i18n.t("common.unknownWorkspace"));
    const remaining = list(tenant).filter(record => record.id !== lot.id);
    localStorage.setItem(key(tenant), JSON.stringify([...remaining, lot]));
  }
  return { list, save };
})();
