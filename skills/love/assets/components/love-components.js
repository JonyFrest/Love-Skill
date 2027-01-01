// Native DOM helpers. Supply text as data, not HTML.
export function reveal(button, panel) {
  if (!button || !panel) throw new Error("Missing reveal elements");
  const sync = () => button.setAttribute("aria-expanded", String(!panel.hidden));
  const toggle = () => { panel.hidden = !panel.hidden; sync(); };
  sync(); button.addEventListener("click", toggle);
  return () => button.removeEventListener("click", toggle);
}
export function elapsed(start, now = Date.now()) {
  const origin = Date.parse(start);
  if (!Number.isFinite(origin) || !/T.*(?:Z|[+-]\d\d:\d\d)$/.test(start)) throw new Error("ISO timestamp with timezone required");
  const seconds = Math.max(0, Math.floor((now - origin) / 1000));
  return {days: Math.floor(seconds/86400), hours: Math.floor(seconds/3600)%24, minutes: Math.floor(seconds/60)%60, seconds: seconds%60};
}
export function timer(element, start, format = d => `${d.days}d ${d.hours}h ${d.minutes}m`) {
  const tick = () => { element.textContent = format(elapsed(start)); };
  tick(); const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}
export function gallery(container, items) {
  container.replaceChildren();
  for (const item of items) {
    const url = new URL(item.src, document.baseURI);
    if (url.origin !== location.origin || !["http:", "https:"].includes(url.protocol))
      throw new Error("Use approved local media via local preview");
    const fig = document.createElement("figure"), img = document.createElement("img"), cap = document.createElement("figcaption");
    img.src = url.href; img.alt = item.alt || ""; img.loading = "lazy"; cap.textContent = item.caption || "";
    fig.append(img, cap); container.append(fig);
  }
}
