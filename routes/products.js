// routes/products.js
const express = require('express');
const router = express.Router();
const { Product } = require('../models');

// GET /api/products — lista pública de productos
router.get('/', async (req, res, next) => {
  try {
    const products = await Product.findAll({
      attributes: ['id', 'batchNumber', 'name', 'price', 'quantity', 'entryDate']
    });
    res.json(products);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
