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
  function selectServiceCard(card) {
    const service = serviceFromCard(card);

    if (!service || !elements.service) {
      return;
    }

    const options = [
      ...elements.service.options
    ];

    let option = options.find(
      item =>
        normalize(item.value) ===
        normalize(service.id)
    );

    if (!option) {
      option = options.find(
        item =>
          normalize(item.textContent).includes(
            normalize(service.name)
          )
      );
    }

    if (option) {
      elements.service.value =
        option.value;
    } else {
      option = new Option(
        `${service.name} · ${money(service.price)}`,
        service.id
      );

      option.dataset.price =
        service.price;

      option.dataset.duration =
        service.duration;

      option.dataset.icon =
        service.icon;

      elements.service.add(option);

      elements.service.value =
        service.id;
    }

    elements.service.dispatchEvent(
      new Event(
        "change",
        {
          bubbles: true
        }
      )
    );

    first(
      "#reservar",
      ".booking"
    )?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    window.setTimeout(
      () =>
        elements.service?.focus({
          preventScroll: true
        }),
      550
    );
  }

  function markSelectedService() {
    const selected =
      selectedService();

    $$(".service-card").forEach(
      card => {
        const cardService =
          serviceFromCard(card);

        const isSelected =
          selected &&
          cardService &&
          (
            normalize(cardService.id) ===
              normalize(selected.id) ||
            normalize(cardService.name) ===
              normalize(selected.name)
          );

        card.classList.toggle(
          "is-selected",
          Boolean(isSelected)
        );

        card.setAttribute(
          "aria-selected",
          String(Boolean(isSelected))
        );
      }
    );
  }

  function updateSummary() {
    const service =
      selectedService();

    const professionalOption =
      elements.professional
        ?.options?.[
          elements.professional
            .selectedIndex
        ];

    const professional =
      elements.professional?.value
        ? professionalOption
            ?.textContent
            ?.trim() ||
          elements.professional.value
        : "";

    setText(
      elements.summaryService,
      service?.name
    );

    setText(
      elements.summaryProfessional,
      professional
    );

    setText(
      elements.summaryDate,
      elements.date?.value
        ? formatDate(
            elements.date.value
          )
        : ""
    );

    setText(
      elements.summaryTime,
      elements.time?.value
        ? formatTime(
            elements.time.value
          )
        : ""
    );

    setText(
      elements.summaryDuration,
      service?.duration,
      "—"
    );

    if (elements.summaryPrice) {
      elements.summaryPrice.textContent =
        money(service?.price);
    }

    if (elements.summaryIcon) {
      elements.summaryIcon.innerHTML = `
        <i
          data-lucide="${escapeHTML(
            service?.icon ||
              "scissors"
          )}"
          aria-hidden="true"
        ></i>
      `;

      refreshIcons();
    }

    markSelectedService();
  }

  function availableTimesFor(
    dateValue
  ) {
    if (!dateValue) {
      return [...DEFAULT_TIMES];
    }

    const selectedDate =
      dateFromISO(dateValue);

    if (
      !selectedDate ||
      selectedDate.getDay() === 0
    ) {
      return [];
    }

    if (
      dateValue !==
      localISODate()
    ) {
      return [...DEFAULT_TIMES];
    }

    const minimum =
      Date.now() +
      CONFIG.minimumAdvanceMinutes *
        60000;

    return DEFAULT_TIMES.filter(
      time => {
        const [
          hour,
          minute
        ] = time
          .split(":")
          .map(Number);

        const slot =
          new Date();

        slot.setHours(
          hour,
          minute,
          0,
          0
        );

        return (
          slot.getTime() >=
          minimum
        );
      }
    );
  }

  function setAvailability(
    message,
    available = false
  ) {
    if (!elements.availability) {
      return;
    }

    elements.availability
      .classList
      .toggle(
        "is-available",
        available
      );

    elements.availability.innerHTML = `
      <i
        data-lucide="${
          available
            ? "circle-check"
            : "info"
        }"
        aria-hidden="true"
      ></i>

      <span>
        ${escapeHTML(message)}
      </span>
    `;

    refreshIcons();
  }

  function refreshTimeOptions() {
    if (!elements.time) {
      return;
    }

    const previousValue =
      elements.time.value;

    const dateValue =
      elements.date?.value ||
      "";

    const selectedDate =
      dateFromISO(dateValue);

    const times =
      availableTimesFor(
        dateValue
      );

    if (!dateValue) {
      elements.time.innerHTML = `
        <option value="">
          Primero elige una fecha
        </option>
      `;

      elements.time.disabled =
        true;

      setAvailability(
        "Selecciona una fecha para consultar los horarios."
      );

      updateSummary();

      return;
    }

    if (
      selectedDate?.getDay() ===
      0
    ) {
      elements.time.innerHTML = `
        <option value="">
          No atendemos los domingos
        </option>
      `;

      elements.time.disabled =
        true;

      setAvailability(
        "Los domingos no hay atención. Elige otra fecha."
      );

      setFieldError(
        elements.date,
        "Elige una fecha de lunes a sábado."
      );

      updateSummary();

      return;
    }

    clearFieldError(
      elements.date
    );

    elements.time.disabled =
      false;

    elements.time.innerHTML = [
      `
        <option value="">
          Elige un horario
        </option>
      `,

      ...times.map(
        time => `
          <option value="${time}">
            ${formatTime(time)}
          </option>
        `
      )
    ].join("");

    if (
      times.includes(
        previousValue
      )
    ) {
      elements.time.value =
        previousValue;
    }

    if (!times.length) {
      elements.time.innerHTML = `
        <option value="">
          Sin horarios disponibles
        </option>
      `;

      elements.time.disabled =
        true;

      setAvailability(
        "Ya no quedan horarios disponibles para hoy."
      );
    } else if (
      elements.time.value
    ) {
      setAvailability(
        `Horario disponible: ${formatTime(
          elements.time.value
        )}.`,
        true
      );
    } else {
      setAvailability(
        `${times.length} horarios disponibles para ${formatDate(
          dateValue,
          true
        )}.`,
        true
      );
    }

    updateSummary();
  }

  function fieldContainer(
    input
  ) {
    return (
      input?.closest(".field") ||
      input?.parentElement ||
      null
    );
  }

  function setFieldError(
    input,
    message
  ) {
    if (!input) {
      return false;
    }

    const field =
      fieldContainer(input);

    field?.classList.add(
      "has-error"
    );

    const error =
      field?.querySelector(
        ".field-error"
      );

    if (error) {
      error.textContent =
        message;
    }

    input.setAttribute(
      "aria-invalid",
      "true"
    );

    input.setCustomValidity(
      message
    );

    return false;
  }

  function clearFieldError(
    input
  ) {
    if (!input) {
      return;
    }

    const field =
      fieldContainer(input);

    field?.classList.remove(
      "has-error"
    );

    const error =
      field?.querySelector(
        ".field-error"
      );

    if (error) {
      error.textContent = "";
    }

    input.removeAttribute(
      "aria-invalid"
    );

    input.setCustomValidity("");
  }

  function validateInput(
    input
  ) {
    if (!input) {
      return true;
    }

    clearFieldError(input);

    const value =
      input.type === "checkbox"
        ? input.checked
        : input.value.trim();

    if (
      input === elements.name
    ) {
      if (!value) {
        return setFieldError(
          input,
          "Escribe tu nombre."
        );
      }

      if (
        value.length < 2
      ) {
        return setFieldError(
          input,
          "El nombre debe tener al menos 2 caracteres."
        );
      }
    }

    if (
      input === elements.phone
    ) {
      const digits =
        input.value.replace(
          /\D/g,
          ""
        );

      if (!digits) {
        return setFieldError(
          input,
          "Escribe tu número de celular."
        );
      }

      if (
        digits.length < 9 ||
        digits.length > 15
      ) {
        return setFieldError(
          input,
          "Ingresa un celular válido."
        );
      }
    }

    if (
      input ===
        elements.service &&
      !value
    ) {
      return setFieldError(
        input,
        "Elige un servicio."
      );
    }

    if (
      input ===
        elements.professional &&
      !value
    ) {
      return setFieldError(
        input,
        "Elige un profesional."
      );
    }

    if (
      input === elements.date
    ) {
      const date =
        dateFromISO(
          input.value
        );

      if (!date) {
        return setFieldError(
          input,
          "Elige una fecha."
        );
      }

      if (
        input.value <
        localISODate()
      ) {
        return setFieldError(
          input,
          "La fecha no puede estar en el pasado."
        );
      }

      if (
        date.getDay() === 0
      ) {
        return setFieldError(
          input,
          "Los domingos no hay atención."
        );
      }
    }

    if (
      input === elements.time &&
      !value
    ) {
      return setFieldError(
        input,
        "Elige un horario disponible."
      );
    }

    if (
      input === elements.terms &&
      !input.checked
    ) {
      return setFieldError(
        input,
        "Debes aceptar el envío de la solicitud."
      );
    }

    if (
      input.required &&
      !value
    ) {
      return setFieldError(
        input,
        "Este campo es obligatorio."
      );
    }

    return true;
  }

  function validateForm() {
    const fields = [
      elements.name,
      elements.phone,
      elements.service,
      elements.professional,
      elements.date,
      elements.time,
      elements.terms
    ].filter(Boolean);

    const results =
      fields.map(
        validateInput
      );

    const firstInvalid =
      fields.find(
        input =>
          input.getAttribute(
            "aria-invalid"
          ) === "true"
      );

    if (firstInvalid) {
      firstInvalid.focus({
        preventScroll: true
      });

      fieldContainer(
        firstInvalid
      )?.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }

    return results.every(
      Boolean
    );
  }

  function readBookings() {
    try {
      const parsed =
        JSON.parse(
          localStorage.getItem(
            CONFIG.storageKey
          )
        );

      if (
        Array.isArray(parsed)
      ) {
        return parsed;
      }
    } catch (error) {
      console.warn(
        "No se pudieron leer las reservas locales.",
        error
      );
    }

    const samples =
      createSampleBookings();

    saveBookings(samples);

    return samples;
  }

  function saveBookings(
    bookings
  ) {
    try {
      localStorage.setItem(
        CONFIG.storageKey,
        JSON.stringify(bookings)
      );

      return true;
    } catch (error) {
      console.warn(
        "No se pudieron guardar las reservas locales.",
        error
      );

      showToast(
        "No se pudo guardar la reserva en este navegador.",
        "error"
      );

      return false;
    }
  }

  function addDays(days) {
    const date =
      new Date();

    date.setDate(
      date.getDate() +
        days
    );

    return localISODate(date);
  }

  function createSampleBookings() {
    return [
      {
        id: "DEMO-101",
        name: "Luis Paredes",
        phone: "999 000 111",
        service: "Degradado",
        price: 30,
        professional: "Carlos",
        date: localISODate(),
        time: "10:30",
        comment: "",
        status: "confirmed",
        sample: true,
        createdAt:
          new Date()
            .toISOString()
      },
      {
        id: "DEMO-102",
        name: "Marco Ruiz",
        phone: "999 000 222",
        service:
          "Corte + barba",
        price: 40,
        professional:
          "Primer profesional disponible",
        date: localISODate(),
        time: "15:30",
        comment: "",
        status: "pending",
        sample: true,
        createdAt:
          new Date()
            .toISOString()
      },
      {
        id: "DEMO-103",
        name: "José Arias",
        phone: "999 000 333",
        service:
          "Corte clásico",
        price: 25,
        professional:
          "Diego",
        date: addDays(1),
        time: "11:15",
        comment: "",
        status: "pending",
        sample: true,
        createdAt:
          new Date()
            .toISOString()
      }
    ];
  }

  function initials(name) {
    return String(
      name || "N"
    )
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(
        word => word[0]
      )
      .join("")
      .toUpperCase();
  }

  function generateBookingCode() {
    const date =
      new Date();

    const stamp = [
      String(
        date.getFullYear()
      ).slice(-2),

      String(
        date.getMonth() + 1
      ).padStart(2, "0"),

      String(
        date.getDate()
      ).padStart(2, "0")
    ].join("");

    const random =
      Math.floor(
        1000 +
        Math.random() *
          9000
      );

    return `ND-${stamp}-${random}`;
  }

  function buildWhatsAppMessage(
    booking
  ) {
    const lines = [
      `Hola, deseo solicitar una reserva en ${CONFIG.businessName}.`,
      "",
      `✂️ Servicio: ${booking.service}`,
      `👤 Cliente: ${booking.name}`,
      `📱 Celular: ${booking.phone}`,
      `🧑‍💼 Profesional: ${booking.professional}`,
      `📅 Fecha: ${formatDate(booking.date)}`,
      `🕐 Hora: ${formatTime(booking.time)}`,
      `💰 Precio referencial: ${money(booking.price)}`
    ];

    if (booking.comment) {
      lines.push(
        `📝 Comentario: ${booking.comment}`
      );
    }

    lines.push(
      "",
      `Código de solicitud: ${booking.id}`,
      "Quedo atento a la confirmación. Gracias."
    );

    return lines.join("\n");
  }

  function whatsappURL(
    message
  ) {
    const number =
      CONFIG.whatsappNumber
        .replace(/\D/g, "");

    const base =
      number
        ? `https://wa.me/${number}`
        : "https://wa.me/";

    return `${base}?text=${encodeURIComponent(
      message
    )}`;
      }
     function updateModal(booking) {
    const values = {
      name: booking.name,
      phone: booking.phone,
      service: booking.service,
      professional: booking.professional,
      barber: booking.professional,
      date: formatDate(
        booking.date
      ),
      time: formatTime(
        booking.time
      ),
      price: money(
        booking.price
      ),
      total: money(
        booking.price
      ),
      code: booking.id
    };

    Object.entries(
      values
    ).forEach(
      ([key, value]) => {
        $$(
          `[data-booking="${key}"], #modal${key[0].toUpperCase()}${key.slice(
            1
          )}`
        ).forEach(
          element => {
            element.textContent =
              value;
          }
        );
      }
    );

    if (
      elements.modalWhatsApp
    ) {
      elements.modalWhatsApp.href =
        whatsappURL(
          currentMessage
        );
    }
  }

  function openModal() {
    if (!elements.modal) {
      return;
    }

    if (
      typeof elements.modal
        .showModal === "function"
    ) {
      if (
        !elements.modal.open
      ) {
        elements.modal.showModal();
      }
    } else {
      elements.modal.setAttribute(
        "open",
        ""
      );

      elements.modal.classList.add(
        "is-open"
      );
    }

    document.body.classList.add(
      "modal-open"
    );

    window.setTimeout(
      () =>
        elements.modalClose?.focus(),
      60
    );
  }

  function closeModal() {
    if (!elements.modal) {
      return;
    }

    if (
      typeof elements.modal.close ===
        "function" &&
      elements.modal.open
    ) {
      elements.modal.close();
    } else {
      elements.modal.removeAttribute(
        "open"
      );

      elements.modal.classList.remove(
        "is-open"
      );
    }

    document.body.classList.remove(
      "modal-open"
    );
  }

  function showToast(
    message,
    type = "success"
  ) {
    if (
      elements.toastRegion
    ) {
      const toast =
        document.createElement(
          "div"
        );

      toast.className =
        `toast is-${type}`;

      toast.innerHTML = `
        <i
          data-lucide="${
            type === "error"
              ? "circle-alert"
              : "circle-check"
          }"
          aria-hidden="true"
        ></i>

        <span>
          ${escapeHTML(message)}
        </span>
      `;

      elements.toastRegion.appendChild(
        toast
      );

      refreshIcons();

      window.setTimeout(
        () =>
          toast.classList.add(
            "is-leaving"
          ),
        2800
      );

      window.setTimeout(
        () => toast.remove(),
        3100
      );

      return;
    }

    if (
      elements.legacyToast
    ) {
      elements.legacyToast.textContent =
        message;

      elements.legacyToast.className =
        `toast is-visible is-${type}`;

      window.clearTimeout(
        showToast.timer
      );

      showToast.timer =
        window.setTimeout(
          () =>
            elements.legacyToast
              .classList
              .remove(
                "is-visible"
              ),
          2600
        );
    }
  }

  function submitBooking(
    event
  ) {
    event.preventDefault();

    if (!validateForm()) {
      showToast(
        "Revisa los campos marcados.",
        "error"
      );

      return;
    }

    const service =
      selectedService();

    const professionalOption =
      elements.professional
        .options[
          elements.professional
            .selectedIndex
        ];

    const booking = {
      id:
        generateBookingCode(),

      name:
        elements.name.value.trim(),

      phone:
        elements.phone.value.trim(),

      service:
        service.name,

      price:
        service.price,

      professional:
        professionalOption
          ?.textContent
          ?.trim() ||
        elements.professional.value,

      date:
        elements.date.value,

      time:
        elements.time.value,

      comment:
        elements.comment
          ?.value
          .trim() || "",

      status:
        "pending",

      sample:
        false,

      createdAt:
        new Date()
          .toISOString()
    };

    const bookings =
      readBookings();

    bookings.unshift(
      booking
    );

    if (
      !saveBookings(bookings)
    ) {
      return;
    }

    currentMessage =
      buildWhatsAppMessage(
        booking
      );

    updateModal(
      booking
    );

    renderAppointments();

    openModal();
  }

  async function copyMessage() {
    if (!currentMessage) {
      return;
    }

    try {
      await navigator.clipboard
        .writeText(
          currentMessage
        );
    } catch (error) {
      const temporary =
        document.createElement(
          "textarea"
        );

      temporary.value =
        currentMessage;

      temporary.setAttribute(
        "readonly",
        ""
      );

      temporary.style.position =
        "fixed";

      temporary.style.opacity =
        "0";

      document.body.appendChild(
        temporary
      );

      temporary.select();

      document.execCommand(
        "copy"
      );

      temporary.remove();
    }

    showToast(
      "Mensaje copiado."
    );
  }

  function filteredBookings(
    bookings
  ) {
    return bookings.filter(
      booking => {
        const matchesStatus =
          currentFilter === "all" ||
          booking.status ===
            currentFilter;

        const haystack =
          normalize(
            `${booking.name} ${booking.phone} ${booking.service} ${booking.professional} ${booking.id}`
          );

        return (
          matchesStatus &&
          (
            !searchTerm ||
            haystack.includes(
              searchTerm
            )
          )
        );
      }
    );
  }

  function updateDashboardMetrics(
    bookings
  ) {
    const today =
      localISODate();

    const metrics = {
      total:
        bookings.length,

      today:
        bookings.filter(
          item =>
            item.date === today &&
            item.status !==
              "cancelled"
        ).length,

      pending:
        bookings.filter(
          item =>
            item.status ===
              "pending"
        ).length,

      confirmed:
        bookings.filter(
          item =>
            item.status ===
              "confirmed"
        ).length,

      cancelled:
        bookings.filter(
          item =>
            item.status ===
              "cancelled"
        ).length,

      revenue:
        money(
          bookings
            .filter(
              item =>
                item.status ===
                  "confirmed"
            )
            .reduce(
              (
                total,
                item
              ) =>
                total +
                Number(
                  item.price || 0
                ),
              0
            )
        )
    };

    Object.entries(
      metrics
    ).forEach(
      ([key, value]) => {
        $$(
          `[data-stat="${key}"]`
        ).forEach(
          element => {
            element.textContent =
              value;
          }
        );
      }
    );

    const directSelectors = {
      total: [
        "#metricTotal",
        "#statTotal"
      ],

      today: [
        "#metricToday",
        "#statToday"
      ],

      pending: [
        "#metricPending",
        "#statPending"
      ],

      confirmed: [
        "#metricConfirmed",
        "#statConfirmed"
      ],

      cancelled: [
        "#metricCancelled",
        "#statCancelled"
      ],

      revenue: [
        "#metricRevenue",
        "#statRevenue"
      ]
    };

    Object.entries(
      directSelectors
    ).forEach(
      (
        [
          key,
          selectors
        ]
      ) => {
        selectors.forEach(
          selector => {
            const element =
              $(selector);

            if (element) {
              element.textContent =
                metrics[key];
            }
          }
        );
      }
    );
  }

  function renderAppointments() {
    const bookings =
      readBookings();

    updateDashboardMetrics(
      bookings
    );

    if (
      !elements.appointments
    ) {
      return;
    }

    const visible =
      filteredBookings(
        bookings
      );

    if (!visible.length) {
      elements.appointments
        .innerHTML = `
          <div class="appointments-empty">
            <i
              data-lucide="calendar-x"
              aria-hidden="true"
            ></i>

            <strong>
              No hay reservas
            </strong>

            <span>
              Prueba con otro filtro o registra una nueva cita.
            </span>
          </div>
        `;

      refreshIcons();

      return;
    }

    const avatarClasses = [
      "",
      "appointment__avatar--two",
      "appointment__avatar--three"
    ];

    elements.appointments
      .innerHTML = visible
        .map(
          (
            booking,
            index
          ) => {
            const status =
              STATUS[
                booking.status
              ] ||
              STATUS.pending;

            return `
              <article
                class="appointment"
                data-booking-id="${escapeHTML(
                  booking.id
                )}"
              >
                <time
                  datetime="${escapeHTML(
                    `${booking.date}T${booking.time}`
                  )}"
                >
                  ${escapeHTML(
                    formatTime(
                      booking.time
                    )
                      .replace(
                        " a. m.",
                        ""
                      )
                      .replace(
                        " p. m.",
                        ""
                      )
                  )}

                  <small>
                    ${escapeHTML(
                      formatDate(
                        booking.date,
                        true
                      )
                    )}
                  </small>
                </time>

                <div
                  class="appointment__avatar ${
                    avatarClasses[
                      index %
                        avatarClasses.length
                    ]
                  }"
                >
                  ${escapeHTML(
                    initials(
                      booking.name
                    )
                  )}
                </div>

                <div class="appointment__client">
                  <strong>
                    ${escapeHTML(
                      booking.name
                    )}
                  </strong>

                  <small>
                    ${escapeHTML(
                      booking.service
                    )}
                    ·
                    ${escapeHTML(
                      booking.professional
                    )}
                  </small>
                </div>

                <span
                  class="status ${status.className}"
                >
                  ${status.label}
                </span>

                <div
                  class="appointment__actions"
                  aria-label="Acciones para ${escapeHTML(
                    booking.name
                  )}"
                >
                  <button
                    type="button"
                    data-booking-action="confirm"
                    data-booking-id="${escapeHTML(
                      booking.id
                    )}"
                    aria-label="Confirmar reserva"
                    title="Confirmar"
                  >
                    <i
                      data-lucide="check"
                      aria-hidden="true"
                    ></i>
                  </button>

                  <button
                    type="button"
                    data-booking-action="cancel"
                    data-booking-id="${escapeHTML(
                      booking.id
                    )}"
                    aria-label="Cancelar reserva"
                    title="Cancelar"
                  >
                    <i
                      data-lucide="x"
                      aria-hidden="true"
                    ></i>
                  </button>
                </div>
              </article>
            `;
          }
        )
        .join("");

    refreshIcons();
  }

  function updateBookingStatus(
    id,
    action
  ) {
    const status =
      action === "confirm" ||
      action === "confirmed"
        ? "confirmed"
        : "cancelled";

    const bookings =
      readBookings().map(
        booking =>
          booking.id === id
            ? {
                ...booking,
                status
              }
            : booking
      );

    saveBookings(
      bookings
    );

    renderAppointments();

    showToast(
      status === "confirmed"
        ? "Reserva confirmada."
        : "Reserva cancelada."
    );
       }
     function setupDate() {
    if (!elements.date) return;

    const maximum = new Date();

    maximum.setDate(
      maximum.getDate() +
        CONFIG.bookingDaysAhead
    );

    elements.date.min =
      localISODate();

    elements.date.max =
      localISODate(maximum);

    if (!elements.date.value) {
      elements.date.value =
        localISODate();
    }

    refreshTimeOptions();
  }

  function setupFormEvents() {
    if (!elements.form) {
      return;
    }

    elements.form.addEventListener(
      "submit",
      submitBooking
    );

    [
      elements.name,
      elements.phone,
      elements.service,
      elements.professional,
      elements.time,
      elements.terms
    ]
      .filter(Boolean)
      .forEach(input => {
        const eventName =
          input.matches(
            "select, [type='checkbox']"
          )
            ? "change"
            : "input";

        input.addEventListener(
          eventName,
          () => {
            clearFieldError(input);

            if (
              input === elements.time
            ) {
              setAvailability(
                input.value
                  ? `Horario disponible: ${formatTime(
                      input.value
                    )}.`
                  : "Elige uno de los horarios disponibles.",
                Boolean(input.value)
              );
            }

            updateSummary();
          }
        );

        input.addEventListener(
          "blur",
          () => validateInput(input)
        );
      });

    elements.date?.addEventListener(
      "change",
      () => {
        clearFieldError(
          elements.date
        );

        refreshTimeOptions();

        validateInput(
          elements.date
        );
      }
    );

    elements.comment?.addEventListener(
      "input",
      () => {
        if (
          elements.charCount
        ) {
          const maximum =
            elements.comment
              .maxLength > 0
              ? elements.comment
                  .maxLength
              : 180;

          elements.charCount.textContent =
            `${elements.comment.value.length}/${maximum}`;
        }
      }
    );
  }

  function setupServiceCards() {
    $$(".service-card").forEach(
      card => {
        const trigger =
          $(
            ".service-card__button",
            card
          ) || card;

        trigger.addEventListener(
          "click",
          event => {
            if (
              trigger !== card
            ) {
              event.stopPropagation();
            }

            selectServiceCard(card);
          }
        );

        if (
          trigger !== card
        ) {
          card.addEventListener(
            "click",
            event => {
              if (
                !event.target.closest(
                  "button, a"
                )
              ) {
                selectServiceCard(
                  card
                );
              }
            }
          );
        }
      }
    );
  }

  function setupMenu() {
    if (
      !elements.menuButton ||
      !elements.mobileMenu
    ) {
      return;
    }

    const close = () => {
      elements.mobileMenu
        .classList
        .remove("is-open");

      elements.menuButton
        .classList
        .remove("is-open");

      elements.menuButton
        .setAttribute(
          "aria-expanded",
          "false"
        );

      document.body
        .classList
        .remove("menu-open");
    };

    elements.menuButton
      .addEventListener(
        "click",
        () => {
          const open =
            !elements.mobileMenu
              .classList
              .contains("is-open");

          elements.mobileMenu
            .classList
            .toggle(
              "is-open",
              open
            );

          elements.menuButton
            .classList
            .toggle(
              "is-open",
              open
            );

          elements.menuButton
            .setAttribute(
              "aria-expanded",
              String(open)
            );

          document.body
            .classList
            .toggle(
              "menu-open",
              open
            );
        }
      );

    $$(
      "a[href^='#']",
      elements.mobileMenu
    ).forEach(
      link =>
        link.addEventListener(
          "click",
          close
        )
    );

    document.addEventListener(
      "keydown",
      event => {
        if (
          event.key === "Escape"
        ) {
          close();
        }
      }
    );
  }

  function setupHeader() {
    if (!elements.header) {
      return;
    }

    const update = () =>
      elements.header
        .classList
        .toggle(
          "is-scrolled",
          window.scrollY > 18
        );

    update();

    window.addEventListener(
      "scroll",
      update,
      {
        passive: true
      }
    );
  }

  function setupAccordions() {
    $$(".accordion-item").forEach(
      (
        item,
        index,
        items
      ) => {
        const button =
          $(
            ":scope > button",
            item
          );

        const content =
          $(
            ".accordion-content",
            item
          );

        if (
          !button ||
          !content
        ) {
          return;
        }

        const initiallyOpen =
          item.classList.contains(
            "is-open"
          );

        button.setAttribute(
          "aria-expanded",
          String(initiallyOpen)
        );

        content.hidden =
          !initiallyOpen;

        button.addEventListener(
          "click",
          () => {
            const willOpen =
              !item.classList
                .contains("is-open");

            items.forEach(
              other => {
                const otherButton =
                  $(
                    ":scope > button",
                    other
                  );

                const otherContent =
                  $(
                    ".accordion-content",
                    other
                  );

                other.classList
                  .remove("is-open");

                otherButton
                  ?.setAttribute(
                    "aria-expanded",
                    "false"
                  );

                if (
                  otherContent
                ) {
                  otherContent.hidden =
                    true;
                }
              }
            );

            item.classList.toggle(
              "is-open",
              willOpen
            );

            button.setAttribute(
              "aria-expanded",
              String(willOpen)
            );

            content.hidden =
              !willOpen;
          }
        );
      }
    );
  }

  function setupDashboard() {
    elements.dashboardSearch
      ?.addEventListener(
        "input",
        event => {
          searchTerm =
            normalize(
              event.target.value
            );

          renderAppointments();
        }
      );

    elements.dashboardFilter
      ?.addEventListener(
        "change",
        event => {
          currentFilter =
            event.target.value ||
            "all";

          renderAppointments();
        }
      );

    $$("[data-filter]").forEach(
      button => {
        button.addEventListener(
          "click",
          () => {
            currentFilter =
              button.dataset.filter ||
              "all";

            $$(
              "[data-filter]"
            ).forEach(
              item =>
                item.classList
                  .toggle(
                    "is-active",
                    item === button
                  )
            );

            renderAppointments();
          }
        );
      }
    );

    elements.appointments
      ?.addEventListener(
        "click",
        event => {
          const button =
            event.target.closest(
              "[data-booking-action], [data-action]"
            );

          if (!button) {
            return;
          }

          updateBookingStatus(
            button.dataset
              .bookingId ||
              button.dataset.id,

            button.dataset
              .bookingAction ||
              button.dataset.action
          );
        }
      );

    $$(
      ".dashboard-sidebar nav button"
    ).forEach(
      button => {
        button.addEventListener(
          "click",
          () => {
            $$(
              ".dashboard-sidebar nav button"
            ).forEach(
              item =>
                item.classList
                  .toggle(
                    "is-active",
                    item === button
                  )
            );

            if (
              !button.dataset.filter
            ) {
              showToast(
                "Vista demostrativa activada."
              );
            }
          }
        );
      }
    );

    $$(
      "[data-new-booking], .dashboard-date-row button"
    ).forEach(
      button => {
        button.addEventListener(
          "click",
          () => {
            first(
              "#reservar",
              ".booking"
            )?.scrollIntoView({
              behavior: "smooth",
              block: "start"
            });
          }
        );
      }
    );
  }

  function setupModal() {
    elements.modalClose
      ?.addEventListener(
        "click",
        closeModal
      );

    elements.modalEdit
      ?.addEventListener(
        "click",
        closeModal
      );

    elements.copyButton
      ?.addEventListener(
        "click",
        copyMessage
      );

    elements.modal
      ?.addEventListener(
        "cancel",
        event => {
          event.preventDefault();

          closeModal();
        }
      );

    elements.modal
      ?.addEventListener(
        "click",
        event => {
          if (
            event.target !==
              elements.modal ||
            elements.modal
              .tagName !== "DIALOG"
          ) {
            return;
          }

          const rectangle =
            elements.modal
              .getBoundingClientRect();

          const inside =
            event.clientX >=
              rectangle.left &&
            event.clientX <=
              rectangle.right &&
            event.clientY >=
              rectangle.top &&
            event.clientY <=
              rectangle.bottom;

          if (!inside) {
            closeModal();
          }
        }
      );
  }

  function setupReveals() {
    const items =
      $$(".reveal");

    if (!items.length) {
      return;
    }

    if (
      !(
        "IntersectionObserver" in
        window
      ) ||
      window
        .matchMedia(
          "(prefers-reduced-motion: reduce)"
        )
        .matches
    ) {
      items.forEach(
        item =>
          item.classList.add(
            "is-visible"
          )
      );

      return;
    }

    const observer =
      new IntersectionObserver(
        entries => {
          entries.forEach(
            entry => {
              if (
                !entry.isIntersecting
              ) {
                return;
              }

              entry.target
                .classList
                .add("is-visible");

              observer.unobserve(
                entry.target
              );
            }
          );
        },
        {
          threshold: 0.12,
          rootMargin:
            "0px 0px -45px"
        }
      );

    items.forEach(
      item =>
        observer.observe(item)
    );
  }

  function setupSmoothLinks() {
    $$(
      'a[href^="#"]'
    ).forEach(
      link => {
        link.addEventListener(
          "click",
          event => {
            const id =
              link.getAttribute(
                "href"
              );

            if (
              !id ||
              id === "#"
            ) {
              return;
            }

            const target =
              $(id);

            if (!target) {
              return;
            }

            event.preventDefault();

            target.scrollIntoView({
              behavior: "smooth",
              block: "start"
            });
          }
        );
      }
    );
  }

  function initialize() {
    setupHeader();
    setupMenu();
    setupSmoothLinks();
    setupServiceCards();
    setupDate();
    setupFormEvents();
    setupAccordions();
    setupDashboard();
    setupModal();
    setupReveals();

    readBookings();
    renderAppointments();
    updateSummary();

    if (
      elements.comment &&
      elements.charCount
    ) {
      const maximum =
        elements.comment
          .maxLength > 0
          ? elements.comment
              .maxLength
          : 180;

      elements.charCount.textContent =
        `${elements.comment.value.length}/${maximum}`;
    }

    refreshIcons();
  }

  if (
    document.readyState ===
    "loading"
  ) {
    document.addEventListener(
      "DOMContentLoaded",
      initialize,
      {
        once: true
      }
    );
  } else {
    initialize();
  }
})();
