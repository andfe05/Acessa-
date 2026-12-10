const formato = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Fortaleza',
});

const GRAVIDADES = {
  critico: 'Crítico',
  serio: 'Sério',
  moderado: 'Moderado',
  leve: 'Leve',
};

export function criar(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

export function textoOculto(texto) {
  return criar('span', 'visualmente-oculto', texto);
}

export function formatarData(iso) {
  return formato.format(new Date(iso));
}

export function nomeDoSite(site) {
  if (site.nome) return site.nome;
  try {
    return new URL(site.url).hostname;
  } catch {
    return site.url ?? 'Site sem nome';
  }
}

export function criarSelo(gravidade) {
  return criar('span', `selo selo--${gravidade}`, GRAVIDADES[gravidade] ?? gravidade);
}
