const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const auth = require('../middleware/auth');

// All routes require auth
router.use(auth);

// @route   POST /api/orders
router.post('/', async (req, res) => {
  try {
    const { orderId, files, printOptions, stationery, delivery, payment, status } = req.body;
    
    const newOrder = new Order({
      orderId,
      userId: req.user.id,
      files,
      printOptions,
      stationery,
      delivery,
      payment,
      status: status || 'received'
    });

    const order = await newOrder.save();
    res.json(order);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/orders/user/:userId
router.get('/user/:userId', async (req, res) => {
  try {
    if (req.user.id !== req.params.userId) {
      return res.status(401).json({ msg: 'Not authorized' });
    }
    const orders = await Order.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/orders/track/:orderId
router.get('/track/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }
    
    // Check if user owns order
    if (order.userId.toString() !== req.user.id) {
        return res.status(401).json({ msg: 'Not authorized' });
    }

    res.json(order);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PATCH /api/orders/:orderId/status
router.patch('/:orderId/status', async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findOne({ orderId: req.params.orderId });
    
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    order.status = status;
    await order.save();
    
    res.json(order);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
