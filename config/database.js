const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');
dotenv.config();

// Conexión SQLite
const sqlite = new Sequelize({
  dialect: 'sqlite',
  storage: process.env.DATABASE_STORAGE || 'database.sqlite',
  logging: false,
});

// Conexión PostgreSQL
const postgres = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: false,
  }
);

// Selección automática según variable de entorno
const sequelize =
  process.env.DB_DIALECT === 'postgres' ? postgres : sqlite;

module.exports = { sequelize, sqlite, postgres };
