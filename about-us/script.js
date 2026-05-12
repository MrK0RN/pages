(function () {
  "use strict";

  function apiBase() {
    var bp = typeof window.__KONTURM_BASE_PATH__ === "string" ? window.__KONTURM_BASE_PATH__ : "";
    return (bp || "") + "/api";
  }

  function konturmFetchJson(path, options) {
    var url = apiBase() + path;
    var opts = options || {};
    opts.headers = opts.headers || {};
    if (!opts.headers.Accept) opts.headers.Accept = "application/json";
    if (opts.body && typeof opts.body === "string" && !opts.headers["Content-Type"]) {
      opts.headers["Content-Type"] = "application/json";
    }
    return fetch(url, opts).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          throw new Error(res.status + " " + (t || res.statusText));
        });
      }
      return res.json();
    });
  }

  function setupMobileNav() {
    var burger = document.querySelector(".site-header__burger");
    var drawer = document.getElementById("site-mobile-drawer");
    var closeBtn = document.querySelector(".site-header__drawer-close");
    if (!burger || !drawer) return;

    function openNav() {
      drawer.classList.add("is-open");
      document.body.classList.add("is-nav-open");
      burger.setAttribute("aria-expanded", "true");
      if (closeBtn) closeBtn.focus();
    }

    function closeNav() {
      drawer.classList.remove("is-open");
      document.body.classList.remove("is-nav-open");
      burger.setAttribute("aria-expanded", "false");
      burger.focus();
    }

    burger.addEventListener("click", openNav);
    if (closeBtn) closeBtn.addEventListener("click", closeNav);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) closeNav();
    });
  }

  window.KonturM = window.KonturM || {};
  window.KonturM.fetchJson = konturmFetchJson;
  window.KonturM.setupMobileNav = setupMobileNav;

  document.addEventListener("DOMContentLoaded", function () {
    setupMobileNav();
  });
})();

(function () {
  "use strict";

  document.documentElement.classList.add("ab-reveal-js");

  function revealSection(section) {
    var items = section.querySelectorAll(".ab-reveal-item");
    if (!items.length) {
      return;
    }

    var reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }
          items.forEach(function (el) {
            el.classList.add("is-visible");
          });
          observer.unobserve(entry.target);
        });
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
    );

    io.observe(section);
  }

  function run() {
    document.querySelectorAll(".ab-workflow, .ab-why").forEach(revealSection);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();

(function () {
  "use strict";

  var K = window.KonturM;
  if (!K || typeof K.fetchJson !== "function") return;

  var successPopup = null;

  function ensureSuccessPopup() {
    if (successPopup) return successPopup;

    var root = document.createElement("div");
    root.className = "request-success-popup";
    root.hidden = true;
    root.innerHTML =
      '<div class="request-success-popup__overlay" data-request-success-close></div>' +
      '<div class="request-success-popup__dialog" role="dialog" aria-modal="true" aria-labelledby="request-success-title">' +
      '<button class="request-success-popup__close" type="button" aria-label="Закрыть окно" data-request-success-close>×</button>' +
      '<h2 class="request-success-popup__title" id="request-success-title">Спасибо за заявку!</h2>' +
      '<p class="request-success-popup__text" id="request-success-text">Мы свяжемся с вами в ближайшее время.</p>' +
      '<p class="request-success-popup__messengers-hint" id="request-success-msgr-hint" hidden>Напишите нам в мессенджерах</p>' +
      '<div class="request-success-popup__messengers-wrap" id="request-success-messengers-wrap"></div>' +
      '<button class="request-success-popup__button" type="button" data-request-success-close>Понятно</button>' +
      "</div>";

    document.body.appendChild(root);
    var msgrWrap = root.querySelector("#request-success-messengers-wrap");
    var msgrHint = root.querySelector("#request-success-msgr-hint");
    var msgrTpl = document.getElementById("km-success-messengers-tpl");
    if (msgrWrap && msgrTpl && msgrTpl.content && msgrTpl.content.querySelector(".popup-messengers")) {
      msgrWrap.appendChild(msgrTpl.content.cloneNode(true));
      if (msgrHint) msgrHint.hidden = false;
    }
    root.querySelectorAll("[data-request-success-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        root.hidden = true;
        document.body.style.overflow = "";
      });
    });
    successPopup = root;
    return successPopup;
  }

  function showRequestAcceptedPopup(text) {
    var popup = ensureSuccessPopup();
    var textEl = popup.querySelector("#request-success-text");
    if (textEl) {
      textEl.textContent = text || "Мы свяжемся с вами в ближайшее время.";
    }
    popup.hidden = false;
    document.body.style.overflow = "hidden";
  }

  K.showRequestAcceptedPopup = showRequestAcceptedPopup;

  function validateInn(inn) {
    if (!inn) return true;
    var s = String(inn).replace(/\D/g, "");
    return s.length === 10 || s.length === 12;
  }

  function init() {
    var popup = document.getElementById("callback-popup");
    var form = document.getElementById("callback-popup-form");
    var submitBtn = document.getElementById("callback-popup-submit");
    var statusEl = document.getElementById("callback-popup-status");
    if (!popup || !form) return;

    var isFile = window.location.protocol === "file:";
    var lastActive = null;

    function openPopup() {
      lastActive = document.activeElement;
      popup.hidden = false;
      document.body.style.overflow = "hidden";
      var firstInput = form.querySelector("input, textarea");
      if (firstInput) firstInput.focus();
    }

    function closePopup() {
      popup.hidden = true;
      document.body.style.overflow = "";
      if (lastActive && typeof lastActive.focus === "function") {
        lastActive.focus();
      }
    }

    function showStatus(text, type) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = "callback-popup__status callback-popup__status--" + type;
      statusEl.hidden = false;
    }

    document.querySelectorAll("[data-open-callback-popup]").forEach(function (btn) {
      btn.addEventListener("click", openPopup);
    });

    popup.querySelectorAll("[data-close-callback-popup]").forEach(function (btn) {
      btn.addEventListener("click", closePopup);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (successPopup && !successPopup.hidden) {
        successPopup.hidden = true;
        document.body.style.overflow = "";
        return;
      }
      if (!popup.hidden) closePopup();
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (statusEl) statusEl.hidden = true;

      if (isFile) {
        var phone =
          window.__KONTURM_CONTACTS__ && window.__KONTURM_CONTACTS__.phone_main_label
            ? window.__KONTURM_CONTACTS__.phone_main_label
            : "";
        showStatus(
          "Для отправки заявки откройте страницу на сайте или позвоните" + (phone ? ": " + phone : "."),
          "error"
        );
        return;
      }

      var fd = new FormData(form);
      var inn = String(fd.get("customer_inn") || "").replace(/\D/g, "");
      if (!validateInn(inn)) {
        showStatus("ИНН должен содержать 10 или 12 цифр", "error");
        return;
      }

      var payload = {
        customer_name: String(fd.get("customer_name") || ""),
        customer_phone: String(fd.get("customer_phone") || ""),
        customer_email: String(fd.get("customer_email") || ""),
        customer_company: String(fd.get("customer_company") || ""),
        customer_inn: inn,
        comment: String(fd.get("comment") || ""),
      };

      if (submitBtn) submitBtn.disabled = true;
      K.fetchJson("/callback/request", { method: "POST", body: JSON.stringify(payload) })
        .then(function () {
          showStatus("Заявка отправлена. Мы скоро свяжемся с вами.", "success");
          form.reset();
          closePopup();
          showRequestAcceptedPopup("Спасибо! Мы свяжемся с вами для уточнения деталей.");
        })
        .catch(function (e) {
          showStatus("Ошибка отправки: " + (e.message || "попробуйте позже"), "error");
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
