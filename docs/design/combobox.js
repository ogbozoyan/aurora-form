function bindCombobox(input, getOptions, choose, revealList) {
  const list = document.getElementById(input.getAttribute("aria-controls"));
  let cursor = -1;
  let options = [];
  let request;
  function close() {
    request?.abort();
    request = undefined;
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    cursor = -1;
  }
  function highlight(index) {
    list.children[cursor]?.setAttribute("aria-selected", "false");
    cursor = index;
    const row = list.children[index];
    if (!row) return;
    row.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", row.id);
    list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
  }
  async function show(firstKey) {
    close();
    request = new AbortController();
    const {signal} = request;
    const matches = await getOptions(input.value.trim(), signal);
    if (signal.aborted) return;
    request = undefined;
    if (!matches.length) return;
    options = matches;
    const rows = options.map(({title, detail}, index) => {
      const row = document.createElement("div");
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", "false");
      row.id = list.id + "-" + index;
      row.textContent = title;
      if (detail) {
        const note = document.createElement("small");
        note.textContent = detail;
        row.append(note);
      }
      return row;
    });
    list.replaceChildren(...rows);
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    const current = options.findIndex(option => option.current);
    if (current >= 0) highlight(current);
    else if (firstKey) highlight(firstKey === "ArrowUp" ? options.length - 1 : 0);
    else list.scrollTop = 0;
    revealList(list);
  }
  function select(index) {
    close();
    choose(options[index]);
  }
  input.addEventListener("click", () => list.hidden ? show() : close());
  input.addEventListener("input", () => {
    if (document.activeElement === input) show();
  });
  input.addEventListener("blur", close);
  input.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "Escape" && (request || !list.hidden)) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (list.hidden) show(event.key);
      else if (cursor === -1 && event.key === "ArrowUp") highlight(options.length - 1);
      else highlight(Math.max(0, Math.min(options.length - 1, cursor + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Enter" && !list.hidden) {
      event.preventDefault();
      if (cursor === -1) close();
      else select(cursor);
    }
  });
  list.addEventListener("mousedown", event => event.preventDefault());
  list.addEventListener("click", event => {
    const row = event.target.closest("[role=option]");
    if (row) select([...list.children].indexOf(row));
  });
}
