const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const ADMIN_EMAIL = window.MASC_SUPABASE?.adminEmail?.toLowerCase() || "";

const state = {
  db: null,
  admissions: [],
  bookings: [],
  contacts: [],
  news: [],
  photos: [],
  photoFilter: "all"
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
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

  const { data, error } = await db.auth.getUser();
  const email = data?.user?.email?.toLowerCase();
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

function getWebsitePhotoUrl(photo) {
  if (photo.storage_path) {
    return getDb().storage.from("website-photos").getPublicUrl(photo.storage_path).data.publicUrl;
  }
  return photo.image_url;
}

async function loadData() {
  const db = getDb();
  if (!db) {
    state.admissions = [];
    state.bookings = [];
    state.contacts = [];
    state.news = [];
    state.photos = [];
    showToast("Supabase is not connected. Dashboard data is unavailable.");
    return;
  }

  const [admissions, bookings, contacts, news, photos] = await Promise.all([
    db.from("admissions").select("*").order("created_at", { ascending: false }),
    db.from("cricket_bookings").select("*").order("created_at", { ascending: false }),
    db.from("contact_messages").select("*").order("created_at", { ascending: false }),
    db.from("news_updates").select("*").order("created_at", { ascending: false }),
    db.from("website_photos").select("*").order("sort_order", { ascending: true })
  ]);

  const firstError = [admissions, bookings, contacts, news, photos].find((result) => result.error)?.error;
  if (firstError) {
    showToast(`Supabase error: ${firstError.message}`);
  }

  state.admissions = admissions.data || [];
  state.bookings = bookings.data || [];
  state.contacts = contacts.data || [];
  state.news = news.data || [];
  state.photos = photos.data || [];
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
      <td>${escapeHtml(item.booking_date ? new Date(`${item.booking_date}T00:00:00`).toLocaleDateString("en-IN") : "-")}</td>
      <td>${escapeHtml(item.slot_label || "-")}</td>
      <td>${escapeHtml(item.name || "-")}</td>
      <td>${escapeHtml(item.phone || "-")}</td>
      <td><span class="pill">${escapeHtml(item.status || "Booked")}</span></td>
    </tr>
  `).join("") : `<tr><td colspan="5">No cricket bookings yet.</td></tr>`;
}

async function renderAdmissions() {
  const rows = await Promise.all(state.admissions.map(async (item) => {
    let photoLink = "-";
    if (item.photo_name && item.photo_name !== "Uploaded") {
      const { data, error } = await getDb().storage.from("admission-photos").createSignedUrl(item.photo_name, 600);
      if (!error && data?.signedUrl) {
        photoLink = `<a href="${escapeHtml(data.signedUrl)}" target="_blank" rel="noopener noreferrer">View photo</a>`;
      }
    }
    return `
    <tr>
      <td>${escapeHtml(item.full_name || "-")}</td>
      <td>${escapeHtml(item.sport || "-")}</td>
      <td>${escapeHtml(item.phone || "-")}</td>
      <td>${escapeHtml(item.age || "-")}</td>
      <td>${photoLink}</td>
      <td><span class="pill">${escapeHtml(item.status || "New")}</span></td>
      <td>${escapeHtml(item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN") : "-")}</td>
    </tr>
  `;
  }));
  $("#admissionRows").innerHTML = rows.length ? rows.join("") : `<tr><td colspan="7">No admission requests yet.</td></tr>`;
}

function renderNews() {
  $("#newsList").innerHTML = state.news.map((item, index) => `
    <article class="news-item">
      <strong>${escapeHtml(item.sport)} Update</strong>
      <p>${escapeHtml(item.copy)}</p>
      <small>${escapeHtml(new Date(item.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))}</small>
      <button class="btn danger" data-delete-news="${item.id ?? index}" data-local-index="${index}" type="button"><i data-lucide="trash-2"></i>Delete</button>
    </article>
  `).join("");
  if (window.lucide) lucide.createIcons();
}

function renderPhotos() {
  const grid = $("#photoGrid");
  const visiblePhotos = state.photos.filter((photo) => state.photoFilter === "all" || photo.category === state.photoFilter);
  $("#photoCount").textContent = `${visiblePhotos.length} of ${state.photos.length} photos`;
  if (!state.photos.length) {
    grid.innerHTML = '<div class="glass-card photo-empty">No website photos found. Apply <code>supabase-photo-management.sql</code> to set up the photo library.</div>';
    return;
  }

  grid.innerHTML = visiblePhotos.map((photo) => `
    <article class="photo-card" data-photo-card="${escapeHtml(photo.id)}">
      <div class="photo-preview">
        <img src="${escapeHtml(getWebsitePhotoUrl(photo))}" alt="${escapeHtml(photo.alt_text || photo.title)}" loading="lazy" />
        <span>${escapeHtml(photo.category)}</span>
      </div>
      <div class="photo-card-content">
        <div>
          <h3>${escapeHtml(photo.title)}</h3>
          <small>${escapeHtml(photo.id)}</small>
        </div>
        <label class="photo-file-label">Replacement image
          <input type="file" accept="image/jpeg,image/png,image/webp" data-photo-file="${escapeHtml(photo.id)}" />
        </label>
        <button class="btn primary" type="button" data-save-photo="${escapeHtml(photo.id)}" disabled><i data-lucide="upload"></i>Save Photo</button>
      </div>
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
        <button class="btn danger" id="clearContacts" type="button"><i data-lucide="trash-2"></i>Clear Messages</button>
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
      <td>${escapeHtml(item.name || "-")}</td>
      <td>${escapeHtml(item.email || "-")}</td>
      <td>${escapeHtml(item.message || "-")}</td>
      <td><span class="pill">${escapeHtml(item.status || "New")}</span></td>
      <td>${escapeHtml(item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN") : "-")}</td>
    </tr>
  `).join("") : `<tr><td colspan="5">No contact messages yet.</td></tr>`;
}

async function refreshDashboard() {
  renderStats();
  renderBookings();
  await renderAdmissions();
  renderContacts();
  renderNews();
  renderPhotos();
}

async function reloadDashboard() {
  await loadData();
  await refreshDashboard();
}

function initEvents() {
  $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#photoFilter").addEventListener("change", (event) => {
    state.photoFilter = event.currentTarget.value;
    renderPhotos();
  });

  $("#newPhotoForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const title = $("#newPhotoTitle").value.trim();
    const category = $("#newPhotoCategory").value;
    const file = $("#newPhotoFile").files?.[0];
    const button = $("#addPhotoButton");
    const db = getDb();
    if (!title || !file || !db) {
      showToast(!db ? "Supabase is not connected. Photo was not saved." : "Enter a title and choose a photo.");
      return;
    }
    if (!/[a-z0-9]/i.test(title) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      showToast("Choose a JPG, PNG, or WebP photo up to 5 MB and enter a valid title.");
      return;
    }

    const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "photo";
    const photoId = `gallery-${slug}-${crypto.randomUUID().slice(0, 8)}`;
    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type];
    const storagePath = `${photoId}/${crypto.randomUUID()}.${extension}`;
    const sortOrder = Math.max(0, ...state.photos.map((photo) => Number(photo.sort_order) || 0)) + 10;
    button.disabled = true;
    button.innerHTML = '<i data-lucide="loader-circle"></i>Uploading…';
    try {
      const { error: uploadError } = await db.storage.from("website-photos").upload(storagePath, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false
      });
      if (uploadError) throw uploadError;

      const imageUrl = db.storage.from("website-photos").getPublicUrl(storagePath).data.publicUrl;
      const { data, error } = await db.from("website_photos").insert({
        id: photoId,
        title,
        category,
        alt_text: title,
        image_url: imageUrl,
        storage_path: storagePath,
        sort_order: sortOrder,
        is_active: true,
        updated_at: new Date().toISOString()
      }).select("*").single();
      if (error) {
        await db.storage.from("website-photos").remove([storagePath]);
        throw error;
      }

      state.photos = [...state.photos, data].sort((a, b) => a.sort_order - b.sort_order);
      state.photoFilter = "all";
      $("#photoFilter").value = "all";
      form.reset();
      renderPhotos();
      showToast("Photo added to the website gallery.");
    } catch (error) {
      showToast(`Photo could not be added: ${error.message || "Please try again."}`);
    } finally {
      button.disabled = false;
      button.innerHTML = '<i data-lucide="upload"></i>Add to Gallery';
      if (window.lucide) lucide.createIcons();
    }
  });

  const photoGrid = $("#photoGrid");
  photoGrid.addEventListener("change", (event) => {
    const input = event.target.closest("[data-photo-file]");
    if (!input) return;
    const file = input.files?.[0];
    const card = input.closest("[data-photo-card]");
    const button = card?.querySelector("[data-save-photo]");
    if (!file || !button) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      input.value = "";
      button.disabled = true;
      showToast("Choose a JPG, PNG, or WebP photo up to 5 MB.");
      return;
    }
    if (input.dataset.previewUrl) URL.revokeObjectURL(input.dataset.previewUrl);
    input.dataset.previewUrl = URL.createObjectURL(file);
    card.querySelector(".photo-preview img").src = input.dataset.previewUrl;
    button.disabled = false;
  });

  photoGrid.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-save-photo]");
    if (!button) return;
    const photo = state.photos.find((item) => item.id === button.dataset.savePhoto);
    const card = button.closest("[data-photo-card]");
    const input = card?.querySelector("[data-photo-file]");
    const file = input?.files?.[0];
    const db = getDb();
    if (!photo || !file || !db) return;

    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type];
    const newPath = `${photo.id}/${crypto.randomUUID()}.${extension}`;
    button.disabled = true;
    try {
      const { error: uploadError } = await db.storage.from("website-photos").upload(newPath, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false
      });
      if (uploadError) throw uploadError;

      const publicUrl = db.storage.from("website-photos").getPublicUrl(newPath).data.publicUrl;
      const { data, error } = await db.from("website_photos").update({
        image_url: publicUrl,
        storage_path: newPath,
        updated_at: new Date().toISOString()
      }).eq("id", photo.id).select("*").single();
      if (error) {
        await db.storage.from("website-photos").remove([newPath]);
        throw error;
      }

      if (photo.storage_path && photo.storage_path !== newPath) {
        const { error: cleanupError } = await db.storage.from("website-photos").remove([photo.storage_path]);
        if (cleanupError) console.warn("Previous photo cleanup failed:", cleanupError.message);
      }
      if (input.dataset.previewUrl) URL.revokeObjectURL(input.dataset.previewUrl);
      state.photos = state.photos.map((item) => item.id === photo.id ? data : item);
      renderPhotos();
      showToast(`${photo.title} updated. Refresh the public website to see it.`);
    } catch (error) {
      button.disabled = false;
      showToast(`Photo could not be updated: ${error.message || "Please try again."}`);
    }
  });

  document.addEventListener("click", async (event) => {
    if (!event.target.closest("#clearContacts")) return;
    if (!confirm("Clear all contact messages?")) return;
    const db = getDb();
    if (!db) {
      showToast("Supabase is not connected. Messages were not deleted.");
      return;
    }
    const { error } = await db.from("contact_messages").delete().neq("id", 0);
    if (error) {
      showToast(`Supabase error: ${error.message}`);
      return;
    }
    await reloadDashboard();
    showToast("Contact messages cleared.");
  });

  $$(".side-nav a").forEach((link) => {
    link.addEventListener("click", () => {
      $$(".side-nav a").forEach((item) => item.classList.remove("active"));
      link.classList.add("active");
      $("#sidebar").classList.remove("open");
    });
  });

  $("#clearBookings").addEventListener("click", async () => {
    if (!confirm("Clear all cricket bookings?")) return;
    const db = getDb();
    if (!db) {
      showToast("Supabase is not connected. Bookings were not deleted.");
      return;
    }
    const { error } = await db.from("cricket_bookings").delete().neq("id", 0);
    if (error) {
      showToast(`Supabase error: ${error.message}`);
      return;
    }
    await reloadDashboard();
    showToast("Cricket bookings cleared.");
  });

  $("#clearAdmissions").addEventListener("click", async () => {
    if (!confirm("Clear all admission requests?")) return;
    const db = getDb();
    if (!db) {
      showToast("Supabase is not connected. Admissions were not deleted.");
      return;
    }
    const photoPaths = state.admissions
      .map((item) => item.photo_name)
      .filter((path) => path && path !== "Uploaded");
    if (photoPaths.length) {
      const { error: photoError } = await db.storage.from("admission-photos").remove(photoPaths);
      if (photoError) {
        showToast(`Could not remove admission photos: ${photoError.message}`);
        return;
      }
    }
    const { error } = await db.from("admissions").delete().neq("id", 0);
    if (error) {
      showToast(`Supabase error: ${error.message}`);
      return;
    }
    await reloadDashboard();
    showToast("Admission requests cleared.");
  });

  $("#newsForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const item = {
      sport: $("#newsSport").value,
      copy: $("#newsCopy").value.trim(),
      created_at: new Date().toISOString()
    };

    const db = getDb();
    if (!db) {
      showToast("Supabase is not connected. News was not saved.");
      return;
    }
    const { error } = await db.from("news_updates").insert({
      sport: item.sport,
      copy: item.copy
    });
    if (error) {
      showToast(`Supabase error: ${error.message}`);
      return;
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
      const id = Number(button.dataset.deleteNews);
      if (!Number.isInteger(id)) {
        showToast("This local news item cannot be deleted from Supabase.");
        return;
      }
      const { error } = await db.from("news_updates").delete().eq("id", id);
      if (error) {
        showToast(`Supabase error: ${error.message}`);
        return;
      }
    } else {
      showToast("Supabase is not connected. News was not deleted.");
      return;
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
      source: "supabase",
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

