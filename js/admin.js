import { auth, db, isConfigured } from "./firebase.js";
import { ADMIN_EMAIL } from "./firebase-config.js";
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  addDoc, collection, onSnapshot, orderBy, query, getDocs
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const setupNotice = document.querySelector("#adminSetupNotice");
const loginPanel = document.querySelector("#loginPanel");
const dashboard = document.querySelector("#dashboard");
const loginError = document.querySelector("#loginError");
const adminGiftList = document.querySelector("#adminGiftList");

if (!isConfigured) setupNotice.hidden = false;

document.querySelector("#loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  loginError.textContent = "";
  try {
    await signInWithEmailAndPassword(auth,
      document.querySelector("#email").value.trim(),
      document.querySelector("#password").value);
  } catch (error) {
    loginError.textContent = error.message;
  }
});

document.querySelector("#logoutButton").addEventListener("click", () => signOut(auth));

if (isConfigured) onAuthStateChanged(auth, async user => {
  if (!user) {
    loginPanel.hidden = false;
    dashboard.hidden = true;
    return;
  }
  if (ADMIN_EMAIL !== "YOUR_ADMIN_EMAIL_HERE" && user.email !== ADMIN_EMAIL) {
    await signOut(auth);
    loginError.textContent = "This account is not the configured organizer account.";
    return;
  }
  loginPanel.hidden = true;
  dashboard.hidden = false;
  loadAdminGifts();
});

document.querySelector("#addGiftForm").addEventListener("submit", async event => {
  event.preventDefault();
  const error = document.querySelector("#addGiftError");
  error.textContent = "";
  try {
    await addDoc(collection(db, "gifts"), {
      name: document.querySelector("#giftName").value.trim(),
      description: document.querySelector("#giftDescription").value.trim(),
      reserved: false,
      createdAt: Date.now()
    });
    event.target.reset();
  } catch (e) {
    error.textContent = e.message;
  }
});

let stopGifts, stopReservations;
function loadAdminGifts() {
  if (stopGifts) stopGifts();
  if (stopReservations) stopReservations();
  const giftsQ = query(collection(db, "gifts"), orderBy("createdAt", "asc"));
  stopGifts = onSnapshot(giftsQ, giftSnap => {
    const gifts = giftSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAdmin(gifts, []);
  });
  const reservationsQ = query(collection(db, "reservations"));
  stopReservations = onSnapshot(reservationsQ, reservationSnap => {
    const reservations = reservationSnap.docs.map(d => d.data());
    getDocs(giftsQ).then(snap => {
      renderAdmin(snap.docs.map(d => ({ id: d.id, ...d.data() })), reservations);
    });
  });
}
function renderAdmin(gifts, reservations) {
  adminGiftList.innerHTML = "";
  gifts.forEach(gift => {
    const reservation = reservations.find(r => r.giftId === gift.id);
    const card = document.createElement("article");
    card.className = "gift-card";
    const title = document.createElement("h3");
    title.textContent = gift.name;
    const desc = document.createElement("p");
    desc.textContent = gift.description || "No description";
    const status = document.createElement("span");
    status.className = `status${gift.reserved ? " taken" : ""}`;
    status.textContent = gift.reserved ? "Reserved" : "Available";
    card.append(title, desc, status);
    if (reservation) {
      const who = document.createElement("p");
      who.innerHTML = "";
      who.textContent = `Reserved by: ${reservation.participantName}`;
      who.className = "reservation-name";
      card.append(who);
    }
    adminGiftList.append(card);
  });
}
