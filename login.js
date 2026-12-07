// Sugestão de login do cabeçalho — Lastro Node
// Google funciona via Firebase Auth. Meta ainda não está configurado
// (precisa do aplicativo no Meta for Developers) e aparece como "em breve".
// Quem escolhe continuar sem login tem a preferência guardada no navegador
// e registrada de forma anônima no Firestore (coleção preferencias-acesso),
// sem nenhum dado pessoal.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore, collection, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const modal = document.getElementById("modal-login");
const btnEntrar = document.getElementById("btn-entrar");
const erroEl = document.getElementById("erro-login");
const CHAVE_ESCOLHA = "ln-preferencia-login";

function abrirModal() { modal.hidden = false; }
function fecharModal() { modal.hidden = true; }
function mostrarErro(msg) {
  erroEl.textContent = msg;
  erroEl.hidden = false;
}

function escolhaSalva() {
  try { return localStorage.getItem(CHAVE_ESCOLHA); } catch (e) { return null; }
}

// Botão Entrar: abre a sugestão; se já está logado, vai para a área do cliente.
btnEntrar.addEventListener("click", () => {
  if (auth.currentUser) {
    window.location.href = "area-cliente.html";
  } else {
    abrirModal();
  }
});

document.getElementById("fechar-login").addEventListener("click", fecharModal);
modal.addEventListener("click", (e) => { if (e.target === modal) fecharModal(); });

// Entrar com Google (funciona).
document.getElementById("login-google").addEventListener("click", async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
    try { localStorage.setItem(CHAVE_ESCOLHA, "google"); } catch (e) {}
    fecharModal();
  } catch (e) {
    mostrarErro("Não foi possível entrar com o Google: " + e.message);
  }
});

// Entrar com Meta: ainda não configurado — explica o motivo, sem fingir que funciona.
document.getElementById("login-meta").addEventListener("click", () => {
  document.getElementById("nota-meta").hidden = false;
});

// Continuar sem login: guarda a preferência e registra a escolha (anônima).
document.getElementById("login-sem-login").addEventListener("click", async () => {
  try { localStorage.setItem(CHAVE_ESCOLHA, "sem-login"); } catch (e) {}
  try {
    await addDoc(collection(db, "preferencias-acesso"), {
      escolha: "sem-login",
      pagina: window.location.pathname,
      criadoEm: serverTimestamp()
    });
  } catch (e) { /* sem login, o registro é opcional e não trava a navegação */ }
  fecharModal();
});

// Estado do botão: "Entrar" ou "Olá, Nome" quando logado.
onAuthStateChanged(auth, (user) => {
  if (user) {
    const nome = (user.displayName || user.email || "você").split(" ")[0];
    btnEntrar.textContent = "Olá, " + nome;
  } else {
    btnEntrar.textContent = "Entrar";
  }
});

// Sugestão automática: mostra o painel uma única vez, após 6 segundos,
// só para quem ainda não escolheu nada e não está logado.
setTimeout(() => {
  if (!auth.currentUser && !escolhaSalva()) abrirModal();
}, 6000);
