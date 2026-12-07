"use strict";

class PhysicsRequest {
  constructor({ name, email, topic, message, consent }) {
    this.name = name;
    this.email = email;
    this.topic = topic;
    this.message = message;
    this.consent = Boolean(consent);
    this.createdAt = new Date();
  }

  printToConsole() {
    const date = new Intl.DateTimeFormat("ru-RU", {
      dateStyle: "long",
      timeStyle: "medium",
    }).format(this.createdAt);

    const formattedOutput = [
      "НОВОЕ СООБЩЕНИЕ - «ФИЗИКА СЕГОДНЯ»",
      `Имя:        ${this.name}`,
      `Email:      ${this.email}`,
      `Тема:       ${this.topic}`,
      `Сообщение:  ${this.message}`,
      `Согласие:   ${this.consent ? "получено" : "не получено"}`,
      `Создано:    ${date}`,
    ].join("\n");

    console.log(formattedOutput);
  }
}

const contactForm = document.querySelector("#contact-form");
if (contactForm) {
  const fields = Array.from(contactForm.querySelectorAll("[required]"));
  const submitButton = contactForm.querySelector('button[type="submit"]');
  const status = document.querySelector("#contact-status");
  contactForm.noValidate = true;

  function validateField(field) {
    let message = field.validationMessage;
    if (!message && field.value.trim().length < field.minLength) {
      message = `Введи не меньше ${field.minLength} символов без учёта пробелов по краям.`;
    }

    document.getElementById(`${field.id}-error`).textContent = message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  }

  contactForm.addEventListener("input", (event) => {
    if (!fields.includes(event.target)) return;
    validateField(event.target);
    status.textContent = "";
  });

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;

    const invalidFields = fields.filter((field) => !validateField(field));
    if (invalidFields.length) {
      status.textContent = "";
      invalidFields[0].focus();
      return;
    }

    const formData = new FormData(contactForm);

    const request = new PhysicsRequest({
      name: formData.get("name").trim(),
      email: formData.get("email").trim(),
      topic: formData.get("topic"),
      message: formData.get("message").trim(),
      consent: formData.get("consent") === "yes",
    });

    submitButton.disabled = true;
    fields.forEach((field) => {
      field.disabled = true;
    });
    status.textContent = "Отправляем сообщение...";

    try {
      const response = await fetch(contactForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      request.printToConsole();
      contactForm.reset();
      fields.forEach((field) => {
        field.removeAttribute("aria-invalid");
      });
      status.textContent = "Сообщение отправлено.";
    } catch {
      status.textContent = "Не удалось отправить сообщение. Проверь, запущен ли сервер, и попробуй ещё раз.";
    } finally {
      fields.forEach((field) => {
        field.disabled = false;
      });
      submitButton.disabled = false;
    }
  });
}

const planetsBody = document.querySelector("#planets-body");
if (planetsBody) {
  const tableWrap = planetsBody.closest(".table-wrap");
  const status = document.querySelector("#planets-status");
  const formatNumber = new Intl.NumberFormat("ru-RU");
  let lastUpdate = "";

  async function loadPlanets() {
    try {
      const response = await fetch("http://127.0.0.1:8000/planets", {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const { data } = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("Нет данных о планетах");

      const rows = data.map(({ id, name, diameter, distance, moons }) => {
        const row = document.createElement("tr");
        const heading = document.createElement("th");
        heading.scope = "row";
        const dot = document.createElement("span");
        dot.className = `planet-dot planet-dot--${id}`;
        heading.append(dot, name);
        row.append(heading);

        [diameter, distance, moons].forEach((value) => {
          row.insertCell().textContent = formatNumber.format(value);
        });
        return row;
      });

      planetsBody.replaceChildren(...rows);
      tableWrap.hidden = false;
      lastUpdate = `Последнее обновление: ${new Date().toLocaleTimeString("ru-RU")}.`;
      status.textContent = lastUpdate;
    } catch {
      status.textContent = lastUpdate
        ? `Не удалось обновить данные. ${lastUpdate}`
        : "Не удалось загрузить данные о планетах.";
    }
  }

  loadPlanets();
  window.setInterval(loadPlanets, 30 * 1000);
}

const hasRevealContent = document.querySelector(".hero, .facts-grid");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (hasRevealContent && !prefersReducedMotion) {
  const revealSelectors = [
    ".site-header",
    ".hero__content",
    ".hero__visual",
    ".page-hero > *",
    ".section--news > .section-heading",
    ".news-list .news-card",
    ".section--tight > .section-heading .eyebrow",
    ".section--tight > .section-heading .section-heading__title",
    ".facts-grid .fact-card",
    ".planets-section > .section-heading .eyebrow",
    ".planets-section > .section-heading .section-heading__title",
    ".table-wrap",
    ".planets-table thead",
    ".planets-table tbody",
    ".feature-band__inner > *",
    ".cosmos-callout",
    ".site-footer",
  ];

  const revealElements = Array.from(
    new Set(revealSelectors.flatMap((selector) => Array.from(document.querySelectorAll(selector)))),
  ).sort((a, b) => {
    const position = a.compareDocumentPosition(b);
    return position & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });

  revealElements.forEach((element) => {
    element.classList.add("reveal-item");
    if (element.closest(".planets-table")) {
      element.classList.add("reveal-item--table");
    }
  });

  if (!("IntersectionObserver" in window)) {
    revealElements.forEach((element, index) => {
      window.setTimeout(() => element.classList.add("is-visible"), 100 + index * 150);
    });
  } else {
    const initiallyVisible = [];
    const belowFold = [];
    const initialViewportLimit = window.innerHeight * 0.92;

    revealElements.forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < initialViewportLimit) {
        initiallyVisible.push(element);
      } else {
        belowFold.push(element);
      }
    });

    let initialRevealDelay = 120;
    initiallyVisible.forEach((element) => {
      window.setTimeout(() => element.classList.add("is-visible"), initialRevealDelay);
      initialRevealDelay += element.closest(".planets-table") ? 75 : 155;
    });

    let scrollRevealDelay = 0;
    let lastScrollRevealTime = 0;

    const revealObserver = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (entering.length === 0) return;

        const now = performance.now();
        if (now - lastScrollRevealTime > 500) scrollRevealDelay = 0;

        entering.forEach((entry) => {
          revealObserver.unobserve(entry.target);
          const delay = scrollRevealDelay;
          window.setTimeout(() => entry.target.classList.add("is-visible"), delay);
          scrollRevealDelay += entry.target.closest(".planets-table") ? 75 : 155;
        });

        lastScrollRevealTime = now;
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px 65px 0px",
      },
    );

    belowFold.forEach((element) => revealObserver.observe(element));
  }
}
