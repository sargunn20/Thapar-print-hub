const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  emoji: { type: String },
  description: { type: String },
  price: { type: Number, required: true },
  category: { type: String, enum: ['Writing', 'Paper', 'Organization', 'Geometry'] },
  stock: { type: String, enum: ['In Stock', 'Low Stock', 'Out of Stock'], default: 'In Stock' },
  popular: { type: Boolean, default: false }
});

module.exports = mongoose.model('Product', ProductSchema);
