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
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const STORAGE_KEY = "hensen_universe_collection";
const CARDS_PER_PACK = 3;

// Drop rates (must add up to 100)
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
const authError = document.getElementById("authError");

const openBtn = document.getElementById("openBtn");
const resetBtn = document.getElementById("resetBtn");
const packWrapper = document.getElementById("packWrapper");
const flashOverlay = document.getElementById("flashOverlay");
const pullSection = document.getElementById("pullSection");
const pullResults = document.getElementById("pullResults");
const binderGrid =
