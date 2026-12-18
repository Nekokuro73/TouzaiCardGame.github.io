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

// Paste YOUR working firebaseConfig here:
const firebaseConfig = {
  apiKey: "AIzaSyA_U7EmN2pId7jGs7AJIz7g4VVN4Q0rrtw",
  authDomain: "touzaicardgame.firebaseapp.com",
  projectId: "touzaicardgame",
  storageBucket: "touzaicardgame.firebasestorage.app",
  messagingSenderId: "706109824847",
  appId: "1:706109824847:web:404a1438141052f02f6f3a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const STORAGE_KEY = "hensen_universe_collection";
const CARDS_PER_PACK = 3;

const RARITY_RATES = [
  { rarity: "common", weight: 70 },
  { rarity: "rare", weight: 25 },
  { rarity: "ssr", weight: 5 },
];

let allCards = [];
let isOpening = false;
let currentUser = null;
let collection = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

// Reveal queue state
let revealQueue = [];
let revealIndex = 0;

// Account UI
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

// Nav / Views
const navPackBtn = document.getElementById("navPackBtn");
const navBinderBtn = document.getElementById("navBinderBtn");
const packView = document.getElementById("packView");
const binderView = document.getElementById("binderView");

// Pack / Reveal / Binder
const openBtn = document.getElementById("openBtn");
const packWrapper = document.getElementById("packWrapper");
const flashOverlay = document.getElementById("flashOverlay");
const revealOverlay = document.getElementById("revealOverlay");
const revealCounter = document.getElementById("revealCounter");
const revealCardSlot = document.getElementById("revealCardSlot");
const revealHint = document.getElementById("revealHint");
const binderGrid = document.getElementById("binderGrid");
const ownedCountEl = document.getElementById("ownedCount");
const totalCountEl = document.getElementById("totalCount");

function showAuthMessage(text, type = "error") {
  authMessage.textContent = text;
  if (type === "success") authMessage.style.color = "#3fb950";
  else if (type === "info") authMessage.style.color = "#e3b341";
  else authMessage.style.color = "#ff7b72";
}

function toFakeEmail(username) {
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${clean}@touzai.app`;
}

function padPassword(password) {
  return password.length < 6 ? password + "_touzai" : password;
}

// Navigation tabs
function showView(view) {
  const isBinder = view === "binder";
  packView.classList.toggle("hidden", isBinder);
  binderView.classList.toggle("hidden", !isBinder);
  navPackBtn.classList.toggle("active", !isBinder);
  navBinderBtn.classList.toggle("active", isBinder);
}

navPackBtn.addEventListener("click", () => showView("pack"));
navBinderBtn.addEventListener("click", () => showView("binder"));

// Modal controls
guestBadge.addEventListener("click", () => {
  authMessage.textContent = "";
  authModal.classList.remove("hidden");
});
closeAuthModal.addEventListener("click", () => authModal.classList.add("hidden"));
authModal.addEventListener("click", (e) => {
  if (e.target === authModal) authModal.classList.add("hidden");
});

async function init() {
  try {
    const res = await fetch("cards.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allCards = await res.json();
    renderBinder();
  } catch (err) {
    console.error("Failed to load cards.json:", err);
  }
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  if (user) {
    const displayName = user.email.replace("@touzai.app", "");
    cornerUsername.textContent = displayName;
    guestBadge.classList.add("hidden");
    userBadge.classList.remove("hidden");

    try {
      const userRef = doc(db, "users", user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists() && snap.data().collection) {
        collection = snap.data().collection;
      } else {
        await setDoc(userRef, { collection }, { merge: true });
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
    } catch (err) {
      console.error("Firestore load error:", err);
    }
  } else {
    guestBadge.classList.remove("hidden");
    userBadge.classList.add("hidden");
    collection = {};
    localStorage.removeItem(STORAGE_KEY);
  }

  renderBinder();
});

async function saveCollection() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
  if (currentUser) {
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(userRef, { collection }, { merge: true });
    } catch (err) {
      console.error("Firestore save error:", err);
    }
  }
}

function rollRarity() {
  const roll = Math.random() * 100;
  let cumulative = 0;
  for (const tier of RARITY_RATES) {
    cumulative += tier.weight;
    if (roll < cumulative) return tier.rarity;
  }
  return "common";
}

function getRandomCardByRarity(rarity) {
  const pool = allCards.filter((card) => card.rarity === rarity);
  const validPool = pool.length > 0 ? pool : allCards;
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

function showCurrentRevealCard() {
  const card = revealQueue[revealIndex];
  revealCounter.textContent = `Card ${revealIndex + 1} / ${revealQueue.length}`;
  revealCardSlot.innerHTML = "";
  revealCardSlot.appendChild(createCardElement(card));

  const isLast = revealIndex === revealQueue.length - 1;
  revealHint.textContent = isLast ? "Click to finish" : "Click for next card";
}

function openRevealSequence(cards) {
  revealQueue = cards;
  revealIndex = 0;
  revealOverlay.classList.remove("hidden");
  showCurrentRevealCard();
}

revealOverlay.addEventListener("click", () => {
  revealIndex++;
  if (revealIndex >= revealQueue.length) {
    revealOverlay.classList.add("hidden");
    packWrapper.classList.remove("ripping");
    isOpening = false;
    openBtn.disabled = false;
  } else {
    showCurrentRevealCard();
  }
});

function openPack() {
  if (allCards.length === 0 || isOpening) return;
  isOpening = true;
  openBtn.disabled = true;
  packWrapper.classList.add("shaking");

  setTimeout(() => {
    packWrapper.classList.remove("shaking");
    packWrapper.classList.add("ripping");
    triggerFlash();

    setTimeout(async () => {
      const pulled = [];
      for (let i = 0; i < CARDS_PER_PACK; i++) {
        const card = getRandomCardByRarity(rollRarity());
        pulled.push(card);
        collection[card.id] = (collection[card.id] || 0) + 1;
      }

      await saveCollection();
      renderBinder();
      openRevealSequence(pulled);
    }, 550);
  }, 400);
}

function renderBinder() {
  binderGrid.innerHTML = "";
  let ownedUnique = 0;
  allCards.forEach((card) => {
    const count = collection[card.id] || 0;
    if (count > 0) ownedUnique++;
    binderGrid.appendChild(createCardElement(card, { locked: count === 0, count }));
  });
  ownedCountEl.textContent = ownedUnique;
  totalCountEl.textContent = allCards.length;
}

// Create Account
signupBtn.addEventListener("click", async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (username.length < 1) {
    showAuthMessage("Please enter a username.", "error");
    return;
  }
  if (password.length < 1) {
    showAuthMessage("Please enter a password.", "error");
    return;
  }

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

// Log In
loginBtn.addEventListener("click", async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    showAuthMessage("Please enter both username and password.", "error");
    return;
  }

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

// Sign Out
logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  collection = {};
  localStorage.removeItem(STORAGE_KEY);
  renderBinder();
});

openBtn.addEventListener("click", openPack);
packWrapper.addEventListener("click", openPack);

init();
