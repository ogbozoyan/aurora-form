(() => {
  const initial = [
    { tenant: "WS-001", name: "Северный парк", admin: "anna", site: true, feed: false, published: true },
    { tenant: "WS-002", name: "Линия берега", admin: "anna", site: false, feed: false, published: false }
  ];
  const prefix = "aurora.workspaces.v1." + new URL(".", location.href).pathname + ":";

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
      tenant, name, admin: params.get("admin") || previous?.admin || "anna",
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
    return page + "?" + params.toString();
  }

  function bindLinks(company) {
    for (const link of document.querySelectorAll("a[data-context]")) {
      link.href = url(link.getAttribute("href"), company);
    }
  }

  const adminName = company => company.admin === "oleg" ? "Олег Миронов" : "Анна Лебедева";
  const modules = company => ["Aurora CRM", ...(company.site ? ["Сайт"] : []), ...(company.feed ? ["Выгрузка"] : [])].join(", ");
  window.AuroraWorkspaces = { all, current, save, url, bindLinks, adminName, modules };
})();
