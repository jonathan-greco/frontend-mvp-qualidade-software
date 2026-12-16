/*
  --------------------------------------------------------------------------------------
  Endereço da API (back-end). Altere aqui se a API rodar em outro host ou porta.
  --------------------------------------------------------------------------------------
*/
const API_URL = 'http://127.0.0.1:5000';

/*
  --------------------------------------------------------------------------------------
  Campos numéricos da observação: nome na API, rótulo, passo e se é inteiro.
  Os limites (mínimo e máximo) vêm da rota GET /opcoes.
  --------------------------------------------------------------------------------------
*/
const CAMPOS_NUMERICOS = [
  { nome: 'geomagnetic_field_strength_nt', rotulo: 'Campo geomagnético (nT)', passo: '0.01' },
  { nome: 'pole_shift_velocity_km_yr', rotulo: 'Deslocamento do polo (km/ano)', passo: '0.01' },
  { nome: 'monthly_satellite_glitches', rotulo: 'Falhas de satélite no mês', passo: '1', inteiro: true },
  { nome: 'gps_signal_deviation_meters', rotulo: 'Desvio do sinal de GPS (m)', passo: '0.01' },
  { nome: 'solar_radiation_flux_index', rotulo: 'Índice de radiação solar', passo: '0.01' },
  { nome: 'grid_vulnerability_score', rotulo: 'Vulnerabilidade da rede', passo: '0.01' },
];

/* Observação de exemplo, para facilitar a demonstração */
const EXEMPLO = {
  orbital_sector: 'South Atlantic Anomaly (SAA)',
  solar_cycle_phase: 'Rising Activity Phase',
  geomagnetic_field_strength_nt: 24000,
  pole_shift_velocity_km_yr: 37.5,
  monthly_satellite_glitches: 6,
  gps_signal_deviation_meters: 6.5,
  solar_radiation_flux_index: 70,
  grid_vulnerability_score: 65,
};

/* Tradução dos níveis de risco devolvidos pelo modelo */
const RISCOS = {
  Low: 'Baixo',
  Moderate: 'Moderado',
  High: 'Alto',
  Critical: 'Crítico',
};

let identificadorParaRemover = null;

/*
  --------------------------------------------------------------------------------------
  Função genérica para chamar a API. Devolve o JSON da resposta ou lança um erro
  com a mensagem enviada pela API ({"message": ..., "detalhes": [...]}).
  --------------------------------------------------------------------------------------
*/
const chamarApi = async (caminho, opcoes = {}) => {
  let resposta;
  try {
    resposta = await fetch(API_URL + caminho, opcoes);
  } catch (erro) {
    throw new Error(`Não foi possível conectar à API em ${API_URL}. Verifique se o back-end está rodando.`);
  }
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(dados.message || `Erro ${resposta.status} ao chamar a API`);
    erro.status = resposta.status;
    erro.detalhes = dados.detalhes;
    throw erro;
  }
  return dados;
};

/*
  --------------------------------------------------------------------------------------
  Função para mostrar um aviso (sucesso, erro ou alerta) no topo da página
  --------------------------------------------------------------------------------------
*/
const mostrarAviso = (mensagem, tipo = 'danger', detalhes = null) => {
  const aviso = document.createElement('div');
  aviso.className = `alert alert-${tipo} alert-dismissible fade show`;
  aviso.setAttribute('role', 'alert');

  const texto = document.createElement('span');
  texto.textContent = mensagem;
  aviso.appendChild(texto);

  // Lista os campos com problema, quando a API devolve o status 422
  if (Array.isArray(detalhes) && detalhes.length > 0) {
    const lista = document.createElement('ul');
    lista.className = 'mb-0 mt-2 small';
    detalhes.forEach((d) => {
      const item = document.createElement('li');
      item.textContent = `${d.campo}: ${d.erro}`;
      lista.appendChild(item);
    });
    aviso.appendChild(lista);
  }

  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'btn-close';
  fechar.setAttribute('data-bs-dismiss', 'alert');
  fechar.setAttribute('aria-label', 'Fechar');
  aviso.appendChild(fechar);

  const avisos = document.getElementById('avisos');
  avisos.replaceChildren(aviso);
  avisos.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

/*
  --------------------------------------------------------------------------------------
  Função para criar o selo colorido de um nível de risco
  --------------------------------------------------------------------------------------
*/
const criarSeloRisco = (risco, classesExtras = '') => {
  const selo = document.createElement('span');
  selo.className = `badge risco risco-${String(risco).toLowerCase()} ${classesExtras}`.trim();
  selo.textContent = RISCOS[risco] ? `${RISCOS[risco]} (${risco})` : risco;
  return selo;
};

/*
  --------------------------------------------------------------------------------------
  Função para montar o formulário com os valores aceitos pela API (GET /opcoes)
  --------------------------------------------------------------------------------------
*/
const preencherSelect = (id, valores) => {
  const select = document.getElementById(id);
  select.replaceChildren(new Option('Selecione...', ''));
  valores.forEach((valor) => select.appendChild(new Option(valor, valor)));
};

const montarCamposNumericos = (limites) => {
  const container = document.getElementById('camposNumericos');
  container.replaceChildren();
  CAMPOS_NUMERICOS.forEach((campo) => {
    const { minimo, maximo } = limites[campo.nome];
    const coluna = document.createElement('div');
    coluna.className = 'col-md-6 col-xl-4';

    const label = document.createElement('label');
    label.className = 'form-label';
    label.htmlFor = campo.nome;
    label.textContent = campo.rotulo;

    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'form-control';
    input.id = campo.nome;
    input.min = minimo;
    input.max = maximo;
    input.step = campo.passo;
    input.placeholder = `${minimo} a ${maximo}`;
    input.required = true;

    const ajuda = document.createElement('div');
    ajuda.className = 'invalid-feedback';
    ajuda.textContent = campo.inteiro
      ? `Informe um número inteiro entre ${minimo} e ${maximo}.`
      : `Informe um número entre ${minimo} e ${maximo}.`;

    coluna.append(label, input, ajuda);
    container.appendChild(coluna);
  });
};

const carregarOpcoes = async () => {
  try {
    const opcoes = await chamarApi('/opcoes');
    preencherSelect('orbital_sector', opcoes.orbital_sector);
    preencherSelect('solar_cycle_phase', opcoes.solar_cycle_phase);
    montarCamposNumericos(opcoes.limites);
  } catch (erro) {
    mostrarAviso(erro.message);
  }
};

/*
  --------------------------------------------------------------------------------------
  Função para obter a lista de observações do servidor via requisição GET
  --------------------------------------------------------------------------------------
*/
const carregarLista = async (identificadorDestaque = null) => {
  const corpo = document.querySelector('#tabelaObservacoes tbody');
  try {
    const dados = await chamarApi('/observacoes');
    corpo.replaceChildren();
    dados.observacoes.forEach((obs) => inserirLinha(obs, obs.identificador === identificadorDestaque));
    if (dados.observacoes.length === 0) {
      mostrarTabelaVazia('Nenhuma observação classificada ainda.');
    }
    document.getElementById('totalObservacoes').textContent = dados.observacoes.length;
  } catch (erro) {
    mostrarTabelaVazia('Não foi possível carregar as observações.');
    console.error('Erro ao carregar a lista:', erro);
  }
};

const mostrarTabelaVazia = (mensagem) => {
  const corpo = document.querySelector('#tabelaObservacoes tbody');
  const linha = corpo.insertRow();
  const celula = linha.insertCell();
  celula.colSpan = 11;
  celula.className = 'text-center text-body-secondary py-3';
  celula.textContent = mensagem;
};

/*
  --------------------------------------------------------------------------------------
  Função para inserir uma observação na tabela, com o risco e o botão de remover
  --------------------------------------------------------------------------------------
*/
const formatarNumero = (valor) => Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

const inserirLinha = (obs, destacar = false) => {
  const corpo = document.querySelector('#tabelaObservacoes tbody');
  const linha = corpo.insertRow();
  linha.dataset.identificador = obs.identificador;
  if (destacar) linha.classList.add('destaque');

  [obs.identificador, obs.orbital_sector, obs.solar_cycle_phase].forEach((texto) => {
    linha.insertCell().textContent = texto;
  });
  CAMPOS_NUMERICOS.forEach((campo) => {
    const celula = linha.insertCell();
    celula.className = 'text-end';
    celula.textContent = formatarNumero(obs[campo.nome]);
  });
  linha.insertCell().appendChild(criarSeloRisco(obs.risk_level));

  const celulaRemover = linha.insertCell();
  celulaRemover.className = 'text-center';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'btn btn-sm btn-outline-danger btn-remover';
  botao.title = `Remover ${obs.identificador}`;
  botao.innerHTML = '<i class="bi bi-trash"></i>';
  botao.addEventListener('click', () => pedirConfirmacaoRemocao(obs.identificador));
  celulaRemover.appendChild(botao);
};

/*
  --------------------------------------------------------------------------------------
  Função para mostrar o resultado de uma observação (classificada ou buscada)
  --------------------------------------------------------------------------------------
*/
const mostrarResultado = (obs, titulo) => {
  const resultado = document.getElementById('resultado');
  resultado.replaceChildren();

  const cabecalho = document.createElement('p');
  cabecalho.className = 'text-body-secondary small mb-1';
  cabecalho.textContent = titulo;

  const identificador = document.createElement('h3');
  identificador.className = 'h5';
  identificador.textContent = obs.identificador;

  const risco = document.createElement('div');
  risco.className = 'my-3';
  risco.appendChild(criarSeloRisco(obs.risk_level, 'resultado-risco'));

  const dados = document.createElement('dl');
  dados.className = 'row small mb-0';
  const itens = [
    ['Setor orbital', obs.orbital_sector],
    ['Fase do ciclo solar', obs.solar_cycle_phase],
    ...CAMPOS_NUMERICOS.map((c) => [c.rotulo, formatarNumero(obs[c.nome])]),
    ['Classificada em', new Date(obs.data_insercao).toLocaleString('pt-BR')],
  ];
  itens.forEach(([rotulo, valor]) => {
    const dt = document.createElement('dt');
    dt.className = 'col-7 fw-normal text-body-secondary';
    dt.textContent = rotulo;
    const dd = document.createElement('dd');
    dd.className = 'col-5 mb-1';
    dd.textContent = valor;
    dados.append(dt, dd);
  });

  resultado.append(cabecalho, identificador, risco, dados);
};

/*
  --------------------------------------------------------------------------------------
  Função para classificar uma nova observação via requisição POST
  --------------------------------------------------------------------------------------
*/
const lerFormulario = () => {
  const observacao = {
    identificador: document.getElementById('identificador').value.trim(),
    orbital_sector: document.getElementById('orbital_sector').value,
    solar_cycle_phase: document.getElementById('solar_cycle_phase').value,
  };
  CAMPOS_NUMERICOS.forEach((campo) => {
    observacao[campo.nome] = Number(document.getElementById(campo.nome).value);
  });
  return observacao;
};

const postObservacao = async (observacao) => chamarApi('/observacao', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(observacao),
});

const classificar = async (evento) => {
  evento.preventDefault();
  const form = evento.target;
  const identificador = document.getElementById('identificador');
  identificador.value = identificador.value.trim();

  // Validação no navegador (obrigatórios, limites e inteiros) antes de chamar a API
  form.classList.add('was-validated');
  if (!form.checkValidity()) {
    mostrarAviso('Corrija os campos destacados no formulário.', 'warning');
    return;
  }

  const botao = document.getElementById('btnClassificar');
  botao.disabled = true;
  try {
    const resultado = await postObservacao(lerFormulario());
    mostrarResultado(resultado, 'Observação classificada');
    mostrarAviso(`Observação '${resultado.identificador}' classificada com risco ${RISCOS[resultado.risk_level]} (${resultado.risk_level}).`, 'success');
    form.reset();
    form.classList.remove('was-validated');
    await carregarLista(resultado.identificador);
  } catch (erro) {
    // 409: identificador repetido; 422: dados inválidos (com detalhes por campo)
    mostrarAviso(erro.message, erro.status === 409 ? 'warning' : 'danger', erro.detalhes);
  } finally {
    botao.disabled = false;
  }
};

const preencherExemplo = () => {
  const sufixo = Date.now().toString().slice(-5);
  document.getElementById('identificador').value = `SAT-EX-${sufixo}`;
  Object.entries(EXEMPLO).forEach(([campo, valor]) => {
    document.getElementById(campo).value = valor;
  });
};

/*
  --------------------------------------------------------------------------------------
  Função para buscar uma observação pelo identificador via requisição GET
  --------------------------------------------------------------------------------------
*/
const buscar = async (evento) => {
  evento.preventDefault();
  const identificador = document.getElementById('buscaIdentificador').value.trim();
  if (!identificador) {
    mostrarAviso('Informe o identificador a buscar.', 'warning');
    return;
  }
  try {
    const obs = await chamarApi(`/observacao?identificador=${encodeURIComponent(identificador)}`);
    mostrarResultado(obs, 'Observação encontrada');
    document.getElementById('avisos').replaceChildren();
  } catch (erro) {
    mostrarAviso(erro.message, erro.status === 404 ? 'warning' : 'danger', erro.detalhes);
  }
};

/*
  --------------------------------------------------------------------------------------
  Funções para remover uma observação via requisição DELETE, após confirmação
  --------------------------------------------------------------------------------------
*/
const pedirConfirmacaoRemocao = (identificador) => {
  identificadorParaRemover = identificador;
  document.getElementById('idRemover').textContent = identificador;
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalRemover')).show();
};

const removerObservacao = async () => {
  const identificador = identificadorParaRemover;
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalRemover')).hide();
  try {
    const resposta = await chamarApi(`/observacao?identificador=${encodeURIComponent(identificador)}`, {
      method: 'DELETE',
    });
    mostrarAviso(resposta.message, 'success');
    await carregarLista();
  } catch (erro) {
    mostrarAviso(erro.message);
  }
};

/*
  --------------------------------------------------------------------------------------
  Carregamento inicial: opções do formulário, lista de observações e eventos
  --------------------------------------------------------------------------------------
*/
document.addEventListener('DOMContentLoaded', () => {
  carregarOpcoes();
  carregarLista();

  const form = document.getElementById('formObservacao');
  form.addEventListener('submit', classificar);
  form.addEventListener('reset', () => form.classList.remove('was-validated'));
  document.getElementById('btnExemplo').addEventListener('click', preencherExemplo);
  document.getElementById('formBusca').addEventListener('submit', buscar);
  document.getElementById('btnAtualizar').addEventListener('click', () => carregarLista());
  document.getElementById('btnConfirmarRemocao').addEventListener('click', removerObservacao);
});
