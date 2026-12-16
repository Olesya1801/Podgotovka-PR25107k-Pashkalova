import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "./firebase-config.js";

const tbody = document.querySelector("#books-tbody");
const form = document.querySelector("#book-form");
const messageEl = document.querySelector("#admin-message");
const logoutBtn = document.querySelector("#logout-btn");

function showMessage(text) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

async function loadBooks() {
  tbody.innerHTML = "";
  const snap = await getDocs(collection(db, "books"));
  snap.forEach((docSnap) => {
    const data = docSnap.data();
    const tr = document.createElement("tr");
    tr.className = "border-t border-border";
    tr.innerHTML = `
      <td class="p-2">${data.title}</td>
      <td class="p-2">${data.author}</td>
      <td class="p-2">${data.year}</td>
      <td class="p-2">${data.genre}</td>
      <td class="p-2">
        <button data-id="${docSnap.id}" class="edit-btn text-primary mr-2 cursor-pointer">√</button>
        <button data-id="${docSnap.id}" class="delete-btn text-danger cursor-pointer">Удалить</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteDoc(doc(db, "books", btn.dataset.id));
      await loadBooks();
    });
  });

  tbody.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const newTitle = prompt("Новое название:");
      if (newTitle) {
        await updateDoc(doc(db, "books", id), { title: newTitle });
        await loadBooks();
      }
    });
  });
}

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  await addDoc(collection(db, "books"), {
    title: fd.get("title"),
    author: fd.get("author"),
    year: Number(fd.get("year")),
    genre: fd.get("genre"),
  });
  form.reset();
  await loadBooks();
});

logoutBtn?.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "/index.html";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "/index.html";
    return;
  }
  const snap = await getDoc(doc(db, "users", user.uid));
  const role = snap.exists() ? snap.data().role : "user";
  if (role !== "admin") {
    showMessage("Нет доступа");
    await signOut(auth);
    window.location.href = "/index.html";
    return;
  }
  await loadBooks();
});