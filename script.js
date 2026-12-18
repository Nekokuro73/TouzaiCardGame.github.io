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

// 1. PASTE YOUR firebaseConfig FROM FIREBASE CONSOLE HERE:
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

const authForm = document.getElementById("authForm");
const authLoggedIn = document.getElementById("authLoggedIn");
const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userStatus = document.getElementById("userStatus");
const authMessage = document.getElementById("authMessage");

const openBtn = document.getElementById("openBtn");
const resetBtn = document.getElementById("resetBtn");
const packWrapper = document.getElementById("packWrapper");
const flashOverlay = document.getElementById("flashOverlay");
const pullSection = document.getElementById("pullSection");
const pullResults = document.getElementById("pullResults");
const binderGrid = document.getElementById("binderGrid");
const ownedCountEl = document.getElementById("ownedCount");
const totalCountEl = document.getElementById("totalCount");

function showAuthMessage(text, type = "error") {
  authMessage.textContent = text;
  if (type === "success") authMessage.style.color = "#3fb950"; // green
  else if (type === "info") authMessage.style.color = "#e3b341"; // yellow
  else authMessage.style.color = "#ff7b72"; // red
}

function toFakeEmail(username) {
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${clean}@touzai.app`;
}

async function init() {
  try {
    const res = await fetch("cards.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allCards = await res.json();
    renderBinder();
  } catch (err) {
    console.error("Failed to load cards.json:", err);
    showAuthMessage("Could not load cards.json — check your file name.", "error");
  }
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  if (user) {
    const displayName = user.email.replace("@touzai.app", "");
    userStatus.textContent = `Signed in as ${displayName}`;
    authForm.classList.add("hidden");
    authLoggedIn.classList.remove("hidden");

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
      showAuthMessage(`Cloud load failed: ${err.message}`, "error");
    }
  } else {
    authForm.classList.remove("hidden");
    authLoggedIn.classList.add("hidden");
    collection = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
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
      showAuthMessage(`Cloud save failed: ${err.message}`, "error");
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
      renderPulls(pulled);
      renderBinder();

      setTimeout(() => {
        packWrapper.classList.remove("ripping");
        isOpening = false;
        openBtn.disabled = false;
      }, 300);
    }, 550);
  }, 400);
}

function createCardElement(card, { locked = false, count = 0, revealDelay = null } = {}) {
  const div = document.createElement("div");
  div.className = `card rarity-${card.rarity}${locked ? " locked" : ""}${revealDelay !== null ? " reveal" : ""}`;
  if (revealDelay !== null) div.style.animationDelay = `${revealDelay}ms`;

  div.innerHTML = `
    ${count > 0 ? `<div class="count-badge">x${count}</div>` : ""}
    <img src="${card.img}" alt="${card.name}" />
    <div class="card-name">${locked ? "???" : card.name}</div>
    <div class="card-rarity">${card.rarity}</div>
  `;
  return div;
}

function renderPulls(cards) {
  pullSection.classList.remove("hidden");
  pullResults.innerHTML = "";
  cards.forEach((card, index) => {
    pullResults.appendChild(createCardElement(card, { revealDelay: index * 150 }));
  });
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

async function resetCollection() {
  if (isOpening) return;
  collection = {};
  await saveCollection();
  pullSection.classList.add("hidden");
  renderBinder();
}

// Create Account
signupBtn.addEventListener("click", async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (username.length < 2) {
    showAuthMessage("Username must be at least 2 characters.", "error");
    return;
  }
  if (password.length < 6) {
    showAuthMessage("Password must be at least 6 characters.", "error");
    return;
  }

  showAuthMessage("Creating account...", "info");

  try {
    await createUserWithEmailAndPassword(auth, toFakeEmail(username), password);
    showAuthMessage(`Account created! Welcome, ${username}.`, "success");
    passwordInput.value = "";
  } catch (err) {
    if (err.code === "auth/email-already-in-use") {
      showAuthMessage("That username is already taken.", "error");
    } else if (err.code === "auth/operation-not-allowed") {
      showAuthMessage("Email/Password sign-in is disabled in Firebase Console.", "error");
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
    await signInWithEmailAndPassword(auth, toFakeEmail(username), password);
    showAuthMessage(`Logged in as ${username}!`, "success");
    passwordInput.value = "";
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
  try {
    await signOut(auth);
    showAuthMessage("Signed out.", "info");
  } catch (err) {
    showAuthMessage(`Sign out failed: ${err.message}`, "error");
  }
});

openBtn.addEventListener("click", openPack);
packWrapper.addEventListener("click", openPack);
resetBtn.addEventListener("click", resetCollection);

init();
