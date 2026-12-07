// Estudo Auth + Firestore — Lastro Node
// SDK do Firebase via CDN (versão modular). O firebaseConfig vem de firebase-config.js.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore, collection, addDoc, query, orderBy,
  onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
const statusEl = $("status");

function mostrarStatus(msg) { statusEl.innerHTML = msg; }

// --- Auth: mostra quem está logado ---
onAuthStateChanged(auth, (user) => {
  if (user) {
    mostrarStatus(`Logado como <b>${user.email}</b>`);
    $("area-login").style.display = "none";
    $("area-logado").style.display = "block";
  } else {
    mostrarStatus("Ninguém logado.");
    $("area-login").style.display = "block";
    $("area-logado").style.display = "none";
  }
});

$("btn-entrar").onclick = async () => {
  try {
    await signInWithEmailAndPassword(auth, $("email").value, $("senha").value);
  } catch (e) { mostrarStatus("Erro ao entrar: " + e.message); }
};

$("btn-cadastrar").onclick = async () => {
  try {
    await createUserWithEmailAndPassword(auth, $("email").value, $("senha").value);
    mostrarStatus("Conta criada. Agora tu está logado.");
  } catch (e) { mostrarStatus("Erro ao criar conta: " + e.message); }
};

$("btn-google").onclick = async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) { mostrarStatus("Erro no login com Google: " + e.message); }
};

$("btn-sair").onclick = () => signOut(auth);

// --- Firestore: mural em tempo real ---
const muralRef = collection(db, "mural-testes");
const q = query(muralRef, orderBy("criadoEm", "desc"));

onSnapshot(q, (snap) => {
  const lista = $("mural");
  lista.innerHTML = "";
  snap.forEach((doc) => {
    const d = doc.data();
    const li = document.createElement("li");
    li.textContent = d.texto || "(sem texto)";
    const small = document.createElement("small");
    small.textContent = (d.autor || "anônimo") + " · " + doc.id.slice(0, 8);
    li.appendChild(small);
    lista.appendChild(li);
  });
  if (snap.empty) lista.innerHTML = "<li>Nenhuma mensagem ainda. Seja o primeiro.</li>";
});

$("btn-enviar").onclick = async () => {
  const texto = $("mensagem").value.trim();
  if (!texto) return;
  const user = auth.currentUser;
  if (!user) { mostrarStatus("Entra primeiro para enviar uma mensagem."); return; }
  try {
    await addDoc(muralRef, { texto, autor: user.email, criadoEm: serverTimestamp() });
    $("mensagem").value = "";
  } catch (e) { mostrarStatus("Erro ao enviar: " + e.message); }
};
