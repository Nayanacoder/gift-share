
import { db, authReady } from "./firebase.js";

import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// --------------------------------------------------
// GIFT COLLECTION
// --------------------------------------------------

const gifts = [
  {
    id: "gift-bracelet",
    name: "Bracelet",
    category: "A LITTLE SPARKLE",
    description: "A little accessory to complete your everyday look.",
    image: "assets/bracelet.svg",
    type: "image"
  },
  {
    id: "gift-desk-plants",
    name: "Desk plants",
    category: "A TOUCH OF GREEN",
    description: "A tiny green roommate for your desk. Don't forget to water it!",
    // image: "🪴",
    // type: "emoji"
    image: "assets/plant.png",
    type: "image"
    
  },
  {
    id: "gift-earrings",
    name: "Earrings",
    category: "A LITTLE SPARKLE",
    description: "Because your ears deserve a little upgrade too.",
    image: "assets/earrings.svg",
    type: "image"
  },
  {
    id: "gift-hair-bun",
    name: "Hair bun",
    category: "HAIR ESSENTIALS",
    description: "Bad hair day? Scrunchie to the rescue.",
    image: "assets/scrunchie1.png",
    type: "image"
    // image: "🎀",
    // type: "emoji"
  },
  {
    id: "gift-hair-clip",
    name: "Hair clip",
    category: "HAIR ESSENTIALS",
    description: "For effortlessly fixing those not-so-effortless hair days.",
    image: "assets/claw-clip.svg",
    type: "image"
  },
  {
    id: "gift-mug",
    name: "Mug",
    category: "COSY LITTLE THINGS",
    description: "For coffee, tea and all the little breaks in between.",
    image: "☕",
    type: "emoji"

  },
  {
    id: "gift-small-necklace",
    name: "Small necklace",
    category: "A LITTLE SPARKLE",
    description: "A little sparkle, because why not?",
    image: "assets/necklace.svg",
    type: "image"
  },
  {
    id: "gift-surprise",
    name: "Surprise gift",
    category: "THE MYSTERY BOX",
    description: "No hints. No spoilers. Just trust the mystery.",
    image: "🎁",
    type: "emoji"
  },
  {
    id: "gift-table-top-calendar",
    name: "Table top calendar",
    category: "DESK FAVOURITES",
    description: "For keeping track of dates and pretending we're organised.",
    //image: "📅",
    //type: "emoji"
    image: "assets/tabletop_calendar.svg",
    type: "image"
  }
];

// --------------------------------------------------
// ELEMENTS
// --------------------------------------------------

const giftGrid = document.getElementById("gift-grid");
const progressCount = document.getElementById("progress-count");
const progressFill = document.getElementById("progress-fill");
const giftCount = document.getElementById("gift-count");
const toast = document.getElementById("toast");

let reservations = new Map();
let currentUser = null;
let toastTimeout;

// --------------------------------------------------
// TOAST MESSAGES
// --------------------------------------------------

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}

// --------------------------------------------------
// GIFT ARTWORK
// --------------------------------------------------

function createGiftArtwork(gift) {
  if (gift.type === "image") {
    return `
      <img
        class="gift-illustration"
        src="${gift.image}"
        alt="${gift.name}"
        loading="lazy"
      >
    `;
  }

  return `
    <span class="gift-emoji" aria-hidden="true">
      ${gift.image}
    </span>
  `;
}

// --------------------------------------------------
// RENDER GIFT CARDS
// --------------------------------------------------

function renderGifts() {
  giftGrid.innerHTML = gifts.map((gift, index) => {
    const reservation = reservations.get(gift.id);
    const isReserved = Boolean(reservation);
    const isMine = reservation?.uid === currentUser?.uid;

    let buttonText = "I'm claiming this! 🎁";
    let buttonClass = "reserve-button";
    let buttonDisabled = false;

    if (isMine) {
      buttonText = "↩ Undo reservation";
      buttonClass += " undo-button";
    } else if (isReserved) {
      buttonText = "✦ Already claimed!";
      buttonClass += " reserved-button";
      buttonDisabled = true;
    }

    return `
      <article
        class="gift-card ${isReserved ? "is-reserved" : ""}"
        style="--card-index: ${index}"
      >
        <div class="gift-art">
          <span class="art-sparkle sparkle-one">✦</span>
          <span class="art-sparkle sparkle-two">✧</span>

          ${createGiftArtwork(gift)}
        </div>

        <div class="gift-details">
          <span class="gift-category">${gift.category}</span>

          <h3 class="gift-name">${gift.name}</h3>

          <p class="gift-description">
            ${gift.description}
          </p>

          <button
            class="${buttonClass}"
            data-gift-id="${gift.id}"
            ${buttonDisabled ? "disabled" : ""}
          >
            ${buttonText}
          </button>
        </div>
      </article>
    `;
  }).join("");

  updateProgress();
}

// --------------------------------------------------
// PROGRESS
// --------------------------------------------------

function updateProgress() {
  const total = gifts.length;

  // Count only reservations belonging to this catalogue.
  // This prevents old reservation records from affecting progress.
  const reserved = gifts.filter(gift =>
    reservations.has(gift.id)
  ).length;

  const percentage = total === 0
    ? 0
    : (reserved / total) * 100;

  progressCount.textContent = `${reserved} of ${total} claimed`;
  progressFill.style.width = `${percentage}%`;

  giftCount.textContent = `${total} gifts up for grabs`;
}

// --------------------------------------------------
// RESERVE / UNDO
// --------------------------------------------------

async function handleReservation(giftId) {
  const gift = gifts.find(item => item.id === giftId);

  if (!gift || !currentUser) {
    showToast("Something went wrong. Please try again!");
    return;
  }

  const button = giftGrid.querySelector(
    `[data-gift-id="${giftId}"]`
  );

  if (button) {
    button.disabled = true;
    button.classList.add("button-loading");
  }

  try {
    const reservationRef = doc(db, "reservations", giftId);

    const result = await runTransaction(db, async (transaction) => {
      const reservationDoc = await transaction.get(reservationRef);

      if (reservationDoc.exists()) {
        const existingReservation = reservationDoc.data();

        if (existingReservation.uid === currentUser.uid) {
          transaction.delete(reservationRef);
          return "removed";
        }

        return "already-taken";
      }

      transaction.set(reservationRef, {
        uid: currentUser.uid,
        createdAt: serverTimestamp()
      });

      return "reserved";
    });

    if (result === "reserved") {
      showToast("🎁 It's yours! Your gift is officially claimed.");
    } else if (result === "removed") {
      showToast("Reservation undone. Back on the gift hunt! 😄");
    } else {
      showToast("Too slow! Someone just claimed that one. 😅");
    }
  } catch (error) {
    console.error("Reservation error:", error);
    showToast("Oops! Something went wrong. Please try again.");
  }
}

// --------------------------------------------------
// BUTTON EVENT LISTENER
// --------------------------------------------------

giftGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-gift-id]");

  if (!button || button.disabled) return;

  handleReservation(button.dataset.giftId);
});

// --------------------------------------------------
// FIREBASE INITIALISATION
// --------------------------------------------------

async function initialiseApp() {
  try {
    currentUser = await authReady;

    onSnapshot(
      collection(db, "reservations"),
      (snapshot) => {
        reservations.clear();

        snapshot.forEach((document) => {
          reservations.set(document.id, document.data());
        });

        renderGifts();
      },
      (error) => {
        console.error("Reservation listener error:", error);

        giftGrid.innerHTML = `
          <div class="loading-state">
            <div class="loading-icon">🎄</div>
            <p>Couldn't load the gifts. Please refresh the page.</p>
          </div>
        `;
      }
    );
  } catch (error) {
    console.error("App initialisation error:", error);

    giftGrid.innerHTML = `
      <div class="loading-state">
        <div class="loading-icon">🎁</div>
        <p>Something went wrong. Please refresh the page.</p>
      </div>
    `;
  }
}

initialiseApp();

// --------------------------------------------------
// SUBTLE SNOWFALL
// --------------------------------------------------

const snowfall = document.getElementById("snowfall");

if (snowfall) {
  const snowflakeCount = 28;

  for (let i = 0; i < snowflakeCount; i++) {
    const flake = document.createElement("span");

    flake.className = "snowflake";
    flake.textContent = "❄";

    flake.style.left = `${Math.random() * 100}%`;
    flake.style.animationDuration = `${9 + Math.random() * 13}s`;
    flake.style.animationDelay = `${Math.random() * 12}s`;
    flake.style.fontSize = `${7 + Math.random() * 9}px`;
    flake.style.opacity = `${0.2 + Math.random() * 0.45}`;

    snowfall.appendChild(flake);
  }
}
