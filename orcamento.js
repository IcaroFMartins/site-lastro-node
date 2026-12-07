// Pedir orçamento — Lastro Node
// SDK do Firebase via CDN (versão modular). O firebaseConfig vem de firebase-config.js.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
const statusEl = $("status");

function mostrarStatus(msg) { statusEl.innerHTML = msg; }

$("form-orcamento").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  $("confirmacao").style.display = "none";

  const nome = $("nome").value.trim();
  const whatsapp = $("whatsapp").value.trim();
  const email = $("email").value.trim();
  const servico = $("servico").value;
  const mensagem = $("mensagem").value.trim();

  if (!nome || !whatsapp || !email || !mensagem) {
    mostrarStatus("Preenche todos os campos para enviar o pedido.");
    return;
  }
  if (!email.includes("@")) {
    mostrarStatus("Confere o e-mail: ele precisa ter um @.");
    return;
  }

  try {
    await addDoc(collection(db, "orcamentos"), {
      nome,
      whatsapp,
      email,
      servico,
      mensagem,
      status: "novo",
      criadoEm: serverTimestamp()
    });
    $("form-orcamento").reset();
    $("confirmacao").style.display = "block";
    mostrarStatus("Pedido enviado com sucesso.");
    // Evento de conversão do Meta Pixel: orçamento enviado.
    if (typeof fbq === "function") fbq("track", "Lead", { content_name: servico });
  } catch (e) {
    mostrarStatus("Erro ao enviar: " + e.message);
  }
});
