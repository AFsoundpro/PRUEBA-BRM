// app.js
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const exphbs = require('express-handlebars');

const logger = require('./utils/logger');
const { sequelize, Product, Purchase, User, PurchaseItem } = require('./models');
const authMiddleware = require('./middlewares/auth');
const setUser = require('./middlewares/setUser');
const roleCheck = require('./middlewares/roles');
const errorHandler = require('./middlewares/errorHandler');

// Cargar variables de entorno
dotenv.config();

const app = express();

const hbs = exphbs.create({
  extname: '.hbs',
  defaultLayout: 'main',
  partialsDir: path.join(__dirname, 'views', 'partials') // carpeta de partials
});

app.engine('.hbs', hbs.engine);
app.set('view engine', '.hbs');


// 🔧 Middlewares globales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'))); // para CSS o imágenes

app.use(setUser);


// 🩺 Ruta de salud
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// 🔐 Rutas API (JSON)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/admin/products', authMiddleware, roleCheck(['ADMIN']), require('./routes/admin-products'));
app.use('/api/admin/purchases', authMiddleware, roleCheck(['ADMIN']), require('./routes/admin-purchases'));
app.use('/api/client/purchases', authMiddleware, roleCheck(['CLIENT', 'ADMIN']), require('./routes/client-purchases'));

// 🌐 Rutas de vistas (Handlebars)
app.get('/', (req, res) => {
    res.render('home', { title: 'Inicio del Inventario' });
});

// Rutas de vistas para autenticación
app.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Iniciar Sesión' });
});

app.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Registro de Usuario' });
});


// Vista de productos (ADMIN)
app.get('/productos', async (req, res, next) => {
    try {
        const products = await Product.findAll();
        res.render('productos', {
            title: 'Inventario de Productos',
            products: products.map(p => p.toJSON()),
        });
    } catch (err) {
        next(err);
    }
});

// Vista de factura (CLIENTE)
app.get('/factura/:id', async (req, res, next) => {
  try {
    const purchase = await Purchase.findByPk(req.params.id, {
      include: [
        { model: User, attributes: ['name', 'email'] },
        { model: PurchaseItem, include: [Product] },
      ],
    });

    if (!purchase) {
      return res
        .status(404)
        .render('error', { title: 'Error', message: 'Factura no encontrada' });
    }

    res.render('factura', {
      title: `Factura #${purchase.id}`,
      purchase: purchase.toJSON(),
    });
  } catch (err) {
    next(err);
  }
});


// Vista general de inventario (cliente o admin)
app.get('/inventario', (req, res) => {
  res.render('inventario', { title: 'Inventario de Productos' });
});

// Vista de compras (ADMIN)
app.get('/compras-admin', (req, res) => {
  res.render('comprasAdmin', { title: 'Compras realizadas por clientes' });
});

app.use('/docs', express.static(path.join(__dirname, 'apidoc')));

// 🚫 404 Not Found
app.use((req, res) => {
    // Si la ruta comienza con /api => responde JSON
    if (req.originalUrl.startsWith('/api')) {
        return res.status(404).json({ message: 'Endpoint not found' });
    }
    // Si no, renderiza vista de error
    res.status(404).render('error', { title: '404', message: 'Página no encontrada' });
});

// 🧱 Manejador global de errores
app.use(errorHandler);

// 🚀 Inicializar servidor
const PORT = process.env.PORT || 3000;

(async () => {
    try {
        await sequelize.authenticate();
        logger.info('✅ Database connection established successfully.');

        // Solo para SQLite
        if (sequelize.getDialect() === 'sqlite') {
            await sequelize.query('PRAGMA foreign_keys = OFF;');
        }

        await sequelize.sync({ alter: true });

        if (sequelize.getDialect() === 'sqlite') {
            await sequelize.query('PRAGMA foreign_keys = ON;');
        }

        app.listen(PORT, () => {
            logger.info(`🚀 Server running on port ${PORT}`);
            console.log(`Server running on port ${PORT}`);
        });
    } catch (err) {
        logger.error('❌ Failed to start server', err);
        console.error('Failed to start server:', err);
        process.exit(1);
    }
})();
