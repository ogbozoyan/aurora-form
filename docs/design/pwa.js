(() => {
  const workerURL = new URL("sw.js", document.currentScript.src);
  const main = document.querySelector("main");
  if (!main) return;

  const opaqueKey = "aurora.design.opaque-panels";
  const opaqueControl = document.getElementById("opaque-panels");
  function applyOpacity(opaque) {
    document.documentElement.toggleAttribute("data-opaque-panels", opaque);
    if (opaqueControl) opaqueControl.checked = opaque;
  }
  try { applyOpacity(localStorage.getItem(opaqueKey) === "on"); } catch {}
  opaqueControl?.addEventListener("change", () => {
    applyOpacity(opaqueControl.checked);
    try { localStorage.setItem(opaqueKey, opaqueControl.checked ? "on" : "off"); } catch {}
  });
  window.addEventListener("storage", event => {
    if (event.key === opaqueKey || event.key === null) applyOpacity(event.newValue === "on");
  });

  const viewport = window.visualViewport;
  if (viewport) {
    const updateKeyboard = () => {
      const editing = document.activeElement?.matches("textarea, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [readonly], [disabled]), [contenteditable=true]");
      const inset = editing && viewport.scale === 1
        ? Math.max(0, Math.round(document.documentElement.clientHeight - viewport.height - viewport.offsetTop))
        : 0;
      document.documentElement.style.setProperty("--keyboard-inset", inset + "px");
    };
    viewport.addEventListener("resize", updateKeyboard);
    viewport.addEventListener("scroll", updateKeyboard);
    document.addEventListener("focusin", updateKeyboard);
    document.addEventListener("focusout", () => requestAnimationFrame(updateKeyboard));
  }

  const status = document.getElementById("pwa-cache-state");
  const retry = document.getElementById("pwa-retry");
  function showCacheState(text, canRetry = false) {
    if (status) status.textContent = text;
    if (retry) retry.hidden = !canRetry;
  }
  if (location.protocol === "file:") {
    showCacheState(i18n.t("pwa.thisFileIsOpenFromDiskUseThe"));
    return;
  }

  const offlineNotice = document.createElement("p");
  offlineNotice.className = "pwa-offline";
  offlineNotice.setAttribute("role", "status");
  offlineNotice.hidden = true;
  main.prepend(offlineNotice);
  const actionMessage = document.createElement("p");
  actionMessage.className = "pwa-action-message";
  actionMessage.setAttribute("role", "alert");
  let serverUnavailable = false;
  function reflectConnection() {
    offlineNotice.hidden = navigator.onLine && !serverUnavailable;
    offlineNotice.textContent = !navigator.onLine ? i18n.t("pwa.youAreOfflineYouCanBrowsePrototypesAnd")
      : serverUnavailable ? i18n.t("pwa.thePrototypeServerIsUnavailableSavedPagesAre") : "";
    if (offlineNotice.hidden) actionMessage.remove();
  }
  reflectConnection();
  window.addEventListener("online", () => {
    serverUnavailable = false;
    reflectConnection();
  });
  window.addEventListener("offline", reflectConnection);
  window.addEventListener("pageshow", reflectConnection);

  const pending = new WeakSet();
  const confirmed = new WeakSet();
  const probeURL = new URL("manifest.webmanifest?connectivity", workerURL);
  async function serverReachable() {
    if (!navigator.onLine) return false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(probeURL, {
        cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal: controller.signal
      });
      return response.ok && typeof (await response.json()).start_url === "string";
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }
  async function requireConnection(event) {
    const action = event.type === "submit" ? event.target.closest("form[data-online-action]") : event.target.closest("a[data-online-action], button[data-online-action]");
    if (!action || confirmed.delete(action)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (pending.has(action)) return;
    pending.add(action);
    const control = event.submitter || action;
    control.setAttribute("aria-busy", "true");
    const reachable = await serverReachable();
    control.removeAttribute("aria-busy");
    pending.delete(action);
    serverUnavailable = !reachable;
    reflectConnection();
    if (!action.isConnected) return;
    if (!reachable) {
      (control.closest(".button-row") || control).after(actionMessage);
      actionMessage.textContent = action.dataset.onlineAction + (" " + i18n.t("pwa.checkYourConnectionAndTryAgain"));
      return;
    }
    confirmed.add(action);
    try {
      if (action instanceof HTMLFormElement) action.requestSubmit(event.submitter || undefined);
      else action.click();
    } finally {
      confirmed.delete(action);
    }
  }
  document.addEventListener("click", requireConnection, true);
  document.addEventListener("submit", requireConnection, true);

  const install = document.getElementById("pwa-install");
  const mode = document.getElementById("pwa-display-mode");
  const standalone = matchMedia("(display-mode: standalone)");
  const referrer = document.referrer && new URL(document.referrer);
  const appRoot = new URL("./", workerURL);
  let back;
  if (!main.querySelector(".screen-parent") && history.length > 1 && referrer?.origin === appRoot.origin && referrer.pathname.startsWith(appRoot.pathname)) {
    back = document.createElement("button");
    back.type = "button";
    back.className = "pwa-back";
    back.textContent = i18n.t("pwa.back");
    back.addEventListener("click", () => history.back());
    offlineNotice.after(back);
  }
  let promptEvent;
  function reflectInstall() {
    const inApp = standalone.matches || navigator.standalone === true;
    if (mode) mode.textContent = inApp ? i18n.t("pwa.openedFromTheHomeScreen") : i18n.t("pwa.openedInABrowser");
    if (back) back.hidden = !inApp;
    if (install) install.hidden = inApp || !promptEvent;
  }
  reflectInstall();
  standalone.addEventListener("change", reflectInstall);
  if (install) {
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      promptEvent = event;
      reflectInstall();
    });
    install.addEventListener("click", async () => {
      const pending = promptEvent;
      if (!pending) return;
      promptEvent = null;
      reflectInstall();
      try {
        await pending.prompt();
      } catch {
        document.getElementById("pwa-install-help").open = true;
      }
    });
    window.addEventListener("appinstalled", () => {
      promptEvent = null;
      reflectInstall();
    });
  }

  if (!window.isSecureContext || !("serviceWorker" in navigator)) {
    showCacheState(i18n.t("pwa.offlineAccessIsUnavailableHereUseHttpsOr"));
    return;
  }

  let observedRegistration;
  async function prepareOffline(retryUpdate = false) {
    showCacheState(i18n.t("pwa.checkingTheOfflineCopy"));
    try {
      const existing = await navigator.serviceWorker.getRegistration(appRoot.href);
      const registration = !navigator.onLine && existing?.scope === appRoot.href && existing.active
        ? existing
        : await navigator.serviceWorker.register(workerURL, {updateViaCache: "none"});
      function reportWorker() {
        if (registration.waiting) {
          showCacheState(i18n.t("pwa.anUpdateIsReadyCloseTheAppWindows"));
        } else if (registration.active?.state === "activated") {
          showCacheState(i18n.t("pwa.prototypesAreReadyToUseOffline"));
        } else if (registration.installing || registration.active) {
          showCacheState(i18n.t("pwa.savingPagesAndImagesOnThisDevice"));
        } else {
          showCacheState(i18n.t("pwa.couldNotSaveTheOfflineCopyCheckYour"), true);
        }
      }
      function watchWorker() {
        const worker = registration.installing || registration.waiting || registration.active;
        worker?.addEventListener("statechange", reportWorker);
        reportWorker();
      }
      if (registration !== observedRegistration) {
        observedRegistration = registration;
        registration.addEventListener("updatefound", watchWorker);
        watchWorker();
      } else {
        reportWorker();
      }
      if (retryUpdate && !registration.installing) await registration.update();
    } catch {
      showCacheState(i18n.t("pwa.theBrowserCouldNotPrepareTheOfflineCopy"), true);
    }
  }
  retry?.addEventListener("click", () => prepareOffline(true));
  prepareOffline();
})();
