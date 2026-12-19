# Telemetria Geomagnética

Projeto de Front-End para a disciplina de Qualidade de Software do curso de Pós-Graduação em Engenharia
de Software de 2026 da Universidade PUC-Rio.

Página única, em HTML, CSS e JavaScript puros, com layout em [Bootstrap 5](https://getbootstrap.com/),
que consome a API do back-end
[backend-mvp-qualidade-software](https://github.com/jonathan-greco/backend-mvp-qualidade-software).

## Modelo de Machine Learning

A página envia os dados de uma observação de telemetria de satélite para a API, que devolve o nível de
risco geomagnético previsto (**Low**, **Moderate**, **High** ou **Critical**). A previsão é feita por um
modelo treinado no projeto de Machine Learning do back-end:

- **Notebook:** [satellite_risk_classification.ipynb](https://github.com/jonathan-greco/backend-mvp-qualidade-software/blob/main/MachineLearning/notebooks/satellite_risk_classification.ipynb)
  ([abrir no Google Colab](https://colab.research.google.com/github/jonathan-greco/backend-mvp-qualidade-software/blob/main/MachineLearning/notebooks/satellite_risk_classification.ipynb)),
  com análise exploratória, comparação de KNN, Árvore de Classificação, Naive Bayes e SVM, otimização de
  hiperparâmetros e exportação do modelo.
- **Modelo embarcado na API:** Árvore de Classificação (`max_depth=10`, `min_samples_leaf=30`), exportada
  como pipeline completo (pré-processamento + modelo) em
  [`MachineLearning/pipelines/satellite_risk_pipeline.pkl`](https://github.com/jonathan-greco/backend-mvp-qualidade-software/blob/main/MachineLearning/pipelines/satellite_risk_pipeline.pkl).
  No conjunto de teste, tem acurácia de 0,736 e F1-macro de 0,469.
- **Dataset:** [Satellite Geomagnetic Risk & Anomalies (2027)](https://www.kaggle.com/datasets/muhammadahmeddata/satellite-geomagnetic-risk-and-anomalies-2027/data),
  do Kaggle (licença Apache 2.0), com 15.000 observações sintéticas.

Os detalhes do treinamento e dos resultados estão no
[README do Machine Learning](https://github.com/jonathan-greco/backend-mvp-qualidade-software/blob/main/MachineLearning/README.md).

## O que a página faz

| Funcionalidade | Rota da API |
| --- | --- |
| Monta as listas de seleção e os limites dos campos numéricos | `GET /opcoes` |
| Classifica uma nova observação e mostra o nível de risco previsto pelo modelo | `POST /observacao` |
| Lista as observações já classificadas | `GET /observacoes` |
| Mostra uma observação no quadro **Resultado** ao clicar no identificador na tabela | `GET /observacao?identificador=` |
| Remove uma observação (com confirmação) | `DELETE /observacao?identificador=` |

Outros detalhes:

- Os campos são validados no navegador (obrigatórios, faixas numéricas e inteiros) antes de chamar a API.
- Os erros da API aparecem na tela: identificador repetido (409), observação não encontrada (404) e
  dados inválidos (422, com a lista de campos com problema).
- Na tabela de observações, o identificador é um link que carrega os dados da observação no quadro **Resultado**.
- Os níveis de risco aparecem com cores: Baixo (Low), Moderado (Moderate), Alto (High) e Crítico (Critical).

## Como preencher o formulário

Todos os campos são obrigatórios. As listas de seleção e os limites dos campos numéricos vêm da própria
API (`GET /opcoes`), e a página avisa quando um valor está fora da faixa aceita.

| Campo | O que informar | Valores aceitos | Exemplo |
| --- | --- | --- | --- |
| Identificador | Código único da observação. Não pode repetir um identificador já cadastrado | Texto de 1 a 50 caracteres | `SAT-042-2027-03` |
| Setor orbital | Região da órbita em que o satélite estava na observação | Uma das 7 opções da lista (veja abaixo) | South Atlantic Anomaly (SAA) |
| Fase do ciclo solar | Momento do ciclo de atividade solar na observação | Uma das 4 opções da lista (veja abaixo) | Rising Activity Phase |
| Campo geomagnético (nT) | Intensidade do campo geomagnético, em nanoteslas | 20.000 a 55.000 | 24000 |
| Deslocamento do polo (km/ano) | Velocidade de deslocamento do polo magnético, em km por ano | 25 a 50 | 37.5 |
| Falhas de satélite no mês | Quantidade de falhas do satélite registradas no mês | Número inteiro de 0 a 20 | 6 |
| Desvio do sinal de GPS (m) | Desvio do sinal de GPS, em metros | 0 a 50 | 6.5 |
| Índice de radiação solar | Índice de fluxo de radiação solar | 0 a 100 | 70 |
| Vulnerabilidade da rede | Índice de vulnerabilidade da rede elétrica e de comunicação | 0 a 100 | 65 |

**Setores orbitais:**

- Antarctic High-Radiation Zone: zona de alta radiação sobre a Antártida
- Arctic High-Latitude Auroral Oval: oval auroral em altas latitudes do Ártico
- Equatorial Ionospheric Anomaly Belt: faixa da anomalia ionosférica equatorial
- Mid-Latitude Standard Sector: setor padrão de latitudes médias
- North Magnetic Pole Siberian Corridor: corredor siberiano do polo norte magnético
- Pacific Telemetry Blackout Void: região do Pacífico com perda de telemetria
- South Atlantic Anomaly (SAA): Anomalia Magnética do Atlântico Sul

**Fases do ciclo solar:**

- Quiet Baseline: atividade solar calma, em nível de referência
- Solar Minimum Transition: transição para o mínimo solar
- Rising Activity Phase: atividade solar em crescimento
- Geomagnetic Storm Peak: pico de tempestade geomagnética

Depois de clicar em **Classificar**, o risco previsto aparece no quadro **Resultado** e a observação entra
na tabela **Observações classificadas**.

## Estrutura

```
frontend-mvp-qualidade-software/
├── index.html   # estrutura da página (Bootstrap via CDN)
├── styles.css   # ajustes visuais sobre o Bootstrap
├── scripts.js   # chamadas à API e manipulação da página
└── img/
    └── logo.svg # logotipo e ícone da aba
```
## Pré-requisito
Necessário que a [API Telemetria Geomagnética de Classificação de Riscos](https://github.com/jonathan-greco/backend-mvp-qualidade-software) esteja rodando em http://127.0.0.1:5000 com os endpoints.

## Como executar

Abra o arquivo `index.html` na raiz do diretório do projeto em algum navegador. Não há a necessidade de executá-lo algum serviço via terminal.


## Autor

* Jonathan Greco Leite [@jonathan-greco](https://www.github.com/jonathan-greco)

Repositório do projeto MVP da disciplina de Qualidade de Software (Front-End) de Pós-graduação de Engenharia de Software, em 2026, da PUC-Rio.
