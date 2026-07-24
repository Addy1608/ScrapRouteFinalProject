const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { geocodeSearch } = require("../controllers/geoController");

const router = express.Router();

router.get("/search", protect, geocodeSearch);

module.exports = router;
