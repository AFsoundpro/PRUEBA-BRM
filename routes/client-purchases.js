const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { sequelize } = require('../config/database');
const { Purchase, PurchaseItem, Product, User } = require('../models');
const logger = require('../utils/logger');

/**
 * Helper: formatea la factura para salida JSON
 */
function formatInvoice(purchase) {
  return {
    id: purchase.id,
    date: purchase.date,
    totalPrice: purchase.totalPrice,
    user: purchase.User ? { id: purchase.User.id, name: purchase.User.name, email: purchase.User.email } : null,
    items: (purchase.PurchaseItems || []).map(pi => ({
      id: pi.id,
      product: pi.Product ? {
        id: pi.Product.id,
        batchNumber: pi.Product.batchNumber,
        name: pi.Product.name
      } : null,
      quantity: pi.quantity,
      priceAtPurchase: pi.priceAtPurchase
    }))
  };
}

/**
 * POST /api/client/purchases
 * Body: { items: [ { productId: number, quantity: number }, ... ] }
 */
router.post(
  '/',
  [
    body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
    body('items.*.productId').isInt({ gt: 0 }).withMessage('productId must be a positive integer'),
    body('items.*.quantity').isInt({ gt: 0 }).withMessage('quantity must be a positive integer')
  ],
  async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await t.rollback();
        return res.status(400).json({ errors: errors.array() });
      }

      const { items } = req.body;
      // Validar existencia de productos y stock
      let total = 0.0;
      const productsCache = {}; // evitar consultas repetidas

      for (const it of items) {
        const pid = it.productId;
        if (!productsCache[pid]) {
          const p = await Product.findByPk(pid, { transaction: t });
          if (!p) {
            await t.rollback();
            return res.status(400).json({ message: `Product ${pid} not found` });
          }
          productsCache[pid] = p;
        }
        const product = productsCache[pid];
        if (product.quantity < it.quantity) {
          await t.rollback();
          return res.status(400).json({ message: `Insufficient stock for product ${product.id} (${product.name})` });
        }
        total += parseFloat(product.price) * it.quantity;
      }

      // Crear la compra
      const purchase = await Purchase.create(
        { userId: req.user.id, totalPrice: total },
        { transaction: t }
      );

      // Crear items y decrementar stock
      for (const it of items) {
        const product = productsCache[it.productId];

        await PurchaseItem.create(
          {
            purchaseId: purchase.id,
            productId: product.id,
            quantity: it.quantity,
            priceAtPurchase: product.price
          },
          { transaction: t }
        );

        await product.update(
          { quantity: product.quantity - it.quantity },
          { transaction: t }
        );
      }

      await t.commit();

      // Recuperar compra con relaciones para devolver la factura
      const invoice = await Purchase.findByPk(purchase.id, {
        include: [
          { model: PurchaseItem, include: [Product] },
          { model: User, attributes: ['id', 'name', 'email'] }
        ]
      });

      // Log de la compra
      logger.info('New purchase created', { purchaseId: purchase.id, userId: req.user.id, totalPrice: total });

      res.status(201).json(formatInvoice(invoice));
    } catch (err) {
      try { await t.rollback(); } catch (e) { /* ignore */ }
      logger.error('Error creating purchase', { error: err.message });
      next(err);
    }
  }
);

/**
 * GET /api/client/purchases/history
 * Recupera historial de compras del usuario autenticado
 */
router.get('/history', async (req, res, next) => {
  try {
    const purchases = await Purchase.findAll({
      where: { userId: req.user.id },
      order: [['date', 'DESC']],
      include: [
        { model: PurchaseItem, include: [Product] }
      ]
    });

    const data = purchases.map(p => formatInvoice({ ...p.get(), PurchaseItems: p.PurchaseItems }));
    res.json(data);
  } catch (err) {
    logger.error('Error fetching purchase history', { userId: req.user.id, error: err.message });
    next(err);
  }
});

/**
 * GET /api/client/purchases/:id
 * Ver factura por id.
 * - Si user.role === 'ADMIN' puede ver cualquier factura
 * - Si role === 'CLIENT' sólo puede ver sus propias facturas
 */
router.get('/:id', async (req, res, next) => {
  try {
    const purchase = await Purchase.findByPk(req.params.id, {
      include: [
        { model: PurchaseItem, include: [Product] },
        { model: User, attributes: ['id', 'name', 'email'] }
      ]
    });

    if (!purchase) return res.status(404).json({ message: 'Purchase not found' });

    if (req.user.role !== 'ADMIN' && purchase.userId !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    res.json(formatInvoice(purchase));
  } catch (err) {
    logger.error('Error fetching purchase by id', { id: req.params.id, error: err.message });
    next(err);
  }
});

module.exports = router;
