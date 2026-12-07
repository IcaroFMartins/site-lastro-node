// Área do cliente — Lastro Node
// SDK do Firebase via CDN (versão modular). O firebaseConfig vem de firebase-config.js.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore, collection, query, where, onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
const statusEl = $("status");

function mostrarStatus(msg) { statusEl.innerHTML = msg; }

// Mapa projetoId -> titulo, para mostrar o nome do projeto nas entregas e nos relatórios.
let titulosProjetos = {};
// Ids dos projetos do usuário logado; entregas e relatórios são filtrados por eles no JS.
let meusProjetoIds = new Set();
// Docs mais recentes de cada coleção, para re-renderizar quando outra parte mudar.
let ultimosProjetos = null;
let ultimasEntregas = null;
let ultimosRelatorios = null;
// Itens do checklist por projetoId (subcoleção projetos/{id}/itens).
let itensPorProjeto = {};
// Assinatura onSnapshot de itens por projetoId.
let pararItens = {};

// Assinaturas ativas, para cancelar quando sair ou trocar de conta.
let pararProjetos = null;
// Entregas e relatórios: um listener por projeto, com where("projetoId","==",pid),
// porque as regras do Firestore só liberam a leitura dos projetos do usuário
// logado — ouvir a coleção inteira seria negado pelas regras.
let pararEntregasPorProjeto = {};
let pararRelatoriosPorProjeto = {};
let entregasPorProjeto = {};
let relatoriosPorProjeto = {};

function pararAssinaturas() {
  if (pararProjetos) { pararProjetos(); pararProjetos = null; }
  Object.values(pararEntregasPorProjeto).forEach((parar) => parar());
  pararEntregasPorProjeto = {};
  entregasPorProjeto = {};
  Object.values(pararRelatoriosPorProjeto).forEach((parar) => parar());
  pararRelatoriosPorProjeto = {};
  relatoriosPorProjeto = {};
  Object.values(pararItens).forEach((parar) => parar());
  pararItens = {};
  itensPorProjeto = {};
}

// Sincroniza os listeners de entregas e relatórios por projeto: cada projeto
// do usuário ganha um listener com where("projetoId","==",pid).
function sincronizarEntregasRelatorios(ids) {
  ids.forEach((pid) => {
    if (!pararEntregasPorProjeto[pid]) {
      const q = query(collection(db, "entregas"), where("projetoId", "==", pid));
      pararEntregasPorProjeto[pid] = onSnapshot(q, (snap) => {
        entregasPorProjeto[pid] = snap.docs;
        ultimasEntregas = Object.values(entregasPorProjeto).flat();
        renderEntregas(ultimasEntregas);
      });
    }
    if (!pararRelatoriosPorProjeto[pid]) {
      const q = query(collection(db, "relatorios"), where("projetoId", "==", pid));
      pararRelatoriosPorProjeto[pid] = onSnapshot(q, (snap) => {
        relatoriosPorProjeto[pid] = snap.docs;
        ultimosRelatorios = Object.values(relatoriosPorProjeto).flat();
        renderRelatorios(ultimosRelatorios);
      });
    }
  });
  // Cancela listeners de projetos que sumiram.
  Object.keys(pararEntregasPorProjeto).forEach((pid) => {
    if (!ids.has(pid)) {
      pararEntregasPorProjeto[pid]();
      delete pararEntregasPorProjeto[pid];
      delete entregasPorProjeto[pid];
    }
  });
  Object.keys(pararRelatoriosPorProjeto).forEach((pid) => {
    if (!ids.has(pid)) {
      pararRelatoriosPorProjeto[pid]();
      delete pararRelatoriosPorProjeto[pid];
      delete relatoriosPorProjeto[pid];
    }
  });
}

function formatarData(valor) {
  if (!valor) return "";
  if (typeof valor === "object" && typeof valor.toDate === "function") {
    return valor.toDate().toLocaleDateString("pt-BR");
  }
  return String(valor);
}

function criarItemVazio(texto) {
  const li = document.createElement("li");
  li.className = "vazio";
  li.textContent = texto;
  return li;
}

// --- Pix: copia a chave, com fallback para navegador sem navigator.clipboard ---
async function copiarTexto(texto) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }
  const area = document.createElement("textarea");
  area.value = texto;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
}

// --- Bloco de pagamento via Pix (só para projeto aceito) ---
function criarBlocoPagamento(d) {
  const pag = d.pagamento || {};
  const chave = pag.chave || "lastronode@gmail.com";
  const statusPag = (pag.status || "aguardando").toLowerCase();
  const pago = statusPag === "pago";

  const bloco = document.createElement("div");
  bloco.className = "pagamento";

  const titulo = document.createElement("p");
  titulo.innerHTML = "<b>Pagamento via Pix</b>";
  bloco.appendChild(titulo);

  const chaveEl = document.createElement("p");
  chaveEl.innerHTML = "Chave Pix: ";
  const chaveSpan = document.createElement("span");
  chaveSpan.className = "chave";
  chaveSpan.textContent = chave;
  chaveEl.appendChild(chaveSpan);
  bloco.appendChild(chaveEl);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Copiar chave Pix";
  btn.onclick = async () => {
    try {
      await copiarTexto(chave);
      btn.textContent = "Chave copiada!";
      setTimeout(() => { btn.textContent = "Copiar chave Pix"; }, 2500);
    } catch (e) {
      btn.textContent = "Não consegui copiar — copia a chave acima";
    }
  };
  bloco.appendChild(btn);

  const statusElPag = document.createElement("p");
  statusElPag.textContent = "Status do pagamento: " + (pago ? "pago" : "aguardando");
  bloco.appendChild(statusElPag);

  if (pago && pag.dataPagamento) {
    const dataEl = document.createElement("p");
    dataEl.textContent = "Pago em " + formatarData(pag.dataPagamento);
    bloco.appendChild(dataEl);
  }
  return bloco;
}

// --- Checklist de itens do projeto (subcoleção projetos/{id}/itens) ---
function criarChecklist(projetoId, d) {
  const area = document.createElement("div");
  area.className = "checklist";

  const titulo = document.createElement("h4");
  titulo.textContent = "O que já foi feito";
  area.appendChild(titulo);

  const itens = itensPorProjeto[projetoId] || null;
  if (!itens || itens.length === 0) {
    const vazio = document.createElement("p");
    vazio.className = "vazio";
    vazio.textContent = "Os itens do projeto ainda não apareceram por aqui. Assim que o estúdio organizar o projeto, eles entram nesta lista.";
    area.appendChild(vazio);
  } else {
    const entregues = itens.filter((doc) => (doc.data().status || "").toLowerCase() === "entregue").length;
    const contagem = document.createElement("p");
    contagem.className = "contagem";
    contagem.textContent = entregues + " de " + itens.length + " itens entregues";
    area.appendChild(contagem);

    const ul = document.createElement("ul");
    itens.forEach((doc) => {
      const item = doc.data();
      const statusItem = (item.status || "pendente").toLowerCase();
      const li = document.createElement("li");
      if (statusItem === "entregue") li.className = "entregue";
      const nome = document.createElement("span");
      nome.textContent = item.titulo || "(sem título)";
      li.appendChild(nome);
      const tag = document.createElement("span");
      tag.className = "item-status " + statusItem.replace(" ", "-");
      tag.textContent = statusItem === "em produção" ? "em produção" : statusItem;
      li.appendChild(tag);
      ul.appendChild(li);
    });
    area.appendChild(ul);
  }

  if (d.dataAceite) {
    const desde = document.createElement("p");
    desde.className = "desde";
    desde.textContent = "Acompanhamento desde " + formatarData(d.dataAceite);
    area.appendChild(desde);
  }
  return area;
}

// Sincroniza os listeners de itens: só projetos aceitos têm checklist,
// e cada projeto aceito ganha um onSnapshot na subcoleção itens.
function sincronizarItens(docs) {
  const aceitos = new Set();
  docs.forEach((doc) => {
    if ((doc.data().status || "").toLowerCase() === "aceito") aceitos.add(doc.id);
  });
  // Cancela listeners de projetos que deixaram de ser aceitos ou sumiram.
  Object.keys(pararItens).forEach((pid) => {
    if (!aceitos.has(pid)) {
      pararItens[pid]();
      delete pararItens[pid];
      delete itensPorProjeto[pid];
    }
  });
  // Cria listener para cada projeto aceito ainda sem um.
  aceitos.forEach((pid) => {
    if (pararItens[pid]) return;
    pararItens[pid] = onSnapshot(collection(db, "projetos", pid, "itens"), (snap) => {
      itensPorProjeto[pid] = snap.docs;
      if (ultimosProjetos) renderProjetos(ultimosProjetos);
    });
  });
}

// --- Render: projetos ---
function renderProjetos(docs) {
  ultimosProjetos = docs;
  const lista = $("lista-projetos");
  lista.innerHTML = "";
  if (docs.length === 0) {
    lista.appendChild(criarItemVazio("Nenhum projeto por aqui ainda. Quando a gente começar um projeto com você, ele aparece aqui."));
    return;
  }
  docs.forEach((doc) => {
    const d = doc.data();
    const progresso = Math.max(0, Math.min(100, Number(d.progresso) || 0));
    const li = document.createElement("li");

    const tag = document.createElement("span");
    tag.className = "status-tag";
    tag.textContent = d.status || "sem status";
    li.appendChild(tag);

    const titulo = document.createElement("h3");
    titulo.textContent = d.titulo || d.nome || "(sem título)";
    li.appendChild(titulo);

    const barra = document.createElement("div");
    barra.className = "barra";
    const preenchimento = document.createElement("span");
    preenchimento.style.width = progresso + "%";
    barra.appendChild(preenchimento);
    li.appendChild(barra);

    const num = document.createElement("span");
    num.className = "progresso-num";
    num.textContent = progresso + "% concluído";
    li.appendChild(num);

    if (d.descricao) {
      const desc = document.createElement("small");
      desc.textContent = d.descricao;
      li.appendChild(desc);
    }

    // Projeto aceito: pagamento via Pix + checklist de itens.
    if ((d.status || "").toLowerCase() === "aceito") {
      li.appendChild(criarBlocoPagamento(d));
      li.appendChild(criarChecklist(doc.id, d));
    }

    lista.appendChild(li);
  });
}

// --- Render: entregas, agrupadas por projeto ---
function renderEntregas(docs) {
  const area = $("lista-entregas");
  area.innerHTML = "";
  const minhas = docs.filter((doc) => meusProjetoIds.has(doc.data().projetoId));
  if (minhas.length === 0) {
    const p = document.createElement("p");
    p.className = "vazio";
    p.textContent = "Nenhuma entrega por aqui ainda. Assim que a gente entregar alguma coisa, aparece aqui.";
    area.appendChild(p);
    return;
  }
  const porProjeto = {};
  minhas.forEach((doc) => {
    const pid = doc.data().projetoId || "(sem projeto)";
    if (!porProjeto[pid]) porProjeto[pid] = [];
    porProjeto[pid].push(doc);
  });
  Object.keys(porProjeto).forEach((pid) => {
    const grupo = document.createElement("div");
    grupo.className = "grupo-projeto";
    const titulo = document.createElement("h3");
    titulo.textContent = titulosProjetos[pid] || pid;
    grupo.appendChild(titulo);
    const ul = document.createElement("ul");
    porProjeto[pid].forEach((doc) => {
      const d = doc.data();
      const li = document.createElement("li");
      const tag = document.createElement("span");
      tag.className = "status-tag";
      tag.textContent = d.status || "sem status";
      li.appendChild(tag);
      const t = document.createElement("h3");
      t.textContent = d.titulo || "(sem título)";
      li.appendChild(t);
      const info = document.createElement("small");
      const partes = [];
      if (d.data) partes.push(formatarData(d.data));
      if (d.clienteEmail) partes.push(d.clienteEmail);
      info.textContent = partes.join(" · ");
      li.appendChild(info);
      ul.appendChild(li);
    });
    grupo.appendChild(ul);
    area.appendChild(grupo);
  });
}

// --- Render: relatórios ---
function renderRelatorios(docs) {
  const lista = $("lista-relatorios");
  lista.innerHTML = "";
  const meus = docs.filter((doc) => meusProjetoIds.has(doc.data().projetoId));
  if (meus.length === 0) {
    lista.appendChild(criarItemVazio("Nenhum relatório por aqui ainda. Quando a gente publicar um relatório do seu projeto, ele aparece aqui."));
    return;
  }
  meus.forEach((doc) => {
    const d = doc.data();
    const li = document.createElement("li");
    const titulo = document.createElement("h3");
    titulo.textContent = d.titulo || d.nome || "(sem título)";
    li.appendChild(titulo);
    const projeto = document.createElement("small");
    projeto.textContent = "Projeto: " + (titulosProjetos[d.projetoId] || d.projetoId || "(sem projeto)");
    li.appendChild(projeto);
    if (d.resumo) {
      const resumo = document.createElement("small");
      resumo.textContent = d.resumo;
      li.appendChild(resumo);
    }
    const info = document.createElement("small");
    const partes = [];
    if (d.data) partes.push(formatarData(d.data));
    if (d.clienteEmail) partes.push(d.clienteEmail);
    info.textContent = partes.join(" · ");
    li.appendChild(info);
    lista.appendChild(li);
  });
}

// --- Assinaturas em tempo real (só depois do login) ---
function iniciarAssinaturas(user) {
  pararAssinaturas();
  meusProjetoIds = new Set();
  titulosProjetos = {};

  // Projetos: filtrados no Firestore pelo e-mail do usuário logado.
  const qProjetos = query(collection(db, "projetos"), where("clienteEmail", "==", user.email));
  pararProjetos = onSnapshot(qProjetos, (snap) => {
    meusProjetoIds = new Set(snap.docs.map((doc) => doc.id));
    titulosProjetos = {};
    snap.docs.forEach((doc) => { titulosProjetos[doc.id] = doc.data().titulo || doc.data().nome || doc.id; });
    sincronizarItens(snap.docs);
    sincronizarEntregasRelatorios(meusProjetoIds);
    renderProjetos(snap.docs);
    // Os projetos mudaram: re-renderiza entregas e relatórios com a lista atual.
    renderEntregas(ultimasEntregas || []);
    renderRelatorios(ultimosRelatorios || []);
  });
}

// --- Auth: mostra quem está logado ---
onAuthStateChanged(auth, (user) => {
  if (user) {
    mostrarStatus(`Logado como <b>${user.email}</b>`);
    $("area-login").style.display = "none";
    $("area-logado").style.display = "block";
    $("conteudo").style.display = "block";
    ultimosProjetos = null;
    ultimasEntregas = null;
    ultimosRelatorios = null;
    itensPorProjeto = {};
    iniciarAssinaturas(user);
  } else {
    pararAssinaturas();
    mostrarStatus("Ninguém logado. Entra com o seu e-mail para ver os seus projetos, entregas e relatórios.");
    $("area-login").style.display = "block";
    $("area-logado").style.display = "none";
    $("conteudo").style.display = "none";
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
