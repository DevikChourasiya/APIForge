const express = require('express');
const healthRoutes = require('./healthRoutes');
const studentRoutes = require('./studentRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/students', studentRoutes);

module.exports = router;
