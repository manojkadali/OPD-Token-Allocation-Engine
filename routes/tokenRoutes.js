const express = require('express');
const router = express.Router();
const tokenController = require('../controllers/tokenController');

// Book a new token
router.post('/book', tokenController.bookToken.bind(tokenController));

// Book emergency token
router.post('/emergency', tokenController.bookEmergencyToken.bind(tokenController));

// Cancel a token
router.put('/:id/cancel', tokenController.cancelToken.bind(tokenController));

// Check in a token
router.put('/:id/checkin', tokenController.checkInToken.bind(tokenController));

// Mark token as no-show
router.put('/:id/noshow', tokenController.markNoShow.bind(tokenController));

// Complete a token
router.put('/:id/complete', tokenController.completeToken.bind(tokenController));

// Get all tokens for a slot
router.get('/slot/:slotId', tokenController.getSlotTokens.bind(tokenController));

// Get patient's token history
router.get('/patient/:patientId', tokenController.getPatientTokens.bind(tokenController));

// Get token statistics for a doctor/date
router.get('/stats/:doctorId/:date', tokenController.getTokenStats.bind(tokenController));

module.exports = router;
