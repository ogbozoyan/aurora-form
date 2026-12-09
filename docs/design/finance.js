(() => {
  const asOf = "2026-12-07";
  const accruals = [
    {
      id: "AC-001", lot: "AF-1042", name: i18n.t("common.northParkApartments"), price: 18400000, rate: 3,
      gross: 552000, due: "2026-12-15",
      payments: [{date: "2026-12-03", name: i18n.t("finance.firstPayment"), amount: 200000}, {date: "2026-12-05", name: i18n.t("finance.partialPayment"), amount: 168000}],
      shares: [{name: i18n.t("finance.agency"), percent: 50}, {id: "anna", percent: 25, role: i18n.t("finance.listingAgent")}, {id: "mikhail", percent: 25, role: i18n.t("finance.buyerSAgent")}]
    },
    {
      id: "AC-002", lot: "AF-1031", name: i18n.t("common.mayakQuarter"), gross: 312000,
      payments: [{name: i18n.t("finance.reconciledPayment"), amount: 312000}]
    }
  ];
  const channels = [
    {id: "site", name: i18n.t("screen.s17.title"), plan: 10000, spend: 6000, leads: 12},
    {id: "cian", name: i18n.t("common.cian"), plan: 25000, spend: 20000, leads: 8},
    {id: "avito", name: i18n.t("common.avito"), plan: 16000, spend: 12000, leads: 6},
    {id: "domclick", name: i18n.t("common.domclick"), plan: 7000, spend: 4000, leads: 2}
  ];
  const percent = new Intl.NumberFormat(i18n.localeTag, {style: "percent", maximumFractionDigits: 1});
  const dates = new Intl.DateTimeFormat(i18n.localeTag, {day: "numeric", month: "long", timeZone: "UTC"});
  const money = i18n.money;
  const sum = (records, field) => records.reduce((total, record) => total + record[field], 0);
  const date = iso => dates.format(new Date(iso + "T00:00:00Z"));
  const paid = record => sum(record.payments, "amount");
  const balance = record => Math.max(0, record.gross - paid(record));
  const root = document.getElementById("finance-report");
  const screen = document.body.dataset.screen;
  const params = new URLSearchParams(location.search);
  const record = params.has("accrual")
    ? accruals.find(item => item.id === params.get("accrual"))
    : accruals.find(item => item.lot === (params.get("lot") ?? "AF-1042"));
  const manager = document.body.dataset.crmRole === "manager";
  const context = document.getElementById("finance-context");
  let state = "all";
  let channel = "all";

  function url(file, accrual, view) {
    const target = new URL(file, location.href);
    for (const key of ["tenant", "name", "configured", "admin", "site", "feed", "published", "demoRole"]) {
      if (params.has(key)) target.searchParams.set(key, params.get(key));
    }
    if (accrual) target.searchParams.set("accrual", accrual);
    if (view) target.hash = view;
    return target.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  }
  function drill(file, title, accrual, view) {
    return '<a href="' + url(file, accrual, view) + '">' + title + '</a>';
  }
  function table(caption, columns, rows) {
    return '<div class="table-wrap finance-table" tabindex="0" role="region" aria-label="' + caption +
      '"><table><caption class="visually-hidden">' + caption + '</caption><thead><tr>' +
      columns.map(label => '<th scope="col">' + label + '</th>').join("") +
      '</tr></thead><tbody>' + rows.map(cells => '<tr>' + cells.map((cell, i) =>
        i ? '<td data-label="' + columns[i] + '">' + cell + '</td>' : '<th scope="row">' + cell + '</th>').join("") + '</tr>').join("") + '</tbody></table></div>';
  }
  function fact(label, value) {
    return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }
  function method(text) {
    return ("<details class=\"finance-method\"><summary>" + i18n.t("finance.howThisIsCalculated") + "</summary><p>") + text + '</p></details>';
  }
  function selectField(id, label, values, selected) {
    const options = values.map(([key, name]) =>
      '<option value="' + key + '"' + (selected === key ? " selected" : "") + '>' + name + '</option>').join("");
    return '<label class="finance-filter">' + label + '<span class="select-chevron"><select id="' + id + '">' + options + '</select></span></label>';
  }
  function empty(title, text) {
    return '<section class="finance-sheet"><h2>' + title + '</h2><p>' + text + '</p></section>';
  }
  function steps(links) {
    return ("<nav class=\"finance-links\" aria-label=\"" + i18n.t("finance.relatedReports") + "\">") + links.join("") + '</nav>';
  }

  function collectionRows() {
    const filtered = accruals.filter(a => state === "all" || (state === "open" ? balance(a) > 0 : balance(a) === 0));
    return table(i18n.t("finance.commissionsAndPayments"), [i18n.t("common.property"), i18n.t("finance.accrued"), i18n.t("finance.paid"), i18n.t("finance.balance")], filtered.map(a => [
      drill("../../crm/11-finance/11.01-commission.html", a.name, a.id), money(a.gross), money(paid(a)),
      drill("../../crm/11-finance/11.02-receivable.html", money(balance(a)), a.id)
    ]));
  }
  function collections() {
    const gross = sum(accruals, "gross");
    const received = accruals.reduce((total, a) => total + paid(a), 0);
    const covered = accruals.reduce((total, a) => total + Math.min(a.gross, Math.max(0, paid(a))), 0);
    const open = accruals.filter(a => balance(a) > 0);
    const due = open.filter(a => a.due).sort((a, b) => a.due.localeCompare(b.due))[0];
    const overdue = open.reduce((total, a) => total + (a.due && a.due < asOf ? balance(a) : 0), 0);
    return ("<section class=\"finance-sheet\"><div class=\"finance-balance\"><div><h2>" + i18n.t("finance.receivables") + "</h2>") +
      '<p class="finance-amount">' + money(open.reduce((total, a) => total + balance(a), 0)) + '</p>' +
      (due ? drill("../../crm/11-finance/11.02-receivable.html", (i18n.t("finance.nextDueDate") + " ") + date(due.due), due.id) : '') + '</div>' +
      ("<div class=\"settlement\"><div class=\"scale-label\"><span>" + i18n.t("finance.shareOfCommissionsPaid") + "</span><b>") + (gross ? percent.format(covered / gross) : i18n.t("finance.noAccruals")) + '</b></div>' +
      (gross ? '<progress value="' + covered + '" max="' + gross + ("\" aria-label=\"" + i18n.t("finance.commissionSettlement") + "\"></progress>") : '') +
      '<dl class="finance-facts">' + fact(i18n.t("finance.accrued"), money(gross)) + fact(i18n.t("finance.paid"), money(received)) + fact(i18n.t("finance.overdue"), money(overdue)) +
      ("</dl></div></div></section><section class=\"finance-sheet\"><div class=\"report-head\"><h2>" + i18n.t("finance.commissionAccruals") + "</h2>") +
      selectField("settlement-state", i18n.t("finance.paymentStatus"), [["all", i18n.t("finance.allAccruals")], ["open", i18n.t("finance.receivables")], ["closed", i18n.t("finance.paidInFull")]], state) +
      '</div><div id="settlements">' + collectionRows() + '</div>' +
      method(i18n.t("finance.paymentsAreAllocatedToIndividualAccrualsTheBalance")) + '</section>';
  }
  function income() {
    const split = accruals.filter(a => a.shares);
    let agency = 0, agents = 0;
    for (const a of split) {
      for (const share of a.shares) {
        const amount = a.gross * share.percent / 100;
        if (share.role) agents += amount; else agency += amount;
      }
    }
    return ("<section class=\"finance-sheet\"><h2>" + i18n.t("finance.accruedAgencyShare") + "</h2><p class=\"finance-amount\">") + money(agency) +
      "</p><p>" + i18n.t("finance.splitCoverage", {known: split.length, total: accruals.length}) + "</p>" +
      '<dl class="finance-facts">' + fact(i18n.t("finance.agentSharesOnTheseDeals"), money(agents)) +
      fact(i18n.t("finance.cashRetainedAfterPayouts"), i18n.t("finance.noData")) + ("</dl><p class=\"report-note\">" + i18n.t("finance.cashRetainedRequiresActualAgentPayoutsAndRefunds") + "</p></section>") +
      ("<section class=\"finance-sheet\"><h2>" + i18n.t("finance.sharesByAccrual") + "</h2>") +
      table(i18n.t("finance.commissionSplit"), [i18n.t("common.property"), i18n.t("finance.agencyShare"), i18n.t("finance.agentShares")], accruals.map(a => [
        drill("../../crm/11-finance/11.01-commission.html", a.name, a.id),
        a.shares ? money(a.shares.filter(s => !s.role).reduce((v,s) => v + a.gross * s.percent / 100, 0)) : i18n.t("finance.splitUnavailable"),
        a.shares ? money(a.shares.filter(s => s.role).reduce((v,s) => v + a.gross * s.percent / 100, 0)) : i18n.t("finance.splitUnavailable")
      ])) + method(i18n.t("finance.theContractDefinesTheAgencyShareCashRetained")) + '</section>';
  }

  function marketingNumbers() {
    const selected = channels.filter(c => channel === "all" || c.id === channel);
    const spend = sum(selected, "spend"), leads = sum(selected, "leads"), plan = sum(selected, "plan");
    return '<dl class="finance-facts marketing-facts">' + fact(i18n.t("finance.spend"), money(spend)) + fact(i18n.t("finance.inquiries"), leads) +
      fact(i18n.t("finance.costPerInquiry"), leads ? money(spend / leads) : i18n.t("finance.noInquiries")) + '</dl>' +
      ("<figure class=\"budget-bars\"><figcaption>" + i18n.t("finance.spendAgainstBudget") + "</figcaption>") + selected.map(c =>
        '<div><span>' + c.name + ("</span><progress aria-label=\"" + i18n.t("finance.budgetUsed") + " ") + c.name + '" value="' + c.spend + '" max="' + c.plan +
        '"></progress><b>' + percent.format(c.spend / c.plan) + '</b></div>').join("") +
      ("</figure><p class=\"report-note\">" + i18n.t("finance.remainingBudget", {amount: money(plan - spend)}) + "</p>");
  }
  function marketing() {
    return ("<section class=\"finance-sheet\"><div class=\"report-head\"><div><h2>" + i18n.t("finance.inquiryAcquisition") + "</h2><p>" + i18n.t("finance.december172026") + "</p></div>") +
      selectField("marketing-channel", i18n.t("common.channel"), [["all",i18n.t("finance.allChannels")], ...channels.map(c => [c.id,c.name])], channel) + '</div>' +
      '<div id="marketing-numbers">' + marketingNumbers() + '</div></section>' +
      ("<section class=\"finance-sheet\"><h2>" + i18n.t("finance.returnOnMarketingInvestment") + "</h2><p class=\"finance-unavailable\">" + i18n.t("finance.insufficientData") + "</p>") +
      ("<p>" + i18n.t("finance.toCalculateTheReturnLinkThisWeekS") + "</p>") +
      method(i18n.t("finance.subtractTheCohortSAdvertisingSpendFromIts")) +
      steps([drill("../../crm/11-finance/11.03-ad-budget.html", i18n.t("finance.budgetVsActualByChannel")), drill("../../crm/10-analytics/10.02-channels.html", i18n.t("finance.costPerInquiryByChannel"))]) + '</section>';
  }

  const reports = [
    {id: "collections", name: i18n.t("finance.commissionCollections"), render: collections},
    {id: "income", name: i18n.t("finance.agencyIncome"), render: income},
    {id: "marketing", name: i18n.t("finance.advertisingReturn"), render: marketing}
  ];
  function overview() {
    const report = reports.find(item => "#" + item.id === location.hash) || reports[0];
    if (!root.querySelector(".finance-nav")) {
      root.innerHTML = ("<nav class=\"finance-nav\" aria-label=\"" + i18n.t("finance.financialReports") + "\">") + reports.map(item =>
        '<a href="#' + item.id + '">' + item.name + '</a>').join("") + '</nav><div class="report-content"></div>';
    }
    for (const item of root.querySelectorAll(".finance-nav a")) {
      if (item.hash === "#" + report.id) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    }
    root.querySelector(".report-content").innerHTML = report.render();
  }
  function commission(a) {
    const value = a.shares ? '<div class="split-bar" aria-hidden="true">' + a.shares.map(s =>
      '<span style="flex:' + s.percent + '"></span>').join("") + '</div>' +
      table(i18n.t("finance.participantShares"), [i18n.t("finance.participant"), i18n.t("finance.share"), i18n.t("finance.accrued")], a.shares.map(s => [
        s.id ? staffButton(s.id).outerHTML + '<small>' + s.role + '</small>' : s.name, percent.format(s.percent / 100), money(a.gross * s.percent / 100)
      ])) : ("<p>" + i18n.t("finance.theSplitBetweenTheAgencyAndTheAgents") + "</p>");
    return '<section class="finance-sheet"><h2>' + a.name + '</h2><p class="finance-amount">' + money(a.gross) + '</p><p>' +
      (a.rate ? money(a.price) + ' × ' + a.rate + i18n.t("finance.accruedCommission") : i18n.t("finance.reconciledCommissionAccrual")) +
      ("</p></section><section class=\"finance-sheet\"><h2>" + i18n.t("finance.participantShares") + "</h2>") + value +
      steps([drill("../../crm/11-finance/11.02-receivable.html", i18n.t("finance.viewPayments"), a.id), drill("../../crm/11-finance/11-finance.html", i18n.t("finance.agencyIncome"), null, "income")]) + '</section>';
  }
  function receivable(a) {
    const outstanding = balance(a);
    return '<section class="finance-sheet"><h2>' + a.name + '</h2><p class="finance-amount">' + money(outstanding) +
      '</p><p>' + (outstanding ? (i18n.t("finance.receivable") + " ") + (a.due ? (i18n.t("finance.due") + " ") + date(a.due) : i18n.t("finance.noDueDate")) : i18n.t("finance.paidInFull2")) +
      '</p><dl class="finance-facts">' + fact(i18n.t("finance.accrued"), money(a.gross)) + fact(i18n.t("finance.received"), money(paid(a))) +
      ("</dl></section><section class=\"finance-sheet\"><h2>" + i18n.t("finance.paymentsReceived") + "</h2>") +
      table(i18n.t("finance.paymentsAllocatedToThisAccrual"), [i18n.t("finance.date"), i18n.t("finance.paymentDetails"), i18n.t("finance.amount")], a.payments.map(p => [p.date ? date(p.date) : i18n.t("finance.dateUnavailable"), p.name, money(p.amount)])) +
      steps([drill("../../crm/11-finance/11.01-commission.html", i18n.t("finance.viewCommissionSplit"), a.id), drill("../../crm/11-finance/11-finance.html", i18n.t("finance.commissionCollections"), null, "collections")]) + '</section>';
  }
  function budget() {
    const plan = sum(channels, "plan"), spend = sum(channels, "spend");
    return ("<section class=\"finance-sheet\"><h2>" + i18n.t("finance.budgetVsActualByChannel") + "</h2><p>" + i18n.t("finance.december172026") + "</p><dl class=\"finance-facts\">") +
      fact(i18n.t("finance.budget"), money(plan)) + fact(i18n.t("finance.spend"), money(spend)) + fact(i18n.t("finance.balance"), money(plan - spend)) +
      '</dl>' + table(i18n.t("finance.weeklyAdvertisingBudget"), [i18n.t("finance.channel"), i18n.t("finance.budget"), i18n.t("finance.spend"), i18n.t("finance.balance")], channels.map(c =>
        [c.name, money(c.plan), money(c.spend), money(c.plan - c.spend)])) +
      "<p>" + i18n.t("finance.weekBudgetUsed", {percent: percent.format(spend / plan)}) + "</p>" +
      steps([drill("../../crm/11-finance/11-finance.html", i18n.t("finance.advertisingReturn"), null, "marketing"), drill("../../crm/10-analytics/10.02-channels.html", i18n.t("finance.costPerInquiry2"))]) + '</section>';
  }
  function personal() {
    const mine = accruals.flatMap(a => (a.shares || []).filter(s => s.id === document.body.dataset.crmUser).map(s =>
      [a.name, s.role, money(a.gross * s.percent / 100)]));
    if (!mine.length) return empty(i18n.t("finance.myCommissions"), i18n.t("finance.noPersonalAccruals"));
    return ("<section class=\"finance-sheet\"><h2>" + i18n.t("finance.myCommissions") + "</h2>") + table(i18n.t("finance.myAccruals"), [i18n.t("common.property"), i18n.t("finance.roleOnDeal"), i18n.t("finance.myShare")], mine) +
      ("<p class=\"report-note\">" + i18n.t("finance.theseAccrualsReflectYourShareOfEachDeal") + "</p></section>");
  }
  function render() {
    const otherTenant = params.has("tenant") && params.get("tenant") !== "WS-001";
    if (otherTenant) {
      context.textContent = i18n.t("finance.agencyFinancialRecords");
      root.innerHTML = empty(i18n.t("finance.noFinancialRecordsYet"), i18n.t("finance.reportsWillAppearOnceThisWorkspaceSCommissions"));
      return;
    }
    context.textContent = (manager ? i18n.t("finance.residentialPropertyDepartment") : i18n.t("finance.myAccruals")) + (" " + i18n.t("finance.demoDataAsOfDecember72026"));
    if (!manager) {
      root.innerHTML = personal();
    } else if (screen === "crm/11") {
      overview();
    } else if (screen === "crm/11.03") {
      root.innerHTML = budget();
    } else if (!record) {
      root.innerHTML = empty(i18n.t("finance.accrualNotFound"), i18n.t("finance.selectAnAccrualFromTheAgencySLedger"));
    } else {
      root.innerHTML = screen === "crm/11.01" ? commission(record) : receivable(record);
    }
  }
  root.addEventListener("change", event => {
    if (event.target.id === "settlement-state") {
      state = event.target.value;
      document.getElementById("settlements").innerHTML = collectionRows();
    } else if (event.target.id === "marketing-channel") {
      channel = event.target.value;
      document.getElementById("marketing-numbers").innerHTML = marketingNumbers();
    }
  });
  window.addEventListener("hashchange", render);
  render();
})();
