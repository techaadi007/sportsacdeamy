const ADMIN_EMAIL = window.MASC_SUPABASE?.adminEmail?.toLowerCase() || "";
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

  const { data: userData } = await db.auth.getUser();
  const recoveryMode = new URLSearchParams(window.location.search).get("mode") === "recovery";
  $("#adminEmail").value = ADMIN_EMAIL;
  $("#adminEmail").readOnly = true;
  if (!recoveryMode && userData.user?.email?.toLowerCase() === ADMIN_EMAIL) {
    window.location.href = "admin.html";
    return;
  }

  if (recoveryMode) {
    $("#adminLoginForm").hidden = true;
    $("#forgotPassword").hidden = true;
    $("#recoveryForm").hidden = false;
    if (userData.user?.email?.toLowerCase() !== ADMIN_EMAIL) {
      showToast("Password reset link is invalid or expired. Request a new one from this page.");
      $("#recoveryForm button[type='submit']").disabled = true;
      return;
    }

    $("#recoveryForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const password = $("#newAdminPassword").value;
      const confirmation = $("#confirmAdminPassword").value;
      if (password.length < 14 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
        showToast("Use at least 14 characters with uppercase, lowercase, a number, and a symbol.");
        return;
      }
      if (password !== confirmation) {
        showToast("The passwords do not match.");
        return;
      }
      const button = event.currentTarget.querySelector("button[type='submit']");
      button.disabled = true;
      const { error } = await db.auth.updateUser({ password });
      button.disabled = false;
      if (error) {
        showToast(`Password update failed: ${error.message}`);
        return;
      }
      showToast("Password updated. Opening the admin dashboard...");
      window.setTimeout(() => { window.location.href = "admin.html"; }, 700);
    });
    return;
  }

  $("#togglePassword").addEventListener("click", () => {
    const input = $("#adminPassword");
    input.type = input.type === "password" ? "text" : "password";
  });

  $("#forgotPassword").addEventListener("click", async () => {
    const button = $("#forgotPassword");
    button.disabled = true;
    const redirectTo = `${window.location.origin}${window.location.pathname}?mode=recovery`;
    const { error } = await db.auth.resetPasswordForEmail(ADMIN_EMAIL, { redirectTo });
    button.disabled = false;
    if (error) {
      const message = error.status === 429 || error.code?.includes("rate_limit")
        ? "Password reset email limit reached. Wait before requesting another email."
        : error.message;
      showToast(message);
      return;
    }
    showToast(`Password reset link sent to ${ADMIN_EMAIL}.`);
  });

  $("#adminLoginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = ADMIN_EMAIL;
    const password = $("#adminPassword").value;

    const button = event.currentTarget.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Logging in...";

    const { error } = await db.auth.signInWithPassword({ email, password });
    button.disabled = false;
    button.innerHTML = '<i data-lucide="log-in"></i>Login';
    if (window.lucide) lucide.createIcons();

    if (error) {
      let message = error.message;
      if (error.code === "invalid_credentials" || error.message?.toLowerCase().includes("invalid login credentials")) {
        message = "Invalid email or password. Check the password or reset the admin account in Supabase Authentication.";
      } else if (error.code === "email_not_confirmed") {
        message = "Admin email is not confirmed. Confirm it in Supabase Authentication.";
      } else if (error.status === 429) {
        message = "Too many login attempts. Please wait and try again.";
      }
      showToast(message);
      return;
    }

    showToast("Login successful.");
    window.setTimeout(() => {
      window.location.href = "admin.html";
    }, 450);
  });
});

