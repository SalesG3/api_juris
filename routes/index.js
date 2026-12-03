const express = require('express');
const router = express.Router();

const loginRoutes = require('./login');
const fichasRoutes = require('./fichas');

router.use('/fichas', fichasRoutes);
router.use('/', loginRoutes);

module.exports = router;