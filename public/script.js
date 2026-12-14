// Comportements de la page, chacun branché par un attribut data-*.

const root = document.documentElement;
const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

const prefersMotion = () => root.dataset.motion !== "reduced" && !reducedQuery.matches;
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

/* Contrôles segmentés : la pastille est placée sans transition, puis armée une image plus tard. */
function setupSegmented(group) {
  const inputs = [...group.querySelectorAll("input[type=radio]")];
  group.style.setProperty("--count", inputs.length);
  const place = () => {
    const index = inputs.findIndex((input) => input.checked);
    group.style.setProperty("--index", Math.max(index, 0));
  };
  group.addEventListener("change", place);
  group.segmentedPlace = place;
  place();
  group.dataset.ready = "";
  nextFrame().then(() => (group.dataset.armed = ""));
}

/* Thème en trois états, appliqué avant l'affichage par le script du <head>. */
function applyTheme(choice) {
  const dark = choice === "system" ? darkQuery.matches : choice === "dark";
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.themeChoice = choice;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = meta.getAttribute(dark ? "data-dark" : "data-light");
}

function setupThemeSwitch(group) {
  const current = root.dataset.themeChoice || "system";
  const input = group.querySelector(`input[value="${current}"]`);
  if (input) input.checked = true;
  group.segmentedPlace?.();

  group.addEventListener("change", (event) => {
    const choice = event.target.value;
    try {
      if (choice === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", choice);
    } catch {}
    applyTheme(choice);
  });

  darkQuery.addEventListener("change", () => {
    if ((root.dataset.themeChoice || "system") === "system") applyTheme("system");
  });
}

/* Copie dans le presse-papiers, avec repli pour les contextes non sécurisés. */
function copyWithFallback(value) {
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand("copy");
  field.remove();
  return ok;
}

async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return copyWithFallback(value);
    }
  }
  return copyWithFallback(value);
}

function setupInstall(block) {
  const command = block.querySelector("[data-install-command]");
  const button = block.querySelector("[data-copy]");
  const label = block.querySelector("[data-copy-label]");
  const status = document.querySelector("#copy-status");
  let timer = 0;

  block.addEventListener("change", (event) => {
    if (event.target.type === "radio") command.textContent = event.target.value;
  });

  button.addEventListener("click", async () => {
    const value = command.textContent.trim();
    const ok = await copyText(value);
    window.clearTimeout(timer);
    button.dataset.state = ok ? "done" : "";
    label.textContent = ok ? "Copied" : "Copy failed";
    if (status) status.textContent = ok ? `Copied: ${value}` : `Could not copy: ${value}`;
    timer = window.setTimeout(() => {
      button.dataset.state = "";
      label.textContent = "Copy";
      if (status) status.textContent = "";
    }, 1800);
  });
}

/* Terminal d'exemple : onglets accessibles au clavier, un trait qui voyage, sortie rejouée au clic. */
function setupTerminal(card) {
  const tablist = card.querySelector("[role=tablist]");
  const tabs = [...tablist.querySelectorAll("[role=tab]")];
  const bar = tablist.querySelector(".tabs-bar");
  const replayButton = card.querySelector("[data-term-replay]");

  card.querySelectorAll(".term-panel").forEach((panel) => {
    panel.querySelectorAll(".ln").forEach((line, index) => line.style.setProperty("--n", index));
  });

  const current = () => tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
  const panelOf = (tab) => document.getElementById(tab.getAttribute("aria-controls"));

  const placeBar = () => {
    const tab = current();
    tablist.style.setProperty("--bar-x", `${tab.offsetLeft}px`);
    tablist.style.setProperty("--bar-w", tab.offsetWidth);
  };

  const replay = (panel) => {
    if (!prefersMotion()) return;
    panel.classList.remove("is-replaying");
    void panel.offsetWidth;
    panel.classList.add("is-replaying");
    const lines = panel.querySelectorAll(".ln");
    lines[lines.length - 1]?.addEventListener(
      "animationend",
      () => panel.classList.remove("is-replaying"),
      { once: true },
    );
  };

  const select = (tab, focus) => {
    if (tab === current()) {
      replay(panelOf(tab));
      return;
    }
    tabs.forEach((other) => {
      const selected = other === tab;
      other.setAttribute("aria-selected", String(selected));
      other.tabIndex = selected ? 0 : -1;
      panelOf(other).hidden = !selected;
    });
    if (focus) tab.focus();
    placeBar();
    replay(panelOf(tab));
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => select(tab, false)));

  tablist.addEventListener("keydown", (event) => {
    const index = tabs.indexOf(current());
    const moves = { ArrowRight: 1, ArrowLeft: -1 };
    if (event.key in moves) {
      event.preventDefault();
      select(tabs[(index + moves[event.key] + tabs.length) % tabs.length], true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      select(tabs[event.key === "Home" ? 0 : tabs.length - 1], true);
    }
  });

  replayButton?.addEventListener("click", () => replay(panelOf(current())));

  placeBar();
  tablist.dataset.ready = "";
  document.fonts?.ready.then(placeBar);
  new ResizeObserver(placeBar).observe(tablist);
  nextFrame().then(() => (tablist.dataset.armed = ""));
}

/* Compteur de version : les chiffres roulent vers la nouvelle version.
   En essai (--dry-run), ils montrent la version en transparence puis reviennent. */
const ROLL_MS = 720; // doit rester égal à la transition de .odo-strip (styles.css)
const ROLL_STAGGER = 70; // idem pour le décalage par colonne

function setupOdometer(card) {
  const from = card.dataset.from;
  const to = card.dataset.to;
  const display = card.querySelector("[data-odo-display]");
  const digits = display.querySelector(".odo-digits");
  const srText = card.querySelector("[data-odo-text]");
  const dryInput = card.querySelector("[data-odo-dry]");
  const runButton = card.querySelector("[data-odo-run]");
  const status = card.querySelector("[data-odo-status]");
  const name = card.querySelector(".odo-name")?.textContent.trim() || "package";
  const initialStatus = status.textContent;
  let playing = false;
  let updated = false;

  // Chaque chiffre devient une bande 0-9 répétée deux fois, pour toujours rouler vers le haut.
  digits.textContent = "";
  const columns = [...from].map((char) => {
    if (!/\d/.test(char)) {
      const dot = document.createElement("span");
      dot.textContent = char;
      digits.append(dot);
      return null;
    }
    const col = document.createElement("span");
    col.className = "odo-col";
    const strip = document.createElement("span");
    strip.className = "odo-strip";
    for (let i = 0; i < 20; i += 1) {
      const cell = document.createElement("span");
      cell.textContent = String(i % 10);
      strip.append(cell);
    }
    strip.style.setProperty("--pos", char);
    col.append(strip);
    digits.append(col);
    return { strip, pos: Number(char) };
  });

  const setPos = (column, pos) => {
    column.pos = pos;
    column.strip.style.setProperty("--pos", pos);
  };

  // Roule chaque colonne vers la version cible, vers le haut (forward) ou vers le bas.
  async function roll(target, forward) {
    const moving = [];
    columns.forEach((column, i) => {
      if (!column) return;
      const goal = Number(target[i]);
      const now = column.pos % 10;
      if (goal === now) return;
      moving.push({ column, goal, now });
    });

    if (!prefersMotion()) {
      moving.forEach(({ column, goal }) => setPos(column, goal));
      return;
    }

    // Prépare sans transition la position équivalente (x ou x+10) qui permet le bon sens.
    delete display.dataset.rolling;
    moving.forEach(({ column, goal, now }) => {
      if (forward && goal < now) setPos(column, now);
      if (!forward && goal > now) setPos(column, now + 10);
    });
    await nextFrame();

    display.dataset.rolling = "";
    moving.forEach(({ column, goal, now }, order) => {
      column.strip.style.setProperty("--col", order);
      setPos(column, forward && goal < now ? goal + 10 : goal);
    });
    await wait(ROLL_MS + ROLL_STAGGER * Math.max(moving.length - 1, 0));

    delete display.dataset.rolling;
    moving.forEach(({ column }) => setPos(column, column.pos % 10));
  }

  const setVersion = (version, state) => {
    display.dataset.state = state;
    srText.textContent = `Installed version ${version}`;
  };

  runButton.addEventListener("click", async () => {
    if (playing) return;
    playing = true;
    runButton.disabled = true;
    dryInput.disabled = true;

    if (updated) {
      await roll(from, false);
      setVersion(from, "");
      status.textContent = initialStatus;
      runButton.textContent = "Run update";
      updated = false;
    } else if (dryInput.checked) {
      display.dataset.state = "ghost";
      status.textContent = "Dry run mode — nothing will be modified";
      await roll(to, true);
      await wait(prefersMotion() ? 700 : 0);
      await roll(from, false);
      setVersion(from, "");
      status.textContent = `Dry run complete. ${name} would go to ${to}. Run without --dry-run to apply updates.`;
    } else {
      await roll(to, true);
      setVersion(to, "new");
      status.textContent = `Updated ${name} from ${from} to ${to}.`;
      runButton.textContent = "Reset example";
      updated = true;
    }

    runButton.disabled = false;
    dryInput.disabled = updated;
    playing = false;
  });
}

document.querySelectorAll("[data-segmented]").forEach(setupSegmented);
document.querySelectorAll("[data-theme-switch]").forEach(setupThemeSwitch);
document.querySelectorAll("[data-install]").forEach(setupInstall);
document.querySelectorAll("[data-term]").forEach(setupTerminal);
document.querySelectorAll("[data-odometer]").forEach(setupOdometer);

// Retour par l'historique depuis le cache : pas d'animation laissée en plein vol.
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  document.querySelectorAll(".is-replaying").forEach((panel) => panel.classList.remove("is-replaying"));
});
