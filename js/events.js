/**
 * VISE VERSE27 — Events Directory Page
 * Renders the 9 event name buttons linking to event.html?event=<id>.
 */
(function () {
  "use strict";

  const grid = document.getElementById("event-buttons-grid");
  const events = window.VISE_EVENTS || [];

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function renderEventButtons() {
    if (!grid || !events.length) return;

    grid.innerHTML = events
      .map(function (ev) {
        return (
          '<a class="event-nav-btn liquid-glass" href="event.html?event=' +
          encodeURIComponent(ev.id) +
          '" data-flame-boost>' +
          '<div class="event-btn-top">' +
          '<span class="event-num">' +
          escapeHtml(ev.number) +
          "</span>" +
          '<span class="event-pill-cat">' +
          escapeHtml(ev.category) +
          "</span>" +
          "</div>" +
          '<div class="event-btn-name">' +
          escapeHtml(ev.name) +
          "</div>" +
          '<p class="event-btn-line">' +
          escapeHtml(ev.shortLine) +
          "</p>" +
          '<div class="event-btn-foot">' +
          "<span>" +
          escapeHtml(ev.teamSize) +
          "</span>" +
          '<span class="event-btn-arrow">Open &amp; Register &rarr;</span>' +
          "</div>" +
          "</a>"
        );
      })
      .join("");

    window.dispatchEvent(new Event("sovereign:rendered"));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderEventButtons);
  } else {
    renderEventButtons();
  }
})();
