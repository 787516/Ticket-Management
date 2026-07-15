const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "Omkar2.0",
  database: process.env.DB_NAME || "interview_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function initializeDatabase() {
  const createTableSql = `
    CREATE TABLE IF NOT EXISTS support_tickets (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      customer_name VARCHAR(150) NOT NULL,
      customer_email VARCHAR(180) NULL,
      subject VARCHAR(255) NOT NULL,
      category ENUM('Technical', 'Billing', 'General', 'Other') NOT NULL,
      priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
      status ENUM('Open', 'In Progress', 'Resolved', 'Closed') NOT NULL DEFAULT 'Open',
      assigned_to VARCHAR(150) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      is_deleted TINYINT(1) NOT NULL DEFAULT 0,
      PRIMARY KEY (id),
      INDEX idx_support_tickets_status (status),
      INDEX idx_support_tickets_priority (priority),
      INDEX idx_support_tickets_category (category),
      INDEX idx_support_tickets_created_at (created_at),
      INDEX idx_support_tickets_is_deleted (is_deleted)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;

  await pool.query(createTableSql);

  const [rows] = await pool.query(
    "SELECT COUNT(*) AS total FROM support_tickets",
  );
  if (rows[0].total === 0) {
    const sampleTickets = [
      [
        "Asha Patel",
        "asha@example.com",
        "Login issue on portal",
        "Technical",
        "High",
        "Open",
        "Dev Team",
      ],
      [
        "Rohan Verma",
        "rohan@example.com",
        "Invoice amount mismatch",
        "Billing",
        "Medium",
        "In Progress",
        "Finance",
      ],
      [
        "Meera Iyer",
        "meera@example.com",
        "Need help with account reset",
        "General",
        "Low",
        "Open",
        "Support",
      ],
      [
        "David Rao",
        "david@example.com",
        "API response timing slow",
        "Technical",
        "High",
        "Resolved",
        "Dev Team",
      ],
      [
        "Priya Shah",
        "priya@example.com",
        "Question about subscription plan",
        "Billing",
        "Medium",
        "Closed",
        "Finance",
      ],
    ];

    for (const ticket of sampleTickets) {
      await pool.query(
        `INSERT INTO support_tickets (customer_name, customer_email, subject, category, priority, status, assigned_to, is_deleted) VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
        ticket,
      );
    }
  }
}

module.exports = { pool, initializeDatabase };
