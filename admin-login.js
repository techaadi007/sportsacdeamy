const ADMIN_EMAIL = "maaanusuiyasportscomplex007@gmail.com";
const $ = (selector, scope = document) => scope.querySelector(selector);

function getDb() {
  const config = window.MASC_SUPABASE || {};
  const ready = window.supabase
    && config.url
    && config.anonKey
    && !config.url.includes("YOUR_SUPABASE")
    && !config.anonKey.includes("YOUR_SUPABASE");
  if (!ready) return null;
  return window.supabase.createClient(config.url, config.anonKey);
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

document.addEventListener("DOMContentLoaded", async () => {
  if (window.lucide) lucide.createIcons();

  const db = getDb();
  if (!db) {
    showToast("Supabase config missing. Please check supabase-config.js.");
    return;
  }

  const { data: sessionData } = await db.auth.getSession();
  if (sessionData.session?.user?.email?.toLowerCase() === ADMIN_EMAIL) {
    window.location.href = "admin.html";
    return;
  }

  $("#togglePassword").addEventListener("click", () => {
    const input = $("#adminPassword");
    input.type = input.type === "password" ? "text" : "password";
  });

  $("#adminLoginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = $("#adminEmail").value.trim().toLowerCase();
    const password = $("#adminPassword").value;

    if (email !== ADMIN_EMAIL) {
      showToast("Only the official academy admin email can login.");
      return;
    }

    const button = event.currentTarget.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Logging in...";

    const { error } = await db.auth.signInWithPassword({ email, password });
    button.disabled = false;
    button.innerHTML = '<i data-lucide="log-in"></i>Login';
    if (window.lucide) lucide.createIcons();

    if (error) {
      showToast(error.message);
      return;
    }

    showToast("Login successful.");
    window.setTimeout(() => {
      window.location.href = "admin.html";
    }, 450);
  });
});
