# CELC Finanças

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-c9a227)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-316192?logo=postgresql&logoColor=white)

Sistema web de gestão financeira da **Comunidade Evangélica Luterana de Criciúma (CELC)**. A aplicação reúne cadastro de membros, controle de receitas e despesas, consulta de saldos e ferramentas de análise para apoiar as rotinas administrativas da comunidade.

O projeto está em desenvolvimento. Consulte a seção de banco de dados antes de preparar um ambiente novo: o arquivo SQL incluído ainda precisa ser alinhado ao modelo usado pelo backend.

## Funcionalidades

- **Contas:** cadastro, edição, exclusão, vínculo opcional com membros, atualização de status, filtros e paginação.
- **Importação em lote:** leitura de planilhas `.xlsx` e `.csv`, com resultado individual por linha e indicação de erros. O arquivo enviado pode ter até 5 MB.
- **Membros:** cadastro e manutenção de dados, incluindo validação de CPF e informações cadastrais.
- **Saldos e configurações:** consulta de saldos em banco e dinheiro, valores iniciais e meta de arrecadação.
- **Gráficos:** comparação mensal de receitas e despesas e distribuição por categoria, com filtros de período e origem.
- **Relatórios:** consulta de movimentações e exportação de PDF com período, filtros, informações selecionadas e gráficos de distribuição.
- **Acesso protegido:** login com sessão em cookie HTTP-only, opção “Lembrar de mim” e rotas privadas.
- **Experiência responsiva:** navegação adaptada a dispositivos móveis, tabelas com rolagem horizontal e formulários em modais responsivos.

## Tecnologias

| Camada | Tecnologias principais |
| --- | --- |
| Front-end | React 19, Vite 8, React Router, Axios, Recharts, Motion, Lucide React, jsPDF e jsPDF-AutoTable |
| Back-end | Node.js, Express 5, PostgreSQL (`pg`), Zod, JWT, bcrypt, Multer e XLSX |
| Banco de dados | PostgreSQL hospedado no Supabase |
| Implantação | Configuração de serviços e rewrites para Vercel em `vercel.json` |

## Estrutura do repositório

```text
.
├── backend/
│   ├── src/
│   │   ├── config/       # conexão com PostgreSQL
│   │   ├── controllers/  # tratamento das requisições
│   │   ├── middlewares/  # autenticação e controles HTTP
│   │   ├── models/       # consultas e acesso a dados
│   │   ├── routes/       # endpoints da API
│   │   ├── schemas/      # validação dos dados
│   │   └── services/     # regras de negócio e importação
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/   # layout e componentes reutilizáveis
│   │   ├── hooks/        # estado e lógica compartilhada
│   │   ├── routes/       # telas da aplicação
│   │   ├── services/     # cliente HTTP
│   │   └── utils/        # utilitários, incluindo exportação PDF
│   └── package.json
├── celc-financas.sql
└── vercel.json
```

## Requisitos

- Node.js **20.19 ou superior** (ou **22.12 ou superior**) e npm. Essas versões atendem ao Vite 8 usado no front-end.
- Uma instância PostgreSQL. O projeto usa Supabase, mas o backend conecta via `DATABASE_URL` do PostgreSQL.
- Um esquema de banco compatível com as consultas atuais do backend.

Confira a versão instalada:

```bash
node --version
npm --version
```

## Configuração local

Use dois terminais, um para cada serviço.

### 1. Banco de dados

Crie um projeto PostgreSQL/Supabase e prepare as tabelas e tipos usados pelo backend. O arquivo `celc-financas.sql` contém dados de exemplo, mas **não representa atualmente o esquema completo da aplicação**: por exemplo, a tabela de contas usa `status` onde o backend espera `status_conta`, não define a coluna `origem` e tem um erro de sintaxe na declaração das colunas. A tabela de configurações também não inclui `meta_arrecadacao`, usada pelo código atual.

Por isso, revise e alinhe o SQL ao modelo de `backend/src/models/` e aos schemas de `backend/src/schemas/` antes de executá-lo em um banco novo. Não aplique o script sem revisão. Ele também contém uma conta de administrador e registros de demonstração; remova ou substitua os dados de exemplo em qualquer ambiente compartilhado.

### 2. Back-end

Crie `backend/.env`:

```dotenv
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://USUARIO:SENHA@HOST:PORTA/BANCO
JWT_SECRET=use-um-segredo-aleatorio-longo
FRONTEND_URL=http://localhost:5173
```

Use a URI de conexão PostgreSQL fornecida pelo Supabase (ou pela sua instância PostgreSQL). Se a senha tiver caracteres especiais, codifique-os para uso em uma URL. Mantenha `.env` fora do controle de versão e não compartilhe credenciais.

Instale as dependências e inicie o servidor:

```bash
cd backend
npm install
npm run dev
```

O servidor Express ficará em `http://localhost:3000`. A rota `GET /` retorna uma mensagem simples para confirmar que a API está ativa. As rotas de negócio usam o prefixo `/api`.

### 3. Front-end

Crie `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

Instale as dependências e inicie o Vite:

```bash
cd frontend
npm install
npm run dev
```

Abra a URL local exibida pelo Vite (normalmente `http://localhost:5173`). O backend aceita a origem configurada em `FRONTEND_URL`; em produção, configure essa variável com a origem publicada do front-end.

## Rotas da aplicação

| Caminho | Tela | Acesso |
| --- | --- | --- |
| `/login` | Autenticação | Público |
| `/contas` | Contas e importação | Autenticado |
| `/membros` | Cadastro de membros | Autenticado |
| `/relatorios` | Relatórios e exportação PDF | Autenticado |
| `/graficos` | Gráficos financeiros | Autenticado |
| `/configuracoes` | Saldos iniciais e meta | Autenticado |

## API

A URL base local é `http://localhost:3000/api`. As rotas de contas e membros exigem sessão autenticada. O cliente front-end envia cookies com `withCredentials`.

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `POST` | `/auth/login` | Inicia sessão |
| `GET` | `/auth/session` | Consulta a sessão atual |
| `POST` | `/auth/logout` | Encerra a sessão |
| `GET`, `POST` | `/membros` | Lista ou cadastra membros |
| `GET`, `PUT`, `DELETE` | `/membros/:id` | Consulta, atualiza ou remove um membro |
| `GET`, `POST` | `/contas` | Lista ou cadastra contas |
| `GET`, `PUT`, `DELETE` | `/contas/:id` | Consulta, atualiza ou remove uma conta |
| `PATCH` | `/contas/:id/status` | Atualiza o status de uma conta |
| `POST` | `/contas/importar` | Importa planilha `.xlsx` ou `.csv` (`multipart/form-data`, campo `arquivo`) |
| `GET` | `/contas/dashboard/saldos` | Consulta os saldos calculados |
| `GET`, `PUT` | `/contas/configuracoes` | Consulta ou atualiza configurações financeiras |
| `GET` | `/contas/graficos/mes` | Consulta dados mensais para gráficos |

## Scripts de desenvolvimento

### Front-end (`frontend/`)

```bash
npm run dev       # servidor de desenvolvimento Vite
npm run build     # compilação de produção
npm run preview   # pré-visualização da compilação
npm run lint      # análise estática Oxlint
```

### Back-end (`backend/`)

```bash
npm run dev       # servidor Express com reinício via Nodemon
```

O `package.json` do backend ainda não define uma suíte de testes (`npm test` é apenas um placeholder).

## Implantação

O arquivo `vercel.json` descreve o front-end Vite e o serviço Express, incluindo os rewrites de `/api`. Configure no provedor os valores de `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL` e, quando necessário, `VITE_API_URL`. Nunca inclua segredos em variáveis `VITE_*`: elas são incorporadas aos arquivos públicos do front-end.

## Segurança e dados

- As senhas dos usuários são verificadas com bcrypt e a sessão usa JWT em cookie HTTP-only.
- As rotas privadas verificam o cookie de sessão no backend; não confie apenas no bloqueio visual do front-end.
- As rotas de login e a API possuem limites de requisições.
- Use uma chave `JWT_SECRET` forte e diferente por ambiente, credenciais de banco com privilégio mínimo e HTTPS em produção.
- Não use os registros e credenciais de demonstração do SQL em produção.

## Contribuição

1. Crie uma branch para a alteração.
2. Mantenha as validações, contratos da API e o comportamento existente das telas.
3. Execute `npm run lint` e `npm run build` no front-end antes de abrir uma contribuição.
4. Descreva mudanças de esquema e variáveis de ambiente necessárias.

## Licença

O repositório não declara uma licença de distribuição. Consulte os responsáveis pelo projeto antes de reutilizar ou redistribuir o código.
