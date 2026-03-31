
const STORAGE_KEY = "esport_tournaments_v1";
const AUTH_USER_KEY = "esport_current_user";
const AUTH_USERS_KEY = "esport_users";
const REGISTRATIONS_KEY = "esport_registrations";
const MAX_USERS = 48;

const ADMIN_EMAIL = "rajeevpandit12p@gmail.com";
const ADMIN_PASSWORD = "@aassddffgghhjjkkll";
const ADMIN_LOCK_KEY = "esport_admin_lock_until";
const ADMIN_FAIL_COUNT_KEY = "esport_admin_failed_count";

function getTournaments() {
  const stored = localStorage.getItem(STORAGE_KEY);
  try {
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.warn("Failed to parse tournaments", e);
    return [];
  }
}

function saveTournaments(tournaments) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tournaments));
}

function formatDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "TBD";
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || "null");
  } catch {
    return null;
  }
}

function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_USER_KEY);
  }
}

function clearCurrentUser() {
  localStorage.removeItem(AUTH_USER_KEY);
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

function getRegistrations() {
  try {
    return JSON.parse(localStorage.getItem(REGISTRATIONS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveRegistrations(registrations) {
  localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(registrations));
}

function formatUserName(name) {
  const trimmed = (name || "").trim();
  if (!trimmed) return "";
  return trimmed
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function isLoggedIn() {
  return Boolean(getCurrentUser());
}

function getCurrentUserLabel() {
  const user = getCurrentUser();
  if (!user) return "Login";
  const last4 = user.last4 ? `(${user.last4})` : "";
  return `Hi, ${formatUserName(user.name)} ${last4}`.trim();
}


function initAdminLoginUI() {
  const adminLoginForm = document.getElementById("adminLoginForm");
  const adminLoginMessage = document.getElementById("adminLoginMessage");
  const adminMainPanel = document.getElementById("adminMainPanel");
  const adminLoginPanel = document.getElementById("adminLoginPanel");

  if (!adminLoginForm || !adminLoginMessage || !adminMainPanel || !adminLoginPanel) return;

  function setMessage(text, type = "error") {
    adminLoginMessage.textContent = text;
    adminLoginMessage.style.color = type === "error" ? "rgba(255, 59, 59, 0.9)" : "rgba(0, 255, 150, 0.9)";
  }

  function setLocked(until) {
    const remainingMs = until - Date.now();
    const remainingMin = Math.ceil(remainingMs / 60000);
    setMessage(`Too many failed attempts. Try again in ${remainingMin} minute(s).`, "error");
    adminLoginForm.querySelectorAll("input, button").forEach((el) => (el.disabled = true));
  }

  const lockUntil = parseInt(localStorage.getItem(ADMIN_LOCK_KEY), 10);
  if (lockUntil && Date.now() < lockUntil) {
    setLocked(lockUntil);
    return;
  }

  adminLoginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = adminLoginForm.querySelector("input[name='adminEmail']").value.trim();
    const password = adminLoginForm.querySelector("input[name='adminPassword']").value;

    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      localStorage.removeItem(ADMIN_FAIL_COUNT_KEY);
      localStorage.removeItem(ADMIN_LOCK_KEY);
      adminLoginPanel.style.display = "none";
      adminMainPanel.style.display = "block";
      renderAdminRegistrations();
      setMessage("Logged in successfully", "success");
      return;
    }

    const failedCount = parseInt(localStorage.getItem(ADMIN_FAIL_COUNT_KEY) || "0", 10) + 1;
    localStorage.setItem(ADMIN_FAIL_COUNT_KEY, String(failedCount));

    if (failedCount >= 3) {
      const lockUntilTime = Date.now() + 10 * 60 * 1000;
      localStorage.setItem(ADMIN_LOCK_KEY, String(lockUntilTime));
      setLocked(lockUntilTime);
      return;
    }

    setMessage(`Invalid credentials. (${failedCount}/3 attempts)`, "error");
  });
}

function renderAdminRegistrations() {
  const registration10Container = document.getElementById("registrations10");
  const registration20Container = document.getElementById("registrations20");

  if (!registration10Container || !registration20Container) return;

  const registrations = getRegistrations();
  const byFee = {
    10: registrations.filter((r) => String(r.entryFee) === "10"),
    20: registrations.filter((r) => String(r.entryFee) === "20"),
  };

  function renderTable(items) {
    if (!items.length) return `<div class="hint">No registrations yet.</div>`;

    const rows = items
      .map((reg) => {
        const date = new Date(reg.createdAt).toLocaleString();
        return `
          <tr>
            <td>${reg.userName}</td>
            <td>${reg.last4}</td>
            <td>${reg.tournament}</td>
            <td>₹${reg.entryFee}</td>
            <td>${reg.paymentMethod || "-"}</td>
            <td>${date}</td>
            <td><button class="btn btn--secondary btn--small" data-id="${reg.id}">Delete</button></td>
          </tr>
        `;
      })
      .join("");

    return `
      <div class="table-wrapper">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Last 4</th>
              <th>Tournament</th>
              <th>Fee</th>
              <th>Payment</th>
              <th>Submitted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }

  registration10Container.innerHTML = renderTable(byFee[10]);
  registration20Container.innerHTML = renderTable(byFee[20]);

  // Attach delete handlers
  document.querySelectorAll(".admin-table button[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      deleteRegistration(id);
    });
  });
}

function deleteRegistration(id) {
  const registrations = getRegistrations().filter((r) => r.id !== id);
  saveRegistrations(registrations);
  renderAdminRegistrations();
}

function updateAuthUI() {
  const navLoginBtn = document.getElementById("navLoginBtn");
  const joinButton = document.getElementById("joinButton");
  const user = getCurrentUser();

  if (navLoginBtn) {
    navLoginBtn.textContent = getCurrentUserLabel();
    navLoginBtn.setAttribute(
      "aria-label",
      isLoggedIn() ? `Logged in as ${formatUserName(user.name)}` : "Open login dialog"
    );
  }

  if (joinButton) {
    const loggedIn = isLoggedIn();
    joinButton.title = loggedIn
      ? "Join a tournament"
      : "Login first to join tournaments";

    // Visual hint for non-logged-in users
    joinButton.classList.toggle("btn--disabled", !loggedIn);
  }
}

function openLoginModal() {
  const modal = document.getElementById("loginModal");
  if (!modal) return;

  modal.classList.add("modal--open");
  modal.setAttribute("aria-hidden", "false");
  loadLoginModal();
  document.body.style.overflow = "hidden";

  // Focus name field for keyboard users.
  requestAnimationFrame(() => {
    const nameInput = document.getElementById("loginName");
    if (nameInput) nameInput.focus({ preventScroll: true });
  });
}

function closeLoginModal() {
  const modal = document.getElementById("loginModal");
  if (!modal) return;

  modal.classList.remove("modal--open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function loadLoginModal() {
  const user = getCurrentUser();
  const nameInput = document.getElementById("loginName");
  const last4Input = document.getElementById("loginLast4");
  const avatar = document.getElementById("loginAvatar");
  const logoutBtn = document.getElementById("logoutButton");

  if (!nameInput || !last4Input || !avatar || !logoutBtn) return;

  if (user) {
    nameInput.value = user.name || "";
    last4Input.value = user.last4 || "";
    logoutBtn.classList.add("visible");
  } else {
    nameInput.value = "";
    last4Input.value = "";
    logoutBtn.classList.remove("visible");
  }

  updateAvatarDisplay(user);
}

function updateAvatarDisplay(user) {
  const avatar = document.getElementById("loginAvatar");
  if (!avatar) return;

  const initials = avatar.querySelector(".login-card__initials");
  const existingImg = avatar.querySelector("img");

  if (existingImg) {
    existingImg.remove();
  }

  if (user && user.photo) {
    const img = document.createElement("img");
    img.src = user.photo;
    img.alt = "Profile photo";
    avatar.appendChild(img);
    if (initials) initials.style.opacity = "0";
    return;
  }

  if (initials) {
    initials.style.opacity = "1";
    initials.textContent = user ? getUserInitials(user.name) : "?";
  }
}

function getUserInitials(name) {
  if (!name) return "?";
  const parts = name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2);
  return parts.map((p) => p[0].toUpperCase()).join("");
}

function saveUserFromForm() {
  const nameInput = document.getElementById("loginName");
  const last4Input = document.getElementById("loginLast4");

  if (!nameInput || !last4Input) return null;

  const name = formatUserName(nameInput.value);
  const last4 = (last4Input.value || "").trim();
  const validLast4 = /^[0-9]{4}$/.test(last4) ? last4 : "";

  if (!name || !validLast4) return null;

  const existing = getCurrentUser();
  const photo = existing?.photo || null;

  const user = {
    name,
    last4: validLast4,
    photo,
  };

  setCurrentUser(user);
  return user;
}

function handleLoginSubmit() {
  const user = saveUserFromForm();
  if (!user) {
    alert("Please enter your name and last 4 digits of your phone.");
    return;
  }

  updateAuthUI();
  closeLoginModal();
}

function handleLogout() {
  clearCurrentUser();
  updateAuthUI();
  loadLoginModal();
}

function redirectToLoginIfNeeded() {
  if (!isLoggedIn()) {
    openLoginModal();
    return true;
  }
  return false;
}

function join() {
  if (redirectToLoginIfNeeded()) return;

  // Placeholder join action: this could be replaced with real join logic.
  alert("You are logged in and ready to join tournaments!");
}

function renderTournaments() {
  const list = document.getElementById("tournamentList");
  const adminList = document.getElementById("adminTournamentList");
  const tournaments = getTournaments();

  if (list) {
    list.innerHTML = "";

    if (tournaments.length === 0) {
      const empty = document.createElement("li");
      empty.className = "tournament-item";
      empty.textContent = "No tournaments scheduled yet. Visit the Admin page to add one.";
      list.appendChild(empty);
    } else {
      tournaments.forEach((tournament) => {
        list.appendChild(createTournamentItem(tournament, false));
      });
    }
  }

  if (adminList) {
    adminList.innerHTML = "";

    if (tournaments.length === 0) {
      const empty = document.createElement("li");
      empty.className = "tournament-item";
      empty.textContent = "No tournaments yet. Add one to see it here.";
      adminList.appendChild(empty);
    } else {
      tournaments.forEach((tournament) => {
        adminList.appendChild(createTournamentItem(tournament, true));
      });
    }
  }
}

function createTournamentItem(tournament, isAdmin) {
  const li = document.createElement("li");
  li.className = "tournament-item";

  const meta = document.createElement("div");
  meta.className = "tournament-meta";

  const title = document.createElement("strong");
  title.textContent = tournament.name;
  const date = document.createElement("span");
  date.textContent = formatDate(tournament.date);
  const game = document.createElement("span");
  game.textContent = tournament.game;

  meta.append(title, date);

  const tag = document.createElement("span");
  tag.className = "tournament-tag";
  tag.textContent = tournament.game;

  li.append(meta, tag);

  if (isAdmin) {
    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "0.5rem";

    const remove = document.createElement("button");
    remove.className = "btn btn--secondary";
    remove.textContent = "Remove";
    remove.style.fontSize = "0.8rem";
    remove.style.padding = "0.5rem 0.8rem";
    remove.addEventListener("click", () => removeTournament(tournament.id));

    actions.appendChild(remove);
    li.appendChild(actions);
  }

  return li;
}

function addTournament() {
  const nameInput = document.getElementById("tournamentName");
  const dateInput = document.getElementById("tournamentDate");
  const gameInput = document.getElementById("tournamentGame");

  if (!nameInput || !dateInput || !gameInput) return;

  const name = nameInput.value.trim();
  const date = dateInput.value;
  const game = gameInput.value;

  if (!name || !date) {
    alert("Please provide a tournament name and date.");
    return;
  }

  const tournaments = getTournaments();
  tournaments.unshift({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    date,
    game,
  });

  saveTournaments(tournaments);
  renderTournaments();

  nameInput.value = "";
  dateInput.value = "";
  gameInput.value = "BGMI";
}

function removeTournament(id) {
  const tournaments = getTournaments().filter((t) => t.id !== id);
  saveTournaments(tournaments);
  renderTournaments();
}

function clearTournaments() {
  if (!confirm("Clear all tournaments?")) return;
  localStorage.removeItem(STORAGE_KEY);
  renderTournaments();
}


function initLoginModal() {
  const modal = document.getElementById("loginModal");
  const closeBtn = modal?.querySelector(".modal__close");
  const overlay = modal?.querySelector(".modal__overlay");
  const submitBtn = document.getElementById("loginSubmit");
  const logoutBtn = document.getElementById("logoutButton");
  const avatar = document.getElementById("loginAvatar");
  const photoInput = document.getElementById("loginPhotoInput");

  if (!modal) return;

  const close = () => closeLoginModal();

  closeBtn?.addEventListener("click", close);
  overlay?.addEventListener("click", close);
  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  submitBtn?.addEventListener("click", (event) => {
    event.preventDefault();
    handleLoginSubmit();
  });

  logoutBtn?.addEventListener("click", (event) => {
    event.preventDefault();
    handleLogout();
  });

  avatar?.addEventListener("click", () => {
    photoInput?.click();
  });

  photoInput?.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const user = getCurrentUser() || { name: "", last4: "" };
      user.photo = reader.result;
      setCurrentUser(user);
      updateAvatarDisplay(user);
      updateAuthUI();
    };
    reader.readAsDataURL(file);
  });

  // Allow opening from nav/login buttons even when already logged in.
  document.getElementById("navLoginBtn")?.addEventListener("click", (event) => {
    event.preventDefault();
    openLoginModal();
  });

  // Automatically open login modal if redirect=join in URL.
  const params = new URLSearchParams(window.location.search);
  if (params.get("redirect") === "join") {
    openLoginModal();
  }
}

function openInfoModal(title, html) {
  const modal = document.getElementById("infoModal");
  const body = document.getElementById("infoModalBody");
  const closeBtn = modal?.querySelector(".modal__close");
  const overlay = modal?.querySelector(".modal__overlay");

  if (!modal || !body) return;

  body.innerHTML = `<h2 style="margin-top:0;">${title}</h2>${html}`;
  modal.classList.add("modal--open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  const close = () => {
    modal.classList.remove("modal--open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  closeBtn?.addEventListener("click", close, { once: true });
  overlay?.addEventListener("click", close, { once: true });
  modal.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") close();
    },
    { once: true }
  );
}

function initInfoPopup() {
  const map = {
    privacy: {
      title: "Privacy Policy",
      html: `
        <p>We collect only basic information like name, email, or phone number when you register.</p>
        <p>Your personal data is kept secure and will not be shared, sold, or used without your permission.</p>
        <p>Information you provide is used only for tournament registration, communication, and support purposes.</p>
        <p>By using this site, you agree to our privacy policy and tournament rules.</p>
      `,
    },
    terms: {
      title: "Terms & Conditions",
      html: `
        <p>All players must follow the tournament rules and maintain fair play behavior.</p>
        <p>Any form of cheating, teaming, or exploiting may result in disqualification.</p>
        <p>The organizer reserves the right to modify rules or prize distribution at any time.</p>
      `,
    },
    fairplay: {
      title: "Fair Play Rules",
      html: `
        <ul>
          <li>Play honest and respect other players.</li>
          <li>Do not use third-party tools or scripts.</li>
          <li>Obey the tournament schedule and instructions.</li>
          <li>Report any abuse or unfair behavior to support.</li>
        </ul>
      `,
    },
    support: {
      title: "Contact Support",
      html: `
        <p><strong>Support Time:</strong> 7:00 AM – 7:00 PM</p>
        <p><strong>Email:</strong> <a href="mailto:support@example.com">support@example.com</a></p>
        <p>If you have any questions about registration or prizes, please reach out during support hours.</p>
      `,
    },
  };

  document.querySelectorAll(".popup-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const key = link.dataset.popup;
      const entry = map[key];
      if (!entry) return;
      openInfoModal(entry.title, entry.html);
    });
  });
}

function initNavToggle() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  if (!toggle || !nav) return;

  const closeNav = () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  };

  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    nav.classList.toggle("open");
  });

  document.addEventListener("click", (event) => {
    if (!nav.classList.contains("open")) return;
    if (event.target === toggle || nav.contains(event.target)) return;
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  });
}

window.addEventListener("DOMContentLoaded", () => {
  renderTournaments();
  initNavToggle();
  initLoginModal();
  initInfoPopup();
  updateAuthUI();
  initAdminLoginUI();


});

