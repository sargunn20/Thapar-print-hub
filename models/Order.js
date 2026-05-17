const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  orderId: { type: String, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  files: [{
    name: String,
    pageCount: Number,
    fileSize: String
  }],
  printOptions: {
    type: { type: String, enum: ['bw', 'color'] },
    sides: { type: String, enum: ['single', 'double'] },
    copies: Number,
    paperSize: { type: String, enum: ['A4', 'A3', 'Letter'] },
    binding: { type: String, enum: ['none', 'staple', 'spiral', 'hardcover'] },
    bindingCost: Number,
    printCost: Number
  },
  stationery: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    qty: Number,
    unitPrice: Number,
    lineTotal: Number
  }],
  delivery: {
    mode: { type: String, enum: ['pickup', 'hostel'] },
    hostelName: String,
    roomNumber: String,
    slot: String,
    deliveryNote: String,
    fee: Number
  },
  payment: {
    method: { type: String, enum: ['UPI', 'Card', 'NetBanking', 'COD'] },
    total: Number,
    promoCode: String,
    discount: Number
  },
  status: { 
    type: String, 
    enum: ['received', 'printing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'], 
    default: 'received' 
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);
