const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Match = require('../models/Match');

router.post('/predict', [
  body('email').isEmail().normalizeEmail(),
  body('predictions').isArray({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, predictions } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Check time constraints
    for (const pred of predictions) {
      const match = await Match.findById(pred.matchId);
      if (!match) {
        return res.status(404).json({ error: `Match ${pred.matchId} not found` });
      }
      const oneHourBefore = new Date(match.date.getTime() - 60 * 60 * 1000);
      if (new Date() > oneHourBefore) {
        return res.status(400).json({ error: 'Too late to predict for match: ' + match.homeTeam + ' vs ' + match.awayTeam });
      }
    }

    const predsWithTime = predictions.map(p => ({ ...p, submittedAt: new Date() }));
    user = new User({ email, predictions: predsWithTime });
    await user.save();

    // Add to matches
    for (const pred of predsWithTime) {
      const match = await Match.findById(pred.matchId);
      if (match) {
        match.predictions.push({ userEmail: email, home: pred.home, away: pred.away, submittedAt: new Date() });
        await match.save();
      }
    }

    res.json({ message: 'Predictions submitted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;