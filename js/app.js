/**
 * VISE VERSE27 — First Page Opening Intro, Replay & Palette Copy
 */
(function () {
  "use strict";

  const introOverlay = document.getElementById("intro-overlay");
  const skipIntroBtn = document.getElementById("skip-intro-btn");
  const replayIntroBtn = document.getElementById("replay-intro-btn");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  let revealTimer = null;
  let exitTimer = null;
  let hideTimer = null;
  let introFinished = false;

  function finishIntro() {
    if (!introOverlay || introFinished) return;
    introFinished = true;
    clearTimeout(revealTimer);
    clearTimeout(exitTimer);
    clearTimeout(hideTimer);
    introOverlay.classList.add("is-reveal", "is-exit");
    document.body.classList.remove("intro-lock");
    hideTimer = setTimeout(function () {
      introOverlay.hidden = true;
    }, 860);
  }

  function runIntroSequence() {
    if (!introOverlay) return;

    clearTimeout(revealTimer);
    clearTimeout(exitTimer);
    clearTimeout(hideTimer);
    introFinished = false;

    introOverlay.hidden = false;
    introOverlay.classList.remove("is-reveal", "is-exit");
    void introOverlay.offsetWidth;
    document.body.classList.add("intro-lock");

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const revealDelay = prefersReduced ? 450 : 1350;
    const exitDelay = prefersReduced ? 1700 : 3450;

    revealTimer = setTimeout(function () {
      if (!introFinished) introOverlay.classList.add("is-reveal");
    }, revealDelay);

    exitTimer = setTimeout(finishIntro, exitDelay);
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2600);
  }

  function bindEvents() {
    if (skipIntroBtn) {
      skipIntroBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        finishIntro();
      });
    }

    if (introOverlay) {
      introOverlay.addEventListener("click", finishIntro);
    }

    if (replayIntroBtn) {
      replayIntroBtn.addEventListener("click", runIntroSequence);
    }

    window.addEventListener("keydown", function (e) {
      if (!introFinished && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) {
        finishIntro();
      }
    });
  }

  function init() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("skipIntro") === "1" && introOverlay) {
      introFinished = true;
      introOverlay.hidden = true;
    } else {
      runIntroSequence();
    }
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
