const mongoose = require('mongoose');

const SlotSchema = new mongoose.Schema({
  date: { type: String, required: true }, // e.g., "2024-01-15"
  day: { type: String, required: true },  // e.g., "Mon"
  time: { type: String, enum: ['Morning', 'Afternoon', 'Evening'], required: true },
  mode: { type: String, enum: ['pickup', 'delivery'], required: true },
  capacity: { type: Number, default: 5 },
  booked: { type: Number, default: 0 },
  isFull: { type: Boolean, default: false }
});

module.exports = mongoose.model('Slot', SlotSchema);
