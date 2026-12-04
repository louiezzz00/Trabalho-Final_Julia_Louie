"use strict";

// Roteiro original da base de retomada. As etapas concluídas estão registradas abaixo.
// Roteiro: implemente uma tarefa por vez e confira o resultado na interface.
// catalogo.js já oferece consultarApi(caminho, opcoes), carregarMusicas(),
// limparSelecao(), mostrarMensagem(id, texto, erro) e definirCatalogoOcupado(bool).
// consultarApi retorna o JSON em sucesso e lança Error em HTTP/rede inválidos.
// estadoCatalogo.musicaSelecionada contém o detalhe da música selecionada.
// O evento musica-selecionada entrega o detalhe no player e o resumo nos modais.
// Não basta habilitar um botão: integre a operação e trate sua resposta.

const formularioCadastro = document.getElementById("formulario-musica");
const formularioEdicao = document.getElementById("formulario-edicao");
const dialogCadastro = formularioCadastro.closest("dialog");
const dialogEdicao = formularioEdicao.closest("dialog");
const listaEdicao = dialogEdicao.querySelector(".lista-musicas");
const camposEdicao = document.getElementById("campos-edicao");
const botaoSalvar = document.getElementById("salvar-musica");
const botaoExcluir = document.getElementById("excluir-musica");
const formularioParte = document.getElementById("formulario-parte");
const dialogParte = formularioParte.closest("dialog");
const listaParte = dialogParte.querySelector(".lista-musicas");
const camposParte = document.getElementById("campos-parte");
const botoesModal = document.querySelectorAll(".open-dialog, .close-modal");
let gravando = false;

function preencherEdicao(musica) {
  formularioEdicao.elements.nome.value = musica?.nome ?? "";
  formularioEdicao.elements.artista.value = musica?.artista.nome ?? "";
  mostrarMensagem("estado-edicao", "");
}

function apresentarSelecaoEdicao(evento) {
  preencherEdicao(evento.detail);
  atualizarControles();
}

function apresentarSelecaoParte() {
  formularioParte.reset();
  mostrarMensagem("estado-parte", "");
  atualizarControles();
}

function atualizarControles() {
  formularioCadastro.elements.nome.disabled = gravando;
  formularioCadastro.elements.artista.disabled = gravando;
  botaoSalvar.disabled = gravando;
  botaoExcluir.hidden = !estadoCatalogo.musicaSelecionada;
  botaoExcluir.disabled = gravando || botaoExcluir.hidden;
  camposEdicao.disabled = gravando || !listaEdicao.dataset.idSelecionado;
  camposParte.disabled = gravando || !listaParte.dataset.idSelecionado;
  for (const botao of botoesModal) botao.disabled = gravando;
}

async function gravar({ caminho, metodo, corpo, estado, mensagem, aplicarResultado }) {
  gravando = true;
  atualizarControles();
  definirCatalogoOcupado(true);
  mostrarMensagem(estado, "Aguarde…");
  let confirmado = false;
  try {
    const opcoes = { method: metodo };
    if (corpo) {
      opcoes.headers = { "Content-Type": "application/json" };
      opcoes.body = JSON.stringify(corpo);
    }
    const resposta = await consultarApi(caminho, opcoes);
    confirmado = true;
    aplicarResultado?.(resposta);
    const listaAtualizada = await carregarMusicas();
    mostrarMensagem(estado, mensagem + (listaAtualizada ? "" : " Use Atualizar para renovar o catálogo."));
  } catch (erro) {
    mostrarMensagem(estado, confirmado
      ? mensagem + " Use Atualizar para conferir os dados."
      : erro.message, true);
  } finally {
    gravando = false;
    definirCatalogoOcupado(false);
    atualizarControles();
  }
  return confirmado;
}

// TODO 1 concluído — CADASTRO: salvarMusica bloqueia envio padrão e duplo envio,
// valida nome/artista com trim e faz POST /api/musicas com JSON. O 201 traz
// {id,nome,artista:{id,nome},partes:[]}. Os catálogos são recarregados e o modal
// é fechado após a confirmação. Se o pedido falhar, os campos são preservados.
// TODO 2 concluído — EDIÇÃO: a seleção no modal preenche os campos e define o ID do PUT.
// O 200 traz o detalhe atualizado. O player recebe o resultado se estiver na mesma música.
// Os controles são bloqueados durante o envio e restaurados no finally.
async function salvarMusica(evento) {
  evento.preventDefault();
  if (gravando) return;
  const formulario = evento.currentTarget;
  const editando = formulario === formularioEdicao;
  const id = listaEdicao.dataset.idSelecionado;
  const estado = editando ? "estado-edicao" : "estado-formulario";
  if (editando && !id) return;
  const campoNome = formulario.elements.nome;
  const campoArtista = formulario.elements.artista;
  const nome = campoNome.value.trim();
  const artista = campoArtista.value.trim();
  if (!nome || !artista || nome.length > campoNome.maxLength || artista.length > campoArtista.maxLength) {
    mostrarMensagem(estado, "Informe nome e artista com até 200 caracteres cada.", true);
    return;
  }
  const confirmado = await gravar({
    caminho: editando ? "/api/musicas/" + id : "/api/musicas",
    metodo: editando ? "PUT" : "POST",
    corpo: { nome, artista },
    estado,
    mensagem: editando ? "Alterações salvas." : "Música cadastrada.",
    aplicarResultado(musica) {
      if (editando) {
        if (listaEdicao.dataset.idSelecionado === id) preencherEdicao(musica);
        atualizarMusicaDoPlayer(musica);
      }
    }
  });
  if (!editando && confirmado) {
    const mensagem = document.getElementById(estado).textContent;
    dialogCadastro.close();
    mostrarMensagem("estado-cadastro", mensagem);
  }
}

// TODO 3 concluído — EXCLUSÃO: exige seleção e confirmação antes do DELETE.
// O 200 traz {mensagem,musica}. Depois do sucesso, a seleção é limpa e a lista
// é recarregada. Cancelar a confirmação preserva a seleção e os dados.
async function excluirMusica() {
  const musica = estadoCatalogo.musicaSelecionada;
  if (gravando || !musica) return;
  if (!window.confirm("Excluir “" + musica.nome + "” e os seus trechos?")) return;
  await gravar({
    caminho: "/api/musicas/" + musica.id,
    metodo: "DELETE",
    estado: "estado-detalhe",
    mensagem: "Música excluída.",
    aplicarResultado: limparSelecao
  });
}

async function adicionarTrecho(evento) {
  evento.preventDefault();
  const id = listaParte.dataset.idSelecionado;
  if (gravando || !id) return;
  const campoLetra = document.getElementById("texto-parte");
  const campoTag = document.getElementById("tag-parte");
  const campoTempo = document.getElementById("tempo-parte");
  const letra = campoLetra.value.trim();
  const tag = campoTag.value.trim();
  const tempoEspera = campoTempo.valueAsNumber;
  if (!letra || letra.length > campoLetra.maxLength || !tag || tag.length > campoTag.maxLength
    || !Number.isInteger(tempoEspera) || tempoEspera < Number(campoTempo.min) || tempoEspera > Number(campoTempo.max)) {
    mostrarMensagem("estado-parte", "Informe letra, etiqueta e um tempo inteiro positivo dentro dos limites do formulário.", true);
    return;
  }
  await gravar({
    caminho: "/api/musicas/" + id + "/partes",
    metodo: "POST",
    corpo: { letra, tag, tempoEspera },
    estado: "estado-parte",
    mensagem: "Trecho adicionado ao final da letra.",
    aplicarResultado(musica) {
      formularioParte.reset();
      atualizarMusicaDoPlayer(musica);
    }
  });
}

formularioCadastro.addEventListener("submit", salvarMusica);
formularioEdicao.addEventListener("submit", salvarMusica);
botaoExcluir.addEventListener("click", excluirMusica);
formularioParte.addEventListener("submit", adicionarTrecho);
document.addEventListener("musica-selecionada", atualizarControles);
listaEdicao.addEventListener("musica-selecionada", apresentarSelecaoEdicao);
listaParte.addEventListener("musica-selecionada", apresentarSelecaoParte);
dialogCadastro.addEventListener("close", function limparCadastro() {
  formularioCadastro.reset();
  mostrarMensagem("estado-formulario", "");
});
dialogEdicao.addEventListener("close", function limparEdicao() {
  selecionarNoCatalogoModal(listaEdicao, null);
});
dialogParte.addEventListener("close", function limparParte() {
  selecionarNoCatalogoModal(listaParte, null);
});
atualizarControles();
