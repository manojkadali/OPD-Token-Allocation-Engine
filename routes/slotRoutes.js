const express = require('express');
const router = express.Router();
const slotController = require('../controllers/slotController');

// Create slots for a doctor
router.post('/create', slotController.createSlots.bind(slotController));

// Get available slots
router.get('/available', slotController.getAvailableSlots.bind(slotController));

// Get slot by ID
router.get('/:id', slotController.getSlotById.bind(slotController));

// Update slot capacity
router.put('/:id/capacity', slotController.updateCapacity.bind(slotController));

// Get slot statistics
router.get('/:id/stats', slotController.getSlotStats.bind(slotController));

// Cancel a slot
router.put('/:id/cancel', slotController.cancelSlot.bind(slotController));

module.exports = router;
