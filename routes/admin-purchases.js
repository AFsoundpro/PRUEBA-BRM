/**
 * @apiDefine AuthHeaderAdmin
 * @apiHeader {String} Authorization Bearer token JWT del administrador.
 */

/**
 * @apiDefine PurchaseItemModel
 * @apiSuccess (PurchaseItem) {Number} id ID del ítem.
 * @apiSuccess (PurchaseItem) {Object} product Datos del producto.
 * @apiSuccess (PurchaseItem) {Number} product.id ID del producto.
 * @apiSuccess (PurchaseItem) {String} product.batchNumber Lote del producto.
 * @apiSuccess (PurchaseItem) {String} product.name Nombre del producto.
 * @apiSuccess (PurchaseItem) {Number} quantity Cantidad adquirida.
 * @apiSuccess (PurchaseItem) {Number} priceAtPurchase Precio al momento de la compra.
 */

/**
 * @apiDefine AdminPurchaseModel
 * @apiSuccess {Number} id ID de compra.
 * @apiSuccess {String} date Fecha de compra.
 * @apiSuccess {Number} totalPrice Total de la compra.
 * @apiSuccess {Object} user Cliente que realizó la compra.
 * @apiSuccess {Number} user.id ID del usuario.
 * @apiSuccess {String} user.name Nombre del usuario.
 * @apiSuccess {String} user.email Email del usuario.
 * @apiSuccess {Object[]} items Lista de items.
 * @apiUse PurchaseItemModel
 */

const express = require('express');
const router = express.Router();
const { Purchase, PurchaseItem, User, Product } = require('../models');
const { Op } = require('sequelize');


/**
 * @api {get} /api/admin/purchases Listar todas las compras (Administrador)
 * @apiName AdminGetPurchases
 * @apiGroup AdminPurchases
 * @apiVersion 1.0.0
 * @apiDescription Lista compras con filtros opcionales por fecha, y paginación.
 *
 * @apiUse AuthHeaderAdmin
 *
 * @apiQuery {String} [from] Fecha inicial (yyyy-mm-dd)
 * @apiQuery {String} [to] Fecha final (yyyy-mm-dd)
 * @apiQuery {Number} [page=1] Número de página
 * @apiQuery {Number} [limit=20] Cantidad por página
 *
 * @apiSuccess {Object} meta Información de paginación.
 * @apiSuccess {Number} meta.total Total de registros.
 * @apiSuccess {Number} meta.page Página actual.
 * @apiSuccess {Number} meta.limit Límite por página.
 * @apiSuccess {Number} meta.pages Total de páginas.
 *
 * @apiSuccess {Object[]} purchases Lista de compras.
 * @apiUse AdminPurchaseModel
 *
 * @apiSuccessExample {json} Ejemplo de Respuesta:
 * {
 *   "meta": {
 *     "total": 43,
 *     "page": 1,
 *     "limit": 20,
 *     "pages": 3
 *   },
 *   "purchases": [
 *     {
 *       "id": 10,
 *       "date": "2025-01-12T18:22:10.000Z",
 *       "totalPrice": 67000,
 *       "user": { "id": 3, "name": "Laura", "email": "laura@mail.com" },
 *       "items": [
 *         {
 *           "id": 1,
 *           "product": { "id": 4, "batchNumber": "A-12", "name": "Shampoo" },
 *           "quantity": 2,
 *           "priceAtPurchase": 15000
 *         }
 *       ]
 *     }
 *   ]
 * }
 *
 * @apiError (500) ServerError Error inesperado en el servidor.
 */
router.get('/', async (req, res, next) => {
  try {
    const { from, to, page = 1, limit = 20 } = req.query;
    const where = {};

    if (from || to) {
      where.date = {};
      if (from) where.date[Op.gte] = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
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

    const purchases = rows.map(p => ({
      id: p.id,
      date: p.date,
      totalPrice: p.totalPrice,
      user: p.User ? { id: p.User.id, name: p.User.name, email: p.User.email } : null,
      items: p.PurchaseItems.map(pi => ({
        id: pi.id,
        product: pi.Product
          ? { id: pi.Product.id, batchNumber: pi.Product.batchNumber, name: pi.Product.name }
          : null,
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
