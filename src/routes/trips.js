const express = require('express');
const { upsertTrip } = require('../controllers/tripsController');

const router = express.Router();

router.post('/', upsertTrip);

module.exports = router;
