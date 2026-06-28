const db = require('./pg')

async function seedPg() {
  // Tentativa de criar UMA tabela que sirva para TV, Camiseta e Notebook
  // Resultado: colunas demais, NULL por todo lado
  await db.query(`
    CREATE TABLE IF NOT EXISTS produtos_pg (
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
    )
  `)

  const { rows } = await db.query('SELECT COUNT(*) FROM produtos_pg')
  if (rows[0].count !== '0') return

  // TV — preenche atributos de TV, todos os de Camiseta e Notebook ficam NULL
  await db.query(`
    INSERT INTO produtos_pg
      (nome, categoria, preco, polegadas, resolucao, frequencia, hdmi, smart)
    VALUES
      ('Smart TV 55"', 'TV', 3200.00, 55, '4K', 120, 3, true),
      ('TV Full HD 43"', 'TV', 1800.00, 43, 'Full HD', 60, 2, false)
  `)

  // Camiseta — preenche atributos de Camiseta, todos os de TV e Notebook ficam NULL
  await db.query(`
    INSERT INTO produtos_pg
      (nome, categoria, preco, tamanho, cor, material, genero)
    VALUES
      ('Camiseta Básica', 'Camiseta', 49.90, 'M', 'Azul', 'Algodão', 'Unissex'),
      ('Camiseta Premium', 'Camiseta', 89.90, 'G', 'Preta', 'Dry Fit', 'Masculino')
  `)

  // Notebook — preenche atributos de Notebook, todos os de TV e Camiseta ficam NULL
  await db.query(`
    INSERT INTO produtos_pg
      (nome, categoria, preco, processador, ram_gb, ssd_gb, tela_nb, sistema_op)
    VALUES
      ('Notebook Dev', 'Notebook', 4500.00, 'Intel i7', 16, 512, 15.6, 'Ubuntu'),
      ('Notebook Gamer', 'Notebook', 7200.00, 'AMD Ryzen 9', 32, 1000, 17.3, 'Windows 11')
  `)

  console.log('✅ [PostgreSQL] Tabela produtos_pg criada com dados de exemplo')
}

module.exports = seedPg
