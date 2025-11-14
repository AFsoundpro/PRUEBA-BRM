/**
 * @apiDefine AdminProducts Grupo de Productos (Admin)
 * Endpoints de administración de productos.
 */

/**
 * @api {post} /api/admin/products Crear producto
 * @apiGroup AdminProducts
 * @apiDescription Crea un nuevo producto.
 *
 * @apiBody {String} batchNumber Número de lote.
 * @apiBody {String} name Nombre del producto.
 * @apiBody {Number} price Precio unitario (min: 0).
 * @apiBody {Number} quantity Cantidad en inventario (min: 0).
 * @apiBody {String} entryDate Fecha de entrada (ISO8601).
 *
 * @apiSuccess {Object} product Producto creado.
 * @apiError (400) ValidationError Datos inválidos.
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


/**
 * @api {get} /api/admin/products Listar productos
 * @apiGroup AdminProducts
 *
 * @apiSuccess {Object[]} products Lista de productos.
 */
router.get('/', async (req, res, next) => {
  try { 
    const products = await Product.findAll(); 
    res.json(products); 
  } catch (err) { next(err); }
});


/**
 * @api {get} /api/admin/products/:id Obtener producto
 * @apiGroup AdminProducts
 *
 * @apiParam {Number} id ID del producto.
 *
 * @apiSuccess {Object} product Datos del producto.
 * @apiError (404) NotFound Producto no encontrado.
 */
router.get('/:id', async (req, res, next) => {
  try { 
    const p = await Product.findByPk(req.params.id); 
    if (!p) return res.status(404).json({ message: 'Not found' }); 
    res.json(p);
  } catch (err) { next(err); }
});


/**
 * @api {put} /api/admin/products/:id Actualizar producto
 * @apiGroup AdminProducts
 *
 * @apiParam {Number} id ID del producto.
 *
 * @apiBody {Number} [price] Precio (min: 0)
 * @apiBody {Number} [quantity] Cantidad (min: 0)
 *
 * @apiSuccess {Object} product Producto actualizado.
 * @apiError (404) NotFound Producto no encontrado.
 */
router.put('/:id', [
  body('price').optional().isFloat({ min:0 }),
  body('quantity').optional().isInt({ min:0 })
], async (req, res, next) => {
  try { 
    const p = await Product.findByPk(req.params.id); 
    if (!p) return res.status(404).json({ message:'Not found' }); 
    await p.update(req.body); 
    res.json(p);
  } catch (err) { next(err); }
});


/**
 * @api {delete} /api/admin/products/:id Eliminar producto
 * @apiGroup AdminProducts
 *
 * @apiParam {Number} id ID del producto.
 *
 * @apiSuccess {String} message Confirmación de eliminado.
 * @apiError (404) NotFound Producto no encontrado.
 */
router.delete('/:id', async (req, res, next) => {
  try { 
    const p = await Product.findByPk(req.params.id); 
    if (!p) return res.status(404).json({ message:'Not found' }); 
    await p.destroy(); 
    res.json({ message: 'Deleted' }); 
  } catch (err) { next(err); }
});


module.exports = router;
