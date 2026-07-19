const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const ADMIN_EMAIL = "maaanusiyasportscomplex007@gmail.com";

const defaultNews = [
  { sport: "Cricket", copy: "Net practice slots extended for evening batches with focused bowling machine drills.", createdAt: new Date().toISOString() },
  { sport: "Swimming", copy: "Morning endurance sessions now include timed lap tracking and stroke correction notes.", createdAt: new Date(Date.now() - 86400000).toISOString() },
  { sport: "Rifle", copy: "Precision week starts with stance stability workshops and target grouping analysis.", createdAt: new Date(Date.now() - 172800000).toISOString() },
  { sport: "Skating", copy: "Speed skating drills updated with corner control, sprint starts, and safety checks.", createdAt: new Date(Date.now() - 259200000).toISOString() }
];

const state = {
  db: null,
  admissions: [],
  bookings: [],
  contacts: [],
  news: []
};

function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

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

async function requireAdminSession() {
  const db = getDb();
  if (!db) {
    window.location.href = "admin-login.html";
    return false;
  }

  const { data, error } = await db.auth.getSession();
  const email = data?.session?.user?.email?.toLowerCase();
  if (error || email !== ADMIN_EMAIL) {
    await db.auth.signOut();
    window.location.href = "admin-login.html";
    return false;
  }

  $("#adminEmailLabel").textContent = email;
  return true;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function flattenLocalBookings() {
  const bookings = readStore("mascCricketBookings", {});
  return Object.entries(bookings).flatMap(([date, slots]) =>
    Object.entries(slots).map(([slotId, booking]) => ({
      booking_date: date,
      slot_id: slotId,
      slot_label: booking.label,
      name: booking.name,
      phone: booking.phone,
      status: "Booked",
      created_at: booking.createdAt
    }))
  ).sort((a, b) => `${b.booking_date}${b.slot_id}`.localeCompare(`${a.booking_date}${a.slot_id}`));
}

function localAdmissions() {
  return readStore("mascAdmissions", []).map((item) => ({
    id: item.id,
    full_name: item.fullName,
    father_name: item.fatherName,
    email: item.email,
    phone: item.phone,
    age: item.age,
    gender: item.gender,
    address: item.address,
    sport: item.sport,
    experience: item.experience,
    photo_name: item.photoName,
    status: item.status || "New",
    created_at: item.createdAt
  }));
}

function localContacts() {
  return readStore("mascContactMessages", []).map((item) => ({
    name: item.name,
    email: item.email,
    message: item.message,
    status: item.status || "New",
    created_at: item.createdAt
  }));
}

function localNews() {
  const news = readStore("mascAdminNews", null);
  if (news) return news.map((item, index) => ({ id: index, sport: item.sport, copy: item.copy, created_at: item.createdAt || item.created_at }));
  writeStore("mascAdminNews", defaultNews);
  return defaultNews.map((item, index) => ({ id: index, sport: item.sport, copy: item.copy, created_at: item.createdAt }));
}

async function loadData() {
  const db = getDb();
  if (!db) {
    state.admissions = localAdmissions();
    state.bookings = flattenLocalBookings();
    state.contacts = localContacts();
    state.news = localNews();
    return;
  }

  const [admissions, bookings, contacts, news] = await Promise.all([
    db.from("admissions").select("*").order("created_at", { ascending: false }),
    db.from("cricket_bookings").select("*").order("created_at", { ascending: false }),
    db.from("contact_messages").select("*").order("created_at", { ascending: false }),
    db.from("news_updates").select("*").order("created_at", { ascending: false })
  ]);

  const firstError = [admissions, bookings, contacts, news].find((result) => result.error)?.error;
  if (firstError) {
    showToast(`Supabase error: ${firstError.message}`);
  }

  state.admissions = admissions.data || [];
  state.bookings = bookings.data || [];
  state.contacts = contacts.data || [];
  state.news = news.data?.length ? news.data : localNews();
}

function renderStats() {
  $("#totalAdmissions").textContent = state.admissions.length;
  $("#totalBookings").textContent = state.bookings.length;
  $("#totalNews").textContent = state.news.length;
  $("#todayDate").textContent = new Date().toLocaleDateString("en-IN", { dateStyle: "full" });

  const summary = [
    ["New Admissions", state.admissions.filter((item) => item.status === "New").length],
    ["Booked Cricket Slots", state.bookings.length],
    ["Contact Messages", state.contacts.length],
    ["Latest Updates", state.news.length]
  ];
  $("#summaryList").innerHTML = summary.map(([label, value]) => `<li><span>${label}</span><strong>${value}</strong></li>`).join("");

  const sports = ["Cricket", "Swimming", "Rifle Shooting", "Skating"];
  const max = Math.max(1, state.admissions.length);
  $("#sportBars").innerHTML = sports.map((sport) => {
    const count = state.admissions.filter((item) => item.sport === sport || (sport === "Rifle Shooting" && item.sport === "Rifle")).length;
    const width = Math.max(12, Math.round((count / max) * 100));
    return `<div class="bar-row"><strong>${sport} <span>${count}</span></strong><div><i style="width:${width}%"></i></div></div>`;
  }).join("");
}

function renderBookings() {
  $("#bookingRows").innerHTML = state.bookings.length ? state.bookings.map((item) => `
    <tr>
      <td>${item.booking_date ? new Date(`${item.booking_date}T00:00:00`).toLocaleDateString("en-IN") : "-"}</td>
      <td>${item.slot_label || "-"}</td>
      <td>${item.name || "-"}</td>
      <td>${item.phone || "-"}</td>
      <td><span class="pill">${item.status || "Booked"}</span></td>
    </tr>
  `).join("") : `<tr><td colspan="5">No cricket bookings yet.</td></tr>`;
}

function renderAdmissions() {
  $("#admissionRows").innerHTML = state.admissions.length ? state.admissions.map((item) => `
    <tr>
      <td>${item.full_name || "-"}</td>
      <td>${item.sport || "-"}</td>
      <td>${item.phone || "-"}</td>
      <td>${item.age || "-"}</td>
      <td><span class="pill">${item.status || "New"}</span></td>
      <td>${item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN") : "-"}</td>
    </tr>
  `).join("") : `<tr><td colspan="6">No admission requests yet.</td></tr>`;
}

function renderNews() {
  $("#newsList").innerHTML = state.news.map((item, index) => `
    <article class="news-item">
      <strong>${item.sport} Update</strong>
      <p>${item.copy}</p>
      <small>${new Date(item.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small>
      <button class="btn danger" data-delete-news="${item.id ?? index}" data-local-index="${index}" type="button"><i data-lucide="trash-2"></i>Delete</button>
    </article>
  `).join("");
  if (window.lucide) lucide.createIcons();
}

function renderContactSectionIfNeeded() {
  if ($("#contactRows")) return;
  const admissionsSection = $("#admissions");
  admissionsSection.insertAdjacentHTML("afterend", `
    <section class="panel-section" id="contacts">
      <div class="section-head">
        <div>
          <p class="eyebrow">Messages</p>
          <h2>Contact Form Messages</h2>
        </div>
      </div>
      <div class="table-card">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Message</th><th>Status</th><th>Date</th></tr></thead>
          <tbody id="contactRows"></tbody>
        </table>
      </div>
    </section>
  `);
}

function renderContacts() {
  renderContactSectionIfNeeded();
  $("#contactRows").innerHTML = state.contacts.length ? state.contacts.map((item) => `
    <tr>
      <td>${item.name || "-"}</td>
      <td>${item.email || "-"}</td>
      <td>${item.message || "-"}</td>
      <td><span class="pill">${item.status || "New"}</span></td>
      <td>${item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN") : "-"}</td>
    </tr>
  `).join("") : `<tr><td colspan="5">No contact messages yet.</td></tr>`;
}

function refreshDashboard() {
  renderStats();
  renderBookings();
  renderAdmissions();
  renderContacts();
  renderNews();
}

async function reloadDashboard() {
  await loadData();
  refreshDashboard();
}

function initEvents() {
  $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));

  $$(".side-nav a").forEach((link) => {
    link.addEventListener("click", () => {
      $$(".side-nav a").forEach((item) => item.classList.remove("active"));
      link.classList.add("active");
      $("#sidebar").classList.remove("open");
    });
  });

  $("#clearBookings").addEventListener("click", async () => {
    if (getDb()) {
      showToast("Supabase booking delete is disabled here for safety. Delete rows from Supabase dashboard.");
      return;
    }
    if (!confirm("Clear local cricket bookings?")) return;
    localStorage.removeItem("mascCricketBookings");
    await reloadDashboard();
    showToast("Local bookings cleared.");
  });

  $("#clearAdmissions").addEventListener("click", async () => {
    if (getDb()) {
      showToast("Supabase admission delete is disabled here for safety. Delete rows from Supabase dashboard.");
      return;
    }
    if (!confirm("Clear local admission requests?")) return;
    localStorage.removeItem("mascAdmissions");
    await reloadDashboard();
    showToast("Local admissions cleared.");
  });

  $("#newsForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const item = {
      sport: $("#newsSport").value,
      copy: $("#newsCopy").value.trim(),
      created_at: new Date().toISOString()
    };

    const db = getDb();
    if (db) {
      const { error } = await db.from("news_updates").insert({
        sport: item.sport,
        copy: item.copy
      });
      if (error) {
        showToast(`Supabase error: ${error.message}`);
        return;
      }
    } else {
      const news = readStore("mascAdminNews", defaultNews);
      news.unshift({ sport: item.sport, copy: item.copy, createdAt: item.created_at });
      writeStore("mascAdminNews", news);
    }

    event.currentTarget.reset();
    await reloadDashboard();
    showToast("News update added.");
  });

  $("#newsList").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete-news]");
    if (!button) return;
    const db = getDb();
    if (db) {
      showToast("Supabase news delete is disabled here for safety. Delete rows from Supabase dashboard.");
      return;
    } else {
      const news = readStore("mascAdminNews", defaultNews);
      news.splice(Number(button.dataset.localIndex), 1);
      writeStore("mascAdminNews", news);
    }
    await reloadDashboard();
    showToast("News update deleted.");
  });

  $("#exportData").addEventListener("click", () => {
    const data = {
      bookings: state.bookings,
      admissions: state.admissions,
      contacts: state.contacts,
      news: state.news,
      source: getDb() ? "supabase" : "localStorage",
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "maa-anusuiya-sports-data.json";
    link.click();
    URL.revokeObjectURL(url);
  });

  $("#logoutBtn").addEventListener("click", async () => {
    const db = getDb();
    if (db) await db.auth.signOut();
    window.location.href = "admin-login.html";
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  if (window.lucide) lucide.createIcons();
  const allowed = await requireAdminSession();
  if (!allowed) return;
  initEvents();
  await reloadDashboard();
});
