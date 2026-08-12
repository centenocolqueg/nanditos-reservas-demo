/* ================================================================
   NANDITOS — SISTEMA DE RESERVAS
   Desarrollado por AMERICO AI

   Cambia whatsappNumber por tu número:
   Ejemplo: "51987654321"
   ================================================================ */

(() => {
  "use strict";

  document.documentElement.classList.add("js");

  const CONFIG = Object.freeze({
    businessName: "Nanditos",
    whatsappNumber: "",
    locale: "es-PE",
    currency: "S/",
    storageKey: "americo-ai-nanditos-reservas-v3",
    bookingDaysAhead: 45,
    minimumAdvanceMinutes: 45
  });

  const SERVICES = Object.freeze([
    {
      id: "corte-clasico",
      aliases: ["clasico", "corte"],
      name: "Corte clásico",
      price: 25,
      duration: "40 min",
      icon: "scissors"
    },
    {
      id: "degradado",
      aliases: ["fade", "degradado-premium"],
      name: "Degradado",
      price: 30,
      duration: "50 min",
      icon: "sparkles"
    },
    {
      id: "perfilado-barba",
      aliases: ["barba", "perfilado"],
      name: "Perfilado de barba",
      price: 15,
      duration: "25 min",
      icon: "user-round"
    },
    {
      id: "corte-barba",
      aliases: ["completo", "combo"],
      name: "Corte + barba",
      price: 40,
      duration: "65 min",
      icon: "crown"
    }
  ]);

  const DEFAULT_TIMES = Object.freeze([
    "09:00",
    "09:45",
    "10:30",
    "11:15",
    "12:00",
    "14:00",
    "14:45",
    "15:30",
    "16:15",
    "17:00",
    "17:45",
    "18:30",
    "19:15"
  ]);

  const STATUS = Object.freeze({
    pending: {
      label: "Pendiente",
      className: "status--pending"
    },
    confirmed: {
      label: "Confirmada",
      className: "status--confirmed"
    },
    cancelled: {
      label: "Cancelada",
      className: "status--cancelled"
    }
  });

  const $ = (selector, scope = document) =>
    scope.querySelector(selector);

  const $$ = (selector, scope = document) =>
    [...scope.querySelectorAll(selector)];

  const first = (...selectors) => {
    for (const selector of selectors) {
      const element = $(selector);

      if (element) {
        return element;
      }
    }

    return null;
  };

  const elements = {
    header: first(".site-header", "header"),

    menuButton: first(
      ".menu-button",
      "[data-menu-button]"
    ),

    mobileMenu: first(
      ".mobile-menu",
      ".mobile-nav",
      "[data-mobile-menu]"
    ),

    form: first(
      "#bookingForm",
      ".booking-form"
    ),

    name: first(
      "#customerName",
      "#fullName",
      "#clientName",
      "[name='customerName']",
      "[name='name']"
    ),

    phone: first(
      "#customerPhone",
      "#phone",
      "[name='customerPhone']",
      "[name='phone']"
    ),

    service: first(
      "#serviceSelect",
      "#service",
      "[name='service']"
    ),

    professional: first(
      "#barberSelect",
      "#professionalSelect",
      "#professional",
      "[name='barber']",
      "[name='professional']"
    ),

    date: first(
      "#bookingDate",
      "#date",
      "[name='date']"
    ),

    time: first(
      "#bookingTime",
      "#time",
      "[name='time']"
    ),

    comment: first(
      "#bookingComment",
      "#comment",
      "#notes",
      "[name='comment']",
      "[name='notes']"
    ),

    terms: first(
      "#acceptTerms",
      "#terms",
      "[name='terms']"
    ),

    availability: first(
      "#availabilityNote",
      ".availability-note"
    ),

    submit: first(
      "#bookingSubmit",
      ".booking-submit",
      ".booking-form button[type='submit']"
    ),

    summaryService: first(
      "#summaryService",
      "[data-summary='service']"
    ),

    summaryProfessional: first(
      "#summaryBarber",
      "#summaryProfessional",
      "[data-summary='professional']"
    ),

    summaryDate: first(
      "#summaryDate",
      "[data-summary='date']"
    ),

    summaryTime: first(
      "#summaryTime",
      "[data-summary='time']"
    ),

    summaryPrice: first(
      "#summaryPrice",
      "#summaryTotal",
      "[data-summary='price']"
    ),

    summaryDuration: first(
      "#summaryDuration",
      "[data-summary='duration']"
    ),

    summaryIcon: first(
      "#summaryServiceIcon",
      ".summary-service__icon"
    ),

    charCount: first(
      "#commentCount",
      "[data-character-count]"
    ),

    modal: first(
      "#bookingModal",
      ".booking-modal"
    ),

    modalClose: first(
      "#modalClose",
      ".booking-modal .modal-close"
    ),

    modalEdit: first(
      "#modalEdit",
      ".booking-modal .modal-edit"
    ),

    modalWhatsApp: first(
      "#whatsappButton",
      ".booking-modal .button--whatsapp"
    ),

    copyButton: first(
      "#copyMessageButton",
      "[data-copy-booking]"
    ),

    appointments: first(
      "#appointmentsList",
      ".appointments-list"
    ),

    dashboardSearch: first(
      "#appointmentSearch",
      ".dashboard-search input"
    ),

    dashboardFilter: first(
      "#appointmentFilter",
      ".appointments-tools select"
    ),

    toastRegion: first(
      "#toastRegion",
      ".toast-region"
    ),

    legacyToast: first("#toast")
  };

  let currentMessage = "";
  let currentFilter = "all";
  let searchTerm = "";

  function refreshIcons() {
    if (window.lucide?.createIcons) {
      window.lucide.createIcons();
    }
  }

  function localISODate(date = new Date()) {
    const local = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000
    );

    return local.toISOString().slice(0, 10);
  }

  function dateFromISO(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
      return null;
    }

    const date = new Date(`${value}T12:00:00`);

    return Number.isNaN(date.getTime())
      ? null
      : date;
  }

  function formatDate(value, compact = false) {
    const date = dateFromISO(value);

    if (!date) {
      return "Por elegir";
    }

    const options = compact
      ? {
          day: "2-digit",
          month: "short"
        }
      : {
          weekday: "short",
          day: "2-digit",
          month: "short",
          year: "numeric"
        };

    return new Intl.DateTimeFormat(
      CONFIG.locale,
      options
    ).format(date);
  }

  function formatTime(value) {
    if (!/^\d{2}:\d{2}$/.test(value || "")) {
      return "Por elegir";
    }

    const [hour, minute] = value
      .split(":")
      .map(Number);

    const suffix =
      hour >= 12
        ? "p. m."
        : "a. m.";

    return `${hour % 12 || 12}:${String(minute).padStart(
      2,
      "0"
    )} ${suffix}`;
  }

  function money(value) {
    return `${CONFIG.currency} ${Number(value || 0).toFixed(0)}`;
  }

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>'"]/g,
      character =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          "'": "&#39;",
          '"': "&quot;"
        })[character]
    );
  }

  function setText(
    element,
    value,
    emptyValue = "Por elegir"
  ) {
    if (!element) {
      return;
    }

    const finalValue =
      value || emptyValue;

    element.textContent = finalValue;

    element.classList.toggle(
      "is-empty",
      finalValue === emptyValue
    );

    element.classList.toggle(
      "summary-empty",
      finalValue === emptyValue
    );
  }

  function serviceFromValue(value) {
    const normalizedValue = normalize(value);

    return (
      SERVICES.find(service => {
        const candidates = [
          service.id,
          service.name,
          ...service.aliases
        ].map(normalize);

        return candidates.includes(normalizedValue);
      }) || null
    );
  }

  function serviceFromCard(card) {
    if (!card) {
      return null;
    }

    const rawId =
      card.dataset.serviceId ||
      card.dataset.service ||
      card.id;

    const catalogService =
      serviceFromValue(rawId);

    const name =
      card.dataset.name ||
      $("h3", card)?.textContent?.trim();

    const priceText =
      card.dataset.price ||
      $(".service-card__meta strong", card)?.textContent ||
      "";

    const duration =
      card.dataset.duration ||
      $(".service-card__meta span", card)?.textContent?.trim();

    if (catalogService) {
      return {
        ...catalogService,

        name:
          name ||
          catalogService.name,

        price:
          Number.parseFloat(
            priceText.replace(/[^\d.]/g, "")
          ) ||
          catalogService.price,

        duration:
          duration ||
          catalogService.duration
      };
    }

    if (!name) {
      return null;
    }

    return {
      id:
        rawId ||
        normalize(name).replace(/\s+/g, "-"),

      aliases: [],

      name,

      price:
        Number.parseFloat(
          priceText.replace(/[^\d.]/g, "")
        ) || 0,

      duration:
        duration ||
        "Duración referencial",

      icon:
        card.dataset.icon ||
        "scissors"
    };
  }

  function selectedService() {
    if (!elements.service) {
      return null;
    }

    const option =
      elements.service.options?.[
        elements.service.selectedIndex
      ];

    const catalogService =
      serviceFromValue(
        elements.service.value
      );

    const card = $$(".service-card").find(item => {
      const dataValue =
        item.dataset.serviceId ||
        item.dataset.service ||
        item.id;

      return (
        normalize(dataValue) ===
          normalize(elements.service.value) ||
        normalize(
          $("h3", item)?.textContent
        ) ===
          normalize(
            option?.textContent?.split("·")[0]
          )
      );
    });

    const cardService =
      serviceFromCard(card);

    if (catalogService || cardService) {
      const base =
        cardService ||
        catalogService;

      return {
        ...catalogService,
        ...base,

        name:
          option?.dataset.name ||
          base.name,

        price:
          Number(option?.dataset.price) ||
          base.price,

        duration:
          option?.dataset.duration ||
          base.duration,

        icon:
          option?.dataset.icon ||
          base.icon ||
          "scissors"
      };
    }

    if (
      !elements.service.value ||
      !option
    ) {
      return null;
    }

    return {
      id: elements.service.value,

      name:
        option.dataset.name ||
        option.textContent
          .split("·")[0]
          .trim(),

      price:
        Number(option.dataset.price) ||
        Number.parseFloat(
          option.textContent.match(
            /S\/?\s*(\d+(?:\.\d+)?)/i
          )?.[1]
        ) ||
        0,

      duration:
        option.dataset.duration ||
        "Duración referencial",

      icon:
        option.dataset.icon ||
        "scissors"
    };
  }
