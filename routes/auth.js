/**
 * @api {post} /api/auth/register Registrar usuario
 * @apiName RegisterUser
 * @apiGroup Auth
 * @apiDescription Registra un nuevo usuario en el sistema.
 *
 * @apiBody {String} name Nombre del usuario.
 * @apiBody {String} email Email válido.
 * @apiBody {String} password Contraseña (mínimo 6 caracteres).
 * @apiBody {String="ADMIN","CLIENT"} [role] Rol del usuario, por defecto CLIENT.
 *
 * @apiSuccess {Object} user Usuario registrado.
 * @apiSuccess {Number} user.id ID del usuario.
 * @apiSuccess {String} user.name Nombre del usuario.
 * @apiSuccess {String} user.email Email del usuario.
 * @apiSuccess {String} user.role Rol asignado.
 * @apiSuccess {String} token Token JWT.
 */

/**
 * @api {post} /api/auth/login Iniciar sesión
 * @apiName LoginUser
 * @apiGroup Auth
 * @apiDescription Permite a un usuario iniciar sesión con email y contraseña.
 *
 * @apiBody {String} email Email del usuario.
 * @apiBody {String} password Contraseña del usuario.
 *
 * @apiSuccess {Object} user Datos del usuario autenticado.
 * @apiSuccess {Number} user.id ID del usuario.
 * @apiSuccess {String} user.name Nombre del usuario.
 * @apiSuccess {String} user.email Email.
 * @apiSuccess {String} user.role Rol.
 * @apiSuccess {String} token Token JWT válido.
 */

/**
 * @api {get} /api/auth/me Obtener usuario autenticado
 * @apiName GetAuthenticatedUser
 * @apiGroup Auth
 * @apiDescription Retorna los datos del usuario autenticado mediante JWT.
 *
 * @apiHeader {String} Authorization Token JWT en formato: `Bearer <token>`
 *
 * @apiSuccess {Number} id ID del usuario.
 * @apiSuccess {String} name Nombre del usuario.
 * @apiSuccess {String} email Email.
 * @apiSuccess {String} role Rol del usuario.
 */

const express = require('express');
const router = express.Router();

const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const { User } = require('../models');
const authMiddleware = require('../middlewares/auth');


// ========================
//   REGISTER
// ========================
router.post('/register', [
    body('name').notEmpty(),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
    body('role').optional().isIn(['ADMIN', 'CLIENT'])
], async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

        const { name, email, password, role } = req.body;

        const existing = await User.findOne({ where: { email } });
        if (existing) return res.status(400).json({ message: 'Email already in use' });

        const user = await User.create({
            name,
            email,
            password,
            role: role || 'CLIENT'
        });

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.TOKEN_EXPIRES_IN || '7d' }
        );

        res.json({
            user: { id: user.id, name: user.name, email: user.email, role: user.role },
            token
        });

    } catch (err) {
        next(err);
    }
});


// ========================
//   LOGIN
// ========================
router.post('/login', [
    body('email').isEmail(),
    body('password').notEmpty()
], async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

        const { email, password } = req.body;

        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        const valid = await user.validatePassword(password);
        if (!valid) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.TOKEN_EXPIRES_IN || '7d' }
        );

        res.json({
            user: { id: user.id, name: user.name, email: user.email, role: user.role },
            token
        });

    } catch (err) {
        next(err);
    }
});


// ========================
//   GET ME (AUTENTICADO)
// ========================
router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'role']
    });

    res.json(user);
  } catch (err) {
    next(err);
  }
});


module.exports = router;
