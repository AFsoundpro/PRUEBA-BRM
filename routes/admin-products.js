/**
* @api {post} /api/admin/products Crear producto
*/
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { Product } = require('../models');


// Create
router.post('/', [
body('batchNumber').notEmpty(),
body('name').notEmpty(),
body('price').isFloat({ min: 0 }),
body('quantity').isInt({ min: 0 }),
body('entryDate').isISO8601()
], async (req, res, next) => {
try {
const errors = validationResult(req);
if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
const prod = await Product.create(req.body);
res.status(201).json(prod);
} catch (err) { next(err); }
});


// Read all
router.get('/', async (req, res, next) => {
try { const products = await Product.findAll(); res.json(products); } catch (err) { next(err); }
});


// Read one
router.get('/:id', async (req, res, next) => {
try { const p = await Product.findByPk(req.params.id); if (!p) return res.status(404).json({ message: 'Not found' }); res.json(p);} catch (err) { next(err); }
});


// Update
router.put('/:id', [ body('price').optional().isFloat({ min:0 }), body('quantity').optional().isInt({ min:0 }) ], async (req, res, next) => {
try { const p = await Product.findByPk(req.params.id); if (!p) return res.status(404).json({ message:'Not found' }); await p.update(req.body); res.json(p);} catch (err) { next(err); }
});


// Delete
router.delete('/:id', async (req, res, next) => {
try { const p = await Product.findByPk(req.params.id); if (!p) return res.status(404).json({ message:'Not found' }); await p.destroy(); res.json({ message: 'Deleted' }); } catch (err) { next(err); }
});


module.exports = router;