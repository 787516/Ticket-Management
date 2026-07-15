const { pool } = require("../DBConnect");

const ALLOWED_CATEGORIES = ["Technical", "Billing", "General", "Other"];
const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];
const ALLOWED_STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

function validateTicketPayload(payload, requireAllFields = true) {
  const errors = [];
  const customerName = payload.customer_name
    ? String(payload.customer_name).trim()
    : "";
  const subject = payload.subject ? String(payload.subject).trim() : "";
  const category = payload.category ? String(payload.category).trim() : "";
  const priority = payload.priority ? String(payload.priority).trim() : "";
  const status = payload.status ? String(payload.status).trim() : "";
  const customerEmail = payload.customer_email
    ? String(payload.customer_email).trim()
    : "";

  if (requireAllFields && !customerName) {
    errors.push("customer_name is required");
  }

  if (requireAllFields && !subject) {
    errors.push("subject is required");
  }

  if (requireAllFields && !category) {
    errors.push("category is required");
  }

  if (requireAllFields && !priority) {
    errors.push("priority is required");
  }

  if (requireAllFields && !status) {
    errors.push("status is required");
  }

  if (category && !ALLOWED_CATEGORIES.includes(category)) {
    errors.push(
      "category must be one of Technical, Billing, General, or Other",
    );
  }

  if (priority && !ALLOWED_PRIORITIES.includes(priority)) {
    errors.push("priority must be one of Low, Medium, or High");
  }

  if (status && !ALLOWED_STATUSES.includes(status)) {
    errors.push("status must be one of Open, In Progress, Resolved, or Closed");
  }

  if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    errors.push("customer_email must be a valid email");
  }

  return errors;
}

async function getTickets(req, res, next) {
  try {
    const search = (req.query.search || "").toString().trim();
    const status = (req.query.status || "").toString().trim();
    const priority = (req.query.priority || "").toString().trim();
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit || "10", 10), 1),
      50,
    );
    const offset = (page - 1) * limit;

    let query = "SELECT * FROM support_tickets WHERE is_deleted = 0";
    const values = [];

    if (search) {
      query += " AND (customer_name LIKE ? OR subject LIKE ?)";
      values.push(`%${search}%`, `%${search}%`);
    }

    if (status) {
      query += " AND status = ?";
      values.push(status);
    }

    if (priority) {
      query += " AND priority = ?";
      values.push(priority);
    }

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    values.push(limit, offset);

    const [tickets] = await pool.query(query, values);
    const [countRows] = await pool.query(
      "SELECT COUNT(*) AS total FROM support_tickets WHERE is_deleted = 0" +
        (search ? " AND (customer_name LIKE ? OR subject LIKE ?)" : "") +
        (status ? " AND status = ?" : "") +
        (priority ? " AND priority = ?" : ""),
      values.slice(0, values.length - 2),
    );

    res.json({
      success: true,
      data: tickets,
      total: countRows[0].total,
      page,
      limit,
    });
  } catch (error) {
    next(error);
  }
}

async function getTicketById(req, res, next) {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM support_tickets WHERE id = ? AND is_deleted = 0",
      [req.params.id],
    );

    if (!rows.length) {
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function createTicket(req, res, next) {
  try {
    const errors = validateTicketPayload(req.body, true);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors[0] });
    }

    const payload = req.body;
    const customerEmail = payload.customer_email
      ? String(payload.customer_email).trim()
      : null;
    const assignedTo = payload.assigned_to
      ? String(payload.assigned_to).trim()
      : null;

    const [result] = await pool.query(
      `INSERT INTO support_tickets (customer_name, customer_email, subject, category, priority, status, assigned_to, is_deleted)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        String(payload.customer_name).trim(),
        customerEmail,
        String(payload.subject).trim(),
        String(payload.category).trim(),
        String(payload.priority).trim(),
        String(payload.status).trim(),
        assignedTo,
      ],
    );

    const [rows] = await pool.query(
      "SELECT * FROM support_tickets WHERE id = ?",
      [result.insertId],
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function updateTicketStatus(req, res, next) {
  try {
    const status = req.body.status ? String(req.body.status).trim() : "";
    if (!ALLOWED_STATUSES.includes(status)) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "status must be one of Open, In Progress, Resolved, or Closed",
        });
    }

    const [result] = await pool.query(
      "UPDATE support_tickets SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND is_deleted = 0",
      [status, req.params.id],
    );

    if (!result.affectedRows) {
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    }

    const [rows] = await pool.query(
      "SELECT * FROM support_tickets WHERE id = ?",
      [req.params.id],
    );
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function updateTicket(req, res, next) {
  try {
    const errors = validateTicketPayload(req.body, true);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors[0] });
    }

    const payload = req.body;
    const customerEmail = payload.customer_email
      ? String(payload.customer_email).trim()
      : null;
    const assignedTo = payload.assigned_to
      ? String(payload.assigned_to).trim()
      : null;

    const [result] = await pool.query(
      `UPDATE support_tickets SET customer_name = ?, customer_email = ?, subject = ?, category = ?, priority = ?, status = ?, assigned_to = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND is_deleted = 0`,
      [
        String(payload.customer_name).trim(),
        customerEmail,
        String(payload.subject).trim(),
        String(payload.category).trim(),
        String(payload.priority).trim(),
        String(payload.status).trim(),
        assignedTo,
        req.params.id,
      ],
    );

    if (!result.affectedRows) {
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    }

    const [rows] = await pool.query(
      "SELECT * FROM support_tickets WHERE id = ?",
      [req.params.id],
    );
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function deleteTicket(req, res, next) {
  try {
    const [result] = await pool.query(
      "UPDATE support_tickets SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND is_deleted = 0",
      [req.params.id],
    );

    if (!result.affectedRows) {
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    }

    res.json({ success: true, message: "Ticket deleted successfully" });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTickets,
  getTicketById,
  createTicket,
  updateTicketStatus,
  updateTicket,
  deleteTicket,
};
