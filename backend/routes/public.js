const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { getContest } = require('../controllers/publicController');
const { submitPredictions } = require('../controllers/participantController');

const router = express.Router();

router.get('/contest', asyncHandler(getContest));
router.post('/predictions', asyncHandler(submitPredictions));

module.exports = router;
