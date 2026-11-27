const express = require('express');
const router = express.Router();
const { login } = require('../controllers/admin.controller');

// POST /api/admin/login — exchange admin username and password for a token
router.post('/login', login);

module.exports = router;
