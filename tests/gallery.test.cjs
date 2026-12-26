const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { Script } = require("node:vm");

const filename = join(__dirname, "../assets/gallery.js");
const script = new Script(readFileSync(filename, "utf8"), { filename });

function element(properties = {}) {
  const events = new EventEmitter();
  return Object.assign(properties, {
    addEventListener: events.on.bind(events),
    fire(type, fields = {}) {
      const event = { target: this, ...fields, preventDefault() { this.defaultPrevented = true; } };
      events.emit(type, event);
      return !!event.defaultPrevented;
    },
  });
}

function mount(size, columns, hash = "") {
  const stats = { writes: 0, thumbnails: 0 };
  const document = { querySelector: selector => dom[selector.slice(1)] };
  const links = Array.from({ length: size }, (_, i) => element({
    href: "frame-" + (size - i) + ".png",
    get hidden() { return this.isHidden ?? false; },
    set hidden(value) { stats.writes++; this.isHidden = value; },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    querySelector(selector) { return selector === "img" && this.thumbnail; },
    prepend(image) { stats.thumbnails++; this.thumbnail = image; },
    focus() { document.activeElement = this; },
  }));
  const dom = {
    menu: {}, controls: { hidden: true }, hint: { hidden: true },
    image: {}, original: {}, status: {}, prev: element(), next: element(),
    position: element({ options: [], add(option) { this.options.push(option.text); } }),
    results: {
      columns, classList: new Set(), dataset: { label: "테스트" },
      querySelectorAll: selector => selector === "a" ? links : [],
      contains: node => links.includes(node),
    },
  };
  const media = element({ matches: false });
  const window = element({ matchMedia: () => media });
  const location = { hash };
  const urls = [];
  script.runInNewContext({
    document, window, location,
    history: { replaceState(_, title, url) { urls.push(url); location.hash = url; } },
    getComputedStyle: node => ({ gridTemplateColumns: Array(node.columns).fill("120px").join(" ") }),
    Image: class {},
    Option: class { constructor(text) { this.text = text; } },
  });
  return {
    ...dom, document, window, location, links, media, stats, urls,
    visible: () => links.flatMap((link, i) => link.hidden ? [] : [i + 1]),
  };
}

function checkSelection(gallery, number) {
  const { links, position, image, original, status, prev, next } = gallery;
  const link = links[number - 1];
  assert.deepEqual(links.filter(item => item["aria-current"] === "true"), [link]);
  assert.equal(link.hidden, false);
  assert.equal(position.selectedIndex, number - 1);
  assert.equal(image.src, link.href);
  assert.equal(original.href, link.href);
  assert.equal(image.alt, "테스트 " + number + "번째 촬영 장면과 3차원 관절 좌표");
  assert.equal(status.textContent, image.alt);
  assert.equal(prev.disabled, number === 1);
  assert.equal(next.disabled, number === links.length);
}

test("fragments follow gallery order and never replace the incoming URL", () => {
  const g = mount(5, 3, "#result-5");
  checkSelection(g, 5);
  assert.deepEqual(g.position.options, ["1", "2", "3", "4", "5"]);
  assert.deepEqual(g.visible(), [3, 4, 5]);
  assert.equal(g.controls.hidden, false);
  assert.equal(g.hint.hidden, false);
  assert.ok(g.results.classList.has("strip"));
  for (const hash of ["", "#result-0", "#result-02", "#result-6", "#result-2x", "#result-3"]) {
    g.location.hash = hash;
    g.window.fire("hashchange");
    checkSelection(g, hash === "#result-3" ? 3 : 1);
  }
  assert.deepEqual(g.urls, []);
});

test("clicks, keys and the selector keep focus, bounds and replacement URLs in sync", () => {
  const g = mount(6, 2);
  for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) {
    assert.equal(g.links[1].fire("click", { [key]: true }), false);
    assert.equal(g.window.fire("keydown", { key: "ArrowRight", [key]: true }), false);
  }
  assert.equal(g.window.fire("keydown", { key: "ArrowRight", target: g.position }), false);
  assert.equal(g.window.fire("keydown", { key: "Enter" }), false);
  g.prev.fire("click");
  checkSelection(g, 1);
  assert.equal(g.links[1].fire("click"), true);
  g.links[1].focus();
  assert.equal(g.window.fire("keydown", { key: "ArrowRight" }), true);
  checkSelection(g, 3);
  assert.equal(g.document.activeElement, g.links[2]);
  g.document.activeElement = g.prev;
  g.window.fire("keydown", { key: "ArrowLeft" });
  assert.equal(g.document.activeElement, g.prev);
  g.position.selectedIndex = 4;
  g.position.fire("change");
  g.next.fire("click");
  g.next.fire("click");
  checkSelection(g, 6);
  g.prev.fire("click");
  checkSelection(g, 5);
  assert.deepEqual(g.urls, [2, 3, 2, 5, 6, 5].map(n => "#result-" + n));
});

test("resizing handles overlapping final strips, short galleries and thumbnail reuse", () => {
  const g = mount(10, 4, "#result-8");
  assert.deepEqual(g.visible(), [5, 6, 7, 8]);
  assert.equal(g.stats.thumbnails, 4);
  g.stats.writes = 0;
  g.next.fire("click");
  assert.deepEqual(g.visible(), [7, 8, 9, 10]);
  assert.equal(g.stats.writes, 4);
  assert.equal(g.stats.thumbnails, 6);
  g.prev.fire("click");
  assert.deepEqual(g.visible(), [5, 6, 7, 8]);
  assert.equal(g.stats.thumbnails, 6);
  for (const [columns, expected] of [[1, [8]], [3, [7, 8, 9]], [12, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]]) {
    g.results.columns = columns;
    g.window.fire("resize");
    assert.deepEqual(g.visible(), expected);
    checkSelection(g, 8);
  }
  assert.equal(g.stats.thumbnails, 10);
  for (const link of g.links) {
    assert.equal(link.thumbnail.src, link.href);
    assert.equal(link.thumbnail.alt, "");
  }
  assert.equal(g.menu.open, true);
  g.media.matches = true;
  g.media.fire("change");
  assert.equal(g.menu.open, false);
  checkSelection(mount(1, 6), 1);
});

test("large galleries limit visibility writes to the strips affected by navigation", () => {
  const g = mount(4096, 8);
  g.stats.writes = 0;
  for (let i = 0; i < 200; i++) {
    g.window.fire("resize");
    g.window.fire("keydown", { key: "ArrowRight" });
    g.window.fire("keydown", { key: "ArrowLeft" });
  }
  assert.equal(g.stats.writes, 0);
  assert.equal(g.stats.thumbnails, 8);
  for (let i = 0; i < 128; i++) {
    g.location.hash = i % 2 ? "#result-1" : "#result-4096";
    g.window.fire("hashchange");
  }
  assert.ok(g.stats.writes <= 128 * 16);
  assert.equal(g.stats.thumbnails, 16);
  assert.deepEqual(g.visible(), [1, 2, 3, 4, 5, 6, 7, 8]);
  checkSelection(g, 1);
});
