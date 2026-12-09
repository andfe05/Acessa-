// Responsável: Brenda

/** Exibe os controles de simulação quando a captura está disponível. */
export function montarPrint(container, captura, controles) {
  const aviso = document.createElement('p');
  aviso.className = 'simulador__aviso texto-secundario';
  aviso.setAttribute('role', 'status');

  const quadro = document.createElement('div');
  quadro.className = 'simulador__print';
  quadro.setAttribute('role', 'region');
  quadro.setAttribute('aria-label', 'Captura simulada');
  quadro.tabIndex = 0;
  quadro.hidden = true;

  const print = document.createElement('img');
  print.alt = 'Captura de tela da página analisada';
  quadro.append(print);
  controles.hidden = true;
  container.replaceChildren(aviso, controles, quadro);

  if (!captura?.url) {
    aviso.textContent = 'Esta análise não tem um print para simular.';
    return null;
  }

  aviso.textContent = 'Carregando o print...';
  print.addEventListener(
    'load',
    () => {
      aviso.textContent = '';
      controles.hidden = false;
      quadro.hidden = false;
    },
    { once: true },
  );
  print.addEventListener(
    'error',
    () => {
      aviso.textContent = 'Não foi possível carregar o print desta análise.';
    },
    { once: true },
  );
  print.width = captura.largura;
  print.height = captura.altura;
  print.src = captura.url;
  return print;
}
