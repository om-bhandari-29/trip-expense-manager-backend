const express = require('express');
const { upsertTrip } = require('../controllers/tripsController');

const router = express.Router();

router.put('/', upsertTrip);

module.exports = router;
