const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { initializeDatabase } = require("./DBConnect");
const ticketRouter = require("./Routers/TicketRouter");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Support Ticket API is running" });
});

app.use("/api/tickets", ticketRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: "Something went wrong" });
});

const PORT = process.env.PORT || 5000;

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database initialization failed", error);
    process.exit(1);
  });
