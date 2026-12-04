"use strict";

for (const dialog of document.querySelectorAll("dialog")) {
  const abrir = document.querySelector(`.open-dialog[data-value="${dialog.dataset.value}"]`);
  const fechar = dialog.querySelector(".close-modal");

  abrir.addEventListener("click", function abrirModal() {
    dialog.showModal();
  });
  fechar.addEventListener("click", function fecharModal() {
    dialog.close();
  });
  dialog.addEventListener("cancel", function aguardarGravacao(evento) {
    if (fechar.disabled) evento.preventDefault();
  });
}
