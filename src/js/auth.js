import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase-config.js";

const messageEl = document.querySelector("#auth-message");
const passwordInput = document.querySelector("#password");
const togglePasswordBtn = document.querySelector("#toggle-password");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");

function showMessage(text) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  if (!messageEl) return;
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function getAuthErrorMessage(code) {
  switch (code) {
    case "auth/email-already-in-use":
      return "Пользователь с таким email уже зарегистрирован";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Неверный email или пароль";
    case "auth/weak-password":
      return "Пароль должен содержать минимум 6 символов";
    case "auth/invalid-email":
      return "Введите корректный email";
    default:
      return "Не удалось выполнить операцию. Попробуйте ещё раз";
  }
}

togglePasswordBtn?.addEventListener("click", () => {
  if (!passwordInput) return;
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Скрыть" : "Показать";
  togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
});

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const email = loginForm.email.value.trim();
  const password = loginForm.password.value;

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    const userSnap = await getDoc(doc(db, "users", uid));
    const role = userSnap.exists() ? userSnap.data().role : "user";

    if (role === "admin") {
      window.location.href = "/admin.html";
    } else {
      showMessage("Нет доступа");
      await signOut(auth);
    }
  } catch (error) {
    showMessage(getAuthErrorMessage(error.code));
  }
});

registerForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const email = registerForm.email.value.trim();
  const password = registerForm.password.value;

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;

    await setDoc(doc(db, "users", uid), {
      email,
      role: "user",
    });

    showMessage("Аккаунт создан. Теперь можно войти.");
    setTimeout(() => {
      window.location.href = "/index.html";
    }, 1000);
  } catch (error) {
    showMessage(getAuthErrorMessage(error.code));
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  if (window.location.pathname.endsWith("index.html") || window.location.pathname === "/") {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists() && snap.data().role === "admin") {
      window.location.href = "/admin.html";
    }
  }
});