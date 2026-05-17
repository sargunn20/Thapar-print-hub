const express = require('express');
const router = express.Router();
const Slot = require('../models/Slot');
const auth = require('../middleware/auth');

// @route   GET /api/slots
router.get('/', async (req, res) => {
  try {
    const slots = await Slot.find();
    res.json(slots);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PATCH /api/slots/book
router.patch('/book', auth, async (req, res) => {
  try {
    const { slotId } = req.body;
    // For demo purposes, we might just receive date/day/time/mode to book
    // To match frontend, slotId could be like "Mon-Morning"
    // For simplicity, let's assume we find it or create if not exists
    const [day, time] = slotId.split('-');
    
    // In a real app we would use date, but front end just uses day-time
    let slot = await Slot.findOne({ day, time });
    
    if (!slot) {
       // Create it if it doesn't exist
       slot = new Slot({
           date: new Date().toISOString().split('T')[0], // mock date
           day,
           time,
           mode: 'pickup' // mock mode
       });
    }

    if (slot.isFull) {
      return res.status(400).json({ msg: 'Slot is full' });
    }

    slot.booked += 1;
    if (slot.booked >= slot.capacity) {
      slot.isFull = true;
    }

    await slot.save();
    res.json(slot);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
