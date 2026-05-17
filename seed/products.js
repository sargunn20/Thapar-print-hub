const mongoose = require('mongoose');
const Product = require('../models/Product');
require('dotenv').config();

const stationeryItems = [
  { name: 'Spiral Notebook 200pg', emoji: '📓', price: 55, category: 'Paper', description: 'Premium 70GSM paper', popular: true },
  { name: 'A4 Ruled Notepad 100pg', emoji: '📒', price: 30, category: 'Paper', description: 'Perfect for lectures' },
  { name: 'Ballpoint Pens ×5', emoji: '🖊️', price: 25, category: 'Writing', description: 'Smooth blue ink', popular: true },
  { name: 'Pencil Set ×12', emoji: '✏️', price: 40, category: 'Writing', description: 'HB lead with erasers' },
  { name: 'Geometry Box', emoji: '📐', price: 85, category: 'Geometry', description: 'Complete mathematical set', popular: true },
  { name: 'Highlighters ×4', emoji: '🖍️', price: 60, category: 'Writing', description: 'Neon assorted colors' },
  { name: 'Binder Clips ×12', emoji: '📎', price: 20, category: 'Organization', description: 'Assorted sizes' },
  { name: 'Index Dividers', emoji: '🗂️', price: 35, category: 'Organization', description: '5-tab colored dividers' },
  { name: '30cm Ruler', emoji: '📏', price: 15, category: 'Geometry', description: 'Clear plastic ruler' },
  { name: 'Correction Pen', emoji: '🔵', price: 18, category: 'Writing', description: 'Quick dry fluid' },
  { name: 'Sticky Notes 3 pads', emoji: '🗒️', price: 45, category: 'Organization', description: '3x3 inch, yellow', popular: true },
  { name: 'Pushpin Set 50pc', emoji: '📌', price: 22, category: 'Organization', description: 'Corkboard ready' }
];

const seedProducts = async () => {
  try {
    const count = await Product.countDocuments();
    if (count === 0) {
      await Product.insertMany(stationeryItems);
      console.log('Seeded 12 stationery products to database.');
    } else {
      console.log('Products already seeded.');
    }
  } catch (err) {
    console.error('Error seeding products:', err.message);
  }
};

module.exports = seedProducts;
