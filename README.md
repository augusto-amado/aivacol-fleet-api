# Aivacol Fleet API

Backend do módulo de Gestão de Frota da Aivacol. A API oferece autenticação JWT e
CRUD completo de marcas, modelos e veículos, com SQL Server como fonte de verdade,
cache Redis para consultas de veículos, eventos no RabbitMQ e trilha de auditoria
no MongoDB.

## Stack

- Node.js 22 LTS e TypeScript em modo estrito
- NestJS 11 com módulos por domínio
- TypeORM 0.3 e SQL Server 2022
- JWT + Passport e senhas com bcrypt
- Redis com `ioredis`
- RabbitMQ com `amqplib`
- MongoDB com `mongoose`
- Jest e `ts-jest`
- Docker e Docker Compose

O TypeORM está configurado com `synchronize: false`. Toda alteração de schema deve
ser versionada em migration.

Node 22 continua atendendo ao requisito de Node.js 18+ do desafio e evita depender
de uma versão já fora de suporte. O NestJS 11 exige Node.js 20 ou superior.

## Execução rápida com Docker

Pré-requisitos: Docker Engine, Docker Compose v2 e pelo menos 2 GB de memória
disponível para o container do SQL Server.

```bash
cp .env.example .env
docker compose up --build
```

O Compose cria o banco `aivacol_fleet`, executa as migrations, aplica o seed
idempotente e inicia a API em `http://localhost:3000`.

Serviços expostos:

| Serviço | Endereço |
|---|---|
| API | `http://localhost:3000` |
| SQL Server | `localhost:1433` |
| Redis | `localhost:6379` |
| RabbitMQ | `localhost:5672` |
| RabbitMQ Management | `http://localhost:15672` (`aivacol` / `aivacol`) |
| MongoDB | `localhost:27017` |

Para encerrar:

```bash
docker compose down
```

Use `docker compose down -v` somente quando também quiser apagar os dados locais.

## Usuário padrão

O seed cria o seguinte usuário:

| Campo | Valor |
|---|---|
| nickname | `aivacol` |
| e-mail | `aivacol@aivacol.com` |
| senha | `aivacol123` |

A senha é armazenada somente como hash bcrypt, com cost factor 12. As credenciais
acima são exclusivamente para avaliação local.

## Execução local

Com Node.js 22+ e os serviços de infraestrutura disponíveis:

```bash
npm ci
cp .env.example .env
npm run migration:run
npm run seed
npm run start:dev
```

Para uma build de produção:

```bash
npm run build
npm start
```

## Migrations e seed

```bash
# Aplicar migrations pendentes
npm run migration:run

# Reverter a última migration
npm run migration:revert

# Popular usuário, marcas, modelos e veículos
npm run seed
```

O seed lê [`seed_vehicles.json`](./seed_vehicles.json), roda dentro de uma transação
e é idempotente: pode ser executado mais de uma vez sem duplicar registros.

## Testes e qualidade

```bash
npm test
npm run test:cov
npm run lint
npm run build
npm audit --omit=dev
```

Os testes unitários não abrem conexões. Repositórios TypeORM, Redis, mensageria e
auditoria são mocks, portanto `npm test` funciona sem SQL Server, Redis, RabbitMQ
ou MongoDB. O Jest exige no mínimo 90% de statements/linhas, 95% de funções e 75%
de branches nos arquivos de domínio selecionados.

O workflow em `.github/workflows/ci.yml` executa instalação reproduzível, lint,
build, cobertura e auditoria das dependências de produção em pushes e pull requests.

## Autenticação

Somente `POST /auth/login` e `GET /health` são públicos. Um `APP_GUARD` global
protege todas as outras rotas.

```bash
curl -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"aivacol@aivacol.com","password":"aivacol123"}'
```

Resposta:

```json
{
  "access_token": "<jwt>"
}
```

Nos exemplos seguintes, substitua `<jwt>` pelo token retornado.

## Endpoints

| Método | Rota | Descrição | Status de sucesso |
|---|---|---|---|
| `GET` | `/health` | Health check público | `200` |
| `POST` | `/auth/login` | Autenticar por e-mail e senha | `200` |
| `POST` | `/brands` | Criar marca | `201` |
| `GET` | `/brands` | Listar marcas | `200` |
| `GET` | `/brands/:id` | Consultar marca | `200` |
| `PATCH` | `/brands/:id` | Atualizar marca | `200` |
| `DELETE` | `/brands/:id` | Remover marca | `204` |
| `POST` | `/models` | Criar modelo associado a uma marca | `201` |
| `GET` | `/models` | Listar modelos | `200` |
| `GET` | `/models/:id` | Consultar modelo | `200` |
| `PATCH` | `/models/:id` | Atualizar modelo | `200` |
| `DELETE` | `/models/:id` | Remover modelo | `204` |
| `POST` | `/vehicles` | Registrar veículo | `201` |
| `GET` | `/vehicles` | Listar veículos (cacheado) | `200` |
| `GET` | `/vehicles/:id` | Consultar veículo (cacheado) | `200` |
| `PATCH` | `/vehicles/:id` | Atualizar veículo | `200` |
| `DELETE` | `/vehicles/:id` | Remover veículo | `204` |

Todos os DTOs usam whitelist. Campos desconhecidos geram `400 Bad Request`.
Parâmetros `:id` precisam ser UUID válido; o SQL Server usa UUID sequencial por
meio de `NEWSEQUENTIALID()`.

### Exemplos

Criar uma marca:

```bash
curl -X POST http://localhost:3000/brands \
  -H "Authorization: Bearer <jwt>" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Toyota"}'
```

Criar um modelo, usando o `id` da marca:

```bash
curl -X POST http://localhost:3000/models \
  -H "Authorization: Bearer <jwt>" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Corolla","brandId":"<brand-uuid>"}'
```

Registrar um veículo:

```bash
curl -X POST http://localhost:3000/vehicles \
  -H "Authorization: Bearer <jwt>" \
  -H 'Content-Type: application/json' \
  -d '{
    "licensePlate":"BRA2E19",
    "chassis":"9BWZZZ377VT004251",
    "renavam":"00123456789",
    "year":2023,
    "modelId":"<model-uuid>"
  }'
```

Atualizar e remover:

```bash
curl -X PATCH http://localhost:3000/vehicles/<vehicle-uuid> \
  -H "Authorization: Bearer <jwt>" \
  -H 'Content-Type: application/json' \
  -d '{"year":2024}'

curl -i -X DELETE http://localhost:3000/vehicles/<vehicle-uuid> \
  -H "Authorization: Bearer <jwt>"
```

## Regras de negócio

- Placa, chassi e Renavam são únicos.
- A placa é normalizada para maiúsculas e aceita o padrão brasileiro antigo ou
  Mercosul sem hífen.
- O chassi deve ter 17 caracteres e rejeita `I`, `O` e `Q`.
- Um modelo só pode ser criado para uma marca existente.
- O nome do modelo é único dentro de uma marca.
- Marcas com modelos e modelos com veículos não podem ser removidos.
- `created_by` vem do `sub` do JWT e nunca de dados enviados pelo cliente.
- Senhas são armazenadas com bcrypt (cost factor 12) e nunca retornadas nas
  consultas.
- Todas as escritas geram auditoria; escritas de veículos também geram evento.
- Violações concorrentes de unicidade ou chave estrangeira no SQL Server são
  traduzidas para `409 Conflict`, sem expor detalhes internos do banco.

## Cache e invalidação

As chaves usadas são:

- `vehicles:list`
- `vehicles:<uuid>`

Em um cache miss, a consulta vai ao SQL Server e o resultado é armazenado pelo TTL
definido em `REDIS_CACHE_TTL`. Criar, atualizar ou remover um veículo apaga
automaticamente a lista e a chave individual afetada. Falhas no Redis degradam para
consulta direta ao banco, sem indisponibilizar a API.

## Mensageria e auditoria resilientes

Operações de veículos publicam `vehicle.created`, `vehicle.updated` e
`vehicle.removed` no exchange tópico `fleet.events`. Todas as escritas de marcas,
modelos e veículos são persistidas em `audit_logs` no MongoDB.

Essas integrações são efeitos posteriores ao commit no SQL Server. Conexões e
operações possuem tratamento de erro: se RabbitMQ ou MongoDB estiverem fora, um
warning é registrado e a operação principal continua funcionando. Em produção,
quando entrega garantida for requisito, a evolução natural é o padrão transactional
outbox.

## Estrutura

```text
src/
├── auth/                 # Login, strategy e guard JWT
├── brands/               # DTO, entity, controller, service e module
├── common/               # BaseEntity, decorators e tipos compartilhados
├── config/               # Validação de ambiente e configuração TypeORM
├── database/
│   ├── migrations/       # Schema relacional versionado
│   └── seeds/            # Seed transacional e idempotente
├── health/               # Health check público
├── infrastructure/
│   ├── audit/            # Adaptador MongoDB/Mongoose
│   ├── cache/            # Serviço Redis explícito: get/set/del
│   └── messaging/        # Publicador RabbitMQ resiliente
├── models/
├── users/
└── vehicles/
```

## Decisões de arquitetura

- **Módulos por domínio:** controllers cuidam de HTTP, services concentram regras
  de negócio e repositories TypeORM isolam persistência.
- **UUID:** evita dependência de sequências centrais e facilita distribuição futura.
- **BaseEntity própria:** padroniza `id`, `created_at`, `updated_at` e `created_by`.
- **Guard global:** uma nova rota nasce protegida; somente `@Public()` abre exceções.
- **Defesa HTTP:** Helmet adiciona headers seguros, CORS é controlado por
  `CORS_ORIGIN` e o bootstrap rejeita segredos JWT menores que 32 caracteres.
- **Cache-aside:** SQL Server permanece a fonte de verdade, com fallback transparente.
- **Invalidação explícita:** writes removem as chaves antes da resposta, evitando
  servir o estado anterior.
- **Integrações best-effort:** os bônus não reduzem a disponibilidade do core.
- **Migrations e seed separados:** schema é reproduzível e dados de demonstração
  permanecem idempotentes.
