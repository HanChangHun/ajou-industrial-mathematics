// A fragment identifies a position in the original gallery, independent of the PNG filename.
const menu = document.querySelector("#menu");
const compact = window.matchMedia("(max-width: 840px)");
function setMenu() {
  menu.open = !compact.matches;
}
setMenu();
compact.addEventListener("change", setMenu);

const results = document.querySelector("#results");
const links = Array.from(results.querySelectorAll("a"));
const image = document.querySelector("#image");
const original = document.querySelector("#original");
const position = document.querySelector("#position");
const prev = document.querySelector("#prev");
const next = document.querySelector("#next");
const statusText = document.querySelector("#status");
let current = 0;
let visibleStrip = null;

function updateStrip() {
  const count = getComputedStyle(results).gridTemplateColumns.split(" ").length;
  const start = Math.min(Math.floor(current / count) * count, Math.max(0, links.length - count));
  const end = Math.min(start + count, links.length);
  if (visibleStrip && start === visibleStrip.start && end === visibleStrip.end) return;

  // All links start visible. After setup, update only links entering or leaving the strip.
  const previous = visibleStrip ?? { start: 0, end: links.length };
  for (let i = previous.start; i < previous.end; i++) {
    if (i < start || i >= end) links[i].hidden = true;
  }
  for (let i = start; i < end; i++) {
    if (visibleStrip && i >= previous.start && i < previous.end) continue;
    const link = links[i];
    link.hidden = false;
    if (!link.querySelector("img")) {
      const thumbnail = new Image(1024, 512);
      thumbnail.alt = "";
      thumbnail.src = link.href;
      link.prepend(thumbnail);
    }
  }
  visibleStrip = { start, end };
}

function show(index, updateURL = true) {
  if (index < 0 || index >= links.length) return;
  links[current].removeAttribute("aria-current");
  current = index;
  const link = links[index];
  link.setAttribute("aria-current", "true");
  image.alt = results.dataset.label + " " + (index + 1) + "번째 촬영 장면과 3차원 관절 좌표";
  if (image.src !== link.href) image.src = link.href;
  original.href = link.href;
  statusText.textContent = image.alt;
  prev.disabled = index === 0;
  next.disabled = index === links.length - 1;
  position.selectedIndex = index;
  updateStrip();
  if (updateURL) history.replaceState(null, "", "#result-" + (index + 1));
}

function readFragment() {
  const match = /^#result-([1-9]\d*)$/.exec(location.hash);
  show(match && Number(match[1]) <= links.length ? Number(match[1]) - 1 : 0, false);
}

links.forEach((link, i) => {
  position.add(new Option(String(i + 1)));
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    show(i);
  });
});
prev.addEventListener("click", () => show(current - 1));
next.addEventListener("click", () => show(current + 1));
position.addEventListener("change", () => show(position.selectedIndex));
window.addEventListener("keydown", (event) => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.target === position) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  const inStrip = results.contains(document.activeElement);
  show(current + (event.key === "ArrowRight" ? 1 : -1));
  if (inStrip) links[current].focus();
});
window.addEventListener("hashchange", readFragment);
window.addEventListener("resize", updateStrip);
results.classList.add("strip");
readFragment();
document.querySelector("#controls").hidden = false;
document.querySelector("#hint").hidden = false;
