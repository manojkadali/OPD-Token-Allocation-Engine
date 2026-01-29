const tokenAllocationService = require('../services/tokenAllocationService');
const Joi = require('joi');

class TokenController {
    /**
     * Book a new token
     * POST /api/tokens/book
     */
    async bookToken(req, res) {
        try {
            // Validation schema
            const schema = Joi.object({
                slotId: Joi.string().required(),
                patientId: Joi.string().required(),
                source: Joi.string().valid('online', 'walk-in', 'priority', 'follow-up').required(),
                notes: Joi.string().optional()
            });

            const { error, value } = schema.validate(req.body);
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: 'Validation error',
                    error: error.details[0].message
                });
            }

            const token = await tokenAllocationService.allocateToken(value);

            res.status(201).json({
                success: true,
                message: 'Token booked successfully',
                data: token
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Book emergency token
     * POST /api/tokens/emergency
     */
    async bookEmergencyToken(req, res) {
        try {
            const schema = Joi.object({
                slotId: Joi.string().required(),
                patientId: Joi.string().required(),
                notes: Joi.string().optional()
            });

            const { error, value } = schema.validate(req.body);
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: 'Validation error',
                    error: error.details[0].message
                });
            }

            const result = await tokenAllocationService.allocateEmergencyToken(value);

            res.status(201).json({
                success: true,
                message: 'Emergency token allocated',
                data: result.token,
                warning: result.warning
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Cancel a token
     * PUT /api/tokens/:id/cancel
     */
    async cancelToken(req, res) {
        try {
            const { id } = req.params;
            const { reason } = req.body;

            const result = await tokenAllocationService.cancelToken(id, reason);

            res.json({
                success: true,
                message: result.message,
                data: result.token
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Check in a token
     * PUT /api/tokens/:id/checkin
     */
    async checkInToken(req, res) {
        try {
            const { id } = req.params;

            const token = await tokenAllocationService.checkInToken(id);

            res.json({
                success: true,
                message: 'Patient checked in successfully',
                data: token
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Mark token as no-show
     * PUT /api/tokens/:id/noshow
     */
    async markNoShow(req, res) {
        try {
            const { id } = req.params;

            const token = await tokenAllocationService.markNoShow(id);

            res.json({
                success: true,
                message: 'Token marked as no-show',
                data: token
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Complete a token
     * PUT /api/tokens/:id/complete
     */
    async completeToken(req, res) {
        try {
            const { id } = req.params;

            const token = await tokenAllocationService.completeToken(id);

            res.json({
                success: true,
                message: 'Token completed',
                data: token
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get all tokens for a slot
     * GET /api/tokens/slot/:slotId
     */
    async getSlotTokens(req, res) {
        try {
            const { slotId } = req.params;
            const { status } = req.query;

            const tokens = await tokenAllocationService.getSlotTokens(slotId, status);

            res.json({
                success: true,
                count: tokens.length,
                data: tokens
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get patient's token history
     * GET /api/tokens/patient/:patientId
     */
    async getPatientTokens(req, res) {
        try {
            const { patientId } = req.params;
            const limit = parseInt(req.query.limit) || 10;

            const tokens = await tokenAllocationService.getPatientTokens(patientId, limit);

            res.json({
                success: true,
                count: tokens.length,
                data: tokens
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get token statistics
     * GET /api/tokens/stats/:doctorId/:date
     */
    async getTokenStats(req, res) {
        try {
            const { doctorId, date } = req.params;

            const stats = await tokenAllocationService.getTokenStatistics(doctorId, date);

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
}

module.exports = new TokenController();
