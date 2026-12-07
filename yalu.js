// Yalu Brasil — Cadastro e agendamentos (módulo de estudo)
// SDK do Firebase via CDN (versão modular). O firebaseConfig vem de firebase-config.js.
// Hayane Miranda é massoterapeuta — não apresentar como fisioterapeuta formada.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore, collection, addDoc, doc, updateDoc, query,
  orderBy, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
const statusEl = $("status");

function mostrarStatus(msg) { statusEl.innerHTML = msg; }

// --- Auth: qualquer usuário logado pode usar este módulo interno de estudo ---
onAuthStateChanged(auth, (user) => {
  if (user) {
    mostrarStatus(`Logado como <b>${user.email}</b>`);
    $("area-login").style.display = "none";
    $("area-logado").style.display = "block";
    $("area-yalu").style.display = "block";
    carregarYalu();
  } else {
    mostrarStatus("Ninguém logado. Entra para usar o módulo da Yalu.");
    $("area-login").style.display = "block";
    $("area-logado").style.display = "none";
    $("area-yalu").style.display = "none";
  }
});

$("btn-entrar").onclick = async () => {
  try {
    await signInWithEmailAndPassword(auth, $("email").value, $("senha").value);
  } catch (e) { mostrarStatus("Erro ao entrar: " + e.message); }
};

$("btn-google").onclick = async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) { mostrarStatus("Erro no login com Google: " + e.message); }
};

$("btn-sair").onclick = () => signOut(auth);

let ouvintesAtivos = false;

function carregarYalu() {
  if (ouvintesAtivos) return;
  ouvintesAtivos = true;

  // --- Cadastro de clientes (tempo real) ---
  const qClientes = query(collection(db, "yalu-clientes"), orderBy("criadoEm", "desc"));
  onSnapshot(qClientes, (snap) => {
    const lista = $("lista-clientes");
    lista.innerHTML = "";
    const select = $("ag-cliente");
    select.innerHTML = "";
    snap.forEach((d) => {
      const c = d.data();
      const li = document.createElement("li");
      li.textContent = c.nome || "(sem nome)";
      const small = document.createElement("small");
      small.textContent = `${c.servico || "—"} · ${c.telefone || "—"}`;
      li.appendChild(small);
      lista.appendChild(li);

      const opt = document.createElement("option");
      opt.value = d.id;
      opt.textContent = c.nome || "(sem nome)";
      select.appendChild(opt);
    });
    if (snap.empty) {
      lista.innerHTML = "<li>Nenhum cliente cadastrado ainda.</li>";
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Cadastra um cliente primeiro";
      select.appendChild(opt);
    }
  });

  // --- Agendamentos (tempo real) ---
  const qAg = query(collection(db, "yalu-agendamentos"), orderBy("data", "desc"));
  onSnapshot(qAg, (snap) => {
    const lista = $("lista-agendamentos");
    const historico = $("lista-historico");
    lista.innerHTML = "";
    historico.innerHTML = "";
    let temAtivo = false;
    let temHistorico = false;
    snap.forEach((d) => {
      const a = d.data();
      const li = document.createElement("li");
      li.textContent = `${a.clienteNome || "(sem nome)"} — ${a.servico || "—"} com ${a.profissional || "—"}`;
      const small = document.createElement("small");
      small.textContent = `${a.data || "—"} às ${a.hora || "—"} · Status: ${a.status || "agendado"}`;
      li.appendChild(small);

      if (a.status === "concluído" || a.status === "cancelado") {
        historico.appendChild(li);
        temHistorico = true;
      } else {
        const acoes = document.createElement("div");
        acoes.className = "acoes";
        const btnConcluir = document.createElement("button");
        btnConcluir.textContent = "Concluir";
        btnConcluir.onclick = () => mudarStatusAgendamento(d.id, "concluído");
        const btnCancelar = document.createElement("button");
        btnCancelar.className = "sec";
        btnCancelar.textContent = "Cancelar";
        btnCancelar.onclick = () => mudarStatusAgendamento(d.id, "cancelado");
        acoes.appendChild(btnConcluir);
        acoes.appendChild(btnCancelar);
        li.appendChild(acoes);
        lista.appendChild(li);
        temAtivo = true;
      }
    });
    if (!temAtivo) lista.innerHTML = "<li>Nenhum agendamento ativo.</li>";
    if (!temHistorico) historico.innerHTML = "<li>Nenhum agendamento concluído ou cancelado ainda.</li>";
  });
}

async function mudarStatusAgendamento(id, status) {
  try {
    await updateDoc(doc(db, "yalu-agendamentos", id), { status });
  } catch (e) { mostrarStatus("Erro ao atualizar agendamento: " + e.message); }
}

// --- Cadastrar cliente ---
$("btn-cadastrar-cliente").onclick = async () => {
  const nome = $("cliente-nome").value.trim();
  const telefone = $("cliente-telefone").value.trim();
  const servico = $("cliente-servico").value;
  if (!nome) { mostrarStatus("Informa o nome do cliente."); return; }
  try {
    await addDoc(collection(db, "yalu-clientes"), {
      nome, telefone, servico, criadoEm: serverTimestamp()
    });
    $("cliente-nome").value = "";
    $("cliente-telefone").value = "";
    mostrarStatus("Cliente cadastrado.");
  } catch (e) { mostrarStatus("Erro ao cadastrar cliente: " + e.message); }
};

// --- Criar agendamento ---
$("btn-agendar").onclick = async () => {
  const clienteId = $("ag-cliente").value;
  const clienteNome = $("ag-cliente").selectedOptions[0]?.textContent || "";
  const profissional = $("ag-profissional").value;
  const servico = $("ag-servico").value;
  const data = $("ag-data").value;
  const hora = $("ag-hora").value;
  if (!clienteId) { mostrarStatus("Cadastra um cliente antes de agendar."); return; }
  if (!data || !hora) { mostrarStatus("Informa a data e a hora do agendamento."); return; }
  try {
    await addDoc(collection(db, "yalu-agendamentos"), {
      clienteId, clienteNome, profissional, servico, data, hora,
      status: "agendado", criadoEm: serverTimestamp()
    });
    $("ag-data").value = "";
    $("ag-hora").value = "";
    mostrarStatus("Agendamento criado.");
  } catch (e) { mostrarStatus("Erro ao criar agendamento: " + e.message); }
};
