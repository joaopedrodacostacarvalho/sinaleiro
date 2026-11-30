# Sinaleiro

Repositório monorepo do projeto **Sinaleiro** (Metrorec Colaborativo). Plataforma colaborativa para reportar e acompanhar em tempo real a situação das linhas, estações e trens do Metrô do Recife.

- **Aplicação Web (Produção):** `https://sinaleiro.web.app` (ou `https://metrorec-colaborativo.web.app`)
- **API REST (Produção):** `https://sinaleiro.onrender.com/v1`

## Arquitetura do Projeto

Este projeto utiliza a estrutura de **npm workspaces** para gerenciar o backend, o frontend e os contratos compartilhados de forma centralizada, orquestrados localmente via **Docker** e implantados em nuvem gratuita (**Firebase Hosting**, **Render** e **Neon PostgreSQL**).

```text
sinaleiro/
├── .github/
│   └── workflows/
│       └── ci.yml              # Pipeline de CI (API: lint, build, unit/E2E · Web: lint, tsc, build)
├── apps/
│   ├── api/                    # Backend principal construído com NestJS (/v1)
│   │   ├── src/
│   │   │   ├── auth/           # Firebase Admin SDK, AuthService e FirebaseAuthGuard
│   │   │   ├── common/         # Utilitários compartilhados (Haversine, CacheService, CORS e filtros)
│   │   │   ├── database/       # Configuração TypeORM (com SSL), migrations versionadas e catálogo Metrorec
│   │   │   ├── estacoes/       # Domínio, entidade, DTOs e proximidade geográfica (Haversine)
│   │   │   ├── health/         # Endpoint de healthcheck (/v1/health) para contêineres e Render
│   │   │   ├── linhas/         # Domínio, entidades e DTOs de Linhas e Sentidos
│   │   │   ├── observability/  # Métricas internas e registro de eventos
│   │   │   ├── reportes/       # Reportes, confirmações/refutações, regras anti-abuso, SSE e StatusService (/v1/mapa)
│   │   │   ├── reputacao/      # Cálculo de pesos e atualização transacional de reputação
│   │   │   ├── trens/          # Domínio, heurística de matching de trem e trens ativos
│   │   │   ├── usuarios/       # Domínio, entidade e DTOs de Usuários
│   │   │   ├── app.module.ts   # Módulo raiz (TypeORM, Throttler e módulos de domínio)
│   │   │   └── main.ts         # Bootstrap (URI versioning /v1, ValidationPipe, Helmet, CORS + Swagger)
│   │   ├── test/               # Fixtures compartilhadas e suíte E2E (Vitest + Supertest)
│   │   └── Dockerfile          # Imagem multi-stage Docker (Node 24 Alpine: development & production)
│   └── web/                    # Frontend SPA construído com React 19, Vite, Material UI e Leaflet
│       ├── public/
│       │   └── sinaleiro-logo.png # Identidade visual e favicon da aplicação
│       ├── src/
│       │   ├── api/            # Cliente HTTP tipado, endpoints de mapa/reportes e contratos
│       │   ├── auth/           # Firebase Client SDK (Google + E-mail/Senha), AuthContext e rotas protegidas
│       │   ├── components/     # MapaMetrorec, SinaleiroAppBar, DrawerReporte, FiltroLinhasBar e StatusIcon
│       │   ├── constants/      # Tokens visuais, cores institucionais e mapeamento de status
│       │   ├── hooks/          # Geolocalização, estações próximas e stream em tempo real (useMapaRealtime)
│       │   ├── pages/          # Tela principal interativa (Home) e autenticação (Login/Cadastro)
│       │   └── main.tsx        # Ponto de entrada da aplicação React
│       └── Dockerfile          # Configuração da imagem Docker do frontend
├── packages/
│   └── types/                  # Pacote compartilhado (@sinaleiro/types)
│       └── src/                # Enums e interfaces globais do domínio
├── .env                        # Variáveis de ambiente locais (ignorado pelo Git)
├── .env.example                # Modelo de variáveis de ambiente locais (API + Firebase Web)
├── .env.production.example     # Modelo de variáveis de ambiente para produção (Render + Firebase)
├── .firebaserc                 # Vínculo com o projeto Firebase (metrorec-colaborativo)
├── firebase.json               # Configuração de deploy e cache do Firebase Hosting
├── docker-compose.yml          # Orquestração local (PostgreSQL + API + Web)
├── docker-compose.prod.yml     # Orquestração self-hosted com Nginx
└── package.json                # Configuração raiz do npm workspaces

```

## Tecnologias Utilizadas

### Backend (`apps/api`)

* **Runtime:** Node.js 24 (Alpine Linux)
* **Framework:** NestJS (TypeScript / ES Modules) com versionamento de URI (`/v1`)
* **Banco de Dados & ORM:** PostgreSQL 17 & TypeORM (migrations versionadas, SSL habilitado em produção e catálogo completo do Metrorec: Centro-1, Centro-2, Sul e ramais VLT)
* **Tempo Real:** Server-Sent Events (SSE) para propagação instantânea de novos reportes e confirmações no mapa
* **Autenticação:** Firebase Admin SDK (`firebase-admin/app` + `firebase-admin/auth`)
* **Segurança & Validação:** `helmet`, `@nestjs/throttler`, CORS configurável e `ValidationPipe` global (`class-validator` + `class-transformer`)
* **Documentação:** `@nestjs/swagger` + `swagger-ui-express` em `/api/docs` (desabilitado em produção via `ENABLE_SWAGGER=false`)
* **Testes & Qualidade:** Vitest (`vitest`), Supertest (E2E) & `oxlint` (`--type-aware`)

### Frontend (`apps/web`)

* **Framework & Bundler:** React 19 + Vite + TypeScript
* **Interface & Ícones:** Material UI (`@mui/material`) & Material Icons (`@mui/icons-material`)
* **Mapas & Geolocalização:** Leaflet (`leaflet` + `react-leaflet`) com tiles OpenStreetMap, marcadores com siglas oficiais das estações (`REC`, `JOA`, `COQ`, `JAB`, `CAJ`, etc.), anéis de baldeação e legenda flutuante
* **Autenticação Cliente:** Firebase Client SDK (`firebase/auth`) com suporte a **Conta Google** e **E-mail/Senha** (cadastro com confirmação de senha e login)

### Infraestrutura, Deploy & CI/CD

* **Hospedagem em Produção:**
* **Frontend:** Firebase Hosting
* **Backend API:** Render (Web Service Docker com healthcheck em `/v1/health`)
* **Banco de Dados:** Neon Serverless PostgreSQL (`sa-east-1`, conexão TLS/SSL)


* **Monorepo & Tipagem:** npm workspaces (`@sinaleiro/types`)
* **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)
* **Infraestrutura Local:** Docker & Docker Compose com volume compartilhado `types_dist` e healthchecks

## Pré-requisitos

Para rodar este projeto localmente, você precisa ter instalado em sua máquina:

* [Docker](https://docker.com) e [Docker Compose](https://docker.com)
* [Node.js 24+](https://nodejs.org) (caso queira compilar ou fazer deploy do frontend para o Firebase Hosting)
* Um projeto configurado no **Firebase Console** (credenciais de *Service Account* para a API, Web App SDK para o frontend e provedores **Google** e **E-mail/senha** habilitados em *Authentication*).

## Como Rodar o Projeto (Desenvolvimento)

1. **Clone o repositório:**
```bash
git clone [https://github.com/joaopedrodacostacarvalho/sinaleiro.git](https://github.com/joaopedrodacostacarvalho/sinaleiro.git)
cd sinaleiro

```


2. **Configure as variáveis de ambiente:**
Copie o arquivo de exemplo na raiz do projeto para criar o seu `.env` local:
```bash
cp .env.example .env

```


Preencha as variáveis do banco (`DB_*`), as credenciais de conta de serviço do Firebase (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) e as chaves públicas do cliente Web (`VITE_API_URL=http://localhost:3000/v1` e `VITE_FIREBASE_*`).
3. **Suba o ambiente completo com Docker Compose:**
Na raiz do projeto, execute:
```bash
docker compose up -d --build

```


> O Compose aguarda o PostgreSQL (`sinaleiro_db`) e a API (`backend_api_dev`) ficarem `healthy` antes de liberar o servidor Vite (`sinaleiro_web_dev`).


4. **Acesse os serviços locais:**
* **Aplicação Web (Mapa Colaborativo):** `http://localhost:5173`
* **API REST (`/v1`):** `http://localhost:3000/v1`
* **Healthcheck da API:** `http://localhost:3000/v1/health`
* **Documentação Swagger:** `http://localhost:3000/api/docs`



## Deploy em Produção

### Backend (`apps/api` no Render + Neon PostgreSQL)

1. Crie um banco PostgreSQL no **Neon** e habilite `DB_SSL=true`, `TYPEORM_SYNCHRONIZE=false` e `TYPEORM_MIGRATIONS_RUN=true`.
2. Crie um **Web Service** no **Render** apontando para a branch `main` com runtime **Docker** e `Dockerfile Path` igual a `apps/api/Dockerfile`.
3. Configure o **Health Check Path** como `/v1/health` e adicione as variáveis descritas em `.env.production.example` (`NODE_ENV=production`, `CORS_ORIGINS`, `DB_*`, `FIREBASE_*` e `ENABLE_SWAGGER=false`).

### Frontend (`apps/web` no Firebase Hosting)

1. Crie o arquivo local `apps/web/.env.production` (ignorado pelo Git) com `VITE_API_URL=https://sinaleiro.onrender.com/v1` e as chaves `VITE_FIREBASE_*` do projeto.
2. Compile o pacote de tipos, gere o bundle de produção e publique no Firebase Hosting:
```bash
npm run build -w packages/types && npm run build -w apps/web
npx firebase deploy --only hosting

```



## Documentação da API (Swagger)

Em ambiente de desenvolvimento (`ENABLE_SWAGGER=true`), a documentação é gerada automaticamente a partir dos decorators `@ApiProperty` e `@ApiTags`/`@ApiBearerAuth`.

* **UI interativa:** `http://localhost:3000/api/docs`
* **JSON OpenAPI:** `http://localhost:3000/api/docs-json`
* **Agrupamento por domínio:** `auth`, `usuarios`, `linhas`, `estacoes`, `trens`, `reportes`, `status`, `observability`, `health`
* **Esquema de autenticação:** `Bearer` nomeado `firebase-auth` (ID Token emitido pelo Firebase Authentication)

## Autenticação e Autorização

A autenticação é delegada ao **Firebase Authentication** (suportando **Conta Google**, **E-mail/Senha** e **Custom Token** restrito ao ambiente de desenvolvimento). O backend **não armazena senhas** nem sessões próprias — ele valida o ID Token JWT em cada requisição protegida.

* **`FirebaseAuthGuard`** (`apps/api/src/auth/firebase-auth/firebase-auth.guard.ts`) valida o header `Authorization: Bearer <idToken>` via `AuthService.verifyToken`.
* Após validar, o guard chama `UsuariosService.findOrCreateFromFirebase(decodedToken)`, sincronizando o perfil no PostgreSQL e injetando a entidade completa em `request.user`.
* Use o decorator **`@CurrentUser()`** para acessar o usuário autenticado no controller (aceita `@CurrentUser()` ou `@CurrentUser('id')`).
* `UsuariosModule` e `ReputacaoModule` estão marcados como `@Global` e disponíveis em toda a aplicação.

**Rotas protegidas atualmente:**

| Controller | Proteção |
| --- | --- |
| `UsuariosController` | **Todas as rotas** (guard no nível do controller) |
| `LinhasController` | `POST`, `PATCH`, `DELETE` |
| `EstacoesController` | `POST`, `PATCH`, `DELETE` |
| `TrensController` | `POST`, `PATCH`, `DELETE` |
| `ReportesController` | `POST /v1/reportes`, `POST /v1/reportes/:id/confirmacoes`, `PATCH`, `DELETE` |

Os endpoints `GET` de listagem, proximidade (`GET /v1/estacoes/proximas`), trens ativos (`GET /v1/trens/ativos`), stream SSE e status agregado (`GET /v1/estacoes/:id/status`, `GET /v1/linhas/:id/status`, `GET /v1/trens/:id/status`, `GET /v1/mapa`) permanecem públicos para permitir consulta anônima.

## Validação de Dados

A validação é centralizada no **`ValidationPipe` global** configurado em `main.ts`:

```typescript
new ValidationPipe({
  whitelist: true,              // remove campos não declarados no DTO
  forbidNonWhitelisted: true,   // rejeita requisições com campos extras
  transform: true,              // converte tipos automaticamente
  transformOptions: { enableImplicitConversion: true },
});

```

## Comandos Úteis

* **Rodar lint, build e testes da API:**
```bash
npm run lint --workspace=apps/api
npm run build --workspace=apps/api
npm test --workspace=apps/api
npm run test:e2e --workspace=apps/api

```


* **Rodar lint, verificação de tipos e build do Frontend Web:**
```bash
npm run lint --workspace=@sinaleiro/web
npx tsc --noEmit -p apps/web/tsconfig.app.json
npm run build --workspace=@sinaleiro/web

```


* **Parar os contêineres (mantendo os dados do banco):**
```bash
docker compose down

```


* **Visualizar logs dos serviços em tempo real:**
```bash
docker compose logs -f api
docker compose logs -f web
docker compose logs -f db

```


* **Recompilar o pacote compartilhado `@sinaleiro/types`:**
```bash
npm run build --workspace=@sinaleiro/types

```



## Status do Projeto

* [x] Estrutura base do Monorepo (`npm workspaces`)
* [x] Ambiente Docker de desenvolvimento (PostgreSQL 17 + API NestJS + Frontend React/Vite com healthchecks e volume compartilhado `types_dist`)
* [x] Pacote de tipos compartilhados (`@sinaleiro/types`)
* [x] Módulo de Autenticação com Firebase Admin SDK modular (`firebase-admin/app` + `firebase-admin/auth`) e Guard de rotas
* [x] Modelagem e Entidades TypeORM (`Usuario`, `Linha`, `LinhaSentido`, `Estacao`, `Trem`, `Reporte`, `ConfirmacaoReporte`)
* [x] Migrations versionadas, suporte a conexão TLS/SSL e catálogo completo das linhas e estações do Metrorec (Centro-1, Centro-2, Sul e ramais VLT)
* [x] Documentação automática da API com Swagger em `/api/docs` (condicional via `ENABLE_SWAGGER`) e versionamento `/v1`
* [x] `ValidationPipe` global com `whitelist`, `forbidNonWhitelisted` e `transform`
* [x] CORS configurável por ambiente, Helmet, rate limiting global por IP (`@nestjs/throttler`) e endpoint `/v1/health`
* [x] Sistema de reputação (`ReputacaoService`) com função degrau, piso (`-50`) e atualização transacional
* [x] Regras de criação de reporte: anti-duplicata (5 min), rate limit (10/hora), cooldown pós-refutação (15 min), geolocalização soft (≤ 2 km) e bloqueio de trem em estação `FECHADA`
* [x] Validação cruzada do `tipo` do reporte (`assertAlvoCoerente` + `@Check('reporte_alvo_unico')`)
* [x] Expiração preguiçosa (*lazy*) de reportes (30 min Estação/Linha, 5 min Trem) e renovação por reconfirmação
* [x] Endpoint de confirmação/refutação de reporte (`POST /v1/reportes/:id/confirmacoes`) com limiares por tipo e validação geográfica
* [x] Cálculo de status efetivo (`StatusService`) com agregação ponderada, desempate por gravidade, derivação de linha, cache de 30s, SSE e payload agregado (`GET /v1/mapa`)
* [x] Estimativa de estações mais próximas via Haversine (`GET /v1/estacoes/proximas`) e heurística de matching de trem (`GET /v1/trens/ativos`)
* [x] Suíte de testes unitários (Vitest), testes E2E (Supertest + PostgreSQL) e análise estática (`oxlint`)
* [x] Aplicação Frontend Web (`apps/web`) com React 19, Material UI, Leaflet/OpenStreetMap, traçado de ramais/baldeações, identidade visual própria e envio/validação comunitária em tempo real
* [x] Fluxo completo de autenticação do passageiro com **Conta Google** e **E-mail/Senha** (cadastro com confirmação de senha e login)
* [x] Pipeline CI no GitHub Actions (`.github/workflows/ci.yml`) validando API e Web
* [x] Deploy completo em produção (**Firebase Hosting** + **Render** + **Neon PostgreSQL**) e configuração `docker-compose.prod.yml` com Nginx
