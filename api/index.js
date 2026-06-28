const express  = require('express')
const cors     = require('cors')
const db       = require('./pg')
const { mongoose, Produto } = require('./mongo')
const seedPg   = require('./seed-pg')
const seedMongo = require('./seed-mongo')

const app = express()
app.use(cors())
app.use(express.json())

// ════════════════════════════════════════════════════════════════════════════
// ROTAS POSTGRESQL — mostra o problema
// ════════════════════════════════════════════════════════════════════════════

// Retorna todos os produtos com TODOS os campos (incluindo NULLs)
app.get('/pg/produtos', async (req, res) => {
  const { categoria } = req.query
  const query = categoria
    ? 'SELECT * FROM produtos_pg WHERE categoria = $1 ORDER BY id'
    : 'SELECT * FROM produtos_pg ORDER BY id'
  const { rows } = await db.query(query, categoria ? [categoria] : [])
  console.log(`🐘 [PostgreSQL] GET /pg/produtos → ${rows.length} produtos`)
  res.json(rows)
})

// Retorna as colunas da tabela — para mostrar quantas colunas NULL existem
app.get('/pg/schema', async (req, res) => {
  const { rows } = await db.query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'produtos_pg'
    ORDER BY ordinal_position
  `)
  res.json(rows)
})

// Cadastrar produto no PostgreSQL — aluno vê a dificuldade de campos variados
app.post('/pg/produtos', async (req, res) => {
  const { nome, categoria, preco, ...atributos } = req.body
  if (!nome || !categoria || !preco) {
    return res.status(400).json({ erro: 'nome, categoria e preco são obrigatórios' })
  }

  // Monta query dinamicamente com os campos enviados
  const campos = ['nome', 'categoria', 'preco']
  const valores = [nome, categoria, preco]
  const camposPermitidos = [
    'polegadas','resolucao','frequencia','hdmi','smart',
    'tamanho','cor','material','genero',
    'processador','ram_gb','ssd_gb','tela_nb','sistema_op'
  ]

  camposPermitidos.forEach(c => {
    if (atributos[c] !== undefined) {
      campos.push(c)
      valores.push(atributos[c])
    }
  })

  const placeholders = valores.map((_, i) => `$${i + 1}`).join(', ')
  const { rows } = await db.query(
    `INSERT INTO produtos_pg (${campos.join(', ')}) VALUES (${placeholders}) RETURNING *`,
    valores
  )
  console.log(`✅ [PostgreSQL] Produto criado: ${nome}`)
  res.status(201).json(rows[0])
})

// ════════════════════════════════════════════════════════════════════════════
// ROTAS MONGODB — mostra a solução
// ════════════════════════════════════════════════════════════════════════════

// Retorna produtos — cada um com apenas seus próprios campos
app.get('/mongo/produtos', async (req, res) => {
  const { categoria } = req.query
  const filtro = categoria ? { categoria } : {}
  const produtos = await Produto.find(filtro).lean()
  console.log(`🍃 [MongoDB] GET /mongo/produtos → ${produtos.length} produtos`)
  res.json(produtos)
})

// Cadastrar produto no MongoDB — qualquer estrutura é aceita
app.post('/mongo/produtos', async (req, res) => {
  const { nome, categoria, preco } = req.body
  if (!nome || !categoria || !preco) {
    return res.status(400).json({ erro: 'nome, categoria e preco são obrigatórios' })
  }
  // Salva o documento inteiro como veio — sem restrição de campos
  const produto = await Produto.create(req.body)
  console.log(`✅ [MongoDB] Produto criado: ${nome} (campos: ${Object.keys(req.body).join(', ')})`)
  res.status(201).json(produto)
})

// ════════════════════════════════════════════════════════════════════════════
// Inicializa
// ════════════════════════════════════════════════════════════════════════════
async function iniciar() {
  // Aguarda PostgreSQL
  let tentativas = 0
  while (tentativas < 10) {
    try {
      await db.query('SELECT 1')
      console.log('✅ PostgreSQL conectado')
      break
    } catch {
      tentativas++
      console.log(`⏳ Aguardando PostgreSQL... tentativa ${tentativas}`)
      await new Promise(r => setTimeout(r, 3000))
    }
  }

  // Aguarda MongoDB
  tentativas = 0
  while (tentativas < 10) {
    try {
      await mongoose.connect(process.env.MONGO_URL)
      console.log('✅ MongoDB conectado')
      break
    } catch {
      tentativas++
      console.log(`⏳ Aguardando MongoDB... tentativa ${tentativas}`)
      await new Promise(r => setTimeout(r, 3000))
    }
  }

  await seedPg()
  await seedMongo()

  app.listen(3001, () => {
    console.log('🚀 API rodando em http://localhost:3001')
    console.log('🐘 PostgreSQL: http://localhost:3001/pg/produtos')
    console.log('🍃 MongoDB:    http://localhost:3001/mongo/produtos')
  })
}

iniciar()
