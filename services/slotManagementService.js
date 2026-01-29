const Slot = require('../models/Slot');
const Doctor = require('../models/Doctor');
const moment = require('moment');

class SlotManagementService {
    /**
     * Create slots for a doctor for a specific date
     */
    async createSlotsForDay(doctorId, date, slotConfig = []) {
        try {
            const doctor = await Doctor.findById(doctorId);
            if (!doctor || !doctor.isActive) {
                throw new Error('Doctor not found or inactive');
            }

            const dateObj = new Date(date);
            dateObj.setHours(0, 0, 0, 0);

            // Check if slots already exist for this date
            const existingSlots = await Slot.find({ doctorId, date: dateObj });
            if (existingSlots.length > 0) {
                throw new Error('Slots already exist for this date');
            }

            // Create slots based on configuration
            const slots = [];
            for (const config of slotConfig) {
                const slot = new Slot({
                    doctorId,
                    date: dateObj,
                    startTime: config.startTime,
                    endTime: config.endTime,
                    maxCapacity: config.maxCapacity || doctor.defaultSlotCapacity,
                    currentCount: 0,
                    status: 'active',
                    isActive: true
                });
                slots.push(slot);
            }

            const createdSlots = await Slot.insertMany(slots);
            return createdSlots;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get available slots for a doctor on a specific date
     */
    async getAvailableSlots(doctorId, date, includeOverCapacity = false) {
        try {
            const dateObj = new Date(date);
            dateObj.setHours(0, 0, 0, 0);

            const query = {
                doctorId,
                date: dateObj,
                isActive: true
            };

            if (!includeOverCapacity) {
                query.status = { $in: ['active', 'full'] };
            }

            const slots = await Slot.find(query)
                .sort({ startTime: 1 })
                .populate('doctorId', 'name specialization');

            return slots;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get slot by ID with doctor details
     */
    async getSlotById(slotId) {
        try {
            const slot = await Slot.findById(slotId)
                .populate('doctorId', 'name specialization qualification');

            if (!slot) {
                throw new Error('Slot not found');
            }

            return slot;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Update slot capacity
     */
    async updateSlotCapacity(slotId, newCapacity) {
        try {
            const slot = await Slot.findById(slotId);

            if (!slot) {
                throw new Error('Slot not found');
            }

            if (newCapacity < slot.currentCount) {
                throw new Error('Cannot set capacity below current token count');
            }

            slot.maxCapacity = newCapacity;
            await slot.save();

            return slot;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Increment slot count (called when token is booked)
     */
    async incrementSlotCount(slotId, session = null) {
        try {
            const slot = await Slot.findById(slotId).session(session);

            if (!slot) {
                throw new Error('Slot not found');
            }

            slot.currentCount += 1;
            await slot.save({ session });

            return slot;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Decrement slot count (called when token is cancelled)
     */
    async decrementSlotCount(slotId, session = null) {
        try {
            const slot = await Slot.findById(slotId).session(session);

            if (!slot) {
                throw new Error('Slot not found');
            }

            if (slot.currentCount > 0) {
                slot.currentCount -= 1;
                await slot.save({ session });
            }

            return slot;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get slot statistics
     */
    async getSlotStats(slotId) {
        try {
            const slot = await Slot.findById(slotId);

            if (!slot) {
                throw new Error('Slot not found');
            }

            const Token = require('../models/Token');

            const stats = {
                slotId: slot._id,
                maxCapacity: slot.maxCapacity,
                currentCount: slot.currentCount,
                availableSlots: Math.max(0, slot.maxCapacity - slot.currentCount),
                status: slot.status,
                tokenBreakdown: {
                    booked: await Token.countDocuments({ slotId, status: 'booked' }),
                    checkedIn: await Token.countDocuments({ slotId, status: 'checked-in' }),
                    completed: await Token.countDocuments({ slotId, status: 'completed' }),
                    cancelled: await Token.countDocuments({ slotId, status: 'cancelled' }),
                    noShow: await Token.countDocuments({ slotId, status: 'no-show' })
                }
            };

            return stats;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Cancel a slot (cancels all associated tokens)
     */
    async cancelSlot(slotId, reason = '') {
        try {
            const slot = await Slot.findById(slotId);

            if (!slot) {
                throw new Error('Slot not found');
            }

            slot.isActive = false;
            slot.status = 'cancelled';
            await slot.save();

            // Cancel all booked tokens for this slot
            const Token = require('../models/Token');
            await Token.updateMany(
                { slotId, status: { $in: ['booked', 'checked-in'] } },
                {
                    status: 'cancelled',
                    cancelledAt: new Date(),
                    cancellationReason: reason || 'Slot cancelled by system'
                }
            );

            return slot;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = new SlotManagementService();
