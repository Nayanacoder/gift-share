
import { db, authReady } from "./firebase.js";

import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// --------------------------------
// GIFT COLLECTION
// Edit this list to change gifts.
// IDs must remain unique and stable.
// --------------------------------

const gifts = [
  {
    id: "gift-01",
    name: "A Cosy Blanket",
    category: "COMFORT",
    description: "Something warm for those chilly winter evenings.",
    emoji: "🧣"
  },
  {
    id: "gift-02",
    name: "Coffee & Cocoa Set",
    category: "LITTLE TREATS",
    description: "A comforting cup of something delicious.",
    emoji: "☕"
  },
  {
    id: "gift-03",
    name: "A Scented Candle",
    category: "COSY CORNER",
    description: "A little glow to make any space feel special.",
    emoji: "🕯️"
  },
  {
    id: "gift-04",
    name: "A Mini Plant",
    category: "SOMETHING GREEN",
    description: "A little piece of nature to brighten a room.",
    emoji: "🪴"
  },
  {
    id: "gift-05",
    name: "A Sweet Treat Box",
    category: "SWEET SURPRISE",
    description: "A box full of little things to enjoy.",
    emoji: "🍫"
  },
  {
    id: "gift-06",
    name: "A Cute Journal",
    category: "CREATIVE DAYS",
    description: "For thoughts, plans and little everyday moments.",
    emoji: "📔"
  },
  {
    id: "gift-07",
    name: "A Winter Mug",
    category: "EVERYDAY JOY",
    description: "A favourite mug for a favourite drink.",
    emoji: "🍵"
  },
  {
    id: "gift-08",
    name: "A Book",
    category: "SLOW MOMENTS",
    description: "A good story to get lost in.",
    emoji: "📚"
  },
  {
    id: "gift-09",
    name: "A Surprise Gift",
    category: "MYSTERY",
    description: "Something unexpected, chosen with love.",
    emoji: "🎁"
  }
];

const grid = document.getElementById("gift-grid");
const progressCount = document.getElementById("progress-count");
const progressFill = document.getElementById("progress-fill");
const giftCount = document.getElementById("gift-count");
const toast = document.getElementById("toast");

let reservations = new Map();
let currentUid = null;
let unsubscribe = null;
let toastTimeout;

// --------------------------------
// TOAST MESSAGE
// --------------------------------

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

// --------------------------------
// RENDER GIFT CARDS
// --------------------------------

function renderGifts() {
  grid.innerHTML = "";

  gifts.forEach((gift, index) => {
    const ownerUid = reservations.get(gift.id);
    const isReserved = Boolean(ownerUid);
    const isMine = ownerUid === currentUid;

    const card = document.createElement("article");
    card.className = "gift-card";
    card.style.animationDelay = `${Math.min(index * 65, 500)}ms`;

    const art = document.createElement("div");
    art.className = "gift-art";

    const emoji = document.createElement("span");
    emoji.className = "gift-emoji";
    emoji.textContent = gift.emoji;
    art.appendChild(emoji);

    const details = document.createElement("div");
    details.className = "gift-details";

    const category = document.createElement("div");
    category.className = "gift-category";
    category.textContent = gift.category;

    const name = document.createElement("h3");
    name.className = "gift-name";
    name.textContent = gift.name;

    const description = document.createElement("p");
    description.className = "gift-description";
    description.textContent = gift.description;

    const button = document.createElement("button");
    button.className = "reserve-button";

    if (isMine) {
      button.textContent = "↩ Undo reservation";
      button.classList.add("mine");
      button.dataset.action = "cancel";
    } else if (isReserved) {
      button.textContent = "✦ Already reserved";
      button.classList.add("reserved");
      button.disabled = true;
    } else {
      button.textContent = "🎁 Reserve this gift";
      button.dataset.action = "reserve";
    }

    button.dataset.giftId = gift.id;

    details.append(category, name, description, button);
    card.append(art, details);
    grid.appendChild(card);
  });

  updateProgress();
}

// --------------------------------
// PROGRESS
// --------------------------------

function updateProgress() {
  const total = gifts.length;
  const reserved = reservations.size;
  const percentage = total ? (reserved / total) * 100 : 0;

  progressCount.textContent = `${reserved} of ${total} reserved`;
  progressFill.style.width = `${percentage}%`;
  giftCount.textContent = `${total} little gifts to choose from`;
}

// --------------------------------
// RESERVE / CANCEL
// --------------------------------

async function changeReservation(giftId, action, button) {
  const reservationRef = doc(db, "reservations", giftId);

  button.disabled = true;
  button.textContent = action === "reserve" ? "Reserving..." : "Undoing...";

  try {
    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(reservationRef);

      if (action === "reserve") {
        if (snapshot.exists()) {
          throw new Error("This gift has already been reserved.");
        }

        transaction.set(reservationRef, {
          uid: currentUid,
          createdAt: serverTimestamp()
        });
      } else {
        if (!snapshot.exists()) {
          throw new Error("This reservation no longer exists.");
        }

        if (snapshot.data().uid !== currentUid) {
          throw new Error("Only the original browser session can undo this reservation.");
        }

        transaction.delete(reservationRef);
      }
    });

    showToast(
      action === "reserve"
        ? "🎁 Your gift is reserved. Thank you!"
        : "Your reservation has been cancelled."
    );
  } catch (error) {
    console.error("Reservation error:", error);
    showToast(error.message || "Something went wrong. Please try again.");
  } finally {
    button.disabled = false;
    renderGifts();
  }
}

// --------------------------------
// BUTTON EVENTS
// --------------------------------

grid.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button || button.disabled) return;

  const giftId = button.dataset.giftId;
  const action = button.dataset.action;

  if (!gifts.some((gift) => gift.id === giftId)) return;

  if (action === "reserve" && reservations.has(giftId)) {
    showToast("Someone has just reserved this gift!");
    return;
  }

  if (action === "cancel" && reservations.get(giftId) !== currentUid) {
    showToast("This reservation belongs to another session.");
    return;
  }

  await changeReservation(giftId, action, button);
});

// --------------------------------
// FIRESTORE LIVE UPDATES
// --------------------------------

async function startApp() {
  try {
    const user = await authReady;
    currentUid = user.uid;

    renderGifts();

    unsubscribe = onSnapshot(
      collection(db, "reservations"),
      (snapshot) => {
        reservations = new Map();

        snapshot.forEach((item) => {
          reservations.set(item.id, item.data().uid);
        });

        renderGifts();
      },
      (error) => {
        console.error("Firestore listener error:", error);
        grid.innerHTML = `
          <div class="error-state">
            We couldn't load the gifts. Please refresh and try again.
          </div>
        `;
      }
    );
  } catch (error) {
    console.error("Firebase initialization error:", error);

    grid.innerHTML = `
      <div class="error-state">
        Unable to connect to Christmas magic right now.
        Please check your Firebase configuration and try again.
      </div>
    `;
  }
}

// --------------------------------
// PLAYFUL SNOWFALL
// --------------------------------

function startSnowfall() {
  const container = document.getElementById("snowfall");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  setInterval(() => {
    if (document.hidden) return;

    const snowflake = document.createElement("span");
    snowflake.className = "snowflake";
    snowflake.textContent = Math.random() > 0.5 ? "❄" : "✧";

    snowflake.style.left = `${Math.random() * 100}vw`;
    snowflake.style.fontSize = `${8 + Math.random() * 12}px`;
    snowflake.style.opacity = `${0.35 + Math.random() * 0.55}`;
    snowflake.style.animationDuration = `${5 + Math.random() * 6}s`;

    container.appendChild(snowflake);

    setTimeout(() => snowflake.remove(), 12000);
  }, 450);
}

startApp();
startSnowfall();

window.addEventListener("beforeunload", () => {
  if (unsubscribe) unsubscribe();
});
