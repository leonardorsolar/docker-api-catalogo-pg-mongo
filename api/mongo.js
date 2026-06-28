const mongoose = require('mongoose')

// Schema com strict: false = aceita qualquer campo
// Esse é o ponto central do MongoDB para este exemplo
const produtoSchema = new mongoose.Schema(
  { categoria: String },
  {
    strict: false,      // permite campos livres por documento
    timestamps: true    // criado_em e atualizado_em automáticos
  }
)

const Produto = mongoose.model('Produto', produtoSchema)

module.exports = { mongoose, Produto }
