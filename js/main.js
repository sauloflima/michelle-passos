// Número da clínica (formato internacional, sem símbolos)
const WA_NUMBER = "5581998527305";
const WA_DEFAULT = "Olá! Vim pelo site e quero agendar minha avaliação.";

const waLink = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

const pagina = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";

// Barra fixa de WhatsApp (só celular, via CSS): entra depois do topo da página e sai quando o rodapé aparece.
// Não existe em agenda nem privacidade. O href vem do link de WhatsApp do rodapé (mensagem com a página de origem), como o menu.
{
  const topo = document.querySelector("main > *");
  const rodape = document.querySelector(".site-footer");
  if (topo && rodape && !["agenda", "privacidade"].includes(pagina) && "IntersectionObserver" in window) {
    const barra = document.createElement("a");
    barra.className = "wa-bar";
    barra.textContent = "Agendar avaliação";
    barra.href = document.querySelector(".site-footer a[data-wa][href]")?.href || waLink(WA_DEFAULT);
    barra.dataset.wa = "";
    barra.dataset.origin = `barra-fixa-${pagina}`;
    document.body.append(barra);
    let passou = false, noRodape = false;
    const sync = () => barra.classList.toggle("is-on", passou && !noRodape);
    new IntersectionObserver(([e]) => { passou = !e.isIntersecting && e.boundingClientRect.top < 0; sync(); }).observe(topo);
    new IntersectionObserver(([e]) => { noRodape = e.isIntersecting; sync(); }).observe(rodape);
  }
}

// Links de WhatsApp: o href já vem pronto no HTML (funciona sem JS).
// Aqui só se completa algum link sem href e se registra a conversão.
const ligarWa = (el) => {
  if (!el.getAttribute("href")) el.href = waLink(el.dataset.wa || WA_DEFAULT);
  el.target = "_blank";
  el.rel = "noopener";
  el.addEventListener("click", () => {
    // Evento de conversão (GA4/Meta Pixel entram na Fase 5b, só com aviso de cookies)
    if (window.gtag) gtag("event", "click_whatsapp", { origem: el.dataset.origin || "site" });
    if (window.fbq) fbq("track", "Contact");
  });
};
document.querySelectorAll("[data-wa]").forEach(ligarWa);

// Cabeçalho transparente no topo, com fundo sólido durante a rolagem.
const header = document.querySelector(".header");
if (header) {
  const syncHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 0);
  syncHeader();
  addEventListener("scroll", syncHeader, { passive: true });
  addEventListener("pageshow", syncHeader);
}

// Menu do celular: <dialog> nativo com showModal()
const menu = document.getElementById("menu");
const menuBtn = document.querySelector('[aria-controls="menu"]');
const menuClose = menu?.querySelector("[data-close]");
if (menuBtn && menuClose && typeof menu.showModal === "function") {
  const desktop = matchMedia("(min-width:1024px)");
  menuBtn.addEventListener("click", () => {
    menu.showModal();
    menuBtn.setAttribute("aria-expanded", "true");
  });
  // "close" dispara no botão de fechar, no Escape e no clique fora: estado e foco voltam ao gatilho
  menu.addEventListener("close", () => {
    menuBtn.setAttribute("aria-expanded", "false");
    if (!desktop.matches) menuBtn.focus();
  });
  // Contato no fim do menu: endereço e link de WhatsApp vêm do rodapé (nenhum valor repetido à mão).
  const endereco = document.querySelector(".site-footer address");
  const zap = document.querySelector(".site-footer a[data-wa]");
  if (endereco && zap) {
    const bloco = document.createElement("div");
    const botao = document.createElement("a");
    const end = document.createElement("address");
    bloco.className = "drawer__contact";
    botao.className = "btn";
    botao.href = zap.href;
    botao.textContent = "Agendar pelo WhatsApp";
    botao.dataset.origin = "menu"; // sem data-wa: ligarWa(botao) abaixo; evita ser o 1º a[data-wa] da página
    end.textContent = endereco.textContent;
    bloco.append(botao, end);
    menu.querySelector(".drawer__panel").append(bloco);
    ligarWa(botao);
  }
  menuClose.addEventListener("click", () => menu.close());
  menu.addEventListener("click", (e) => {
    if (e.target === menu || e.target.closest("a[href]")) menu.close();
  });
  desktop.addEventListener("change", (e) => { if (e.matches && menu.open) menu.close(); });
  addEventListener("pagehide", () => { if (menu.open) menu.close(); });
  document.documentElement.classList.add("js");
}

// A lista fica em um só lugar. Os links principais continuam disponíveis sem JS.
const procedureGroups = [
  ["Preenchimentos faciais", [
    ["preenchimento-de-mento", "Preenchimento de mento (queixo)"],
    ["preenchimento-malar", "Preenchimento malar"],
    ["preenchimento-de-olheiras", "Preenchimento de olheiras"],
    ["preenchimento-de-sulcos-nasogenianos", "Preenchimento de sulcos nasogenianos"],
    ["preenchimento-de-temporas", "Preenchimento de têmporas"],
    ["preenchimento-mandibular", "Preenchimento mandibular"],
    ["preenchimento-labial", "Preenchimento labial"],
    ["rinomodelacao", "Rinomodelação"],
  ]],
  ["Cuidados com a pele", [
    ["bioestimuladores-de-colageno", "Bioestimuladores de colágeno"],
    ["skinbooster", "Skinbooster"],
    ["microagulhamento-facial", "Microagulhamento facial"],
    ["hidratacao-labial", "Hidratação labial"],
  ]],
];

for (const nav of document.querySelectorAll(".header .nav, .drawer__nav")) {
  const link = nav.querySelector('a[href="procedimentos.html"]');
  if (!link) continue;
  const inDrawer = nav.matches(".drawer__nav");
  const group = document.createElement("div");
  const button = document.createElement("button");
  const panel = document.createElement("div");
  group.className = "procedure-menu";
  button.className = "procedure-menu__toggle";
  button.type = "button";
  button.setAttribute("aria-label", "Lista de procedimentos");
  panel.id = inDrawer ? "procedimentos-celular" : "procedimentos-desktop";
  panel.className = "procedure-menu__panel";
  button.setAttribute("aria-controls", panel.id);

  for (const [title, items] of procedureGroups) {
    const category = document.createElement("div");
    const heading = document.createElement("h2");
    const list = document.createElement("ul");
    heading.textContent = title;
    for (const [id, label] of items) {
      const item = document.createElement("li");
      const anchor = document.createElement("a");
      anchor.href = id + ".html";
      if (anchor.pathname === location.pathname) anchor.setAttribute("aria-current", "page");
      anchor.textContent = label;
      item.append(anchor);
      list.append(item);
    }
    category.append(heading, list);
    panel.append(category);
  }

  // Último item, nas duas colunas: leva à página com todos os procedimentos.
  const all = document.createElement("a");
  all.className = "procedure-menu__all";
  all.href = "procedimentos.html";
  all.innerHTML = 'Ver todos os procedimentos<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>';
  if (all.pathname === location.pathname) all.setAttribute("aria-current", "page");
  panel.append(all);

  let openedByHover = false;
  const setOpen = (open, preview = false) => {
    openedByHover = preview;
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  setOpen(false);
  link.replaceWith(group);
  group.append(link, button, panel);
  button.addEventListener("click", () => setOpen(panel.hidden || openedByHover));
  // No desktop, o ponteiro pode abrir a lista sem mover o foco.
  const keyboardTarget = inDrawer ? group : document;
  keyboardTarget.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) {
      e.preventDefault();
      e.stopPropagation();
      if (group.contains(e.target)) button.focus();
      setOpen(false);
    }
  });
  if (inDrawer) {
    menu.addEventListener("close", () => setOpen(false));
  } else {
    group.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && panel.hidden) setOpen(true, true);
    });
    group.addEventListener("pointerleave", () => { if (!group.matches(":focus-within")) setOpen(false); });
    group.addEventListener("focusout", (e) => { if (!group.contains(e.relatedTarget) && !group.matches(":hover")) setOpen(false); });
    panel.addEventListener("click", (e) => {
      if (e.target.closest("a[href]")) setOpen(false);
    });
    document.addEventListener("pointerdown", (e) => { if (!group.contains(e.target)) setOpen(false); });
  }
}

// Ano do rodapé (único lugar; o HTML traz o ano fixo como fallback sem JS)
const y = document.getElementById("y");
if (y) y.textContent = new Date().getFullYear();

function ativarReferencias(foto) {
  const bloco = foto.closest(".proc-top")?.querySelector(".avaliacao");
  const figura = bloco?.querySelector(".avaliacao__figura");
  if (!figura) return;

  const linhas = figura.querySelectorAll("[data-zone-line]");
  const primeiro = linhas[0].dataset.zoneLine;
  const realcar = (item) => {
    linhas.forEach((linha) => linha.classList.toggle("ativa", linha.dataset.zoneLine === (item?.dataset.ref ?? primeiro)));
  };
  bloco.querySelectorAll("li[data-ref]").forEach((rotulo) => {
    const item = document.createElement("button");
    item.type = "button";
    item.dataset.ref = rotulo.dataset.ref;
    item.textContent = rotulo.textContent;
    rotulo.replaceChildren(item);
    item.addEventListener("pointerenter", () => realcar(item));
    item.addEventListener("pointerleave", () => realcar(bloco.querySelector("button:focus")));
    item.addEventListener("focus", () => realcar(item));
    item.addEventListener("blur", () => realcar(null));
    item.addEventListener("click", () => {
      item.focus({ preventScroll: true });
      realcar(item);
    });
  });
  realcar(null);
  foto.append(figura);
  figura.removeAttribute("hidden");
}

const emPrevia = new URLSearchParams(location.search).get("previa") === "1";
const ambienteLocal = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
if (emPrevia || ambienteLocal) {
  document.querySelectorAll(".foto").forEach((foto) => {
    if (foto.querySelector("img")) return;

    if (emPrevia) {
      const aviso = document.createElement("span");
      const tag = document.createElement("small");
      aviso.className = "foto__previa";
      tag.className = "f-tag";
      tag.textContent = "PREENCHER";
      aviso.append("FOTO REAL AQUI · 1200×1500 · vertical", tag);
      if (foto.closest(".pcard")) foto.after(aviso);
      else foto.append(aviso);
    }

    if (!ambienteLocal) return;
    const caminho = foto.closest(".pcard")?.pathname ?? location.pathname;
    const slug = caminho.split("/").pop().replace(/\.html$/, "");
    if (!/^[a-z0-9-]+$/.test(slug)) return;
    const base = `assets/procedimentos/exemplo/${slug}`;
    const img = document.createElement("img");
    img.className = "foto__exemplo foto__pendente";
    img.alt = "";
    img.width = 1200;
    img.height = 1500;
    img.loading = "lazy";
    img.sizes = foto.matches(".foto--arco")
      ? "(min-width:900px) 400px, (min-width:420px) 340px, 88vw"
      : "(min-width:1100px) 357px, (min-width:640px) 45vw, 34vw";
    img.addEventListener("load", () => {
      const legenda = document.createElement("span");
      legenda.className = "foto__legenda";
      legenda.textContent = "Imagem de exemplo";
      img.classList.remove("foto__pendente");
      foto.removeAttribute("aria-hidden");
      foto.append(legenda);
      ativarReferencias(foto);
    }, { once: true });
    img.addEventListener("error", () => img.remove(), { once: true });
    img.srcset = `${base}-600.webp 600w, ${base}.webp 1200w`;
    img.src = `${base}-600.webp`;
    foto.prepend(img);
  });
}

// Dados pendentes só aparecem com ?previa=1. A escolha não é guardada.
if (emPrevia) {
  const PREVIA = {
    "titulo-profissional": "TÍTULO PROFISSIONAL",
    "responsavel-tecnica": "Responsável técnica: NOME DA RESPONSÁVEL",
    email: "contato@dominio.example",
    horario: "Segunda a sexta, das 00h às 00h",
    cep: "CEP 00000-000",
    "instagram-confirmar": "Perfil a confirmar",
    "email-encarregado": "privacidade@dominio.example",
  };
  document.querySelectorAll("[data-pendente-grupo]").forEach((g) => (g.hidden = false));
  document.querySelectorAll("[data-pendente],[data-pendente-priv]").forEach((el) => {
    const caixa = document.createElement("span");
    const valor = document.createElement("span");
    const tag = document.createElement("small");
    caixa.className = "f-val";
    valor.textContent = PREVIA[el.dataset.pendente ?? el.dataset.pendentePriv] ?? "";
    tag.className = "f-tag";
    tag.textContent = "PREENCHER";
    caixa.append(valor, tag);
    el.append(caixa);
    el.hidden = false;
  });
  // Seções da página de procedimento que dependem de resposta da cliente: vazias e ocultas em produção.
  const nome = (document.querySelector("h1")?.textContent ?? "este procedimento").trim().toLowerCase();
  const SECOES = {
    "o-que-e": ["O que é", `O que é ${nome}, em uma ou duas frases suas?`],
    atendimento: ["Como é o atendimento", `Quais são as etapas e a duração do atendimento de ${nome}?`],
    cuidados: ["Cuidados antes e depois", `Quais cuidados são necessários antes e depois de ${nome}? Por quanto tempo?`],
    duvidas: ["Dúvidas sobre o procedimento", `Quais são as dúvidas mais frequentes sobre ${nome} e como você costuma respondê-las?`],
  };
  document.querySelectorAll("[data-pendente-secao]").forEach((sec) => {
    const [titulo, pergunta] = SECOES[sec.dataset.pendenteSecao] ?? [];
    if (!titulo) return;
    const h = document.createElement("h2");
    const p = document.createElement("p");
    const tag = document.createElement("small");
    h.textContent = titulo;
    p.textContent = `Pergunta para Michelle: ${pergunta}`;
    tag.className = "f-tag";
    tag.textContent = "PREENCHER";
    (sec.firstElementChild ?? sec).append(h, p, tag);
    sec.hidden = false;
  });
  if (!document.querySelector('meta[name="robots"]')) { // só a agenda.html traz noindex no HTML; ela está fora do deploy (.deployignore), mas a regra vale se for religada
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
  }
}
