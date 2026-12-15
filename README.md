# CELC Finanças

![Projeto concluído](https://img.shields.io/badge/status-projeto%20conclu%C3%ADdo-218838)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-316192?logo=postgresql&logoColor=white)

**CELC Finanças** é um sistema web de gestão financeira e cadastral desenvolvido para a **Comunidade Evangélica Luterana de Criciúma (CELC)**. A plataforma reúne em um só lugar o controle de receitas e despesas, o cadastro de membros, o acompanhamento de saldos e a geração de informações para consulta e prestação de contas.

O projeto foi concluído com foco nas rotinas de uma organização comunitária: registrar movimentações com clareza, encontrar informações rapidamente e apoiar decisões financeiras com dados organizados.

## Visão geral

O sistema conecta uma interface responsiva em React a uma API em Node.js e Express, que valida as operações e persiste os dados em PostgreSQL no Supabase. As áreas financeiras e cadastrais compartilham os mesmos registros, permitindo consultar lançamentos, associá-los a membros quando necessário e analisar resultados por período, categoria, status e origem.

### Objetivos

- Centralizar as informações financeiras e cadastrais da CELC.
- Organizar o acompanhamento de entradas, saídas, vencimentos e pagamentos.
- Facilitar a consulta dos saldos em banco e em dinheiro.
- Apoiar a análise e a prestação de contas por meio de gráficos e relatórios.
- Reduzir tarefas repetitivas com filtros, paginação e importação de planilhas.

## Módulos da aplicação

| Módulo | O que oferece |
| --- | --- |
| **Contas** | Cadastro, edição, consulta e remoção de receitas e despesas; filtros por classificação, categoria, forma de pagamento, status, origem e vencimento; atualização de status; paginação e vínculo opcional com membro. |
| **Importação de contas** | Importação em lote de arquivos `.xlsx` e `.csv`, com validação linha a linha, retorno das contas criadas e indicação detalhada das linhas que precisam de correção. |
| **Membros** | Cadastro e manutenção de dados pessoais e familiares, com validação de CPF, pesquisa e filtros cadastrais. |
| **Gráficos** | Comparação mensal de receitas, despesas e meta de arrecadação; distribuição por categoria para receitas e despesas; filtros por ano e origem e opção entre data de pagamento e data de vencimento nos gráficos de distribuição. |
| **Relatórios** | Resumos de receitas e despesas pagas, saldos, pendências, agrupamentos e listagens. A exportação em PDF permite selecionar o conteúdo, definir período e filtros e incluir os gráficos de distribuição. |
| **Configurações** | Definição dos saldos iniciais em banco e dinheiro e da meta de arrecadação. |
| **Acesso** | Autenticação da equipe responsável, sessão persistente opcional e proteção das áreas internas. |

## Fluxos de uso

### Registrar e acompanhar uma movimentação

Uma conta registra nome, classificação, categoria, valor, forma de pagamento, status, origem e datas de vencimento e pagamento. O vínculo com um membro é opcional e pode ser atualizado depois do cadastro. Os filtros e a paginação ajudam a localizar lançamentos sem perder a leitura tabular.

As categorias financeiras contempladas incluem dízimos, ofertas, transferências e despesas administrativas, de energia, limpeza, água e subsídio pastoral. Os status distinguem contas **Pagas**, **Pendentes** e **Atrasadas**.

### Importar lançamentos de uma planilha

A importação aceita arquivos `.xlsx` e `.csv` com cabeçalhos definidos pelo sistema. Valores monetários em formato brasileiro e datas `DD/MM/AAAA` são interpretados, assim como células de data nativas do Excel. Cada linha é validada de forma independente: registros válidos são importados mesmo quando outras linhas apresentam erros. As novas contas ficam disponíveis para revisão e edição, inclusive para associar membros.

### Analisar receitas e despesas

Os gráficos apresentam a evolução mensal das receitas e despesas e a distribuição das movimentações por categoria. O usuário pode filtrar ano e origem e alternar os gráficos de distribuição entre **Data de pagamento**, para consultar o realizado, e **Data de vencimento**, para acompanhar compromissos e previsão.

### Gerar um relatório financeiro

O relatório permite informar título, período, classificação, categorias, status, forma de pagamento e origem. Também permite ocultar nomes de membros. As seções financeiras e os gráficos de distribuição podem ser escolhidos antes de gerar um PDF com cabeçalho, rodapé, valores em reais, tabelas paginadas e resumo dos filtros aplicados.

## Regras financeiras e dados

O modelo de dados relaciona três áreas principais:

- **Membros:** nome, CPF, data de nascimento, estado civil, sexo, telefone e quantidade de filhos.
- **Contas:** classificação (`Receita` ou `Despesa`), categoria, valor, forma de pagamento, status, origem, datas e referência opcional a um membro.
- **Configurações:** saldos iniciais de banco e dinheiro e meta de arrecadação.

Os indicadores do resumo financeiro da tela de relatórios consideram apenas contas pagas: receitas, despesas e resultado líquido. Os saldos exibidos combinam os valores iniciais configurados com as movimentações pagas, separando dinheiro das demais formas de pagamento. Pendências e atrasos são apresentados como grupos próprios para não confundir valores em aberto com valores realizados.

Na importação, uma conta pendente com vencimento anterior à data atual pode ser classificada como atrasada. Datas inválidas e valores incompatíveis são apontados na linha correspondente, sem cancelar as demais linhas válidas.

## Interface e experiência de uso

A interface segue a identidade visual da CELC, com uma paleta sóbria de tons escuros, dourados, verdes e neutros. O desenho privilegia leitura de valores, hierarquia clara e operações frequentes.

- Layout responsivo para computadores e celulares, com navegação móvel inferior.
- Tabelas preservam suas colunas e usam rolagem horizontal em telas estreitas.
- Modais seguem uma estrutura consistente, com conteúdo rolável, ações claras e adaptação para folhas inferiores no celular.
- Confirmações e resultados de operações usam diálogos visuais integrados à aplicação.
- Transições curtas com `motion` dão retorno visual às mudanças de estado e respeitam preferência por movimento reduzido.
- Valores monetários, saldos positivos ou negativos, datas e status recebem apresentação adequada à leitura financeira.

## Arquitetura

O código está separado em duas aplicações integradas:

```text
.
├── backend/
│   └── src/
│       ├── config/       # conexão com PostgreSQL
│       ├── controllers/  # entrada e resposta HTTP
│       ├── middlewares/  # autenticação e tratamento compartilhado
│       ├── models/       # persistência e consultas
│       ├── routes/       # endpoints da API
│       ├── schemas/      # validações de dados
│       └── services/    # regras de negócio e importação
├── frontend/
│   └── src/
│       ├── components/   # layout, modais e controles reutilizáveis
│       ├── hooks/        # estado e lógica compartilhada
│       ├── routes/       # telas e áreas da aplicação
│       ├── services/     # comunicação HTTP
│       └── utils/        # formatação e geração de PDF
├── celc-financas.sql
└── vercel.json
```

O fluxo do backend segue as responsabilidades de rota, controller, service, model e schema: as rotas encaminham as requisições, os controllers coordenam as respostas, services concentram operações de negócio, models acessam o banco e schemas validam os dados recebidos. No front-end, as telas são organizadas por área funcional e compartilham componentes, hooks, serviços e utilitários.

### Tecnologias

| Área | Tecnologias |
| --- | --- |
| Interface | React, Vite, React Router, Axios, Recharts, Motion e Lucide React |
| Relatórios | jsPDF e jsPDF-AutoTable |
| API | Node.js, Express, Zod, Multer, XLSX, JWT e bcryptjs |
| Persistência | PostgreSQL, acessado com `pg` e hospedado no Supabase |
| Hospedagem | Configuração de frontend, backend e rotas de API em `vercel.json` |

## Segurança e privacidade

- As áreas financeiras e cadastrais são protegidas por autenticação validada no backend.
- A sessão utiliza token JWT em cookie HTTP-only, reduzindo sua exposição ao JavaScript da página.
- As senhas armazenadas são comparadas com hashes bcrypt.
- Dados de entrada passam por validação com Zod e limites de requisição protegem a API e o login.
- A importação limita o tamanho dos arquivos e valida valores antes de persistir cada linha.
- A exportação de relatórios permite ocultar os nomes de membros nas movimentações.

## Telas e navegação

- **Login:** autenticação, opção “Lembrar de mim” e acesso responsivo com identidade visual da comunidade.
- **Contas:** consulta e manutenção dos lançamentos financeiros e importação de planilhas.
- **Membros:** consulta, cadastro, edição, filtros e manutenção de informações cadastrais.
- **Relatórios:** indicadores financeiros, consulta por período e exportação de documentos PDF.
- **Gráficos:** visualizações para comparação e distribuição de receitas e despesas.
- **Configurações:** valores iniciais e meta de arrecadação usados nos indicadores financeiros.

## Resultado do projeto

O CELC Finanças entrega uma ferramenta integrada para registrar, revisar e analisar a movimentação financeira da comunidade. A combinação entre cadastro de membros, contas, saldos, filtros, importação em lote, gráficos e relatórios reduz a dispersão das informações e facilita a consulta nas rotinas administrativas.

**Status:** projeto finalizado.

## Licença

Este repositório não declara uma licença de distribuição. A reutilização ou redistribuição do código deve ser alinhada com os responsáveis pelo projeto.
