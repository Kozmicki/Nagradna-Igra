const express = require('express');
const router = express.Router();
const Match = require('../models/Match');

router.get('/today', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0,0,0,0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const matches = await Match.find({ date: { $gte: today, $lt: tomorrow } });
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { homeTeam, awayTeam, date } = req.body;
    const match = new Match({ homeTeam, awayTeam, date });
    await match.save();
    res.json(match);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;