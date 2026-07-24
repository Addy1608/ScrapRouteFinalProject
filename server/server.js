// server/server.js
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const adminRoutes = require("./routes/adminRoutes");
const geoRoutes = require("./routes/geoRoutes");
const sendEmail = require("./email"); // Import email function

// Load config
dotenv.config();

// Connect to Database
connectDB();

const app = express();

// Middleware
app.use(express.json({ limit: "50mb" })); // base64 multi-image payloads
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cors()); // Allows frontend to talk to backend
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/geo", geoRoutes);

// Simple Route to test
app.get("/", (req, res) => {
  res.send("ScrapRoute API is running...");
});

// Email test route
app.get("/send-email", async (req, res) => {
  await sendEmail(
    "receiver@gmail.com",
    "Test Email",
    "Hello from your app ðŸš€"
  );

  res.send("Email sent!");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));