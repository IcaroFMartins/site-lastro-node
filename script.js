/* Lastro Node — criatura do cursor (escorpião/aranha de linhas)
   Só uma gracinha: o cursor de verdade é o triângulo verde-limão (CSS).
   A criatura caminha ao lado do ponteiro, com a cabeça seguindo o mouse
   devagar, e passeia livremente pelas margens do site quando o mouse sai
   da janela. Sem rabo e sem ferrão.
   Só roda em dispositivo com mouse e sem preferência por redução de movimento.

   NOTA: o rastreador invisível de visitas/cliques e o log diário por e-mail
   dependem de um servidor e NÃO fazem parte desta versão do GitHub. */
(function () {
  if (!window.matchMedia("(pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var canvas = document.getElementById("criatura");
  var ctx = canvas.getContext("2d");
  var LIMA = "#B6F36B";
  var SEGMENTOS = 7;       // cabeça + corpo (sem rabo)
  var ESPACO = 16;         // distância entre segmentos
  var DESLOCAMENTO = 64;   // a criatura caminha ao lado do ponteiro, não em cima

  var largura = 0, altura = 0, dpr = 1;

  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 1); // teto 1: o canvas em tela cheia a 2x custava quadros
    largura = window.innerWidth;
    altura = window.innerHeight;
    canvas.width = largura * dpr;
    canvas.height = altura * dpr;
    canvas.style.width = largura + "px";
    canvas.style.height = altura + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  redimensionar();
  window.addEventListener("resize", redimensionar);

  // Posição inicial: canto inferior esquerdo, passeando.
  var pontos = [];
  for (var i = 0; i < SEGMENTOS; i++) {
    pontos.push({ x: 80 + i * ESPACO, y: altura - 120 });
  }

  var mouse = { x: 80, y: altura - 120, dentro: false };
  var rampa = 0;           // 0 -> 1 em ~1,2s quando o mouse volta (retorno lento)
  var ultimoTempo = performance.now();
  var ultimoMouse = performance.now(); // último movimento do mouse
  var rodando = true;                  // o loop pausa quando o mouse fica parado
  var alvoPasseio = null;  // ponto nas margens, para o passeio livre
  var tempo = 0;

  function pontoNaMargem() {
    var margem = 70;
    var lado = Math.floor(Math.random() * 4);
    if (lado === 0) return { x: margem + Math.random() * (largura - margem * 2), y: margem };
    if (lado === 1) return { x: margem + Math.random() * (largura - margem * 2), y: altura - margem };
    if (lado === 2) return { x: margem, y: margem + Math.random() * (altura - margem * 2) };
    return { x: largura - margem, y: margem + Math.random() * (altura - margem * 2) };
  }

  document.addEventListener("mousemove", function (e) {
    ultimoMouse = performance.now();
    if (!mouse.dentro) { mouse.dentro = true; rampa = 0; }
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (!rodando) { // retoma o loop pausado
      rodando = true;
      ultimoTempo = performance.now();
      requestAnimationFrame(quadro);
    }
  });
  document.addEventListener("mouseleave", function () {
    mouse.dentro = false;
    alvoPasseio = pontoNaMargem();
  });

  function moverCabeca(alvoX, alvoY, velocidadeMax, dt) {
    var cabeca = pontos[0];
    var dx = alvoX - cabeca.x;
    var dy = alvoY - cabeca.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.5) return 0;
    var passo = Math.min(dist, velocidadeMax * dt);
    cabeca.x += (dx / dist) * passo;
    cabeca.y += (dy / dist) * passo;
    return passo;
  }

  function seguirCorpo() {
    for (var i = 1; i < SEGMENTOS; i++) {
      var anterior = pontos[i - 1];
      var atual = pontos[i];
      var dx = anterior.x - atual.x;
      var dy = anterior.y - atual.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var alvo = ESPACO;
      atual.x = anterior.x - (dx / dist) * alvo;
      atual.y = anterior.y - (dy / dist) * alvo;
    }
  }

  function desenhar(andando) {
    ctx.clearRect(0, 0, largura, altura);
    ctx.strokeStyle = LIMA;
    ctx.fillStyle = LIMA;
    ctx.lineWidth = 1.5;

    // Corpo: linhas ligando os segmentos + pontos nas juntas.
    ctx.beginPath();
    ctx.moveTo(pontos[0].x, pontos[0].y);
    for (var i = 1; i < SEGMENTOS; i++) ctx.lineTo(pontos[i].x, pontos[i].y);
    ctx.stroke();
    for (var j = 0; j < SEGMENTOS; j++) {
      ctx.beginPath();
      ctx.arc(pontos[j].x, pontos[j].y, j === 0 ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cabeça: losango pequeno + dois olhinhos.
    var c = pontos[0];
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 7);
    ctx.lineTo(c.x + 6, c.y);
    ctx.lineTo(c.x, c.y + 7);
    ctx.lineTo(c.x - 6, c.y);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.x - 2, c.y - 2, 1.2, 0, Math.PI * 2);
    ctx.arc(c.x + 2, c.y - 2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Perninhas: linhas nas juntas do corpo, balançando conforme o passo.
    if (andando) {
      for (var k = 1; k < SEGMENTOS; k++) {
        var p = pontos[k];
        var px = pontos[k - 1].x - p.x;
        var py = pontos[k - 1].y - p.y;
        var len = Math.sqrt(px * px + py * py) || 1;
        var nx = -py / len, ny = px / len; // perpendicular ao corpo
        var balanco = Math.sin(tempo * 10 + k * 1.7) * 4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + nx * 11 + balanco * nx * 0.4, p.y + ny * 11 + balanco * ny * 0.4);
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - nx * 11 - balanco * nx * 0.4, p.y - ny * 11 - balanco * ny * 0.4);
        ctx.stroke();
      }
    }
  }

  function quadro(agora) {
    var dt = Math.min((agora - ultimoTempo) / 16.7, 3); // dt em quadros (~60fps)
    ultimoTempo = agora;
    tempo = agora / 1000;
    var andou = 0;

    if (mouse.dentro) {
      // Retorno lento: a rampa sobe aos poucos e o teto de velocidade é baixo.
      rampa = Math.min(1, rampa + dt * 0.014);
      var velocidadeMax = 1.2 + rampa * 3.0; // de ~1,2 até ~4,2 px/quadro
      // Alvo ao lado do ponteiro, para não cobrir o cursor.
      andou = moverCabeca(mouse.x + DESLOCAMENTO, mouse.y + DESLOCAMENTO * 0.6, velocidadeMax, dt);
    } else {
      // Passeio livre pelas margens do site.
      if (!alvoPasseio) alvoPasseio = pontoNaMargem();
      var dx = alvoPasseio.x - pontos[0].x;
      var dy = alvoPasseio.y - pontos[0].y;
      if (Math.sqrt(dx * dx + dy * dy) < 24) alvoPasseio = pontoNaMargem();
      andou = moverCabeca(alvoPasseio.x, alvoPasseio.y, 1.6, dt);
    }

    // Mouse parado dentro da janela e criatura parada: pausa o loop.
    // O próximo mousemove retoma. O passeio livre (mouse fora) continua.
    if (mouse.dentro && andou <= 0.05 && agora - ultimoMouse > 2500) {
      rodando = false;
      return;
    }

    seguirCorpo();
    desenhar(andou > 0.05);
    requestAnimationFrame(quadro);
  }

  requestAnimationFrame(quadro);
})();

// Eventos do Meta Pixel — cliques de conversão na página inicial.
(function () {
  function rastrear(seletor, evento, dados) {
    document.querySelectorAll(seletor).forEach(function (el) {
      el.addEventListener("click", function () {
        if (typeof fbq === "function") fbq("track", evento, dados || {});
      });
    });
  }
  // Clique no WhatsApp = contato; clique no Instagram = interesse no perfil.
  rastrear('a[href*="wa.me/"]', "Contact");
  document.querySelectorAll('a[href*="instagram.com/lastronode"]').forEach(function (el) {
    el.addEventListener("click", function () {
      if (typeof fbq === "function") fbq("trackCustom", "InstagramClick");
    });
  });
})();
