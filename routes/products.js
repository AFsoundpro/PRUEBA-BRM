/**
 * @api {get} /api/products Obtener lista de productos
 * @apiName GetProducts
 * @apiGroup Productos
 * @apiVersion 1.0.0
 * @apiDescription Obtiene la lista pública de productos almacenados en el sistema.
 *
 * @apiSuccess {Object[]} products Lista de productos.
 * @apiSuccess {Number} products.id ID del producto.
 * @apiSuccess {String} products.batchNumber Número de lote del producto.
 * @apiSuccess {String} products.name Nombre del producto.
 * @apiSuccess {Number} products.price Precio del producto.
 * @apiSuccess {Number} products.quantity Cantidad disponible.
 * @apiSuccess {String} products.entryDate Fecha de ingreso en formato YYYY-MM-DD.
 *
 * @apiSuccessExample {json} Respuesta Exitosa:
 * [
 *   {
 *     "id": 1,
 *     "batchNumber": "L001",
 *     "name": "Producto 1",
 *     "price": 5000,
 *     "quantity": 10,
 *     "entryDate": "2025-01-10"
 *   },
 *   {
 *     "id": 2,
 *     "batchNumber": "L002",
 *     "name": "Producto 2",
 *     "price": 3500,
 *     "quantity": 20,
 *     "entryDate": "2025-01-12"
 *   }
 * ]
 *
 * @apiErrorExample {json} Error en el servidor:
 * {
 *   "error": "Internal Server Error"
 * }
 */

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
