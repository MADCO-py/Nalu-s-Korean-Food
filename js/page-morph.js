// =========================================================
// page-morph.js — ambient background that shifts color as you scroll
// =========================================================
// Reads every element with [data-bg-color="R,G,B"] as a waypoint, finds which
// two waypoints straddle a reference line at 40% of the viewport height, and
// smoothly (smoothstep) interpolates the fixed #page-bg between them over a
// transition band equal to 25% of the viewport height.

(function () {
  const bgEl = document.getElementById("page-bg");
  if (!bgEl) return;

  function parseColor(str) {
    return str.split(",").map((n) => parseInt(n.trim(), 10));
  }

  function smoothstep(t) {
    const clamped = Math.max(0, Math.min(1, t));
    return clamped * clamped * (3 - 2 * clamped);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getWaypoints() {
    return Array.from(document.querySelectorAll("[data-bg-color]"))
      .map((el) => ({
        top: el.getBoundingClientRect().top,
        color: parseColor(el.dataset.bgColor),
      }))
      .sort((a, b) => a.top - b.top);
  }

  let ticking = false;

  function update() {
    ticking = false;

    const viewportH = window.innerHeight;
    const referenceY = viewportH * 0.4;
    const transitionBand = viewportH * 0.25;

    const waypoints = getWaypoints();
    if (waypoints.length === 0) return;

    let prev = null;
    let next = null;
    for (let i = 0; i < waypoints.length; i++) {
      if (waypoints[i].top <= referenceY) {
        prev = waypoints[i];
      } else if (next === null) {
        next = waypoints[i];
      }
    }

    let color;
    if (!prev) {
      color = waypoints[0].color;
    } else if (!next) {
      color = prev.color;
    } else {
      const t = (referenceY - prev.top) / transitionBand;
      const eased = smoothstep(t);
      color = [
        lerp(prev.color[0], next.color[0], eased),
        lerp(prev.color[1], next.color[1], eased),
        lerp(prev.color[2], next.color[2], eased),
      ];
    }

    const [r, g, b] = color.map((n) => Math.round(n));
    bgEl.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();
