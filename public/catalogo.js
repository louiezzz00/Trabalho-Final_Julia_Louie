"use strict";

// Contrato compartilhado com admin.js: consultarApi lança Error em falhas;
// carregarMusicas retorna true/false; limparSelecao cancela consulta e player;
// definirCatalogoOcupado bloqueia trocas durante uma gravação.
// Em document, musica-selecionada entrega a música completa do player ou null.
// Nos catálogos dos modais, o evento entrega o resumo selecionado ou null.
// GET /api/musicas: array {id, nome, artista:{id,nome}, totalPartes}.
// GET /api/musicas/:id: {id, nome, artista:{id,nome}, partes:[...]}.
const listasMusicas = document.querySelectorAll(".lista-musicas");
const mensagensLista = document.querySelectorAll("[data-estado-catalogo]");
const botaoAtualizar = document.getElementById("atualizar-lista");
const estadoCatalogo = {
  musicaSelecionada: null,
  idSelecionado: null,
  versaoSelecao: 0,
  versaoLista: 0,
  consultaDetalhe: null,
  carregandoLista: false,
  temporizador: null,
  versaoPlayer: 0,
  reproduzindo: false,
  ocupado: false
};

async function consultarApi(caminho, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(caminho, opcoes);
  } catch (erro) {
    if (erro.name === "AbortError") throw erro;
    throw new Error("Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.");
  }
  let dados;
  try {
    dados = await resposta.json();
  } catch (erro) {
    if (erro.name === "AbortError") throw erro;
    throw new Error("O servidor enviou uma resposta inválida. Tente novamente.");
  }
  if (!resposta.ok) {
    throw new Error(typeof dados?.erro === "string" && dados.erro ? dados.erro : "Não foi possível concluir a solicitação.");
  }
  return dados;
}

function mostrarMensagem(id, mensagem, erro = false) {
  let elemento = document.getElementById(id);
  elemento.textContent = mensagem;
  elemento.classList.toggle("erro", erro);
}

function atualizarBotoesLista() {
  for (const lista of listasMusicas) {
    const idSelecionado = lista.closest("dialog") ? lista.dataset.idSelecionado : String(estadoCatalogo.idSelecionado);
    for (const botao of lista.querySelectorAll("button")) {
      botao.disabled = estadoCatalogo.ocupado;
      botao.setAttribute("aria-pressed", String(botao.dataset.id === idSelecionado));
    }
  }
}

function mostrarEstadoLista(mensagem, erro = false) {
  for (const elemento of mensagensLista) {
    elemento.textContent = mensagem;
    elemento.classList.toggle("erro", erro);
  }
}

function definirListaCarregando(carregando) {
  estadoCatalogo.carregandoLista = carregando;
  for (const lista of listasMusicas) lista.setAttribute("aria-busy", String(carregando));
  botaoAtualizar.disabled = carregando || estadoCatalogo.ocupado;
}

function definirCatalogoOcupado(ocupado) {
  estadoCatalogo.ocupado = ocupado;
  botaoAtualizar.disabled = ocupado || estadoCatalogo.carregandoLista;
  atualizarBotoesLista();
}

function selecionarNoCatalogoModal(lista, musica) {
  const id = musica ? String(musica.id) : undefined;
  if (lista.dataset.idSelecionado === id) return;
  if (musica) lista.dataset.idSelecionado = id;
  else delete lista.dataset.idSelecionado;
  atualizarBotoesLista();
  lista.dispatchEvent(new CustomEvent("musica-selecionada", { detail: musica }));
}

function renderizarLista(lista, musicas) {
  const catalogoModal = lista.closest("dialog");
  lista.replaceChildren();
  for (const musica of musicas) {
    const item = document.createElement("li");
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "musica";
    botao.dataset.id = musica.id;
    const nome = document.createElement("strong");
    nome.textContent = musica.nome;
    const artista = document.createElement("span");
    artista.textContent = musica.artista.nome;
    const partes = document.createElement("span");
    partes.textContent = musica.totalPartes > 0 ? "Com letra" : "Sem partes para reprodução";
    botao.append(nome, artista, partes);
    botao.addEventListener("click", function abrirMusica() {
      if (catalogoModal) {
        selecionarNoCatalogoModal(lista, musica);
      } else {
        selecionarMusica(musica.id);
      }
    });
    item.append(botao);
    lista.append(item);
  }
  if (catalogoModal && lista.dataset.idSelecionado && !musicas.some(musica => String(musica.id) === lista.dataset.idSelecionado)) {
    selecionarNoCatalogoModal(lista, null);
  }
}

async function carregarMusicas() {
  // A atualização após uma gravação tem prioridade sobre consultas anteriores.
  const versao = ++estadoCatalogo.versaoLista;
  mostrarEstadoLista("Carregando catálogo…");
  definirListaCarregando(true);
  try {
    const musicas = await consultarApi("/api/musicas");
    if (versao !== estadoCatalogo.versaoLista) return false;
    if (!Array.isArray(musicas) || musicas.some(musica => !Number.isSafeInteger(musica?.id)
      || typeof musica.nome !== "string" || typeof musica.artista?.nome !== "string")) {
      throw new Error("Não foi possível ler o catálogo recebido.");
    }
    for (const lista of listasMusicas) renderizarLista(lista, musicas);
    if (estadoCatalogo.idSelecionado !== null && !musicas.some(function corresponde(musica) {
      return String(musica.id) === String(estadoCatalogo.idSelecionado);
    })) limparSelecao();
    atualizarBotoesLista();
    mostrarEstadoLista(musicas.length === 0 ? "Nenhuma música cadastrada." : "Selecione uma música.");
    return true;
  } catch (erro) {
    if (versao !== estadoCatalogo.versaoLista) return false;
    mostrarEstadoLista(erro.message + " Use Atualizar na página principal para tentar novamente.", true);
    return false;
  } finally {
    if (versao === estadoCatalogo.versaoLista) definirListaCarregando(false);
  }
}

function avisarSelecao() {
  document.dispatchEvent(new CustomEvent("musica-selecionada", { detail: estadoCatalogo.musicaSelecionada }));
}

function apresentarMusica(musica, preservarReproducao = false) {
  if (!Number.isSafeInteger(musica?.id) || typeof musica.nome !== "string"
    || typeof musica.artista?.nome !== "string" || !Array.isArray(musica.partes)) {
    throw new Error("Não foi possível ler os dados desta música.");
  }
  musica.partes.sort((a, b) => a.ordem - b.ordem);
  estadoCatalogo.musicaSelecionada = musica;
  estadoCatalogo.idSelecionado = musica.id;
  document.getElementById("titulo-musica").textContent = musica.nome;
  document.getElementById("artista-musica").textContent = musica.artista.nome;
  if (!preservarReproducao || !estadoCatalogo.reproduzindo) {
    pararReproducao(false);
    const temPartes = musica.partes.length > 0;
    document.getElementById("parte-atual").textContent = temPartes ? "Pronta para tocar" : "Sem letra";
    document.getElementById("letra-atual").textContent = temPartes ? "Use Tocar para acompanhar a letra." : "Esta música ainda não tem partes para reprodução.";
  }
  mostrarMensagem("estado-detalhe", "");
  atualizarBotoesLista();
  avisarSelecao();
}

function cancelarConsultaDetalhe() {
  estadoCatalogo.versaoSelecao++;
  estadoCatalogo.consultaDetalhe?.abort();
  estadoCatalogo.consultaDetalhe = null;
}

function atualizarMusicaDoPlayer(musica) {
  if (musica.id !== estadoCatalogo.idSelecionado) return;
  cancelarConsultaDetalhe();
  apresentarMusica(musica, true);
}

function limparSelecao() {
  cancelarConsultaDetalhe();
  pararReproducao(false);
  estadoCatalogo.musicaSelecionada = null;
  estadoCatalogo.idSelecionado = null;
  document.getElementById("titulo-musica").textContent = "Selecione uma música";
  document.getElementById("artista-musica").textContent = "Escolha um item do catálogo para consultar.";
  document.getElementById("parte-atual").textContent = "Aguardando seleção";
  document.getElementById("letra-atual").textContent = "A letra aparecerá aqui.";
  document.getElementById("tocar").disabled = true;
  mostrarMensagem("estado-detalhe", "");
  atualizarBotoesLista();
  avisarSelecao();
}

async function selecionarMusica(id, recarregar = false) {
  if (estadoCatalogo.ocupado) return;
  if (recarregar) {
    cancelarConsultaDetalhe();
  } else {
    limparSelecao();
  }
  estadoCatalogo.idSelecionado = id;
  let versao = estadoCatalogo.versaoSelecao;
  let controle = new AbortController();
  estadoCatalogo.consultaDetalhe = controle;
  atualizarBotoesLista();
  mostrarMensagem("estado-detalhe", "Carregando música…");
  try {
    let musica = await consultarApi("/api/musicas/" + encodeURIComponent(id), { signal: controle.signal });
    if (versao !== estadoCatalogo.versaoSelecao) return;
    if (recarregar && JSON.stringify(musica) === JSON.stringify(estadoCatalogo.musicaSelecionada)) {
      mostrarMensagem("estado-detalhe", "");
    } else {
      apresentarMusica(musica);
    }
  } catch (erro) {
    if (erro.name === "AbortError" || versao !== estadoCatalogo.versaoSelecao) return;
    if (!recarregar) limparSelecao();
    mostrarMensagem("estado-detalhe", erro.message, true);
  } finally {
    if (versao === estadoCatalogo.versaoSelecao) estadoCatalogo.consultaDetalhe = null;
  }
}

function pararReproducao(informar = true) {
  clearTimeout(estadoCatalogo.temporizador);
  estadoCatalogo.temporizador = null;
  estadoCatalogo.versaoPlayer++;
  estadoCatalogo.reproduzindo = false;
  let musica = estadoCatalogo.musicaSelecionada;
  document.getElementById("tocar").disabled = !musica || musica.partes.length === 0;
  document.getElementById("parar").disabled = true;
  mostrarMensagem("estado-player", informar ? "Reprodução interrompida. Tocar reinicia a sequência." : "");
}

function mostrarParte(indice, versao) {
  if (versao !== estadoCatalogo.versaoPlayer || !estadoCatalogo.reproduzindo) return;
  let musica = estadoCatalogo.musicaSelecionada;
  if (!musica) return;
  if (indice >= musica.partes.length) {
    estadoCatalogo.reproduzindo = false;
    estadoCatalogo.temporizador = null;
    document.getElementById("tocar").disabled = false;
    document.getElementById("parar").disabled = true;
    mostrarMensagem("estado-player", "Reprodução concluída.");
    return;
  }
  let parte = musica.partes[indice];
  document.getElementById("parte-atual").textContent = "Parte " + (indice + 1) + " de " + musica.partes.length + (parte.tag ? " · " + parte.tag : "");
  document.getElementById("letra-atual").textContent = parte.letra;
  const tempo = Number(parte.tempoEspera);
  const espera = Number.isInteger(tempo) && tempo >= 1 && tempo <= 2147483647 ? tempo : 1500;
  estadoCatalogo.temporizador = setTimeout(function avancarParte() {
    mostrarParte(indice + 1, versao);
  }, espera);
}

function tocarMusica() {
  let musica = estadoCatalogo.musicaSelecionada;
  if (!musica || musica.partes.length === 0 || estadoCatalogo.reproduzindo) return;
  pararReproducao(false);
  estadoCatalogo.reproduzindo = true;
  document.getElementById("tocar").disabled = true;
  document.getElementById("parar").disabled = false;
  mostrarMensagem("estado-player", "Reproduzindo a sequência da letra.");
  mostrarParte(0, estadoCatalogo.versaoPlayer);
}

async function atualizarCatalogo() {
  if (estadoCatalogo.ocupado) return;
  const consultaAtual = estadoCatalogo.versaoSelecao;
  const id = estadoCatalogo.musicaSelecionada?.id;
  if (await carregarMusicas() && id != null && id === estadoCatalogo.idSelecionado
    && consultaAtual === estadoCatalogo.versaoSelecao) {
    await selecionarMusica(id, true);
  }
}

function interromperPlayer() {
  pararReproducao();
}

botaoAtualizar.addEventListener("click", atualizarCatalogo);
document.getElementById("tocar").addEventListener("click", tocarMusica);
document.getElementById("parar").addEventListener("click", interromperPlayer);
carregarMusicas();
