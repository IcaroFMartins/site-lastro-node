// Administração — Lastro Node
// SDK do Firebase via CDN (versão modular). O firebaseConfig vem de firebase-config.js.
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

// Lista de administradores — edite aqui para incluir ou remover e-mails.
const ADMINS = ["lastronode@gmail.com", "martins.icarof@gmail.com"];

const $ = (id) => document.getElementById(id);
const statusEl = $("status");

function mostrarStatus(msg) { statusEl.innerHTML = msg; }
function ehAdmin(user) { return user && ADMINS.includes(user.email); }

// --- Auth: só administradores entram no painel ---
onAuthStateChanged(auth, (user) => {
  if (user && ehAdmin(user)) {
    mostrarStatus(`Logado como administrador: <b>${user.email}</b>`);
    $("area-login").style.display = "none";
    $("area-logado").style.display = "block";
    $("area-negado").style.display = "none";
    $("area-admin").style.display = "block";
    carregarPainel();
  } else if (user) {
    mostrarStatus(`Logado como <b>${user.email}</b>`);
    $("area-login").style.display = "none";
    $("area-logado").style.display = "none";
    $("area-negado").style.display = "block";
    $("area-admin").style.display = "none";
  } else {
    mostrarStatus("Ninguém logado.");
    $("area-login").style.display = "block";
    $("area-logado").style.display = "none";
    $("area-negado").style.display = "none";
    $("area-admin").style.display = "none";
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
$("btn-sair-negado").onclick = () => signOut(auth);

// --- Orçamentos recebidos (tempo real) ---
const PROXIMO_STATUS = { "novo": "em contato", "em contato": "fechado", "fechado": "fechado" };

function carregarPainel() {
  const qOrc = query(collection(db, "orcamentos"), orderBy("criadoEm", "desc"));
  onSnapshot(qOrc, (snap) => {
    const lista = $("lista-orcamentos");
    lista.innerHTML = "";
    snap.forEach((d) => {
      const o = d.data();
      const li = document.createElement("li");
      const titulo = document.createElement("b");
      titulo.textContent = `${o.nome || "(sem nome)"} — ${o.servico || "(sem serviço)"}`;
      li.appendChild(titulo);
      const detalhes = document.createElement("small");
      detalhes.textContent =
        `WhatsApp: ${o.whatsapp || "—"} · E-mail: ${o.email || "—"} · Status: ${o.status || "novo"}`;
      li.appendChild(detalhes);
      if (o.mensagem) {
        const msg = document.createElement("small");
        msg.textContent = o.mensagem;
        li.appendChild(msg);
      }
      const acoes = document.createElement("div");
      acoes.className = "acoes";
      const proximo = PROXIMO_STATUS[o.status || "novo"];
      if (proximo !== (o.status || "novo")) {
        const btn = document.createElement("button");
        btn.className = "sec";
        btn.textContent = `Marcar como “${proximo}”`;
        btn.onclick = async () => {
          try {
            await updateDoc(doc(db, "orcamentos", d.id), { status: proximo });
          } catch (e) { mostrarStatus("Erro ao atualizar status: " + e.message); }
        };
        acoes.appendChild(btn);
      }
      li.appendChild(acoes);
      lista.appendChild(li);
    });
    if (snap.empty) lista.innerHTML = "<li>Nenhum orçamento recebido ainda.</li>";
  });

  // --- Mural de testes (tempo real, como em estudo.js) ---
  const qMural = query(collection(db, "mural-testes"), orderBy("criadoEm", "desc"));
  onSnapshot(qMural, (snap) => {
    const lista = $("mural");
    lista.innerHTML = "";
    snap.forEach((d) => {
      const m = d.data();
      const li = document.createElement("li");
      li.textContent = m.texto || "(sem texto)";
      const small = document.createElement("small");
      small.textContent = (m.autor || "anônimo") + " · " + d.id.slice(0, 8);
      li.appendChild(small);
      lista.appendChild(li);
    });
    if (snap.empty) lista.innerHTML = "<li>Nenhuma mensagem ainda.</li>";
  });

  // --- Projetos (tempo real) ---
  // Guarda as inscrições do checklist para cancelar antes de redesenhar a lista.
  let unsubItens = [];
  const PROXIMO_ITEM = { "pendente": "em produção", "em produção": "entregue", "entregue": "entregue" };

  const qProj = query(collection(db, "projetos"), orderBy("criadoEm", "desc"));
  onSnapshot(qProj, (snap) => {
    unsubItens.forEach((u) => u());
    unsubItens = [];
    const lista = $("lista-projetos");
    lista.innerHTML = "";
    snap.forEach((d) => {
      const p = d.data();
      const li = document.createElement("li");
      const titulo = document.createElement("b");
      titulo.textContent = `${p.titulo || p.nome || "(sem nome)"} — ${p.status || "—"} · ${p.progresso ?? 0}%`;
      li.appendChild(titulo);
      const small = document.createElement("small");
      small.textContent = `Cliente: ${p.clienteEmail || "—"} · ${p.descricao || ""}`;
      li.appendChild(small);
      if (p.pagamento) {
        const pag = document.createElement("small");
        pag.textContent = `Pagamento: ${p.pagamento.forma || "—"} · chave ${p.pagamento.chave || "—"} · ${p.pagamento.status || "—"}`;
        li.appendChild(pag);
      }

      const acoes = document.createElement("div");
      acoes.className = "acoes";
      // Marcar o projeto como aceito (com dados do pagamento via Pix).
      if (p.status !== "aceito") {
        const btnAceitar = document.createElement("button");
        btnAceitar.textContent = "Marcar como aceito";
        btnAceitar.onclick = async () => {
          try {
            await updateDoc(doc(db, "projetos", d.id), {
              status: "aceito",
              dataAceite: serverTimestamp(),
              pagamento: { forma: "pix", chave: "lastronode@gmail.com", status: "aguardando", dataPagamento: null }
            });
          } catch (e) { mostrarStatus("Erro ao aceitar projeto: " + e.message); }
        };
        acoes.appendChild(btnAceitar);
      }
      // Marcar o pagamento como pago.
      if (p.status === "aceito" && p.pagamento && p.pagamento.status === "aguardando") {
        const btnPago = document.createElement("button");
        btnPago.textContent = "Marcar pagamento como pago";
        btnPago.onclick = async () => {
          try {
            await updateDoc(doc(db, "projetos", d.id), {
              "pagamento.status": "pago",
              "pagamento.dataPagamento": serverTimestamp()
            });
          } catch (e) { mostrarStatus("Erro ao marcar pagamento: " + e.message); }
        };
        acoes.appendChild(btnPago);
      }
      li.appendChild(acoes);

      // Checklist do projeto (subcoleção projetos/{id}/itens, em tempo real).
      const tituloCheck = document.createElement("small");
      tituloCheck.textContent = "Checklist:";
      li.appendChild(tituloCheck);
      const ulItens = document.createElement("ul");
      ulItens.style.marginTop = "8px";
      li.appendChild(ulItens);
      const qItens = query(collection(db, "projetos", d.id, "itens"), orderBy("criadoEm", "asc"));
      unsubItens.push(onSnapshot(qItens, (snapItens) => {
        ulItens.innerHTML = "";
        snapItens.forEach((itemDoc) => {
          const item = itemDoc.data();
          const itemLi = document.createElement("li");
          itemLi.textContent = `${item.titulo || "(sem título)"} — ${item.status || "pendente"}`;
          const proximo = PROXIMO_ITEM[item.status || "pendente"];
          if (proximo !== (item.status || "pendente")) {
            const itemAcoes = document.createElement("div");
            itemAcoes.className = "acoes";
            const btnAvancar = document.createElement("button");
            btnAvancar.className = "sec";
            btnAvancar.textContent = `Avançar para “${proximo}”`;
            btnAvancar.onclick = async () => {
              try {
                await updateDoc(doc(db, "projetos", d.id, "itens", itemDoc.id), { status: proximo });
              } catch (e) { mostrarStatus("Erro ao atualizar item: " + e.message); }
            };
            itemAcoes.appendChild(btnAvancar);
            itemLi.appendChild(itemAcoes);
          }
          ulItens.appendChild(itemLi);
        });
        if (snapItens.empty) ulItens.innerHTML = "<li>Nenhum item no checklist ainda.</li>";
      }));

      // Adicionar novo item ao checklist.
      const inputItem = document.createElement("input");
      inputItem.type = "text";
      inputItem.placeholder = "Novo item do checklist…";
      inputItem.maxLength = 120;
      inputItem.style.marginTop = "8px";
      const btnItem = document.createElement("button");
      btnItem.className = "sec";
      btnItem.textContent = "Adicionar item";
      btnItem.onclick = async () => {
        const tituloItem = inputItem.value.trim();
        if (!tituloItem) return;
        try {
          await addDoc(collection(db, "projetos", d.id, "itens"), {
            titulo: tituloItem, status: "pendente", criadoEm: serverTimestamp()
          });
          inputItem.value = "";
        } catch (e) { mostrarStatus("Erro ao adicionar item: " + e.message); }
      };
      li.appendChild(inputItem);
      li.appendChild(btnItem);

      lista.appendChild(li);
    });
    if (snap.empty) lista.innerHTML = "<li>Nenhum projeto ainda.</li>";
  });

  // --- Entregas (tempo real) ---
  const qEnt = query(collection(db, "entregas"), orderBy("criadoEm", "desc"));
  onSnapshot(qEnt, (snap) => {
    const lista = $("lista-entregas");
    lista.innerHTML = "";
    snap.forEach((d) => {
      const e = d.data();
      const li = document.createElement("li");
      li.textContent = `${e.titulo || "(sem título)"} — ${e.status || "—"}`;
      const small = document.createElement("small");
      small.textContent = "Projeto: " + (e.projetoId || "—");
      li.appendChild(small);
      lista.appendChild(li);
    });
    if (snap.empty) lista.innerHTML = "<li>Nenhuma entrega ainda.</li>";
  });
}

// --- Projeto de exemplo: Yalu Brasil (cliente de exemplo) ---
$("btn-exemplo").onclick = async () => {
  const btn = $("btn-exemplo");
  btn.disabled = true;
  try {
    const projetoRef = await addDoc(collection(db, "projetos"), {
      nome: "Yalu Brasil — Site Natal",
      clienteEmail: "lastronode@gmail.com",
      status: "aceito",
      dataAceite: serverTimestamp(),
      pagamento: { forma: "pix", chave: "lastronode@gmail.com", status: "aguardando", dataPagamento: null },
      progresso: 40,
      descricao: "Site da campanha de Natal da Yalu Brasil.",
      criadoEm: serverTimestamp()
    });
    // Itens de exemplo do checklist do projeto.
    const itensExemplo = [
      { titulo: "Diagnóstico e planejamento", status: "entregue" },
      { titulo: "Peças do feed", status: "em produção" },
      { titulo: "Gestão da campanha", status: "pendente" }
    ];
    for (const item of itensExemplo) {
      await addDoc(collection(db, "projetos", projetoRef.id, "itens"), {
        ...item, criadoEm: serverTimestamp()
      });
    }
    await addDoc(collection(db, "entregas"), {
      projetoId: projetoRef.id,
      titulo: "Landing page da campanha",
      status: "entregue",
      criadoEm: serverTimestamp()
    });
    await addDoc(collection(db, "entregas"), {
      projetoId: projetoRef.id,
      titulo: "Pacotes e preços de Natal",
      status: "em produção",
      criadoEm: serverTimestamp()
    });
    await addDoc(collection(db, "relatorios"), {
      projetoId: projetoRef.id,
      titulo: "Primeiro relatório — alcance da campanha",
      resumo: "Relatório de exemplo criado para demonstração da área do cliente.",
      criadoEm: serverTimestamp()
    });
    $("status-exemplo").textContent =
      "Projeto de exemplo criado com sucesso: projeto aceito, 3 itens no checklist, 2 entregas e 1 relatório.";
  } catch (e) {
    $("status-exemplo").textContent = "Erro ao criar o projeto de exemplo: " + e.message;
    btn.disabled = false;
  }
};
