const express = require('express');
const rateLimit = require('express-rate-limit');
const asyncHandler = require('../utils/asyncHandler');
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Previše pokušaja prijave. Pokušajte ponovno za 15 minuta.' }
});

router.get('/session', authController.checkSession);
router.post('/login', loginLimiter, asyncHandler(authController.login));
router.post('/logout', requireAdmin, authController.logout);
router.use(requireAdmin);
router.get('/settings', asyncHandler(adminController.getSettings));
router.put('/settings', asyncHandler(adminController.updateSettings));
router.get('/matches', asyncHandler(adminController.getMatches));
router.post('/matches', asyncHandler(adminController.createMatch));
router.patch('/matches/:id', asyncHandler(adminController.updateMatch));
router.delete('/matches/:id', asyncHandler(adminController.deleteMatch));
router.patch('/matches/:id/result', asyncHandler(adminController.updateResult));
router.patch('/participants/:participantId/predictions/:matchId', asyncHandler(adminController.updatePrediction));
router.delete('/participants/:participantId/predictions/:matchId', asyncHandler(adminController.deletePrediction));
router.post('/leaderboard/winner', asyncHandler(adminController.drawWinner));
router.get('/leaderboard', asyncHandler(adminController.getLeaderboard));

module.exports = router;
