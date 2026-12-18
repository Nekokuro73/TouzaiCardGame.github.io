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
let collection = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

const openBtn = document.getElementById("openBtn");
const resetBtn = document.getElementById("resetBtn");
const packWrapper = document.getElementById("packWrapper");
const flashOverlay = document.getElementById("flashOverlay");
const pullSection = document.getElementById("pullSection");
const pullResults = document.getElementById("pullResults");
const binderGrid = document.getElementById("binderGrid");
const ownedCountEl = document.getElementById("ownedCount");
const totalCountEl = document.getElementById("totalCount");

async function init() {
  try {
    const res = await fetch("cards.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allCards = await res.json();
    renderBinder();
  } catch (err) {
    console.error("Failed to load cards.json:", err);
    pullSection.classList.remove("hidden");
    pullResults.innerHTML =
      "<p>Could not load cards.json. Make sure you are using Live Server or GitHub Pages.</p>";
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
  void flashOverlay.offsetWidth; // restart CSS animation
  flashOverlay.classList.add("flash");
}

function openPack() {
  if (allCards.length === 0 || isOpening) return;

  isOpening = true;
  openBtn.disabled = true;

  // Step 1: Shake the pack
  packWrapper.classList.add("shaking");

  setTimeout(() => {
    // Step 2: Rip top off + flash
    packWrapper.classList.remove("shaking");
    packWrapper.classList.add("ripping");
    triggerFlash();

    setTimeout(() => {
      // Step 3: Roll cards and reveal them
      const pulled = [];
      for (let i = 0; i < CARDS_PER_PACK; i++) {
        const rarity = rollRarity();
        const card = getRandomCardByRarity(rarity);
        pulled.push(card);
        collection[card.id] = (collection[card.id] || 0) + 1;
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
      renderPulls(pulled);
      renderBinder();

      // Step 4: Reset pack so it can be opened again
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

  if (revealDelay !== null) {
    div.style.animationDelay = `${revealDelay}ms`;
  }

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
    pullResults.appendChild(
      createCardElement(card, { revealDelay: index * 150 })
    );
  });
}

function renderBinder() {
  binderGrid.innerHTML = "";
  let ownedUnique = 0;

  allCards.forEach((card) => {
    const count = collection[card.id] || 0;
    if (count > 0) ownedUnique++;
    binderGrid.appendChild(
      createCardElement(card, { locked: count === 0, count })
    );
  });

  ownedCountEl.textContent = ownedUnique;
  totalCountEl.textContent = allCards.length;
}

function resetCollection() {
  if (isOpening) return;
  collection = {};
  localStorage.removeItem(STORAGE_KEY);
  pullSection.classList.add("hidden");
  renderBinder();
}

openBtn.addEventListener("click", openPack);
packWrapper.addEventListener("click", openPack);
resetBtn.addEventListener("click", resetCollection);

init();