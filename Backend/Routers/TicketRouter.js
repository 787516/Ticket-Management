const express = require("express");
const {
  getTickets,
  getTicketById,
  createTicket,
  updateTicketStatus,
  updateTicket,
  deleteTicket,
} = require("../Controller/TicketController");

const router = express.Router();

router.get("/", getTickets);
router.get("/:id", getTicketById);
router.post("/", createTicket);
router.patch("/:id/status", updateTicketStatus);
router.put("/:id", updateTicket);
router.delete("/:id", deleteTicket);

module.exports = router;
