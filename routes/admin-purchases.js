/**
 * routes/admin-purchases.js
 * Listar compras (Administrador) con detalle de items y cliente.
 */
const express = require('express');
const router = express.Router();
const { Purchase, PurchaseItem, User, Product } = require('../models');
const { Op } = require('sequelize');

/**
 * GET /api/admin/purchases
 * Query params opcionales:
 *  - from: fecha ISO (yyyy-mm-dd) inicio
 *  - to: fecha ISO (yyyy-mm-dd) fin
 *  - page: número de página (default 1)
 *  - limit: items por página (default 20)
 *
 * Respuesta: JSON con compras y meta (total, page, limit)
 */
router.get('/', async (req, res, next) => {
  try {
    const { from, to, page = 1, limit = 20 } = req.query;
    const where = {};

    if (from || to) {
      where.date = {};
      if (from) where.date[Op.gte] = new Date(from);
      if (to) {
        // incluir todo el día 'to' agregando 23:59:59
        const toDate = new Date(to);
        toDate.setHours(23,59,59,999);
        where.date[Op.lte] = toDate;
      }
    }

    const offset = (Math.max(parseInt(page, 10), 1) - 1) * Math.max(parseInt(limit, 10), 1);

    const { count, rows } = await Purchase.findAndCountAll({
      where,
      order: [['date', 'DESC']],
      limit: Math.max(parseInt(limit, 10), 1),
      offset,
      include: [
        { model: User, attributes: ['id', 'name', 'email'] },
        {
          model: PurchaseItem,
          include: [{ model: Product, attributes: ['id', 'batchNumber', 'name', 'price'] }]
        }
      ]
    });

    // Formatear salida para que sea fácil de leer
    const purchases = rows.map(p => ({
      id: p.id,
      date: p.date,
      totalPrice: p.totalPrice,
      user: p.User ? { id: p.User.id, name: p.User.name, email: p.User.email } : null,
      items: p.PurchaseItems.map(pi => ({
        id: pi.id,
        product: pi.Product ? { id: pi.Product.id, batchNumber: pi.Product.batchNumber, name: pi.Product.name } : null,
        quantity: pi.quantity,
        priceAtPurchase: pi.priceAtPurchase
      }))
    }));

    res.json({
      meta: {
        total: count,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(count / Math.max(parseInt(limit, 10), 1))
      },
      purchases
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
