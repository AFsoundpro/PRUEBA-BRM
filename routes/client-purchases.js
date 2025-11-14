/**
 * @apiDefine AuthHeader
 * @apiHeader {String} Authorization Bearer token JWT del usuario autenticado.
 */

/**
 * @apiDefine PurchaseItemModel
 * @apiSuccess (PurchaseItem) {Number} id ID del ítem.
 * @apiSuccess (PurchaseItem) {Object} product Datos del producto asociado.
 * @apiSuccess (PurchaseItem) {Number} product.id ID del producto.
 * @apiSuccess (PurchaseItem) {String} product.batchNumber Lote del producto.
 * @apiSuccess (PurchaseItem) {String} product.name Nombre del producto.
 * @apiSuccess (PurchaseItem) {Number} quantity Cantidad comprada.
 * @apiSuccess (PurchaseItem) {Number} priceAtPurchase Precio del producto al momento de la compra.
 */

/**
 * @apiDefine PurchaseModel
 * @apiSuccess {Number} id ID de compra.
 * @apiSuccess {String} date Fecha de la compra.
 * @apiSuccess {Number} totalPrice Precio total.
 * @apiSuccess {Object} user Usuario que realizó la compra.
 * @apiSuccess {Number} user.id ID del usuario.
 * @apiSuccess {String} user.name Nombre del usuario.
 * @apiSuccess {String} user.email Email del usuario.
 * @apiSuccess {Object[]} items Lista de ítems de la compra.
 * @apiUse PurchaseItemModel
 */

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
 * @api {post} /api/client/purchases Crear una compra
 * @apiName CreatePurchase
 * @apiGroup Purchases
 * @apiVersion 1.0.0
 * @apiDescription Crea una compra para el usuario autenticado, descuenta stock y retorna la factura generada.
 *
 * @apiUse AuthHeader
 *
 * @apiBody {Object[]} items Lista de ítems.
 * @apiBody {Number} items.productId ID del producto.
 * @apiBody {Number} items.quantity Cantidad a comprar.
 *
 * @apiUse PurchaseModel
 *
 * @apiExample {json} Ejemplo Body:
 * {
 *   "items": [
 *     { "productId": 1, "quantity": 2 },
 *     { "productId": 5, "quantity": 1 }
 *   ]
 * }
 *
 * @apiSuccessExample {json} Respuesta exitosa:
 * {
 *   "id": 13,
 *   "date": "2025-02-01T15:33:21.000Z",
 *   "totalPrice": 45000,
 *   "user": {
 *     "id": 4,
 *     "name": "Andrés",
 *     "email": "andres@example.com"
 *   },
 *   "items": [
 *     {
 *       "id": 22,
 *       "product": { "id": 1, "batchNumber": "A-33", "name": "Shampoo" },
 *       "quantity": 2,
 *       "priceAtPurchase": 15000
 *     },
 *     {
 *       "id": 23,
 *       "product": { "id": 5, "batchNumber": "B-90", "name": "Jabón" },
 *       "quantity": 1,
 *       "priceAtPurchase": 15000
 *     }
 *   ]
 * }
 *
 * @apiError (400) BadRequest Stock insuficiente o datos inválidos.
 * @apiError (500) ServerError Error interno del servidor.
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
      let total = 0.0;
      const productsCache = {};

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

      const purchase = await Purchase.create(
        { userId: req.user.id, totalPrice: total },
        { transaction: t }
      );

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

      const invoice = await Purchase.findByPk(purchase.id, {
        include: [
          { model: PurchaseItem, include: [Product] },
          { model: User, attributes: ['id', 'name', 'email'] }
        ]
      });

      logger.info('New purchase created', { purchaseId: purchase.id, userId: req.user.id, totalPrice: total });

      res.status(201).json(formatInvoice(invoice));
    } catch (err) {
      try { await t.rollback(); } catch (e) {}
      logger.error('Error creating purchase', { error: err.message });
      next(err);
    }
  }
);


/**
 * @api {get} /api/client/purchases/history Historial de compras
 * @apiName PurchaseHistory
 * @apiGroup Purchases
 * @apiVersion 1.0.0
 * @apiDescription Obtiene el historial de compras del usuario autenticado.
 *
 * @apiUse AuthHeader
 *
 * @apiUse PurchaseModel
 *
 * @apiSuccessExample {json} Respuesta:
 * [
 *   {
 *     "id": 3,
 *     "date": "2025-01-12",
 *     "totalPrice": 32000,
 *     "user": { "id": 4, "name": "Andrés", "email": "andres@example.com" },
 *     "items": [...]
 *   }
 * ]
 *
 * @apiError (500) ServerError Error interno en el servidor.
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

    const data = purchases.map(p =>
      formatInvoice({ ...p.get(), PurchaseItems: p.PurchaseItems })
    );

    res.json(data);
  } catch (err) {
    logger.error('Error fetching purchase history', { userId: req.user.id, error: err.message });
    next(err);
  }
});


/**
 * @api {get} /api/client/purchases/:id Obtener factura por ID
 * @apiName GetPurchaseById
 * @apiGroup Purchases
 * @apiVersion 1.0.0
 * @apiDescription Obtiene una factura específica.  
 * Los administradores pueden ver cualquier factura; los clientes solo las suyas.
 *
 * @apiUse AuthHeader
 *
 * @apiParam {Number} id ID de la compra.
 *
 * @apiUse PurchaseModel
 *
 * @apiError (404) NotFound La compra no existe.
 * @apiError (403) Forbidden No tiene permiso para ver esta compra.
 * @apiError (500) ServerError Error interno en el servidor.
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
