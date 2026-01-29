const slotManagementService = require('../services/slotManagementService');
const Joi = require('joi');

class SlotController {
    /**
     * Create slots for a doctor for a specific date
     * POST /api/slots/create
     */
    async createSlots(req, res) {
        try {
            const schema = Joi.object({
                doctorId: Joi.string().required(),
                date: Joi.date().required(),
                slots: Joi.array().items(
                    Joi.object({
                        startTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
                        endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
                        maxCapacity: Joi.number().min(1).optional()
                    })
                ).min(1).required()
            });

            const { error, value } = schema.validate(req.body);
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: 'Validation error',
                    error: error.details[0].message
                });
            }

            const slots = await slotManagementService.createSlotsForDay(
                value.doctorId,
                value.date,
                value.slots
            );

            res.status(201).json({
                success: true,
                message: 'Slots created successfully',
                count: slots.length,
                data: slots
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get available slots for a doctor
     * GET /api/slots/available
     */
    async getAvailableSlots(req, res) {
        try {
            const { doctorId, date } = req.query;

            if (!doctorId || !date) {
                return res.status(400).json({
                    success: false,
                    message: 'doctorId and date are required'
                });
            }

            const slots = await slotManagementService.getAvailableSlots(doctorId, date);

            res.json({
                success: true,
                count: slots.length,
                data: slots
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get slot details by ID
     * GET /api/slots/:id
     */
    async getSlotById(req, res) {
        try {
            const { id } = req.params;

            const slot = await slotManagementService.getSlotById(id);

            res.json({
                success: true,
                data: slot
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Update slot capacity
     * PUT /api/slots/:id/capacity
     */
    async updateCapacity(req, res) {
        try {
            const { id } = req.params;
            const { maxCapacity } = req.body;

            if (!maxCapacity || maxCapacity < 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Valid maxCapacity is required'
                });
            }

            const slot = await slotManagementService.updateSlotCapacity(id, maxCapacity);

            res.json({
                success: true,
                message: 'Slot capacity updated',
                data: slot
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get slot statistics
     * GET /api/slots/:id/stats
     */
    async getSlotStats(req, res) {
        try {
            const { id } = req.params;

            const stats = await slotManagementService.getSlotStats(id);

            res.json({
                success: true,
                data: stats
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Cancel a slot
     * PUT /api/slots/:id/cancel
     */
    async cancelSlot(req, res) {
        try {
            const { id } = req.params;
            const { reason } = req.body;

            const slot = await slotManagementService.cancelSlot(id, reason);

            res.json({
                success: true,
                message: 'Slot cancelled successfully',
                data: slot
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }
}

module.exports = new SlotController();
