require('dotenv').config();
const mongoose = require('mongoose');
const Slot = require('./models/Slot');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/printit';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMES = ['morning', 'afternoon', 'evening'];
// Slots that are pre-marked as "Full" for demo purposes
const FULL_SLOTS = [
  { day: 'Mon', time: 'morning',   mode: 'pickup'   },
  { day: 'Wed', time: 'afternoon', mode: 'pickup'   },
  { day: 'Thu', time: 'evening',   mode: 'pickup'   },
  { day: 'Tue', time: 'morning',   mode: 'delivery' },
  { day: 'Fri', time: 'afternoon', mode: 'delivery' },
];

const isFullSlot = (day, time, mode) =>
  FULL_SLOTS.some(s => s.day === day && s.time === time && s.mode === mode);

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Get start of current week (Monday)
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  monday.setHours(0, 0, 0, 0);

  let created = 0;
  for (let i = 0; i < 6; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const day = DAYS[i];
    for (const time of TIMES) {
      for (const mode of ['pickup', 'delivery']) {
        const isFull = isFullSlot(day, time, mode);
        await Slot.findOneAndUpdate(
          { day, time, mode },
          { day, time, mode, date, capacity: 10, booked: isFull ? 10 : Math.floor(Math.random() * 5) },
          { upsert: true, new: true }
        );
        created++;
      }
    }
  }
  console.log(`✅ ${created} slot records seeded`);
  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });
