const { pool } = require('./database');

async function initializeSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trips (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS members (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      tripID INT UNSIGNED NOT NULL,
      name VARCHAR(255) NOT NULL,
      PRIMARY KEY (id),
      INDEX idx_members_tripID (tripID)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

module.exports = { initializeSchema };
