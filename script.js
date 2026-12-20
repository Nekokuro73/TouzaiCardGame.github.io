import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA_U7EmN2pId7jGs7AJIz7g4VVN4Q0rrtw",
  authDomain: "touzaicardgame.firebaseapp.com",
  projectId: "touzaicardgame",
  storageBucket: "touzaicardgame.firebasestorage.app",
  messagingSenderId: "706109824847",
  appId: "1:706109824847:web:404a1438141052f02f6f3a",
};

//note firebase api and shit dont mess with this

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
    img: "assets/hensenpack.jpeg",
    cardsPerPack: 3,
    rates: RARITY_RATES,
  },
  {
    id: "event",
    name: "Special Event Pack",
    img: "assets/hensenpack.jpeg",
    cardsPerPack: 3,
    rates: RARITY_RATES2,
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
const passwordInput = document.getElementById("passwordInput");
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

const packSelector = document.getElementById("packSelector");
const packTopImg = document.querySelector(".pack-top");
const packBottomImg = document.querySelector(".pack-bottom");
const openBtn = document.getElementById("openBtn");
const open10Btn = document.getElementById("open10Btn");
const packWrapper = document.getElementById("packWrapper");
const flashOverlay = document.getElementById("flashOverlay");

const revealOverlay = document.getElementById("revealOverlay");
const revealCounter = document.getElementById("revealCounter");
const revealBanner = document.getElementById("revealBanner");
const revealCardSlot = document.getElementById("revealCardSlot");
const revealHint = document.getElementById("revealHint");
const revealSkipBtn = document.getElementById("revealSkipBtn");
const revealAgainBtn = document.getElementById("revealAgainBtn");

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

// --- Inspect Modal ---
function openCardInspect(card, { locked = false, count = 0 } = {}) {
  if (!cardInspectModal || !inspectCardSlot) return;
  inspectCardSlot.innerHTML = "";
  inspectCardSlot.dataset.inspectRarity = card.rarity;
  inspectCardSlot.appendChild(createCardElement(card, { locked, count }));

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
  const payload = {
    collection,
    packCount,
    lastPackTime,
    redeemedCodes,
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

  packView?.classList.toggle("hidden", !isPack);
  binderView?.classList.toggle("hidden", !isBinder);
  luckView?.classList.toggle("hidden", !isLuck);

  navPackBtn?.classList.toggle("active", isPack);
  navBinderBtn?.classList.toggle("active", isBinder);
  navLuckBtn?.classList.toggle("active", isLuck);

  if (isLuck) renderLuckTracker();
}

navPackBtn.addEventListener("click", () => showView("pack"));
navBinderBtn.addEventListener("click", () => showView("binder"));
navLuckBtn?.addEventListener("click", () => showView("luck"));

// --- Pack Selector & Odds ---
function getCurrentPack() {
  return PACKS.find((p) => p.id === currentPackId) || PACKS[0];
}

function getPackCards(pack) {
  return allCards.filter((card) => {
    if (!card.pack || card.pack === "all") return true;
    if (Array.isArray(card.pack)) return card.pack.includes(pack.id);
    return card.pack === pack.id;
  });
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
  oddsContent.innerHTML = `<p class="modal-sub" style="margin-bottom:12px;">Showing odds for: <strong>${pack.name}</strong></p>`;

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
      const cardsHtml = tierCards.length
        ? tierCards
            .map(
              (c) => `
                <button class="odds-card-chip" type="button" data-card-id="${c.id}" title="${c.name}">
                  <img class="odds-card-thumb" src="${c.img}" alt="${c.name}" loading="lazy" />
                  <span class="odds-card-name">${c.name}</span>
                </button>
              `
            )
            .join("")
        : `<span class="odds-empty">No cards in this tier yet</span>`;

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
  const packCards = getPackCards(getCurrentPack());
  const pool = packCards.filter((card) => card.rarity === rarity);
  const validPool = pool.length > 0 ? pool : packCards.length > 0 ? packCards : allCards;
  return validPool[Math.floor(Math.random() * validPool.length)];
}

function triggerFlash() {
  flashOverlay.classList.remove("flash");
  void flashOverlay.offsetWidth;
  flashOverlay.classList.add("flash");
}

function createCardElement(card, { locked = false, count = 0 } = {}) {
  const div = document.createElement("div");
  div.className = `card rarity-${card.rarity}${locked ? " locked" : ""}`;
  div.innerHTML = `
    ${count > 0 ? `<div class="count-badge">x${count}</div>` : ""}
    <img src="${card.img}" alt="${card.name}" />
    <div class="card-name">${locked ? "???" : card.name}</div>
    <div class="card-rarity">${card.rarity}</div>
  `;
  return div;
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
  revealCardSlot.appendChild(createCardElement(card));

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
function renderBinder() {
  binderGrid.innerHTML = "";
  let ownedUnique = 0;
  let visibleTotal = 0;

  allCards.forEach((card) => {
    const count = collection[card.id] || 0;
    const isUnownedSecret = card.rarity === "secret" && count === 0;
    if (isUnownedSecret) return;

    visibleTotal++;
    if (count > 0) ownedUnique++;

    const locked = count === 0;
    const elCard = createCardElement(card, { locked, count });
    elCard.dataset.cardId = card.id;
    binderGrid.appendChild(elCard);
  });

  ownedCountEl.textContent = ownedUnique;
  totalCountEl.textContent = visibleTotal;
}

binderGrid.addEventListener("click", (e) => {
  const cardEl = e.target.closest(".card");
  if (!cardEl || !binderGrid.contains(cardEl)) return;

  const card = allCards.find((c) => c.id === cardEl.dataset.cardId);
  if (!card) return;

  const count = collection[card.id] || 0;
  openCardInspect(card, { locked: count === 0, count });
});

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

    const highRate =
      RARITY_RATES.filter((t) => ["legendary", "mythical", "secret"].includes(t.rarity))
        .reduce((sum, t) => sum + t.weight, 0) / 100;
    const actualHigh = counts.legendary + counts.mythical + counts.secret;
    const expectedHigh = totalPulls * highRate;
    const rawLuckPct = expectedHigh > 0 ? Math.round((actualHigh / expectedHigh) * 100) : 100;
    const luckPct = Math.min(100, rawLuckPct);

    const getLuckLabel = (pct) => {
      if (pct <= 20) return "Bonnie";
      if (pct <= 40) return "Poor";
      if (pct <= 60) return "Middle";
      if (pct <= 80) return "High";
      return "Epstein";
    };

    luckScoreValue.textContent = getLuckLabel(luckPct);
    if (luckThermoFill) luckThermoFill.style.width = `${luckPct}%`;
    if (luckThermoMarker) luckThermoMarker.style.left = `${luckPct}%`;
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
    cornerUsername.textContent = user.email.replace("@touzai.app", "");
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
        await setDoc(userRef, { collection, packCount, lastPackTime, redeemedCodes }, { merge: true });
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

init();
