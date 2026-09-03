const mysql = require('mysql2/promise');
const fs = require('fs');
require('dotenv').config();

(async () => {
  let connection;
  try {
    // Lee el archivo SQL
    const sqlContent = fs.readFileSync('./db/grifos_center.sql', 'utf8');

    // Elimina las líneas CREATE DATABASE y USE (la base ya existe)
    const lines = sqlContent.split('\n');
    const filteredLines = lines.filter(line => 
      !line.trim().toUpperCase().startsWith('CREATE DATABASE') &&
      !line.trim().toUpperCase().startsWith('USE')
    );
    const cleanSql = filteredLines.join('\n');

    // Conecta a la base remota usando las variables del .env
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      multipleStatements: true // Permite ejecutar varias sentencias SQL
    });

    console.log('✅ Conectado a la base remota. Ejecutando script...');
    await connection.query(cleanSql);
    console.log('✅ Script ejecutado correctamente. Tablas y datos creados.');
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) await connection.end();
  }
})();