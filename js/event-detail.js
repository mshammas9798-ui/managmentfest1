/**
 * VISE VERSE27 — Single Event Detail & Applicant Registration Modal
 */
(function () {
  "use strict";

  const events = window.VISE_EVENTS || [];
  if (!events.length) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get("event");
  const currentEvent =
    events.find(function (ev) {
      return ev.id === slug;
    }) || events[0];

  const detailBadge = document.getElementById("detail-badge");
  const detailCategory = document.getElementById("detail-category");
  const detailTitle = document.getElementById("detail-title");
  const detailTeam = document.getElementById("detail-team");
  const detailTag = document.getElementById("detail-tag");
  const detailDescription = document.getElementById("detail-description");
  const detailHighlights = document.getElementById("detail-highlights");

  const openRegisterBtn = document.getElementById("open-event-register");
  const registerModal = document.getElementById("register-modal");
  const closeRegisterBtn = document.getElementById("close-register");
  const registerFormWrap = document.getElementById("register-form-wrap");
  const registerForm = document.getElementById("register-form");
  const registerSuccess = document.getElementById("register-success");
  const regEventName = document.getElementById("reg-event-name");
  const regConfirmMsg = document.getElementById("reg-confirm-msg");
  const regTicketId = document.getElementById("reg-ticket-id");
  const doneRegisterBtn = document.getElementById("done-register");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2800);
  }

  function populateEvent() {
    document.title = currentEvent.name + " — VISE VERSE27";

    if (detailBadge) {
      detailBadge.textContent = "EVENT " + currentEvent.number + " // VISE VERSE27";
    }
    if (detailCategory) {
      detailCategory.textContent = "VISE VERSE27 • " + currentEvent.category.toUpperCase();
    }
    if (detailTitle) {
      const words = currentEvent.name.split(" ");
      const lastWord = words.pop();
      const leading = words.join(" ");
      detailTitle.innerHTML =
        (leading ? '<span class="title-silver">' + escapeHtml(leading) + "</span> " : "") +
        '<span class="title-accent">' +
        escapeHtml(lastWord) +
        "</span>";
    }
    if (detailTeam) {
      detailTeam.textContent = "Team: " + currentEvent.teamSize;
    }
    if (detailTag) {
      detailTag.textContent = currentEvent.tag;
    }
    if (detailDescription) {
      detailDescription.textContent = currentEvent.description;
    }
    if (detailHighlights) {
      detailHighlights.innerHTML = currentEvent.highlights
        .map(function (item) {
          return "<li>" + escapeHtml(item) + "</li>";
        })
        .join("");
    }
    if (regEventName) {
      regEventName.textContent = currentEvent.name;
    }

    window.dispatchEvent(new Event("sovereign:rendered"));
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function openModal() {
    if (!registerModal) return;
    if (registerFormWrap) registerFormWrap.hidden = false;
    if (registerSuccess) registerSuccess.hidden = true;
    registerModal.hidden = false;
    registerModal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    if (!registerModal) return;
    registerModal.hidden = true;
    registerModal.setAttribute("aria-hidden", "true");
  }

  function bindModalEvents() {
    if (openRegisterBtn) {
      openRegisterBtn.addEventListener("click", openModal);
    }
    if (closeRegisterBtn) {
      closeRegisterBtn.addEventListener("click", closeModal);
    }
    if (doneRegisterBtn) {
      doneRegisterBtn.addEventListener("click", closeModal);
    }
    if (registerModal) {
      registerModal.addEventListener("click", function (e) {
        if (e.target === registerModal) {
          closeModal();
        }
      });
    }
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeModal();
      }
    });

    if (registerForm) {
      registerForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const fd = new FormData(registerForm);
        const name = String(fd.get("name") || "").trim();
        const mobile = String(fd.get("mobile") || "").replace(/[^\d+]/g, "").trim();
        const department = String(fd.get("department") || "").trim();
        const year = String(fd.get("year") || "").trim();

        if (!name) {
          showToast("Please enter applicant NAME.");
          return;
        }
        if (mobile.replace(/\D/g, "").length < 10) {
          showToast("Enter a valid 10-digit MOBILE NUMBER.");
          return;
        }
        if (!department) {
          showToast("Please enter your DEPARTMENT.");
          return;
        }
        if (!year) {
          showToast("Please select your YEAR.");
          return;
        }

        const code = "VV27-" + currentEvent.number + "-" + Math.floor(100 + Math.random() * 900);
        if (regTicketId) regTicketId.textContent = code;
        if (regConfirmMsg) {
          regConfirmMsg.textContent =
            name +
            " (" +
            department +
            ", " +
            year +
            " • Mob: " +
            mobile +
            ") registered for " +
            currentEvent.name +
            ".";
        }
        if (registerFormWrap) registerFormWrap.hidden = true;
        if (registerSuccess) registerSuccess.hidden = false;
        registerForm.reset();
        showToast("Registered for " + currentEvent.name + " (" + code + ")");
      });
    }
  }

  function init() {
    populateEvent();
    bindModalEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
