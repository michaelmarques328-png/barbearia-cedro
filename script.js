// Número fictício. Troque pelo seu (código do país + DDD + número, só dígitos).
const WHATSAPP = "5534999990000";
const CHAVE = "cedro:agendamentos";

const SERVICOS = [
  { id: "corte", nome: "Corte", preco: 45, desc: "Tesoura e máquina, finalizado com navalha." },
  { id: "barba", nome: "Barba", preco: 35, desc: "Modelagem, alinhamento e toalha quente." },
  { id: "combo", nome: "Corte + barba", preco: 70, desc: "Corte e barba no mesmo horário." },
  { id: "sobrancelha", nome: "Sobrancelha", preco: 20, desc: "Limpeza e alinhamento na medida." }
];
const BARBEIROS = ["Rafael", "Diego", "Caio"];

const estado = { servico: null, barbeiro: null, data: null, hora: null };

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, "0");
const brl = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const isoData = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const paraData = (iso) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d); };
const dataLonga = (iso) => paraData(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

/* Armazenamento no navegador (sem servidor) */
function carregar() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { return []; }
}
function salvar(lista) {
  try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch { /* sem armazenamento */ }
}

/* Horários de funcionamento */
function horasDoDia(iso) {
  const dia = paraData(iso).getDay();
  if (dia === 0) return [];
  const ultima = dia === 6 ? 17 : 18;
  const horas = [];
  for (let h = 9; h <= ultima; h++) horas.push(h);
  return horas;
}

/* Alguns horários já vêm ocupados para a demonstração parecer real */
function ocupadoDeExemplo(iso, barbeiro, hora) {
  const n = Number(iso.replaceAll("-", ""));
  return (n + BARBEIROS.indexOf(barbeiro) * 3 + hora * 5) % 4 === 0;
}
function indisponivel(iso, barbeiro, hora) {
  const agora = new Date();
  if (iso === isoData(agora) && hora <= agora.getHours()) return true;
  if (ocupadoDeExemplo(iso, barbeiro, hora)) return true;
  return carregar().some((a) => a.data === iso && a.barbeiro === barbeiro && a.hora === `${pad(hora)}:00`);
}

/* Montagem da tela */
function criarChips(el, itens, chave, rotulo) {
  el.innerHTML = itens
    .map((i) => `<button type="button" class="chip" data-k="${chave}" data-v="${i.id}" aria-pressed="false">${rotulo(i)}</button>`)
    .join("");
}

function montarServicos() {
  $("#cards").innerHTML = SERVICOS.map((s) => `
    <article class="card">
      <h3>${s.nome}</h3>
      <p>${s.desc}</p>
      <span class="preco">A partir de ${brl(s.preco)}</span>
      <a class="btn" href="#agendar" data-escolher="${s.id}">Agendar agora</a>
    </article>`).join("");
  criarChips($("#services"), SERVICOS, "servico", (s) => `${s.nome}<b>${brl(s.preco)}</b>`);
  criarChips($("#barbers"), BARBEIROS.map((b) => ({ id: b })), "barbeiro", (b) => b.id);
}

function montarDias() {
  const hoje = new Date();
  const dias = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i);
    dias.push({ id: isoData(d), d });
  }
  $("#days").innerHTML = dias.map(({ id, d }) => {
    const fechado = d.getDay() === 0;
    const semana = d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
    return `<button type="button" class="chip" data-k="data" data-v="${id}" aria-pressed="false" ${fechado ? "disabled" : ""}>
      <small>${fechado ? "fechado" : semana}</small>${d.getDate()}</button>`;
  }).join("");
}

function montarHorarios() {
  const box = $("#times");
  if (!estado.barbeiro || !estado.data) {
    box.innerHTML = '<p class="dica">Escolha o barbeiro e o dia para ver os horários livres.</p>';
    return;
  }
  box.innerHTML = horasDoDia(estado.data).map((h) => {
    const hora = `${pad(h)}:00`;
    const off = indisponivel(estado.data, estado.barbeiro, h);
    return `<button type="button" class="chip" data-k="hora" data-v="${hora}" aria-pressed="false" ${off ? "disabled" : ""}>${hora}</button>`;
  }).join("");
}

function marcar() {
  document.querySelectorAll("[data-k]").forEach((b) => {
    b.setAttribute("aria-pressed", String(estado[b.dataset.k] === b.dataset.v));
  });
}

function montarMeus() {
  const lista = carregar().sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  $("#minewrap").hidden = lista.length === 0;
  const ul = $("#mine");
  ul.innerHTML = "";
  lista.forEach((a) => {
    const s = SERVICOS.find((x) => x.id === a.servico);
    const li = document.createElement("li");
    const txt = document.createElement("span");
    txt.textContent = `${dataLonga(a.data)}, ${a.hora}. ${s.nome} com ${a.barbeiro}.`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Cancelar";
    btn.dataset.cancelar = a.id;
    li.append(txt, btn);
    ul.append(li);
  });
}

/* Interações */
document.addEventListener("click", (e) => {
  const escolha = e.target.closest("[data-k]");
  if (escolha && !escolha.disabled) {
    estado[escolha.dataset.k] = escolha.dataset.v;
    if (escolha.dataset.k === "data" || escolha.dataset.k === "barbeiro") {
      estado.hora = null;
      montarHorarios();
    }
    $("#erro").textContent = "";
    marcar();
  }

  const pick = e.target.closest("[data-escolher]");
  if (pick) { estado.servico = pick.dataset.escolher; marcar(); }

  const cancelar = e.target.closest("[data-cancelar]");
  if (cancelar) {
    salvar(carregar().filter((a) => String(a.id) !== cancelar.dataset.cancelar));
    montarHorarios();
    marcar();
    montarMeus();
  }
});

$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = $("#nome").value.trim();
  const tel = $("#tel").value.replace(/\D/g, "");
  const erro =
    !estado.servico ? "Escolha um serviço." :
    !estado.barbeiro ? "Escolha um barbeiro." :
    !estado.data ? "Escolha um dia." :
    !estado.hora ? "Escolha um horário." :
    nome.length < 2 ? "Informe seu nome." :
    tel.length < 10 ? "Informe um telefone com DDD." : "";
  if (erro) { $("#erro").textContent = erro; return; }

  const hora = Number(estado.hora.slice(0, 2));
  if (indisponivel(estado.data, estado.barbeiro, hora)) {
    $("#erro").textContent = "Esse horário acabou de ser ocupado. Escolha outro.";
    estado.hora = null;
    montarHorarios();
    marcar();
    return;
  }

  const ag = { id: Date.now(), servico: estado.servico, barbeiro: estado.barbeiro, data: estado.data, hora: estado.hora, nome };
  salvar([...carregar(), ag]);

  const s = SERVICOS.find((x) => x.id === ag.servico);
  const resumo = `${s.nome} com ${ag.barbeiro}, ${dataLonga(ag.data)} às ${ag.hora}.`;
  $("#resumo").textContent = resumo;
  const msg = `Olá! Agendei na Barbearia Cedro: ${resumo} Nome: ${nome}.`;
  $("#wa").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  $("#done").hidden = false;
  $("#done").scrollIntoView({ behavior: "smooth", block: "center" });

  estado.hora = null;
  $("#nome").value = "";
  $("#tel").value = "";
  montarHorarios();
  marcar();
  montarMeus();
});

$("#burger").addEventListener("click", () => {
  const aberto = $("#menu").classList.toggle("open");
  $("#burger").setAttribute("aria-expanded", String(aberto));
});
$("#menu").addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    $("#menu").classList.remove("open");
    $("#burger").setAttribute("aria-expanded", "false");
  }
});

montarServicos();
montarDias();
montarHorarios();
montarMeus();

/* Botões que abrem direto o WhatsApp */
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Olá! Quero agendar um horário na Barbearia Cedro.")}`;
  a.target = "_blank";
  a.rel = "noopener";
});

/* ===== Efeitos visuais ===== */
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Cabeçalho vira "vidro" ao rolar
const topo = document.querySelector(".top");
const aoRolar = () => topo.classList.toggle("rolou", window.scrollY > 30);
addEventListener("scroll", aoRolar, { passive: true });
aoRolar();

// Blocos de "fotos" deslizando no topo (fotos reais do Unsplash; se falhar, volta o gradiente)
const nomes = ["Degradê", "Barba", "Clássico", "Navalha"];
const FOTOS_FAIXA = [
  "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=800&q=80"
];
const bloco = (n, i) => `<div class="ph t${(i + 1) % 4}"><img src="${FOTOS_FAIXA[i % FOTOS_FAIXA.length]}" alt="${n}" loading="lazy" onerror="this.remove()"><svg class="ico"><use href="#i-scissors"/></svg><span>${n}</span></div>`;
$("#faixa").innerHTML = [...nomes, ...nomes].map(bloco).join("");
$("#faixa2").innerHTML = [...nomes.slice().reverse(), ...nomes.slice().reverse()].map(bloco).join("");

// Aparecer ao rolar, um item depois do outro
if (!semMovimento && "IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const obs = new IntersectionObserver((lista) => {
    lista.forEach((l) => {
      if (l.isIntersecting) { l.target.classList.add("ve"); obs.unobserve(l.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(
    ".s:not(#inicio):not(#agendar) .in > *:not(.cards):not(.checks):not(.itens), .cards > *, .checks li, .itens li, .cta > *"
  ).forEach((el) => {
    const pos = [...el.parentNode.children].indexOf(el);
    el.style.setProperty("--d", `${Math.min(pos, 5) * 90}ms`);
    el.classList.add("rev");
    obs.observe(el);
  });
}

// Botão de vídeo: mostra um aviso honesto em vez de não fazer nada
const playBtn = document.querySelector(".play");
if (playBtn) {
  playBtn.addEventListener("click", () => {
    const aviso = document.getElementById("videoAviso");
    if (aviso) {
      aviso.hidden = false;
      aviso.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
}

// Setas do carrossel de depoimentos
document.querySelectorAll("[data-seta]").forEach((b) => {
  b.addEventListener("click", () => {
    const c = $("#dep");
    c.scrollBy({ left: Number(b.dataset.seta) * c.clientWidth * 0.8, behavior: "smooth" });
  });
});