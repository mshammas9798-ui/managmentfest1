/**
 * VISE VERSE27 — First Page Opening Intro & Replay
 */
(function () {
  "use strict";

  const introOverlay = document.getElementById("intro-overlay");
  const introImage = introOverlay ? introOverlay.querySelector(".intro-image") : null;
  const skipIntroBtn = document.getElementById("skip-intro-btn");
  const replayIntroBtn = document.getElementById("replay-intro-btn");

  let revealTimer = null;
  let exitTimer = null;
  let hideTimer = null;
  let fallbackTimer = null;
  let introFinished = false;

  function clearIntroTimers() {
    clearTimeout(revealTimer);
    clearTimeout(exitTimer);
    clearTimeout(hideTimer);
    clearTimeout(fallbackTimer);
  }

  function finishIntro() {
    if (!introOverlay || introFinished) return;
    introFinished = true;
    clearIntroTimers();
    introOverlay.classList.add("is-reveal", "is-exit");
    document.body.classList.remove("intro-lock");
    hideTimer = setTimeout(function () {
      introOverlay.hidden = true;
    }, 780);
  }

  function scheduleTimers() {
    if (introFinished) return;
    clearIntroTimers();

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const revealDelay = prefersReduced ? 350 : 1250;
    const exitDelay = prefersReduced ? 1500 : 3250;

    revealTimer = setTimeout(function () {
      if (!introFinished) introOverlay.classList.add("is-reveal");
    }, revealDelay);

    exitTimer = setTimeout(finishIntro, exitDelay);
  }

  function runIntroSequence() {
    if (!introOverlay) return;

    clearIntroTimers();
    introFinished = false;

    introOverlay.hidden = false;
    introOverlay.classList.remove("is-reveal", "is-exit");
    void introOverlay.offsetWidth;
    document.body.classList.add("intro-lock");

    if (!introImage || introImage.complete) {
      scheduleTimers();
      return;
    }

    let started = false;
    function startOnce() {
      if (started || introFinished) return;
      started = true;
      scheduleTimers();
    }

    introImage.addEventListener("load", startOnce, { once: true });
    introImage.addEventListener("error", startOnce, { once: true });
    // Safety fallback if network stalls on slow mobile data
    fallbackTimer = setTimeout(startOnce, 1200);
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
