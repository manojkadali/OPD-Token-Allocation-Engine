const Token = require('../models/Token');
const Patient = require('../models/Patient');
const Slot = require('../models/Slot');
const slotManagementService = require('./slotManagementService');

class TokenAllocationService {
    /**
     * Main token allocation method
     * Implements the core allocation algorithm with priority handling
     * Note: For production with replica set, add MongoDB transactions
     */
    async allocateToken(bookingData) {
        try {
            const { slotId, patientId, source, notes } = bookingData;

            // Validate slot
            const slot = await Slot.findById(slotId);
            if (!slot || !slot.isActive) {
                throw new Error('Slot not found or inactive');
            }

            // Validate patient
            const patient = await Patient.findById(patientId);
            if (!patient) {
                throw new Error('Patient not found');
            }

            // Check if patient qualifies for follow-up
            const isFollowUp = patient.checkFollowUpEligibility();
            const effectiveSource = isFollowUp && source === 'online' ? 'follow-up' : source;

            // Calculate priority score
            const priorityScore = Token.calculatePriority(effectiveSource, isFollowUp);

            // Check slot availability based on source priority
            const isEmergency = source === 'emergency';
            if (!slot.canAcceptToken(isEmergency)) {
                if (isEmergency) {
                    throw new Error('Emergency capacity limit exceeded');
                }
                throw new Error('Slot is full');
            }

            // Generate unique token number
            const tokenNumber = await Token.generateTokenNumber(slotId, slot.doctorId);

            // Create token
            const token = new Token({
                tokenNumber,
                slotId,
                patientId,
                doctorId: slot.doctorId,
                source: effectiveSource,
                priorityScore,
                status: 'booked',
                bookedAt: new Date(),
                notes: notes || ''
            });

            await token.save();

            // Update slot count
            await slotManagementService.incrementSlotCount(slotId, null);

            // Update patient's last visit date and history
            patient.lastVisitDate = new Date();
            patient.visitHistory.push({
                tokenId: token._id,
                visitDate: new Date(),
                doctorId: slot.doctorId
            });
            await patient.save();

            // Populate details for response
            await token.populate([
                { path: 'patientId', select: 'name phone age' },
                { path: 'doctorId', select: 'name specialization' },
                { path: 'slotId', select: 'date startTime endTime status currentCount maxCapacity' }
            ]);

            return token;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Emergency token insertion
     * Can exceed normal capacity limits
     */
    async allocateEmergencyToken(bookingData) {
        try {
            const emergencyData = {
                ...bookingData,
                source: 'emergency'
            };

            const token = await this.allocateToken(emergencyData);

            return {
                token,
                warning: token.slotId.currentCount > token.slotId.maxCapacity
                    ? 'Emergency token allocated beyond normal capacity'
                    : null
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Cancel a token and reallocate slot
     */
    async cancelToken(tokenId, cancellationReason = '') {
        try {
            const token = await Token.findById(tokenId);

            if (!token) {
                throw new Error('Token not found');
            }

            if (token.status === 'cancelled') {
                throw new Error('Token already cancelled');
            }

            if (token.status === 'completed') {
                throw new Error('Cannot cancel completed token');
            }

            // Cancel the token
            const cancelled = token.cancel(cancellationReason);
            if (!cancelled) {
                throw new Error('Token cannot be cancelled in current status');
            }

            await token.save();

            // Decrement slot count to free up capacity
            await slotManagementService.decrementSlotCount(token.slotId, null);

            return {
                success: true,
                message: 'Token cancelled successfully',
                token
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Mark token as checked in
     */
    async checkInToken(tokenId) {
        try {
            const token = await Token.findById(tokenId);

            if (!token) {
                throw new Error('Token not found');
            }

            const checkedIn = token.checkIn();
            if (!checkedIn) {
                throw new Error('Token cannot be checked in (current status: ' + token.status + ')');
            }

            await token.save();

            return token;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Mark token as no-show
     */
    async markNoShow(tokenId) {
        try {
            const token = await Token.findById(tokenId);

            if (!token) {
                throw new Error('Token not found');
            }

            const marked = token.markNoShow();
            if (!marked) {
                throw new Error('Token cannot be marked as no-show');
            }

            await token.save();

            return token;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Complete a token (patient visit finished)
     */
    async completeToken(tokenId) {
        try {
            const token = await Token.findById(tokenId);

            if (!token) {
                throw new Error('Token not found');
            }

            const completed = token.complete();
            if (!completed) {
                throw new Error('Only checked-in tokens can be completed');
            }

            await token.save();

            return token;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get all tokens for a slot
     */
    async getSlotTokens(slotId, statusFilter = null) {
        try {
            const query = { slotId };
            if (statusFilter) {
                query.status = statusFilter;
            }

            const tokens = await Token.find(query)
                .populate('patientId', 'name phone age')
                .populate('doctorId', 'name specialization')
                .sort({ priorityScore: -1, bookedAt: 1 });

            return tokens;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get patient's token history
     */
    async getPatientTokens(patientId, limit = 10) {
        try {
            const tokens = await Token.find({ patientId })
                .populate('doctorId', 'name specialization')
                .populate('slotId', 'date startTime endTime')
                .sort({ bookedAt: -1 })
                .limit(limit);

            return tokens;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get token statistics for a doctor/date
     */
    async getTokenStatistics(doctorId, date) {
        try {
            const dateObj = new Date(date);
            dateObj.setHours(0, 0, 0, 0);

            // Get all slots for this doctor and date
            const slots = await Slot.find({ doctorId, date: dateObj });
            const slotIds = slots.map(s => s._id);

            // Get all tokens for these slots
            const tokens = await Token.find({ slotId: { $in: slotIds } });

            const stats = {
                totalSlots: slots.length,
                totalCapacity: slots.reduce((sum, slot) => sum + slot.maxCapacity, 0),
                totalBooked: tokens.length,
                bySource: {
                    emergency: tokens.filter(t => t.source === 'emergency').length,
                    priority: tokens.filter(t => t.source === 'priority').length,
                    followUp: tokens.filter(t => t.source === 'follow-up').length,
                    online: tokens.filter(t => t.source === 'online').length,
                    walkIn: tokens.filter(t => t.source === 'walk-in').length
                },
                byStatus: {
                    booked: tokens.filter(t => t.status === 'booked').length,
                    checkedIn: tokens.filter(t => t.status === 'checked-in').length,
                    completed: tokens.filter(t => t.status === 'completed').length,
                    cancelled: tokens.filter(t => t.status === 'cancelled').length,
                    noShow: tokens.filter(t => t.status === 'no-show').length
                }
            };

            return stats;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = new TokenAllocationService();
