const { Produto } = require('./mongo')

async function seedMongo() {
  const total = await Produto.countDocuments()
  if (total > 0) return

  // Cada produto tem EXATAMENTE os campos que fazem sentido para sua categoria
  // Sem NULLs, sem colunas vazias, sem schema forçado
  await Produto.insertMany([

    // TVs — só atributos de TV
    {
      nome: 'Smart TV 55"',
      categoria: 'TV',
      preco: 3200.00,
      polegadas: 55,
      resolucao: '4K',
      frequencia_hz: 120,
      entradas_hdmi: 3,
      smart_tv: true,
      marca: 'Samsung'
    },
    {
      nome: 'TV Full HD 43"',
      categoria: 'TV',
      preco: 1800.00,
      polegadas: 43,
      resolucao: 'Full HD',
      frequencia_hz: 60,
      entradas_hdmi: 2,
      smart_tv: false,
      marca: 'LG'
    },

    // Camisetas — só atributos de Camiseta
    {
      nome: 'Camiseta Básica',
      categoria: 'Camiseta',
      preco: 49.90,
      tamanho: 'M',
      cor: 'Azul',
      material: 'Algodão 100%',
      genero: 'Unissex',
      manga: 'Curta'
    },
    {
      nome: 'Camiseta Premium',
      categoria: 'Camiseta',
      preco: 89.90,
      tamanho: 'G',
      cor: 'Preta',
      material: 'Dry Fit',
      genero: 'Masculino',
      manga: 'Curta',
      protecao_uv: 'UPF 50+'   // campo extra que só esta camiseta tem
    },

    // Notebooks — só atributos de Notebook
    {
      nome: 'Notebook Dev',
      categoria: 'Notebook',
      preco: 4500.00,
      processador: 'Intel Core i7',
      ram_gb: 16,
      ssd_gb: 512,
      tela_polegadas: 15.6,
      sistema_operacional: 'Ubuntu 22.04',
      marca: 'Dell'
    },
    {
      nome: 'Notebook Gamer',
      categoria: 'Notebook',
      preco: 7200.00,
      processador: 'AMD Ryzen 9',
      ram_gb: 32,
      ssd_gb: 1000,
      tela_polegadas: 17.3,
      sistema_operacional: 'Windows 11',
      marca: 'Asus',
      placa_video: 'RTX 4070',  // campo extra que só notebooks gamer têm
      refresh_rate_hz: 144
    }

  ])

  console.log('✅ [MongoDB] 6 produtos inseridos com atributos variados')
}

module.exports = seedMongo
