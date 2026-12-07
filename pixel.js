// Meta Pixel — Lastro Node (ID 1458404479739342)
// Código-padrão do Pixel: carrega a biblioteca da Meta e registra PageView.
// Os eventos de conversão (WhatsApp, Instagram, orçamento) são disparados
// nos arquivos JS de cada página, sempre com `typeof fbq === "function"`.
!function (f, b, e, v, n, t, s) {
  if (f.fbq) return; n = f.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
  };
  if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
  n.queue = []; t = b.createElement(e); t.async = !0;
  t.src = v; s = b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t, s)
}(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1458404479739342');
fbq('track', 'PageView');
