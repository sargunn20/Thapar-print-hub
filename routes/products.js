const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

// @route   GET /api/products
router.get('/', async (req, res) => {
  try {
    const { category, sort } = req.query;
    let query = {};
    if (category && category !== 'All') {
      query.category = category;
    }

    let productsQuery = Product.find(query);

    if (sort) {
      if (sort === 'price_asc') {
        productsQuery = productsQuery.sort({ price: 1 });
      } else if (sort === 'price_desc') {
        productsQuery = productsQuery.sort({ price: -1 });
      } else if (sort === 'popular') {
        productsQuery = productsQuery.sort({ popular: -1 });
      } else if (sort === 'newest') {
        productsQuery = productsQuery.sort({ _id: -1 });
      }
    }

    const products = await productsQuery.exec();
    res.json(products);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
