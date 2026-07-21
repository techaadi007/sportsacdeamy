const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value) || fallback;
  } catch {
    return fallback;
  }
}

const state = {
  selectedSlot: null,
  bookings: safeJsonParse(localStorage.getItem("mascCricketBookings"), {}),
  galleryFilter: "all",
  galleryImages: [],
  lightboxIndex: 0,
  db: null
};

function getDb() {
  const config = window.MASC_SUPABASE || {};
  const ready = window.supabase
    && config.url
    && config.anonKey
    && !config.url.includes("YOUR_SUPABASE")
    && !config.anonKey.includes("YOUR_SUPABASE");
  if (!ready) return null;
  if (!state.db) {
    state.db = window.supabase.createClient(config.url, config.anonKey);
  }
  return state.db;
}

function toCamelAdmission(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    fatherName: row.father_name,
    email: row.email,
    phone: row.phone,
    age: row.age,
    gender: row.gender,
    address: row.address,
    sport: row.sport,
    experience: row.experience,
    photoName: row.photo_name,
    status: row.status,
    createdAt: row.created_at
  };
}

function fromLocalBookings(rows) {
  return rows.reduce((acc, row) => {
    acc[row.booking_date] = acc[row.booking_date] || {};
    acc[row.booking_date][row.slot_id] = {
      name: row.name,
      phone: row.phone,
      label: row.slot_label,
      createdAt: row.created_at
    };
    return acc;
  }, {});
}

const galleryImages = [

  // Cricket
  {
    category: "cricket",
    sport: "Cricket",
    title: "Cricket Net Training",
    src: "images/cricket.1.jpg",
    full: "images/cricket1.jpg",
    shape: "tall"
  },
  {
    category: "cricket",
    sport: "Cricket",
    title: "Match Day Focus",
    src: "images/cricket.2.jpg",
    full: "images/cricket2.jpg"
  },
  {
    category: "cricket",
    sport: "Cricket",
    title: "Bat And Ball",
    src: "images/cricket.3.jpg",
    full: "images/cricket3.jpg"
  },
  {
    category: "cricket",
    sport: "Cricket",
    title: "Turf Practice",
    src: "images/cricket.4.jpg",
    full: "images/cricket4.jpg",
    shape: "wide"
  },
  {
    category: "cricket",
    sport: "Cricket",
    title: "Team Training",
    src: "images/cricket.5.jpg",
    full: "images/cricket5.jpg"
  },

  // Swimming
  {
    category: "swimming",
    sport: "Swimming",
    title: "Lane Sprint",
    src: "images/sw.1.jpg",
    full: "images/swimming1.jpg"
  },
  {
    category: "swimming",
    sport: "Swimming",
    title: "Competition Pace",
    src: "images/sw.2.jpg",
    full: "images/swimming2.jpg",
    shape: "wide"
  },
  {
    category: "swimming",
    sport: "Swimming",
    title: "Pool Training",
    src: "images/sw.3.jpg",
    full: "images/swimming3.jpg",
    shape: "tall"
  },
  {
    category: "swimming",
    sport: "Swimming",
    title: "Stroke Control",
    src: "images/sw.4.jpg",
    full: "images/swimming4.jpg"
  },
  {
    category: "swimming",
    sport: "Swimming",
    title: "Endurance Session",
    src: "images/sw.5.jpg",
    full: "images/swimming5.jpg"
  },

  // Rifle
  {
    category: "rifle",
    sport: "Rifle Shooting",
    title: "Target Focus",
    src: "images/rifle-shooting.1.jpg",
    full: "images/rifle1.jpg",
    shape: "wide"
  },
  {
    category: "rifle",
    sport: "Rifle Shooting",
    title: "Precision Line",
    src:  "images/rifle-shooting.2.jpg",
    full: "images/rifle2.jpg"
  },
  {
    category: "rifle",
    sport: "Rifle Shooting",
    title: "Focus Session",
    src:  "images/rifle-shooting.3.jpg",
    full: "images/rifle3.jpg",
    shape: "tall"
  },
  {
    category: "rifle",
    sport: "Rifle Shooting",
    title: "Calm Aim",
    src:  "images/rifle-shooting.4.jpg",
    full: "images/rifle4.jpg"
  },
  {
    category: "rifle",
    sport: "Rifle Shooting",
    title: "Range Discipline",
    src: "images/rifle-shooting.5.jpg",
    full: "images/rifle5.jpg"
  },

  // Skating
  {
    category: "skating",
    sport: "Skating",
    title: "Skating Practice",
    src: "images/skates.1.jpg",
    full: "images/skating1.jpg"
  },
  {
    category: "skating",
    sport: "Skating",
    title: "Track Balance",
    src: "images/skates.2.jpg",
    full: "images/skating2.jpg",
    shape: "wide"
  },
  {
    category: "skating",
    sport: "Skating",
    title: "Skating Gear",
    src: "images/skates.3.jpg",
    full: "images/skating3.jpg"
  },
  {
    category: "skating",
    sport: "Skating",
    title: "Speed Drill",
    src: "images/skates.4.jpg",
    full: "images/skating4.jpg",
    shape: "tall"
  },
  {
    category: "skating",
    sport: "Skating",
    title: "Agility Run",
    src: "images/skates.5.jpg",
    full: "images/skates.5.jpg"
  }

];
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 3200);
}

function formatDate(date) {
  return date.toISOString().split("T")[0];
}

function minutesToTime(totalMinutes) {
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function createSlots() {
  const slots = [];
  for (let start = 5 * 60; start < 24 * 60; start += 90) {
    const end = Math.min(start + 90, 24 * 60);
    slots.push({
      id: `${start}-${end}`,
      label: `${minutesToTime(start)} - ${minutesToTime(end)}`
    });
  }
  return slots;
}

function getBookingKey() {
  return $("#bookingDate").value || formatDate(new Date());
}

async function syncBookingsFromSupabase() {
  const db = getDb();
  if (!db) return;
  const { data, error } = await db
    .from("cricket_bookings")
    .select("booking_date, slot_id, slot_label, status")
    .gte("booking_date", formatDate(new Date()));

  if (error) {
    console.warn("Supabase booking sync failed:", error.message);
    return;
  }

  state.bookings = fromLocalBookings(data || []);
  localStorage.setItem("mascCricketBookings", JSON.stringify(state.bookings));
  renderSlots();
}

function renderSlots() {
  const grid = $("#slotsGrid");
  const key = getBookingKey();
  const booked = state.bookings[key] || {};
  $("#slotDateLabel").textContent = new Date(`${key}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  grid.innerHTML = createSlots().map((slot) => {
    const isBooked = Boolean(booked[slot.id]);
    const isSelected = state.selectedSlot === slot.id;
    return `
      <button class="slot-card ${isBooked ? "booked" : ""} ${isSelected ? "selected" : ""}" data-id="${slot.id}" data-label="${slot.label}" ${isBooked ? "disabled" : ""}>
        <strong>${slot.label}</strong>
        <span>${isBooked ? "Booked" : "Available"}</span>
      </button>
    `;
  }).join("");
}

function initBooking() {
  const form = $("#bookingForm");
  const dateInput = $("#bookingDate");
  const today = formatDate(new Date());
  dateInput.min = today;
  dateInput.value = today;
  renderSlots();
  syncBookingsFromSupabase();

  dateInput.addEventListener("change", () => {
    state.selectedSlot = null;
    $("#bookingSummary").textContent = "Select an available slot to continue.";
    renderSlots();
  });

  $("#slotsGrid").addEventListener("click", (event) => {
    const button = event.target.closest(".slot-card:not(.booked)");
    if (!button) return;
    state.selectedSlot = button.dataset.id;
    $("#bookingSummary").textContent = `Selected cricket slot: ${button.dataset.label}`;
    renderSlots();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const key = getBookingKey();
    const slotButton = $(`.slot-card[data-id="${state.selectedSlot}"]`);

    if (!state.selectedSlot || !slotButton) {
      showToast("Please select an available cricket slot.");
      return;
    }

    state.bookings[key] = state.bookings[key] || {};
    if (state.bookings[key][state.selectedSlot]) {
      showToast("This slot is already booked. Please choose another slot.");
      renderSlots();
      return;
    }

    const booking = {
      name: $("#bookingName").value.trim(),
      phone: $("#bookingPhone").value.trim(),
      label: slotButton.dataset.label,
      createdAt: new Date().toISOString()
    };

    const db = getDb();
    if (db) {
      const { error } = await db.from("cricket_bookings").insert({
        booking_date: key,
        slot_id: state.selectedSlot,
        slot_label: slotButton.dataset.label,
        name: booking.name,
        phone: booking.phone
      });

      if (error) {
        if (error.code === "23505") {
          showToast("This slot is already booked in database. Please choose another slot.");
          await syncBookingsFromSupabase();
          return;
        }
        showToast(`Supabase error: ${error.message}`);
        return;
      }
    }

    state.bookings[key][state.selectedSlot] = booking;

    localStorage.setItem("mascCricketBookings", JSON.stringify(state.bookings));
    $("#bookingSummary").textContent = `Booking confirmed for ${slotButton.dataset.label}.`;
    showToast(`Success! Cricket slot booked for ${slotButton.dataset.label}.`);
    state.selectedSlot = null;
    form.reset();
    dateInput.value = key;
    renderSlots();
  });
}

async function initNews() {
  const db = getDb();
  const savedNews = safeJsonParse(localStorage.getItem("mascAdminNews"), null);
  let news = savedNews || [
    { sport: "Cricket", copy: "Net practice slots extended for evening batches with focused bowling machine drills.", createdAt: new Date().toISOString() },
    { sport: "Swimming", copy: "Morning endurance sessions now include timed lap tracking and stroke correction notes.", createdAt: new Date(Date.now() - 86400000).toISOString() },
    { sport: "Rifle", copy: "Precision week starts with stance stability workshops and target grouping analysis.", createdAt: new Date(Date.now() - 172800000).toISOString() },
    { sport: "Skating", copy: "Speed skating drills updated with corner control, sprint starts, and safety checks.", createdAt: new Date(Date.now() - 259200000).toISOString() }
  ];
  if (db) {
    const { data, error } = await db
      .from("news_updates")
      .select("sport, copy, created_at")
      .order("created_at", { ascending: false });
    if (!error && data?.length) {
      news = data.map((item) => ({ sport: item.sport, copy: item.copy, createdAt: item.created_at }));
    }
  }
  const wrapper = $("#newsWrapper");
  wrapper.innerHTML = news.map((item) => {
    const date = new Date(item.createdAt || Date.now());
    return `
      <article class="news-card glass-panel slide">
        <span class="badge"><i data-lucide="radio"></i> Latest News</span>
        <time>${date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
        <h3>${item.sport} Updates</h3>
        <p>${item.copy}</p>
        <a class="mini-link" href="#contact">Read More <i data-lucide="arrow-right"></i></a>
      </article>
    `;
  }).join("");
}

function getFilteredGallery() {
  return state.galleryFilter === "all"
    ? galleryImages
    : galleryImages.filter((item) => item.category === state.galleryFilter);
}

function renderGallery() {
  const grid = $("#galleryGrid");
  state.galleryImages = getFilteredGallery();
  grid.innerHTML = state.galleryImages.map((item, index) => `
    <button class="gallery-item ${item.shape || ""}" data-index="${index}" data-category="${item.category}" data-label="${item.title}" aria-label="Open ${item.title}">
      <img loading="lazy" decoding="async" width="720" height="560" src="${item.src}" alt="${item.title}" />
      <span>${item.sport}</span>
    </button>
  `).join("");

  requestAnimationFrame(() => {
    $$(".gallery-item", grid).forEach((item, index) => {
      item.style.transitionDelay = `${Math.min(index * 20, 180)}ms`;
      item.classList.add("is-visible");
    });
  });

  hydrateInteractiveElements();
  initImageFallbacks();
}

function openLightbox(index) {
  state.lightboxIndex = index;
  updateLightbox();
  $("#lightbox").classList.add("open");
  $("#lightbox").setAttribute("aria-hidden", "false");
  document.body.classList.add("lightbox-lock");
}

function closeLightbox() {
  $("#lightbox").classList.remove("open");
  $("#lightbox").setAttribute("aria-hidden", "true");
  document.body.classList.remove("lightbox-lock");
}

function moveLightbox(direction) {
  const images = state.galleryImages;
  state.lightboxIndex = (state.lightboxIndex + direction + images.length) % images.length;
  updateLightbox(direction);
}

function updateLightbox(direction = 1) {
  const images = state.galleryImages;
  const item = images[state.lightboxIndex];
  const image = $("#lightboxImage");
  const caption = $("#lightboxCaption");
  const counter = $("#lightboxCounter");
  image.classList.add(direction > 0 ? "from-next" : "from-prev");
  window.setTimeout(() => {
    image.src = item.full;
    image.alt = item.title;
    caption.textContent = `${item.sport} - ${item.title}`;
    counter.textContent = `${state.lightboxIndex + 1} / ${images.length}`;
    image.classList.remove("from-next", "from-prev");
  }, 90);
}

function initGallery() {
  renderGallery();

  $$(".filter-bar button").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".filter-bar button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      state.galleryFilter = button.dataset.filter;
      renderGallery();
    });
  });

  $("#galleryGrid").addEventListener("click", (event) => {
    const item = event.target.closest(".gallery-item");
    if (!item) return;
    openLightbox(Number(item.dataset.index));
  });

  $("#closeLightbox").addEventListener("click", closeLightbox);
  $("#lightboxPrev").addEventListener("click", () => moveLightbox(-1));
  $("#lightboxNext").addEventListener("click", () => moveLightbox(1));
  $("#lightbox").addEventListener("click", (event) => {
    if (event.target.id === "lightbox") closeLightbox();
  });

  document.addEventListener("keydown", (event) => {
    if (!$("#lightbox").classList.contains("open")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
  });
}

function initReveal() {
  const revealItems = [
    ".section-heading",
    ".glass-panel",
    ".feature-card",
    ".sport-card",
    ".news-card",
    ".testimonial-card",
    ".slot-panel",
    ".contact-info",
    ".contact-form"
  ].flatMap((selector) => $$(selector));

  revealItems.forEach((item, index) => {
    item.classList.add("reveal");
    if (item.matches(".about-copy, .booking-form, .contact-info")) {
      item.classList.add("reveal-left");
    } else if (item.matches(".slot-panel, .contact-form")) {
      item.classList.add("reveal-right");
    } else if (item.matches(".sport-card, .feature-card, .gallery-item")) {
      item.classList.add("reveal-zoom");
      item.style.transitionDelay = `${Math.min((index % 4) * 70, 210)}ms`;
    }
  });

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -70px 0px" });

  revealItems.forEach((item) => observer.observe(item));
}

function initCounters() {
  const counters = $$(".hero-stats strong");
  const setFinal = () => counters.forEach((counter) => {
    counter.textContent = `${Number(counter.dataset.count).toLocaleString("en-IN")}+`;
  });

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    setFinal();
    return;
  }

  const animateCounter = (counter) => {
    const end = Number(counter.dataset.count);
    const start = performance.now();
    const duration = 1200;
    const tick = (time) => {
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = `${Math.round(end * eased).toLocaleString("en-IN")}+`;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.7 });

  counters.forEach((counter) => observer.observe(counter));
}

function initNavAndScroll() {
  const header = $("#siteHeader");
  const nav = $("#mainNav");
  const toggle = $("#navToggle");
  const heroVideo = $("#heroVideo");
  const heroContent = $(".hero-content");
  const orbitItems = $$(".sport-orbits span");
  const motionLines = $(".motion-lines");
  let ticking = false;

  toggle.addEventListener("click", () => {
    nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", nav.classList.contains("open"));
  });

  $$(".main-nav a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });

  const updateScrollState = () => {
    const scrollY = window.scrollY;
    header.classList.toggle("scrolled", scrollY > 28);
    if (!prefersReducedMotion && heroVideo) {
      const offset = Math.min(scrollY * 0.08, 64);
      heroVideo.style.transform = `translate3d(0, ${offset}px, 0) scale(1.06)`;
      if (heroContent) {
        heroContent.style.transform = `translate3d(0, ${Math.min(scrollY * -0.025, 0)}px, 0)`;
      }
      orbitItems.forEach((item, index) => {
        const direction = index % 2 === 0 ? 1 : -1;
        item.style.transform = `translate3d(${direction * Math.min(scrollY * 0.025, 18)}px, ${Math.min(scrollY * -0.035, 0)}px, 0)`;
      });
      if (motionLines) {
        motionLines.style.transform = `translate3d(${Math.min(scrollY * 0.035, 42)}px, 0, 0)`;
      }
    }
    ticking = false;
  };

  window.addEventListener("scroll", () => {
    if (!ticking) {
      requestAnimationFrame(updateScrollState);
      ticking = true;
    }
  }, { passive: true });
  updateScrollState();

  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const active = $(`.main-nav a[href="#${entry.target.id}"]`);
        if (!active) return;
        $$(".main-nav a").forEach((link) => link.classList.remove("active"));
        active.classList.add("active");
      });
    }, { rootMargin: "-42% 0px -50% 0px", threshold: 0.01 });

    $$("main section[id]").forEach((section) => sectionObserver.observe(section));
  }
}

function initHeroVideo() {
  const video = $("#heroVideo");
  if (!video) return;
  video.muted = true;
  video.playbackRate = 0.86;
  const markReady = () => video.closest(".hero")?.classList.add("video-ready");
  video.addEventListener("canplay", markReady, { once: true });
  const playPromise = video.play();
  if (playPromise?.catch) {
    playPromise.then(markReady).catch(() => {
      video.closest(".hero")?.classList.add("video-paused");
    });
  }
}

function initCursor() {
  if (prefersReducedMotion || window.matchMedia("(pointer: coarse)").matches) return;
  const dot = $(".cursor-dot");
  const ring = $(".cursor-ring");
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let raf = null;

  const update = () => {
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    document.documentElement.style.setProperty("--mouse-x", `${x}px`);
    document.documentElement.style.setProperty("--mouse-y", `${y}px`);
    raf = null;
  };

  document.addEventListener("pointermove", (event) => {
    x = event.clientX;
    y = event.clientY;
    if (!raf) raf = requestAnimationFrame(update);
  }, { passive: true });
}

function hydrateInteractiveElements() {
  const cursorRing = $(".cursor-ring");
  $$("a, button, input, select, textarea, .tilt-card, .gallery-item").forEach((element) => {
    if (element.dataset.hoverReady) return;
    element.dataset.hoverReady = "true";
    element.addEventListener("mouseenter", () => cursorRing?.classList.add("is-hovering"));
    element.addEventListener("mouseleave", () => cursorRing?.classList.remove("is-hovering"));
  });

  if (prefersReducedMotion) return;
  $$(".magnetic").forEach((element) => {
    if (element.dataset.magneticReady) return;
    element.dataset.magneticReady = "true";
    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.14;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.14;
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });
}

function initTiltCards() {
  if (prefersReducedMotion || window.matchMedia("(pointer: coarse)").matches) return;
  $$(".tilt-card").forEach((card) => {
    if (card.dataset.tiltReady) return;
    card.dataset.tiltReady = "true";
    let raf = null;
    let transform = "";

    const apply = () => {
      card.style.transform = transform;
      raf = null;
    };

    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const rotateY = ((x / rect.width) - 0.5) * 9;
      const rotateX = ((y / rect.height) - 0.5) * -9;
      transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(0, -7px, 0)`;
      if (!raf) raf = requestAnimationFrame(apply);
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

function initImageFallbacks() {
  $$("img").forEach((image) => {
    if (image.dataset.fallbackReady) return;
    image.dataset.fallbackReady = "true";
    image.addEventListener("error", () => {
      image.style.opacity = "0";
    }, { once: true });
  });
}

function initForms() {
  $("#admissionForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const admission = {
      id: `ADM-${Date.now()}`,
      fullName: data.fullName,
      fatherName: data.fatherName,
      email: data.email,
      phone: data.phone,
      age: data.age,
      gender: data.gender,
      address: data.address,
      sport: data.sport,
      experience: data.experience,
      photoName: data.photo?.name || "Uploaded",
      status: "New",
      createdAt: new Date().toISOString()
    };

    const db = getDb();
    if (db) {
      const { error } = await db.from("admissions").insert({
        full_name: admission.fullName,
        father_name: admission.fatherName,
        email: admission.email,
        phone: admission.phone,
        age: Number(admission.age),
        gender: admission.gender,
        address: admission.address,
        sport: admission.sport,
        experience: admission.experience,
        photo_name: admission.photoName,
        status: admission.status
      });

      if (error) {
        showToast(`Supabase error: ${error.message}`);
        return;
      }
    }

    const admissions = safeJsonParse(localStorage.getItem("mascAdmissions"), []);
    admissions.unshift(admission);
    localStorage.setItem("mascAdmissions", JSON.stringify(admissions));
    showToast("Admission form submitted successfully. Our team will contact you shortly.");
    form.reset();
  });

  $("#contactForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const [nameInput, emailInput] = $$("input", form);
    const messageInput = $("textarea", form);
    const message = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      message: messageInput.value.trim(),
      status: "New",
      createdAt: new Date().toISOString()
    };

    const db = getDb();
    if (db) {
      const { error } = await db.from("contact_messages").insert({
        name: message.name,
        email: message.email,
        message: message.message,
        status: message.status
      });

      if (error) {
        showToast(`Supabase error: ${error.message}`);
        return;
      }
    }

    const messages = safeJsonParse(localStorage.getItem("mascContactMessages"), []);
    messages.unshift(message);
    localStorage.setItem("mascContactMessages", JSON.stringify(messages));
    showToast("Message sent successfully. Thank you for contacting us.");
    form.reset();
  });
}

function initSlider(root) {
  const track = $(".slider-track", root);
  const slides = $$(".slide", track);
  const dotsWrap = $(".slider-dots", root);
  if (!track || slides.length <= 1) return;

  let index = 0;
  let timer = null;
  let dots = [];

  const getMaxIndex = () => {
    const slideWidth = slides[0].getBoundingClientRect().width || root.clientWidth;
    const visibleCount = Math.max(1, Math.round(root.clientWidth / slideWidth));
    return Math.max(0, slides.length - visibleCount);
  };

  const renderDots = () => {
    const maxIndex = getMaxIndex();
    dotsWrap.innerHTML = Array.from({ length: maxIndex + 1 }, (_, dotIndex) =>
      `<button aria-label="Show slide ${dotIndex + 1}" data-index="${dotIndex}"></button>`
    ).join("");
    dots = $$("button", dotsWrap);
    dots.forEach((dot) => dot.addEventListener("click", () => {
      stop();
      goTo(Number(dot.dataset.index));
      start();
    }));
  };

  const goTo = (nextIndex) => {
    const maxIndex = getMaxIndex();
    index = nextIndex > maxIndex ? 0 : nextIndex < 0 ? maxIndex : nextIndex;
    track.style.transform = `translate3d(-${slides[index].offsetLeft}px, 0, 0)`;
    dots.forEach((dot, dotIndex) => dot.classList.toggle("active", dotIndex === index));
  };

  const start = () => {
    if (prefersReducedMotion) return;
    timer = window.setInterval(() => goTo(index + 1), 3200);
  };

  const stop = () => {
    if (timer) window.clearInterval(timer);
    timer = null;
  };

  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  window.addEventListener("resize", () => {
    renderDots();
    goTo(index);
  }, { passive: true });
  renderDots();
  goTo(0);
  start();
}

function initSliders() {
  $$(".slider").forEach(initSlider);
}

function initIcons() {
  if (window.lucide) lucide.createIcons();
}

function hideLoader() {
  $("#pageLoader")?.classList.add("hidden");
}

window.addEventListener("load", hideLoader);
window.setTimeout(hideLoader, 1300);

document.addEventListener("DOMContentLoaded", () => {
  initGallery();
  initNews().then(() => {
    initIcons();
    initSliders();
  });
  initHeroVideo();
  initNavAndScroll();
  initCursor();
  hydrateInteractiveElements();
  initTiltCards();
  initImageFallbacks();
  initReveal();
  initCounters();
  initBooking();
  initForms();
});
