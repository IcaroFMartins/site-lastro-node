# Site Lastro Node

Site institucional da Lastro Node — estúdio digital com engenharia criativa.

Versão ecobrutalista, igual à versão hospedada do site: fundo cinza-carvão com
luz suave, formas arredondadas, glassmorphism nos Serviços, no Processo, nas
Ferramentas e nos painéis de Design e do CTA final, layout simétrico e fluido,
seções numeradas 01–06 e faixas de referência gráfica REF. 01–03 ao longo da
página. O logotipo é o monograma LN verde-limão em SVG
(`logo-lastro-node.svg`), traçado a partir do arquivo
`logo_referencia_cores.svg` da pasta `04_Identidade_e_Marca` no Drive; o
arquivo original também está na pasta: `logo-lastro-node.jpg`.

## Melhorias desta revisão

- Navegação por âncoras no cabeçalho (Serviços, Processo, Formatos, Contato).
- Foco visível para teclado com anel verde-limão (`:focus-visible`).
- `scroll-margin-top` de 28px nos alvos de âncora.
- Regras de `prefers-reduced-motion` zerando transições e animações.
- Metadados `theme-color`, Open Graph e Twitter Card (sem `og:image`, pois não
  há URL pública estável).

## Publicação

Site estático. Para publicar no GitHub Pages: em **Settings → Pages**, escolha a branch `main` e a pasta `/ (root)`.

## Arquivos

- `index.html` — conteúdo do site (português).
- `styles.css` — visual ecobrutalista: cinzas, verde-limão saturado e o resto
  dessaturado, vidro translúcido com blur, cantos 28px/36px, títulos em caixa
  alta, faixa marquee, blinkies, nas cores da Lastro Node.
- `script.js` — a criatura do cursor (escorpião/aranha de linhas em verde-limão):
  caminha ao lado do ponteiro, com retorno lento quando o mouse volta à janela,
  e passeia livremente pelas margens do site quando o mouse sai da janela. Só em
  dispositivo com mouse e sem redução de movimento. O cursor de verdade é o
  triângulo verde-limão definido no CSS.
- `orcamento.html` / `orcamento.js` — formulário de pedido de orçamento; salva em
  Firestore (`orcamentos`) e dispara o evento Lead do Pixel.
- `pixel.js` — Meta Pixel (ID 1458404479739342): PageView em todas as páginas,
  Contact nos cliques de WhatsApp, InstagramClick nos cliques do Instagram e
  Lead no envio do orçamento. Não há CAPI nesta versão.
- `firebase-config.js` — configuração do app web Firebase. A chave da API
  **não fica no repositório**: o arquivo guarda só o marcador
  `SUA_API_KEY_AQUI` e a chave real é inserida na hora do deploy pelo script
  local de publicação. Nunca cole a chave real aqui. Os demais campos são
  identificadores públicos e ficam no repositório.
- `firestore.rules` — regras fechadas: só a coleção `orcamentos` é usada pelo
  site; criar é aberto, ler/atualizar/apagar é só para administradores.
- `logo-lastro-node.svg` — monograma LN em vetor (cabeçalho, medalhão do hero
  e rodapé). Versão atual (07/12/2026): fita contínua com L e N conectados,
  vetorizada do arquivo `lastro_node_logo_manual` da pasta
  `04_Identidade_e_Marca` no Drive.
- `LastroDisplay-Regular.woff2` — fonte própria Lastro Display (pasta Fonte
  Lastro Display no Drive). Testada nos títulos em 07/12/2026 e revertida no
  mesmo dia por decisão do responsável: o resultado visual não agradou. Os
  títulos voltaram para Space Grotesk. A Lastica do manual só vai para o site
  com a licença webfont comprada (US$ 27, Creative Market). O arquivo woff2
  não fica mais nesta pasta.
- `favicon.svg` — ícone da aba do navegador com o fundo abissal da marca.
- `favicon.ico` — ícone da aba em formato ICO (16/32/48 px), para navegadores
  que não usam SVG. Arquivo binário: vai para o Firebase Hosting no deploy,
  mas não passa pelo envio ao GitHub (só aceita texto), então não está no
  repositório.
- `logo-lastro-node.jpg` — logotipo em JPG (monograma novo); usado no
  `og:image`, no `apple-touch-icon` e no schema.org. Arquivo binário: mesma
  regra do favicon.ico — vai para o Firebase Hosting no deploy, mas não está
  no repositório.

## Simplificação (branch `portfolio-sem-portal`)

Esta branch simplifica o site para portfólio institucional, sem portal:

- Sem botão Entrar, sem painel de login e sem login automático.
- Sem área do cliente, sem painel de administração e sem páginas de estudo
  (`area-cliente`, `admin`, `estudo` e `yalu` foram removidas, junto com o
  `login.js` e as regras do Firestore das coleções que elas usavam, incluindo
  `yalu-clientes` e `yalu-agendamentos`).
- As coleções `yalu-clientes` e `yalu-agendamentos` não tinham nenhum documento
  no Firestore (o módulo Yalu era só estudo), então não havia dados a arquivar.
- Mantidos: preços (Pacote Completo R$ 1.640, Gestão Social R$ 950, Gestão de
  Tráfego R$ 850), Pixel do Meta, formulário de orçamento e hospedagem no
  Firebase Hosting.
- A branch `main` mantém a versão com o portal. Nada foi publicado no Firebase
  a partir desta branch até a aprovação do responsável.

## Conteúdo

- Hero: "Tecnologia que dá estrutura às ideias" — "estúdio digital com
  engenharia criativa", com a faixa gráfica REF. 01 no mesmo bloco.
- Serviços, processo em 4 fases (Discovery, Strategy, Creation, Evolution),
  design sob medida para o cliente.
- Referências de trabalho: espaço reservado, vazio, sem projetos ou clientes.
- Formatos: Pacote Completo R$ 1.640/mês (mês 1 e recorrente, setup incluso, sem
  taxa extra), Gestão Social R$ 950/mês, Gestão de Tráfego R$ 850/mês. Conta
  visível: avulsos R$ 1.800, pacote R$ 1.640, economia de R$ 160/mês. As três
  tabelas ficam lado a lado na mesma tela.
- Setup do mês 1 incluso no Pacote Completo.
- Verba de mídia separada, mínimo recomendado de R$ 1.000 a R$ 1.500/mês.
- Tráfego pago no Meta Ads e no Google Ads.
- CTAs: WhatsApp Business e DM no Instagram (@lastronode).

## Nota

O rastreador invisível de visitas/cliques e o log diário por e-mail dependem de
um servidor e **não** fazem parte desta versão do GitHub. Eles só existem na
versão hospedada do site.
