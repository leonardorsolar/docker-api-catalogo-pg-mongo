# 🗄️ PostgreSQL vs MongoDB — Catálogo de Produtos

Exemplo didático que mostra na prática quando usar banco relacional (PostgreSQL) e quando usar banco de documentos (MongoDB), usando o problema real de um catálogo com categorias diferentes de produtos.

---

## ▶️ Como executar

### 1. Subir os containers

```bash
docker compose up --build
```

Aguarde as confirmações no terminal:

```
api-1 | ✅ PostgreSQL conectado
api-1 | ✅ MongoDB conectado
api-1 | ✅ [PostgreSQL] Tabela produtos_pg criada com dados de exemplo
api-1 | ✅ [MongoDB] 6 produtos inseridos com atributos variados
api-1 | 🚀 API rodando em http://localhost:3001
api-1 | 🐘 PostgreSQL: http://localhost:3001/pg/produtos
api-1 | 🍃 MongoDB:    http://localhost:3001/mongo/produtos
```

### 2. Abrir o frontend

Abra o arquivo `frontend/index.html` diretamente no navegador.

O frontend tem 4 abas que contam a história em ordem:

| Aba | O que mostra |
|---|---|
| **Ato 1 — O Problema** | Tabela PostgreSQL com 17 colunas e NULLs por todo lado |
| **Ato 2 — A Solução** | Documentos MongoDB com apenas os campos de cada produto |
| **Cadastrar Produto** | Formulários lado a lado para sentir a diferença na prática |
| **Quando usar cada um** | Comparação visual e regras de decisão |

### 3. Testar a API manualmente

```bash
# PostgreSQL — todos os produtos (com NULLs visíveis)
curl http://localhost:3001/pg/produtos

# PostgreSQL — filtrar por categoria
curl "http://localhost:3001/pg/produtos?categoria=TV"

# PostgreSQL — ver o schema da tabela (17 colunas)
curl http://localhost:3001/pg/schema

# MongoDB — todos os produtos (só os campos de cada um)
curl http://localhost:3001/mongo/produtos

# MongoDB — filtrar por categoria
curl "http://localhost:3001/mongo/produtos?categoria=Notebook"

# Cadastrar TV no PostgreSQL
curl -X POST http://localhost:3001/pg/produtos \
  -H "Content-Type: application/json" \
  -d '{"nome":"TV 4K 65\"","categoria":"TV","preco":4500,"polegadas":65,"resolucao":"4K","hdmi":4}'

# Cadastrar TV no MongoDB (mesma estrutura, zero NULLs)
curl -X POST http://localhost:3001/mongo/produtos \
  -H "Content-Type: application/json" \
  -d '{"nome":"TV 4K 65\"","categoria":"TV","preco":4500,"polegadas":65,"resolucao":"4K","hdmi":4}'
```

### 4. Parar tudo

```bash
docker compose down
```

> Os dados de ambos os bancos ficam salvos nos volumes. Para apagar tudo:

```bash
docker compose down -v
```

---

## 📁 Estrutura do projeto

```
catalogo/
├── docker-compose.yml      ← orquestra os 3 serviços
├── api/
│   ├── index.js            ← servidor Express com rotas /pg/* e /mongo/*
│   ├── pg.js               ← conexão com PostgreSQL
│   ├── mongo.js            ← conexão e modelo MongoDB (strict: false)
│   ├── seed-pg.js          ← cria tabela genérica — mostra o problema
│   ├── seed-mongo.js       ← insere documentos variados — mostra a solução
│   ├── package.json
│   └── Dockerfile
└── frontend/
    └── index.html          ← interface com 4 abas (HTML puro)
```

---

## 🐳 Serviços no docker-compose.yml

| Serviço | Imagem | Porta | Função |
|---|---|---|---|
| `postgres` | postgres:16-alpine | 5432 | Banco relacional com schema fixo |
| `mongodb` | mongo:7 | 27017 | Banco de documentos com schema livre |
| `api` | build local | 3001 | REST com rotas para os dois bancos |

---

## ❌ O problema — PostgreSQL com atributos variados

### A tentativa

Imagine que você precisa guardar TV, Camiseta e Notebook na mesma tabela PostgreSQL. Como cada categoria tem atributos completamente diferentes, você é forçado a criar uma tabela "genérica" com todas as colunas possíveis:

```sql
CREATE TABLE produtos_pg (
  id          SERIAL PRIMARY KEY,
  nome        TEXT NOT NULL,
  categoria   TEXT NOT NULL,
  preco       NUMERIC(10,2) NOT NULL,

  -- atributos de TV
  polegadas   NUMERIC,
  resolucao   TEXT,
  frequencia  INT,
  hdmi        INT,
  smart       BOOLEAN,

  -- atributos de Camiseta
  tamanho     TEXT,
  cor         TEXT,
  material    TEXT,
  genero      TEXT,

  -- atributos de Notebook
  processador TEXT,
  ram_gb      INT,
  ssd_gb      INT,
  tela_nb     NUMERIC,
  sistema_op  TEXT
);
```

**17 colunas** para guardar produtos que usam no máximo 8 cada.

### O resultado

| produto | polegadas | tamanho | ram_gb | cor | resolucao |
|---|---|---|---|---|---|
| Smart TV 55" | 55 | **NULL** | **NULL** | **NULL** | 4K |
| Camiseta M | **NULL** | M | **NULL** | Azul | **NULL** |
| Notebook i7 | **NULL** | **NULL** | 16 | **NULL** | **NULL** |

Cada produto preenche ~5 campos e deixa os outros **~12 como NULL**.

### Os problemas que isso causa

**Espaço desperdiçado.** O banco aloca espaço para colunas que nunca serão preenchidas.

**Schema impossível de manter.** Quando surge uma nova categoria (ex: Tênis Esportivo com `numero`, `solado`, `amortecimento`), você precisa criar uma migration que altera a tabela inteira — em produção, isso pode ser uma operação lenta e arriscada.

**Validação impossível.** Como garantir que uma TV sempre tenha `polegadas` preenchido? O banco não sabe distinguir — para ele, é só mais uma coluna nullable.

**Consultas confusas.** `WHERE tamanho IS NOT NULL` para buscar camisetas. `WHERE polegadas IS NOT NULL` para buscar TVs. O código fica cheio de gambiarras.

---

## ✅ A solução — MongoDB com documentos livres

### Como funciona

No MongoDB, cada produto é um documento JSON independente. Não existe um schema forçado — cada documento tem exatamente os campos que fazem sentido para ele.

```js
// modelo com strict: false = aceita qualquer campo
const produtoSchema = new mongoose.Schema(
  { categoria: String },
  { strict: false }
)
```

### O resultado

```json
// TV — só atributos de TV
{ "nome": "Smart TV 55\"", "categoria": "TV", "preco": 3200,
  "polegadas": 55, "resolucao": "4K", "frequencia_hz": 120,
  "entradas_hdmi": 3, "smart_tv": true, "marca": "Samsung" }

// Camiseta — só atributos de Camiseta
{ "nome": "Camiseta Básica", "categoria": "Camiseta", "preco": 49.90,
  "tamanho": "M", "cor": "Azul", "material": "Algodão 100%",
  "genero": "Unissex", "manga": "Curta" }

// Notebook Gamer — campos exclusivos que mais nenhum produto tem
{ "nome": "Notebook Gamer", "categoria": "Notebook", "preco": 7200,
  "processador": "AMD Ryzen 9", "ram_gb": 32, "ssd_gb": 1000,
  "placa_video": "RTX 4070", "refresh_rate_hz": 144 }
```

Zero NULLs. Zero colunas vazias. Zero gambiarras.

**Quando surge uma nova categoria** (Tênis Esportivo), basta inserir o documento com os novos campos — sem migration, sem alterar nenhuma tabela, sem risco para os dados existentes.

---

## ⚖️ Quando usar cada um

### Use PostgreSQL quando

**Os dados têm relações entre si.** Pedido pertence a um cliente, que comprou produtos. JOIN é nativo, integridade garantida por foreign key.

**A estrutura é conhecida e estável.** Usuários sempre têm nome, email e senha. Pedidos sempre têm valor, data e status. O schema não muda toda semana.

**Transações são necessárias.** Ao finalizar uma compra, você precisa debitar o estoque E criar o pedido ao mesmo tempo — se um falhar, o outro desfaz. Isso é ACID, e PostgreSQL garante.

**Relatórios e agregações complexas.** SQL é extremamente poderoso para `GROUP BY`, `JOIN`, `SUM`, `AVG`. Análises de vendas por período, ranking de produtos mais vendidos, ticket médio por cliente.

---

### Use MongoDB quando

**Cada registro tem atributos diferentes.** Catálogo de produtos com categorias variadas, formulários dinâmicos, configurações por cliente.

**A estrutura muda com frequência.** Durante o desenvolvimento de uma feature nova, o schema muda toda semana. No MongoDB, você só começa a salvar o novo campo — sem migration.

**Você recebe JSON e quer guardar JSON.** Logs de eventos, dados de APIs externas, webhooks — chegam como JSON e podem ser guardados como vieram, sem mapear para colunas.

**Escala de escrita horizontal.** MongoDB foi projetado para distribuir dados entre múltiplos servidores (sharding). Para volumes muito grandes de escrita (IoT, telemetria, analytics), escala mais fácil.

---

### Tabela de decisão rápida

| Situação | Use |
|---|---|
| Pedidos, pagamentos, estoque | PostgreSQL |
| Catálogo com atributos variados por categoria | MongoDB |
| Dados de usuários e autenticação | PostgreSQL |
| Logs e eventos de comportamento | MongoDB |
| Relatórios com múltiplas tabelas | PostgreSQL |
| Documentos com estrutura imprevisível | MongoDB |
| Transações financeiras | PostgreSQL |
| Cache e sessões (chave-valor simples) | Redis (nenhum dos dois) |

---

## 🤝 Precisam ser usados juntos?

Na maioria dos projetos: **não**. Escolha um e vá fundo. A complexidade de operar dois bancos raramente compensa no início.

Mas em sistemas maiores, os dois coexistem com papéis bem definidos:

```
E-commerce
│
├── PostgreSQL → pedidos, pagamentos, usuários, estoque
│   (precisa de transação, relações, integridade)
│
└── MongoDB → catálogo de produtos
    (TV tem "polegadas", camiseta tem "tamanho/cor",
     notebook tem "RAM/processador" — atributos completamente diferentes)
```

A regra prática:

> **PostgreSQL para dados estruturados com relações.**
> **MongoDB para dados com estrutura variável ou desconhecida.**

---

## 📌 Conceitos ensinados

| Conceito | Onde aparece |
|---|---|
| Schema fixo | Tabela `produtos_pg` com 17 colunas no `seed-pg.js` |
| Problema dos NULLs | Dados na aba "Ato 1" do frontend — contador de NULLs |
| Schema flexível | `strict: false` no `mongo.js` |
| Documento livre | Produtos no `seed-mongo.js` — cada um com campos únicos |
| Campo exclusivo | `placa_video` no Notebook Gamer, `protecao_uv` na Camiseta Premium |
| Volume persistente | `dados_postgres:` e `dados_mongo:` no `docker-compose.yml` |
| Migration implícita | Inserir nova categoria no MongoDB sem alterar nada existente |

---

## 🚀 Próximos passos

- Adicionar categoria "Tênis Esportivo" no MongoDB sem tocar em nenhum arquivo de schema — demonstra flexibilidade na prática
- Tentar fazer o mesmo no PostgreSQL e mostrar o que seria necessário (ALTER TABLE)
- Criar uma rota de busca por atributo (`/mongo/produtos?polegadas=55`) e comparar com a mesma busca no PostgreSQL
- Adicionar tabela `pedidos` no PostgreSQL referenciando `produtos_pg` com foreign key — demonstra onde o relacional brilha
- Mostrar o que acontece com `docker compose down -v` vs `docker compose down` para ensinar volumes
