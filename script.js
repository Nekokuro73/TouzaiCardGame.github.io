import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  deleteUser,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection as fsCollection,
  query,
  orderBy,
  limit,
  getDocs,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA_U7EmN2pId7jGs7AJIz7g4VVN4Q0rrtw",
  authDomain: "touzaicardgame.firebaseapp.com",
  projectId: "touzaicardgame",
  storageBucket: "touzaicardgame.firebasestorage.app",
  messagingSenderId: "706109824847",
  appId: "1:706109824847:web:404a1438141052f02f6f3a",
};

// note firebase api and shit dont mess with this

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const STORAGE_KEY = "hensen_universe_collection";
const PACK_STATE_KEY = "hensen_universe_pack_state";
const SETTINGS_KEY = "hensen_universe_settings";

// Timer & Promo Code Config
const MAX_TIMER_PACKS = 200;
const PACK_REGEN_MS = 60 * 1000; // 1 minute per pack
const PROMO_CODES = {
  NIGGA: 5000,
};

const RARITY_ORDER = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythical: 5,
  secret: 6,
};

const RARITY_RATES = [
  { rarity: "common", weight: 65.899 },
  { rarity: "rare", weight: 25 },
  { rarity: "epic", weight: 8 },
  { rarity: "legendary", weight: 1 },
  { rarity: "mythical", weight: 0.1 },
  { rarity: "secret", weight: 0.001 },
];

const RARITY_RATES2 = [
  { rarity: "mythical", weight: 50 },
  { rarity: "secret", weight: 50 },
];

const PACKS = [
  {
    id: "touzai",
    name: "Touzai Server Pack",
    img: "assets/cardpack/touzaipack.webp",
    cardsPerPack: 3,
    rates: RARITY_RATES,
  },
  {
    id: "andy",
    name: "Andy Booster Pack",
    img: "assets/cardpack/andypack.webp",
    cardsPerPack: 3,
    rates: RARITY_RATES,
    focusTag: "andy",
    focusMultiplier: 4,
  },
  {
    id: "hensen",
    name: "Hensen Booster Pack",
    img: "assets/cardpack/hensenpack.webp",
    cardsPerPack: 3,
    rates: RARITY_RATES,
    focusTag: "hensen",
    focusMultiplier: 4,
  },
  {
    id: "alban",
    name: "Alban Booster Pack",
    img: "assets/cardpack/albanpack.webp",
    cardsPerPack: 3,
    rates: RARITY_RATES,
    focusTag: "alban",
    focusMultiplier: 4,
  },
  {
    id: "pet",
    name: "Touzai Pet Pack",
    img: "assets/cardpack/petpack.webp",
    cardsPerPack: 3,
    rates: RARITY_RATES,
    focusTag: "pet",
    focusMultiplier: 4,
  },
];

const RARITY_COLORS = {
  common: "#6e7681",
  rare: "#388bfd",
  epic: "#a371f7",
  legendary: "#e3b341",
  mythical: "#f85149",
  secret: "#f85149",
};

// State
let currentPackId = PACKS[0].id;
let allCards = [];
let isOpening = false;
let currentUser = null;
let collection = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
let settings = loadSettings();

let packCount = MAX_TIMER_PACKS;
let lastPackTime = Date.now();
let redeemedCodes = [];
let timerInterval = null;

let revealQueue = [];
let revealIndex = 0;
let onRevealComplete = null;
let lastOpenBatchSize = 1;

// DOM Refs
const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const closeSettingsModal = document.getElementById("closeSettingsModal");
const skipPackAnimToggle = document.getElementById("skipPackAnimToggle");
const skipOwnedToggle = document.getElementById("skipOwnedToggle");
const skipCommonToggle = document.getElementById("skipCommonToggle");
const skipRareToggle = document.getElementById("skipRareToggle");
const skipEpicToggle = document.getElementById("skipEpicToggle");
const skipLegendaryToggle = document.getElementById("skipLegendaryToggle");
const codeInput = document.getElementById("codeInput");
const redeemBtn = document.getElementById("redeemBtn");
const codeMessage = document.getElementById("codeMessage");
let devMenuUnlocked = false; // Never saved to localStorage or Firestore

const devMenuSection = document.getElementById("devMenuSection");
const devAdd100PacksBtn = document.getElementById("devAdd100PacksBtn");
const devAdd1000PacksBtn = document.getElementById("devAdd1000PacksBtn");
const devUnlockAllBtn = document.getElementById("devUnlockAllBtn");
const devRemoveAllBtn = document.getElementById("devRemoveAllBtn");
const devLockBtn = document.getElementById("devLockBtn");
const confirmModal = document.getElementById("confirmModal");
const closeConfirmModal = document.getElementById("closeConfirmModal");
const confirmTitle = document.getElementById("confirmTitle");
const confirmMessage = document.getElementById("confirmMessage");
const confirmInput = document.getElementById("confirmInput");
const confirmCancelBtn = document.getElementById("confirmCancelBtn");
const confirmOkBtn = document.getElementById("confirmOkBtn");

// turbo shit code ahh
const packCountEl = document.getElementById("packCountEl");
const packTimerEl = document.getElementById("packTimerEl");
const packSubtitle = document.getElementById("packSubtitle");

const oddsBtn = document.getElementById("oddsBtn");
const oddsModal = document.getElementById("oddsModal");
const closeOddsModal = document.getElementById("closeOddsModal");
const oddsContent = document.getElementById("oddsContent");

const guestBadge = document.getElementById("guestBadge");
const userBadge = document.getElementById("userBadge");
const cornerUsername = document.getElementById("cornerUsername");
const authModal = document.getElementById("authModal");
const closeAuthModal = document.getElementById("closeAuthModal");
const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("authPassword");
const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const logoutBtn = document.getElementById("logoutBtn");
const authMessage = document.getElementById("authMessage");

const navPackBtn = document.getElementById("navPackBtn");
const navBinderBtn = document.getElementById("navBinderBtn");
const navLuckBtn = document.getElementById("navLuckBtn");
const packView = document.getElementById("packView");
const binderView = document.getElementById("binderView");
const luckView = document.getElementById("luckView");

const luckTotalPulls = document.getElementById("luckTotalPulls");
const luckWheel = document.getElementById("luckWheel");
const luckScoreValue = document.getElementById("luckScoreValue");
const luckStats = document.getElementById("luckStats");
const luckThermoFill = document.getElementById("luckThermoFill");
const luckThermoMarker = document.getElementById("luckThermoMarker");
const luckThermoValue = document.getElementById("luckThermoValue");

//in god we belive that if and else statement is all we need
const binderFilterBar = document.getElementById("binderFilterBar");
const binderSecretFilterBtn = document.getElementById("binderSecretFilterBtn");
const packSelector = document.getElementById("packSelector");
const packTopImg = document.querySelector(".pack-top");
const packBottomImg = document.querySelector(".pack-bottom");
const openBtn = document.getElementById("openBtn");
const open10Btn = document.getElementById("open10Btn");
const packWrapper = document.getElementById("packWrapper");
const flashOverlay = document.getElementById("flashOverlay");
const resetAccountBtn = document.getElementById("resetAccountBtn");
const deleteAccountBtn = document.getElementById("deleteAccountBtn");
const accountActionMessage = document.getElementById("accountActionMessage");

const revealOverlay = document.getElementById("revealOverlay");
const revealCounter = document.getElementById("revealCounter");
const revealBanner = document.getElementById("revealBanner");
const revealCardSlot = document.getElementById("revealCardSlot");
const revealHint = document.getElementById("revealHint");
const revealSkipBtn = document.getElementById("revealSkipBtn");
const revealAgainBtn = document.getElementById("revealAgainBtn");
const navLeaderboardBtn = document.getElementById("navLeaderboardBtn");
const leaderboardView = document.getElementById("leaderboardView");
const leaderboardList = document.getElementById("leaderboardList");

const batchOverlay = document.getElementById("batchOverlay");
const batchTitle = document.getElementById("batchTitle");
const batchSummary = document.getElementById("batchSummary");
const batchGrid = document.getElementById("batchGrid");
const batchAgainBtn = document.getElementById("batchAgainBtn");
const closeBatchBtn = document.getElementById("closeBatchBtn");

const binderGrid = document.getElementById("binderGrid");
const ownedCountEl = document.getElementById("ownedCount");
const totalCountEl = document.getElementById("totalCount");

const cardInspectModal = document.getElementById("cardInspectModal");
const closeInspectModal = document.getElementById("closeInspectModal");
const inspectCardSlot = document.getElementById("inspectCardSlot");
const inspectMeta = document.getElementById("inspectMeta");

function askConfirm({
  title = "Confirm Action",
  message = "Are you sure?",
  confirmText = "Confirm",
  requireText = "", // e.g. "DELETE"
  variant = "danger", // "danger" | "warning"
} = {}) {
  return new Promise((resolve) => {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOkBtn.textContent = confirmText;

    confirmOkBtn.classList.toggle("is-warning", variant === "warning");

    if (requireText) {
      confirmInput.classList.remove("hidden");
      confirmInput.value = "";
      confirmInput.placeholder = `Type ${requireText} to confirm`;
      confirmOkBtn.disabled = true;
    } else {
      confirmInput.classList.add("hidden");
      confirmInput.value = "";
      confirmOkBtn.disabled = false;
    }

    const cleanup = (result) => {
      confirmModal.classList.add("hidden");
      confirmOkBtn.removeEventListener("click", onOk);
      confirmCancelBtn.removeEventListener("click", onCancel);
      closeConfirmModal.removeEventListener("click", onCancel);
      confirmModal.removeEventListener("click", onBackdrop);
      confirmInput.removeEventListener("input", onInput);
      confirmInput.removeEventListener("keydown", onKeydown);
      resolve(result);
    };

    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onBackdrop = (e) => {
      if (e.target === confirmModal) cleanup(false);
    };
    const onInput = () => {
      confirmOkBtn.disabled = confirmInput.value.trim() !== requireText;
    };
    const onKeydown = (e) => {
      if (e.key === "Enter" && !confirmOkBtn.disabled) cleanup(true);
      if (e.key === "Escape") cleanup(false);
    };

    confirmOkBtn.addEventListener("click", onOk);
    confirmCancelBtn.addEventListener("click", onCancel);
    closeConfirmModal.addEventListener("click", onCancel);
    confirmModal.addEventListener("click", onBackdrop);
    confirmInput.addEventListener("input", onInput);
    confirmInput.addEventListener("keydown", onKeydown);

    confirmModal.classList.remove("hidden");
    if (requireText) confirmInput.focus();
  });
}

// --- Inspect Modal ---
function createCardElement(card, { locked = false, count = 0, eager = false } = {}) {
  const div = document.createElement("div");
  div.className = `card rarity-${card.rarity}${locked ? " locked" : ""}`;
  const loadingAttr = eager ? "eager" : "lazy";
  div.innerHTML = `
    <div class="card-img-wrap">
      <img src="${card.img}" alt="${card.name || ""}" loading="${loadingAttr}" decoding="async" />
      ${count > 0 ? `<div class="count-badge">x${count}</div>` : ""}
    </div>
    <div class="card-name">${locked ? "???" : card.name}</div>
    <div class="card-rarity">${card.rarity}</div>
  `;
  return div;
}

function openCardInspect(card, { locked = false, count = 0 } = {}) {
  if (!cardInspectModal || !inspectCardSlot) return;
  inspectCardSlot.innerHTML = "";
  inspectCardSlot.dataset.inspectRarity = card.rarity;
  inspectCardSlot.appendChild(createCardElement(card, { locked, count, eager: true }));

  if (inspectMeta) {
    inspectMeta.textContent = locked
      ? "Not yet collected"
      : `Owned: x${Math.max(1, count)}`;
  }
  cardInspectModal.classList.remove("hidden");
}

function closeCardInspect() {
  cardInspectModal?.classList.add("hidden");
}

closeInspectModal?.addEventListener("click", closeCardInspect);
cardInspectModal?.addEventListener("click", (e) => {
  if (e.target === cardInspectModal) closeCardInspect();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && cardInspectModal && !cardInspectModal.classList.contains("hidden")) {
    closeCardInspect();
  }
});

// --- Settings Persistence ---
function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        skipPackAnim: Boolean(parsed.skipPackAnim),
        skipOwned: Boolean(parsed.skipOwned),
        skipRarities: {
          common: Boolean(parsed.skipRarities?.common),
          rare: Boolean(parsed.skipRarities?.rare),
          epic: Boolean(parsed.skipRarities?.epic),
          legendary: Boolean(parsed.skipRarities?.legendary),
        },
      };
    }
  } catch (err) {
    console.error("Failed to load settings:", err);
  }
  return {
    skipPackAnim: false,
    skipOwned: false,
    skipRarities: {
      common: false,
      rare: false,
      epic: false,
      legendary: false,
    },
  };
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function syncSettingsUI() {
  skipPackAnimToggle.checked = settings.skipPackAnim;
  skipOwnedToggle.checked = settings.skipOwned;
  skipCommonToggle.checked = settings.skipRarities.common;
  skipRareToggle.checked = settings.skipRarities.rare;
  skipEpicToggle.checked = settings.skipRarities.epic;
  skipLegendaryToggle.checked = settings.skipRarities.legendary;
}

skipPackAnimToggle.addEventListener("change", () => {
  settings.skipPackAnim = skipPackAnimToggle.checked;
  saveSettings();
});
skipOwnedToggle.addEventListener("change", () => {
  settings.skipOwned = skipOwnedToggle.checked;
  saveSettings();
});
skipCommonToggle.addEventListener("change", () => {
  settings.skipRarities.common = skipCommonToggle.checked;
  saveSettings();
});
skipRareToggle.addEventListener("change", () => {
  settings.skipRarities.rare = skipRareToggle.checked;
  saveSettings();
});
skipEpicToggle.addEventListener("change", () => {
  settings.skipRarities.epic = skipEpicToggle.checked;
  saveSettings();
});
skipLegendaryToggle.addEventListener("change", () => {
  settings.skipRarities.legendary = skipLegendaryToggle.checked;
  saveSettings();
});

// Mythical and Secret ALWAYS animate regardless of settings.
function shouldAnimateCard(card, wasOwnedBeforePull) {
  if (card.rarity === "mythical" || card.rarity === "secret") return true;
  if (settings.skipOwned && wasOwnedBeforePull) return false;
  if (settings.skipRarities[card.rarity]) return false;
  return true;
}

function showAuthMessage(text, type = "error") {
  authMessage.textContent = text;
  if (type === "success") authMessage.style.color = "#3fb950";
  else if (type === "info") authMessage.style.color = "#e3b341";
  else authMessage.style.color = "#ff7b72";
}

function showCodeMessage(text, type = "error") {
  if (!codeMessage) return;
  codeMessage.textContent = text;
  if (type === "success") codeMessage.style.color = "#3fb950";
  else codeMessage.style.color = "#ff7b72";
}

function showAccountActionMessage(text, type = "error") {
  if (!accountActionMessage) return;
  accountActionMessage.textContent = text;
  if (type === "success") accountActionMessage.style.color = "#3fb950";
  else if (type === "info") accountActionMessage.style.color = "#e3b341";
  else accountActionMessage.style.color = "#ff7b72";
}

function toFakeEmail(username) {
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${clean}@touzai.app`;
}

function padPassword(password) {
  return password.length < 6 ? password + "_touzai" : password;
}

// --- Modal Controls ---
settingsBtn.addEventListener("click", () => {
  syncSettingsUI();
  showCodeMessage("", "error");
  showAccountActionMessage("", "error");
  settingsModal.classList.remove("hidden");
});
closeSettingsModal.addEventListener("click", () => settingsModal.classList.add("hidden"));
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) settingsModal.classList.add("hidden");
});

guestBadge.addEventListener("click", () => {
  authMessage.textContent = "";
  authModal.classList.remove("hidden");
});
closeAuthModal.addEventListener("click", () => authModal.classList.add("hidden"));
authModal.addEventListener("click", (e) => {
  if (e.target === authModal) authModal.classList.add("hidden");
});

oddsBtn.addEventListener("click", () => {
  renderOddsModal();
  oddsModal.classList.remove("hidden");
});
closeOddsModal.addEventListener("click", () => oddsModal.classList.add("hidden"));
oddsContent?.addEventListener("click", (e) => {
  const chip = e.target.closest(".odds-card-chip");
  if (!chip || !oddsContent.contains(chip)) return;

  const card = allCards.find((c) => c.id === chip.dataset.cardId);
  if (!card) return;

  const count = collection[card.id] || 0;
  openCardInspect(card, { locked: count === 0, count });
});
oddsModal.addEventListener("click", (e) => {
  if (e.target === oddsModal) oddsModal.classList.add("hidden");
});

// --- Offline Pack Timer Helpers ---
function loadGuestPackState() {
  try {
    const raw = localStorage.getItem(PACK_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      packCount = typeof parsed.packCount === "number" ? parsed.packCount : MAX_TIMER_PACKS;
      lastPackTime = typeof parsed.lastPackTime === "number" ? parsed.lastPackTime : Date.now();
      redeemedCodes = Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [];
      return;
    }
  } catch (err) {
    console.error("Failed to parse guest pack state:", err);
  }
  packCount = MAX_TIMER_PACKS;
  lastPackTime = Date.now();
  redeemedCodes = [];
}

function syncPackTimer() {
  const now = Date.now();
  if (packCount >= MAX_TIMER_PACKS) {
    lastPackTime = now;
    return false;
  }

  const elapsed = now - lastPackTime;
  const gained = Math.floor(elapsed / PACK_REGEN_MS);

  if (gained > 0) {
    packCount = Math.min(MAX_TIMER_PACKS, packCount + gained);
    lastPackTime = packCount >= MAX_TIMER_PACKS ? now : lastPackTime + gained * PACK_REGEN_MS;
    return true;
  }
  return false;
}

function updatePackTimerUI() {
  const changed = syncPackTimer();
  if (changed) saveState();

  if (packCountEl) packCountEl.textContent = packCount;

  if (packTimerEl) {
    if (packCount >= MAX_TIMER_PACKS) {
      packTimerEl.textContent = packCount > MAX_TIMER_PACKS ? `+${packCount - MAX_TIMER_PACKS} Bonus` : "FULL";
    } else {
      const remainingMs = Math.max(0, PACK_REGEN_MS - (Date.now() - lastPackTime));
      const totalSec = Math.ceil(remainingMs / 1000);
      const min = Math.floor(totalSec / 60);
      const sec = totalSec % 60;
      packTimerEl.textContent = `Next in ${min}:${sec.toString().padStart(2, "0")}`;
    }
  }

  if (open10Btn) {
    open10Btn.classList.toggle("hidden", packCount < 10);
    open10Btn.disabled = isOpening || packCount < 10;
  }

  if (!isOpening && openBtn) {
    openBtn.disabled = packCount <= 0;
  }
}

function startPackTimerLoop() {
  if (timerInterval) clearInterval(timerInterval);
  updatePackTimerUI();
  timerInterval = setInterval(updatePackTimerUI, 1000);
}

async function saveState() {
  const { totalPulls, luckPct } = computeLuckStats();
  const payload = {
    collection,
    packCount,
    lastPackTime,
    redeemedCodes,
    username: currentUser ? currentUser.email.replace("@touzai.app", "") : "",
    luckScore: luckPct,
    totalPulls,
  };

  if (currentUser) {
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(userRef, payload, { merge: true });
    } catch (err) {
      console.error("Firestore save error:", err);
    }
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
    localStorage.setItem(PACK_STATE_KEY, JSON.stringify({ packCount, lastPackTime, redeemedCodes }));
  }
}

// --- Promo Codes ---
function redeemPromoCode() {
  const code = codeInput.value.trim().toUpperCase();
  if (!code) return showCodeMessage("Please enter a code.", "error");

  const a = "TEST";
  if (code === a) {
    devMenuUnlocked = true;
    if (devMenuSection) devMenuSection.classList.remove("hidden");
    codeInput.value = "";
    return;
  }

  const reward = PROMO_CODES[code];
  if (!reward) return showCodeMessage("Invalid code.", "error");
  if (redeemedCodes.includes(code)) return showCodeMessage("You already redeemed this code.", "error");

  redeemedCodes.push(code);
  packCount += reward;
  if (packCount >= MAX_TIMER_PACKS) lastPackTime = Date.now();
  codeInput.value = "";
  showCodeMessage(`Success! +${reward} packs added.`, "success");
  updatePackTimerUI();
  saveState();
}

redeemBtn.addEventListener("click", redeemPromoCode);
codeInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") redeemPromoCode();
});

// --- Navigation ---
function showView(view) {
  const isPack = view === "pack";
  const isBinder = view === "binder";
  const isLuck = view === "luck";
  const isLb = view === "leaderboard";

  packView?.classList.toggle("hidden", !isPack);
  binderView?.classList.toggle("hidden", !isBinder);
  luckView?.classList.toggle("hidden", !isLuck);
  leaderboardView?.classList.toggle("hidden", !isLb);

  navPackBtn?.classList.toggle("active", isPack);
  navBinderBtn?.classList.toggle("active", isBinder);
  navLuckBtn?.classList.toggle("active", isLuck);
  navLeaderboardBtn?.classList.toggle("active", isLb);

  if (isBinder && binderDirty) renderBinder(true);
  if (isLuck) renderLuckTracker();
  if (isLb) renderLeaderboard();
}

navPackBtn.addEventListener("click", () => showView("pack"));
navBinderBtn.addEventListener("click", () => showView("binder"));
navLuckBtn?.addEventListener("click", () => showView("luck"));
navLeaderboardBtn?.addEventListener("click", () => showView("leaderboard"));

// --- Pack Selector & Odds ---
function getCurrentPack() {
  return PACKS.find((p) => p.id === currentPackId) || PACKS[0];
}

function getPackCards() {
  return allCards;
}
function isCardBoosted(card, pack) {
  const focusTag = pack?.focusTag ? String(pack.focusTag).toLowerCase() : "";
  const hasTagMatch =
    focusTag &&
    Array.isArray(card.tags) &&
    card.tags.some((t) => String(t).toLowerCase() === focusTag);

  const hasIdMatch =
    Array.isArray(pack?.focusIds) && pack.focusIds.includes(card.id);

  return Boolean(hasTagMatch || hasIdMatch);
}

function renderPackSelector() {
  if (!packSelector) return;
  packSelector.innerHTML = "";
  PACKS.forEach((pack) => {
    const btn = document.createElement("button");
    btn.className = `pack-tab-btn${pack.id === currentPackId ? " active" : ""}`;
    btn.textContent = pack.name;
    btn.addEventListener("click", () => {
      if (isOpening) return;
      currentPackId = pack.id;
      applyCurrentPack();
    });
    packSelector.appendChild(btn);
  });
}

function applyCurrentPack() {
  const pack = getCurrentPack();
  if (packSubtitle) packSubtitle.textContent = pack.name;
  packTopImg.src = pack.img;
  packBottomImg.src = pack.img;
  packTopImg.alt = `${pack.name} Top`;
  packBottomImg.alt = `${pack.name} Bottom`;
  packWrapper.dataset.pack = pack.id;
  openBtn.textContent = `Open Pack (${pack.cardsPerPack} Cards)`;
  renderPackSelector();
}

function renderOddsModal() {
  const pack = getCurrentPack();
  const packCards = getPackCards(pack);
  const totalWeight = pack.rates.reduce((sum, tier) => sum + tier.weight, 0);

  const hasRateUp = Boolean(pack.focusTag && pack.focusMultiplier > 1);
  const rateUpBanner = hasRateUp
    ? `<p class="modal-sub" style="margin-bottom:10px;color:#e3b341;">
         Rate-Up: <strong style="text-transform:capitalize;">${pack.focusTag}</strong> (${pack.focusMultiplier}x weight)
       </p>`
    : "";

  oddsContent.innerHTML =
    `<p class="modal-sub" style="margin-bottom:6px;">Showing odds for: <strong>${pack.name}</strong></p>` +
    rateUpBanner;

  pack.rates
    .filter((tier) => {
      if (tier.rarity !== "secret") return true;
      const pct = totalWeight > 0 ? (tier.weight / totalWeight) * 100 : 0;
      return pct > 10;
    })
    .forEach((tier) => {
      const pct = totalWeight > 0 ? (tier.weight / totalWeight) * 100 : 0;
      const formattedPct = pct < 0.01 ? pct.toFixed(3) : pct.toFixed(2).replace(/\.?0+$/, "");
      const tierCards = packCards.filter((c) => c.rarity === tier.rarity);

      let cardsHtml = "";
      if (pct < 1) {
        // intentionally hidden below 1%
      } else if (tierCards.length) {
        cardsHtml = tierCards
          .map((c) => {
            const isBoosted =
              hasRateUp && Array.isArray(c.tags) && c.tags.includes(pack.focusTag);
            const boostBadge = isBoosted
              ? ` <span style="color:#e3b341;font-weight:700;">(${pack.focusMultiplier}x)</span>`
              : "";
            const label = c.name || c.id;
            return `
              <button class="odds-card-chip" type="button" data-card-id="${c.id}" title="${label}">
                <img class="odds-card-thumb" src="${c.img}" alt="${label}" loading="lazy" decoding="async" />
                <span class="odds-card-name">${label}${boostBadge}</span>
              </button>
            `;
          })
          .join("");
      } else {
        cardsHtml = `<span class="odds-empty">No cards in this tier yet</span>`;
      }

      const tierDiv = document.createElement("div");
      tierDiv.className = "odds-tier";
      tierDiv.innerHTML = `
        <div class="odds-tier-header">
          <span class="tier-${tier.rarity}">${tier.rarity}</span>
          <span>${formattedPct}%</span>
        </div>
        <div class="odds-tier-cards">${cardsHtml}</div>
      `;
      oddsContent.appendChild(tierDiv);
    });
}

// --- Rolling & Reveal ---
function rollRarity() {
  const pack = getCurrentPack();
  const totalWeight = pack.rates.reduce((sum, tier) => sum + tier.weight, 0);
  const roll = Math.random() * totalWeight;
  let cumulative = 0;
  for (const tier of pack.rates) {
    cumulative += tier.weight;
    if (roll < cumulative) return tier.rarity;
  }
  return pack.rates[0].rarity;
}

function getRandomCardByRarity(rarity) {
  const pack = getCurrentPack();
  const pool = allCards.filter((card) => card.rarity === rarity);
  const validPool = pool.length > 0 ? pool : allCards;
  if (validPool.length === 0) return null;

  const mult = pack.focusMultiplier > 1 ? pack.focusMultiplier : 1;
  if (!pack.focusTag && !pack.focusIds) {
    return validPool[Math.floor(Math.random() * validPool.length)];
  }

  const weighted = validPool.map((card) => ({
    card,
    weight: isCardBoosted(card, pack) ? mult : 1,
  }));

  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) return item.card;
  }
  return weighted[weighted.length - 1].card;
}

function triggerFlash() {
  flashOverlay.classList.remove("flash");
  void flashOverlay.offsetWidth;
  flashOverlay.classList.add("flash");
}

function syncRepeatButtons() {
  syncPackTimer();
  const is10Pack = lastOpenBatchSize === 10;
  const needed = is10Pack ? 10 : 1;
  const canOpen = allCards.length > 0 && packCount >= needed;

  if (revealAgainBtn) {
    revealAgainBtn.disabled = allCards.length === 0 || packCount < 1;
    revealAgainBtn.textContent = packCount >= 1 ? "Open Another Pack" : "No Packs Left";
  }

  if (batchAgainBtn) {
    batchAgainBtn.disabled = !canOpen;
    batchAgainBtn.textContent = is10Pack
      ? canOpen ? "Open 10 More Packs" : "Need 10 Packs"
      : canOpen ? "Open Another Pack" : "No Packs Left";
  }
}

function finishRevealOverlay() {
  revealOverlay.classList.add("hidden");
  revealAgainBtn?.classList.add("hidden");
  const cb = onRevealComplete;
  onRevealComplete = null;
  if (cb) {
    cb();
  } else {
    packWrapper.classList.remove("ripping", "batch-shaking");
    isOpening = false;
    updatePackTimerUI();
  }
}

function showCurrentRevealCard() {
  const card = revealQueue[revealIndex];
  revealCounter.textContent = `Card ${revealIndex + 1} / ${revealQueue.length}`;

  revealOverlay.className = "reveal-overlay";
  void revealOverlay.offsetWidth;
  revealOverlay.classList.add(`reveal-bg-${card.rarity}`);

  if (card.rarity === "secret") {
    revealBanner.textContent = "✦ SECRET PULL ✦";
    revealBanner.className = "reveal-banner banner-secret";
  } else if (card.rarity === "mythical") {
    revealBanner.textContent = "★ MYTHICAL PULL ★";
    revealBanner.className = "reveal-banner banner-mythical";
  } else {
    revealBanner.textContent = "";
    revealBanner.className = "reveal-banner hidden";
  }

  revealCardSlot.innerHTML = "";
  revealCardSlot.appendChild(createCardElement(card, { eager: true }));

  const isLast = revealIndex === revealQueue.length - 1;
  const isStandaloneSingleReveal = isLast && !onRevealComplete && lastOpenBatchSize === 1;

  if (revealAgainBtn) {
    revealAgainBtn.classList.toggle("hidden", !isStandaloneSingleReveal);
    if (isStandaloneSingleReveal) syncRepeatButtons();
  }

  revealHint.textContent = isLast
    ? onRevealComplete
      ? "Click to view summary"
      : "Click to finish"
    : "Click for next card";
}

function openRevealSequence(cards, callback = null) {
  revealQueue = cards;
  revealIndex = 0;
  onRevealComplete = callback;
  revealOverlay.classList.remove("hidden");
  showCurrentRevealCard();
}

revealOverlay.addEventListener("click", () => {
  revealIndex++;
  if (revealIndex >= revealQueue.length) finishRevealOverlay();
  else showCurrentRevealCard();
});

revealSkipBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  let nextIdx = -1;
  for (let i = revealIndex + 1; i < revealQueue.length; i++) {
    const c = revealQueue[i];
    if (c.rarity === "mythical" || c.rarity === "secret") {
      nextIdx = i;
      break;
    }
  }
  if (nextIdx !== -1) {
    revealIndex = nextIdx;
    showCurrentRevealCard();
  } else {
    finishRevealOverlay();
  }
});

// --- Batch Summary & Repeat Buttons ---
function showBatchSummary(pulledCards, titleText = "10-Pack Results") {
  if (batchTitle) batchTitle.textContent = titleText;
  if (batchSummary) batchSummary.textContent = `${pulledCards.length} cards pulled`;

  const grouped = new Map();
  pulledCards.forEach((card) => {
    if (grouped.has(card.id)) grouped.get(card.id).count++;
    else grouped.set(card.id, { card, count: 1 });
  });

  const sorted = [...grouped.values()].sort(
    (a, b) => (RARITY_ORDER[b.card.rarity] || 0) - (RARITY_ORDER[a.card.rarity] || 0)
  );

  batchGrid.innerHTML = "";
  sorted.forEach(({ card, count }, idx) => {
    const elCard = createCardElement(card, { count: count > 1 ? count : 0 });
    elCard.style.animationDelay = `${Math.min(idx * 25, 600)}ms`;
    batchGrid.appendChild(elCard);
  });

  if (batchAgainBtn) {
    batchAgainBtn.classList.remove("hidden");
    syncRepeatButtons();
  }

  batchOverlay.classList.remove("hidden");
}

closeBatchBtn.addEventListener("click", () => {
  batchOverlay.classList.add("hidden");
  batchAgainBtn?.classList.add("hidden");
  packWrapper.classList.remove("ripping", "batch-shaking");
  isOpening = false;
  updatePackTimerUI();
});

revealAgainBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  syncPackTimer();
  if (packCount < 1 || allCards.length === 0) return syncRepeatButtons();

  revealOverlay.classList.add("hidden");
  revealAgainBtn.classList.add("hidden");
  onRevealComplete = null;
  packWrapper.classList.remove("ripping", "batch-shaking");
  isOpening = false;
  openPack();
});

batchAgainBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  syncPackTimer();
  const is10Pack = lastOpenBatchSize === 10;
  const needed = is10Pack ? 10 : 1;
  if (allCards.length === 0 || packCount < needed) {
    syncRepeatButtons();
    return;
  }

  batchOverlay.classList.add("hidden");
  batchAgainBtn.classList.add("hidden");
  packWrapper.classList.remove("ripping", "batch-shaking");
  isOpening = false;
  if (is10Pack) open10Packs();
  else openPack();
});

function rollCardsAndApply(count) {
  const pulled = [];
  const toAnimate = [];
  const seenBeforeOrInBatch = new Set(
    Object.keys(collection).filter((id) => collection[id] > 0)
  );

  for (let i = 0; i < count; i++) {
    const card = getRandomCardByRarity(rollRarity());
    const wasOwned = seenBeforeOrInBatch.has(card.id);
    seenBeforeOrInBatch.add(card.id);

    pulled.push(card);
    collection[card.id] = (collection[card.id] || 0) + 1;

    if (shouldAnimateCard(card, wasOwned)) toAnimate.push(card);
  }
  return { pulled, toAnimate };
}

function openPack() {
  syncPackTimer();
  if (allCards.length === 0 || isOpening || packCount <= 0) {
    updatePackTimerUI();
    return;
  }

  lastOpenBatchSize = 1;
  isOpening = true;
  openBtn.disabled = true;
  if (open10Btn) open10Btn.disabled = true;

  const wasAtOrAboveCap = packCount >= MAX_TIMER_PACKS;
  packCount--;
  if (wasAtOrAboveCap && packCount < MAX_TIMER_PACKS) lastPackTime = Date.now();
  updatePackTimerUI();

  const finishPull = async () => {
    const pack = getCurrentPack();
    const { pulled, toAnimate } = rollCardsAndApply(pack.cardsPerPack);

    await saveState();
    renderBinder();

    if (toAnimate.length > 0) {
      const showSummaryAfter = toAnimate.length < pulled.length;
      openRevealSequence(
        toAnimate,
        showSummaryAfter ? () => showBatchSummary(pulled, "Pack Results") : null
      );
    } else {
      showBatchSummary(pulled, "Pack Results");
    }
  };

  if (settings.skipPackAnim) return finishPull();

  packWrapper.classList.add("shaking");
  setTimeout(() => {
    packWrapper.classList.remove("shaking");
    packWrapper.classList.add("ripping");
    triggerFlash();
    setTimeout(finishPull, 550);
  }, 400);
}

function open10Packs() {
  syncPackTimer();
  if (allCards.length === 0 || isOpening || packCount < 10) {
    updatePackTimerUI();
    return;
  }

  lastOpenBatchSize = 10;
  isOpening = true;
  openBtn.disabled = true;
  open10Btn.disabled = true;

  const wasAtOrAboveCap = packCount >= MAX_TIMER_PACKS;
  packCount -= 10;
  if (wasAtOrAboveCap && packCount < MAX_TIMER_PACKS) lastPackTime = Date.now();
  updatePackTimerUI();

  const finishPull = async () => {
    const pack = getCurrentPack();
    const { pulled, toAnimate } = rollCardsAndApply(pack.cardsPerPack * 10);

    await saveState();
    renderBinder();

    if (toAnimate.length > 0) {
      openRevealSequence(toAnimate, () => showBatchSummary(pulled, "10-Pack Results"));
    } else {
      showBatchSummary(pulled, "10-Pack Results");
    }
  };

  if (settings.skipPackAnim) return finishPull();

  packWrapper.classList.add("batch-shaking");
  setTimeout(() => {
    packWrapper.classList.remove("batch-shaking");
    packWrapper.classList.add("ripping");
    triggerFlash();
    setTimeout(finishPull, 550);
  }, 750);
}

// --- Binder & Luck Tracker ---
let binderDirty = true;
let binderRarityFilter = "all";

function hasOwnedSecret() {
  return allCards.some((card) => card.rarity === "secret" && (collection[card.id] || 0) > 0);
}

function updateBinderFilterUI() {
  const ownsSecret = hasOwnedSecret();
  if (binderSecretFilterBtn) {
    binderSecretFilterBtn.classList.toggle("hidden", !ownsSecret);
  }
  // If user loses/resets their secret card while viewing Secret filter, bounce back to All
  if (!ownsSecret && binderRarityFilter === "secret") {
    binderRarityFilter = "all";
  }
  binderFilterBar?.querySelectorAll(".filter-chip").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.rarity === binderRarityFilter);
  });
}

function updateBinderCounts() {
  let ownedUnique = 0;
  let visibleTotal = 0;

  allCards.forEach((card) => {
    const count = collection[card.id] || 0;
    if (card.rarity === "secret" && count === 0) return;
    visibleTotal++;
    if (count > 0) ownedUnique++;
  });

  ownedCountEl.textContent = ownedUnique;
  totalCountEl.textContent = visibleTotal;
}

function renderBinder(force = false) {
  updateBinderCounts();
  updateBinderFilterUI();

  if (!force && binderView?.classList.contains("hidden")) {
    binderDirty = true;
    return;
  }

  binderGrid.innerHTML = "";
  allCards.forEach((card) => {
    const count = collection[card.id] || 0;
    const isUnownedSecret = card.rarity === "secret" && count === 0;
    if (isUnownedSecret) return;

    if (binderRarityFilter !== "all" && card.rarity !== binderRarityFilter) return;

    const locked = count === 0;
    const elCard = createCardElement(card, { locked, count });
    elCard.dataset.cardId = card.id;
    binderGrid.appendChild(elCard);
  });

  binderDirty = false;
}

binderFilterBar?.addEventListener("click", (e) => {
  const btn = e.target.closest(".filter-chip");
  if (!btn || !binderFilterBar.contains(btn)) return;

  binderRarityFilter = btn.dataset.rarity || "all";
  renderBinder(true);
});

binderGrid.addEventListener("click", (e) => {
  const cardEl = e.target.closest(".card");
  if (!cardEl || !binderGrid.contains(cardEl)) return;

  const card = allCards.find((c) => c.id === cardEl.dataset.cardId);
  if (!card) return;

  const count = collection[card.id] || 0;
  openCardInspect(card, { locked: count === 0, count });
});

function computeLuckStats() {
  const counts = { common: 0, rare: 0, epic: 0, legendary: 0, mythical: 0, secret: 0 };
  let totalPulls = 0;

  allCards.forEach((card) => {
    const qty = collection[card.id] || 0;
    if (qty > 0 && counts[card.rarity] !== undefined) {
      counts[card.rarity] += qty;
      totalPulls += qty;
    }
  });

  if (totalPulls === 0) return { totalPulls: 0, luckPct: 0, counts };

  const tierWeights = { common: 0, rare: 1, epic: 3, legendary: 10, mythical: 40, secret: 150 };
  const totalRateWeight = RARITY_RATES.reduce((sum, t) => sum + t.weight, 0) || 1;
  let actualScore = 0;
  let expectedScore = 0;

  RARITY_RATES.forEach((tier) => {
    const r = tier.rarity;
    const w = tierWeights[r] ?? 0;
    const p = tier.weight / totalRateWeight;
    actualScore += (counts[r] || 0) * w;
    expectedScore += totalPulls * p * w;
  });

  const rawLuckPct = expectedScore > 0 ? Math.round((actualScore / expectedScore) * 100) : 100;
  return { totalPulls, luckPct: Math.min(500, rawLuckPct), counts };
}

function renderLuckTracker() {
  if (!luckWheel || !luckStats) return;

  const order = ["common", "rare", "epic", "legendary", "mythical", "secret"];
  const counts = {
    common: 0,
    rare: 0,
    epic: 0,
    legendary: 0,
    mythical: 0,
    secret: 0,
  };

  let totalPulls = 0;
  allCards.forEach((card) => {
    const qty = collection[card.id] || 0;
    if (qty > 0 && counts[card.rarity] !== undefined) {
      counts[card.rarity] += qty;
      totalPulls += qty;
    }
  });

  if (luckTotalPulls) luckTotalPulls.textContent = totalPulls;

  const visibleOrder =
    counts.secret > 0 ? order : order.filter((rarity) => rarity !== "secret");

  if (totalPulls === 0) {
    luckWheel.style.background = "#21262d";
    luckScoreValue.textContent = "—";
    if (luckThermoFill) luckThermoFill.style.width = "0%";
    if (luckThermoMarker) luckThermoMarker.style.left = "0%";
    if (luckThermoValue) luckThermoValue.textContent = "—";
  } else {
    let deg = 0;
    const stops = [];
    visibleOrder.forEach((rarity) => {
      const share = (counts[rarity] / totalPulls) * 360;
      if (share > 0) {
        const start = deg;
        deg += share;
        stops.push(`${RARITY_COLORS[rarity]} ${start.toFixed(2)}deg ${deg.toFixed(2)}deg`);
      }
    });
    luckWheel.style.background =
      stops.length > 0 ? `conic-gradient(${stops.join(", ")})` : "#21262d";

    const { luckPct } = computeLuckStats();
    const thermoPos = Math.min(100, (luckPct / 500) * 100);

    const getLuckLabel = (pct) => {
      if (pct <= 49) return "Bonnie";
      if (pct <= 89) return "Poor";
      if (pct <= 129) return "Middle";
      if (pct <= 249) return "High";
      return "Epstein";
    };

    luckScoreValue.textContent = `${luckPct}%`;
    if (luckThermoFill) luckThermoFill.style.width = `${thermoPos}%`;
    if (luckThermoMarker) luckThermoMarker.style.left = `${thermoPos}%`;
    if (luckThermoValue) luckThermoValue.textContent = `${getLuckLabel(luckPct)} (${luckPct}%)`;
  }

  luckStats.innerHTML = "";
  visibleOrder.forEach((rarity) => {
    const actualPct = totalPulls > 0 ? (counts[rarity] / totalPulls) * 100 : 0;
    const fmt = (n) => (n > 0 && n < 0.01 ? n.toFixed(3) : n.toFixed(2).replace(/\.?0+$/, ""));

    const row = document.createElement("div");
    row.className = "luck-row";
    row.innerHTML = `
      <div class="luck-row-left">
        <span class="luck-dot" style="background:${RARITY_COLORS[rarity]}"></span>
        <span class="tier-${rarity}" style="text-transform:uppercase;font-weight:700;">${rarity}</span>
      </div>
      <div class="luck-row-right">
        <strong>(${counts[rarity]})</strong>
        <span class="luck-pct">${fmt(actualPct)}%</span>
      </div>
    `;
    luckStats.appendChild(row);
  });
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));

function buildPullRatioThermostat(userCollection = {}) {
  const order = ["common", "rare", "epic", "legendary", "mythical", "secret"];
  const counts = { common: 0, rare: 0, epic: 0, legendary: 0, mythical: 0, secret: 0 };
  let total = 0;

  allCards.forEach((card) => {
    const qty = Number(userCollection?.[card.id]) || 0;
    if (qty > 0 && counts[card.rarity] !== undefined) {
      counts[card.rarity] += qty;
      total += qty;
    }
  });

  if (total === 0) {
    return `<div class="lb-thermo-wrap"><div class="lb-thermo-bar"></div><div class="lb-thermo-legend">No pulls yet</div></div>`;
  }

  const segments = order
    .filter((r) => counts[r] > 0)
    .map((r) => {
      const pct = (counts[r] / total) * 100;
      return `<div class="lb-thermo-seg" style="width:${pct.toFixed(2)}%;background:${RARITY_COLORS[r]};" title="${r}: ${pct.toFixed(1)}%"></div>`;
    })
    .join("");

  const legend = order
    .filter((r) => counts[r] > 0 && r !== "common")
    .map((r) => {
      const pct = (counts[r] / total) * 100;
      const label = pct < 0.1 ? pct.toFixed(2) : pct.toFixed(1);
      return `<span class="lb-thermo-item"><i class="lb-thermo-dot" style="background:${RARITY_COLORS[r]};"></i>${r.slice(0, 1).toUpperCase()} ${label}%</span>`;
    })
    .join("");

  return `
    <div class="lb-thermo-wrap">
      <div class="lb-thermo-bar">${segments}</div>
      <div class="lb-thermo-legend">${legend || `<span class="lb-thermo-item"><i class="lb-thermo-dot" style="background:${RARITY_COLORS.common};"></i>Common 100%</span>`}</div>
    </div>
  `;
}

async function renderLeaderboard() {
  if (!leaderboardList) return;
  leaderboardList.innerHTML = `<p class="modal-sub">Loading leaderboard...</p>`;

  try {
    const q = query(
      fsCollection(db, "users"),
      orderBy("luckScore", "desc"),
      limit(100)
    );
    const snap = await getDocs(q);

    if (snap.empty) {
      leaderboardList.innerHTML = `<p class="modal-sub">No players ranked yet.</p>`;
      return;
    }

    leaderboardList.innerHTML = "";
    let rank = 1;
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const name = data.username || "Player";
      const score = typeof data.luckScore === "number" ? data.luckScore : 0;
      const pulls = typeof data.totalPulls === "number" ? data.totalPulls : 0;

      const rankClass = rank <= 3 ? ` rank-${rank}` : "";
      const meClass = currentUser && docSnap.id === currentUser.uid ? " lb-me" : "";
      const thermostatHtml = buildPullRatioThermostat(data.collection);

      const row = document.createElement("div");
      row.className = `lb-row${rankClass}${meClass}`;
      row.innerHTML = `
        <div class="lb-left">
          <span class="lb-rank">#${rank}</span>
          <div class="lb-user-col">
            <span class="lb-name">${escapeHtml(name)}</span>
            ${thermostatHtml}
          </div>
        </div>
        <div class="lb-right">
          <strong class="lb-score">${score}%</strong>
          <span class="lb-pulls">${pulls} cards</span>
        </div>
      `;
      leaderboardList.appendChild(row);
      rank++;
    });
  } catch (err) {
    console.error("Leaderboard load error:", err);
    leaderboardList.innerHTML = `<p class="modal-sub" style="color:#ff7b72;">Failed to load leaderboard (${err.code || err.message}).</p>`;
  }
}

// --- Auth & Init ---
signupBtn.addEventListener("click", async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username) return showAuthMessage("Please enter a username.", "error");
  if (!password) return showAuthMessage("Please enter a password.", "error");

  showAuthMessage("Creating account...", "info");
  try {
    await createUserWithEmailAndPassword(auth, toFakeEmail(username), padPassword(password));
    showAuthMessage(`Welcome, ${username}!`, "success");
    passwordInput.value = "";
    setTimeout(() => authModal.classList.add("hidden"), 700);
  } catch (err) {
    if (err.code === "auth/email-already-in-use") {
      showAuthMessage("That username is already taken.", "error");
    } else {
      showAuthMessage(`Signup failed: ${err.message}`, "error");
    }
  }
});

loginBtn.addEventListener("click", async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) return showAuthMessage("Please enter both username and password.", "error");

  showAuthMessage("Logging in...", "info");
  try {
    await signInWithEmailAndPassword(auth, toFakeEmail(username), padPassword(password));
    showAuthMessage(`Logged in as ${username}!`, "success");
    passwordInput.value = "";
    setTimeout(() => authModal.classList.add("hidden"), 700);
  } catch (err) {
    if (
      err.code === "auth/invalid-credential" ||
      err.code === "auth/user-not-found" ||
      err.code === "auth/wrong-password"
    ) {
      showAuthMessage("Wrong username or password.", "error");
    } else {
      showAuthMessage(`Login failed: ${err.message}`, "error");
    }
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
});

onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  if (user) {
    const username = user.email.replace("@touzai.app", "");
    cornerUsername.textContent = username;
    guestBadge.classList.add("hidden");
    userBadge.classList.remove("hidden");

    try {
      const userRef = doc(db, "users", user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        const data = snap.data();
        collection = data.collection || {};
        packCount = typeof data.packCount === "number" ? data.packCount : MAX_TIMER_PACKS;
        lastPackTime = typeof data.lastPackTime === "number" ? data.lastPackTime : Date.now();
        redeemedCodes = Array.isArray(data.redeemedCodes) ? data.redeemedCodes : [];
      } else {
        packCount = MAX_TIMER_PACKS;
        lastPackTime = Date.now();
        redeemedCodes = [];
        await setDoc(
          userRef,
          { username, luckScore: 0, totalPulls: 0, collection, packCount, lastPackTime, redeemedCodes },
          { merge: true }
        );
      }
    } catch (err) {
      console.error("Firestore load error:", err);
    }
  } else {
    guestBadge.classList.remove("hidden");
    userBadge.classList.add("hidden");
    collection = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    loadGuestPackState();
  }

  updatePackTimerUI();
  renderBinder();
});

resetAccountBtn?.addEventListener("click", async () => {
  const label = currentUser ? "your account" : "your guest progress";
  const ok = await askConfirm({
    title: "Reset Account Progress?",
    message: `This will clear all cards, redeemed codes, and reset packs to ${MAX_TIMER_PACKS} for ${label}.`,
    confirmText: "Reset",
    variant: "warning",
  });
  if (!ok) return;

  collection = {};
  packCount = MAX_TIMER_PACKS;
  lastPackTime = Date.now();
  redeemedCodes = [];

  await saveState();
  updatePackTimerUI();
  renderBinder();
  renderLuckTracker();
  showAccountActionMessage("Account progress has been reset.", "success");
});

deleteAccountBtn?.addEventListener("click", async () => {
  if (!currentUser) {
    const ok = await askConfirm({
      title: "Clear Guest Data?",
      message: "No account is logged in. Clear all local guest cards and progress instead?",
      confirmText: "Clear Data",
      variant: "danger",
    });
    if (!ok) return;

    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PACK_STATE_KEY);
    collection = {};
    packCount = MAX_TIMER_PACKS;
    lastPackTime = Date.now();
    redeemedCodes = [];
    updatePackTimerUI();
    renderBinder();
    renderLuckTracker();
    showAccountActionMessage("Local guest data cleared.", "success");
    return;
  }

  const username = currentUser.email.replace("@touzai.app", "");
  const ok = await askConfirm({
    title: "Delete Account Permanently?",
    message: `This will permanently delete "${username}" and all saved cards from the server. This cannot be undone.`,
    confirmText: "Delete Account",
    requireText: "DELETE",
    variant: "danger",
  });
  if (!ok) return;

  showAccountActionMessage("Deleting account...", "info");
  try {
    const uid = currentUser.uid;
    const userToDelete = currentUser;

    await deleteDoc(doc(db, "users", uid));
    await deleteUser(userToDelete);

    collection = {};
    packCount = MAX_TIMER_PACKS;
    lastPackTime = Date.now();
    redeemedCodes = [];
    updatePackTimerUI();
    renderBinder();
    renderLuckTracker();

    showAccountActionMessage("Account deleted.", "success");
    setTimeout(() => settingsModal.classList.add("hidden"), 700);
  } catch (err) {
    console.error("Delete account error:", err);
    if (err.code === "auth/requires-recent-login") {
      showAccountActionMessage(
        "For security, please sign out and log back in before deleting your account.",
        "error"
      );
    } else {
      showAccountActionMessage(`Failed to delete account: ${err.code || err.message}`, "error");
    }
  }
});

devRemoveAllBtn?.addEventListener("click", async () => {
  if (!devMenuUnlocked) return;
  const ok = await askConfirm({
    title: "Remove All Cards?",
    message: "This will clear every card in your current collection.",
    confirmText: "Remove All",
    variant: "danger",
  });
  if (!ok) return;

  collection = {};
  renderBinder();
  renderLuckTracker();
  saveState();
});

async function init() {
  syncSettingsUI();
  loadGuestPackState();
  startPackTimerLoop();
  applyCurrentPack();

  try {
    const res = await fetch("cards.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allCards = await res.json();
    renderBinder();
    applyCurrentPack();
  } catch (err) {
    console.error("Failed to load cards.json:", err);
  }
}

openBtn.addEventListener("click", openPack);
open10Btn.addEventListener("click", open10Packs);
packWrapper.addEventListener("click", openPack);

devAdd100PacksBtn?.addEventListener("click", () => {
  if (!devMenuUnlocked) return;
  packCount += 100;
  updatePackTimerUI();
  saveState();
});

devAdd1000PacksBtn?.addEventListener("click", () => {
  if (!devMenuUnlocked) return;
  packCount += 1000;
  updatePackTimerUI();
  saveState();
});

devUnlockAllBtn?.addEventListener("click", () => {
  if (!devMenuUnlocked) return;
  allCards.forEach((card) => {
    collection[card.id] = Math.max(1, collection[card.id] || 0);
  });
  renderBinder();
  renderLuckTracker();
  saveState();
});

devLockBtn?.addEventListener("click", () => {
  devMenuUnlocked = false;
  if (devMenuSection) devMenuSection.classList.add("hidden");
});

init();
