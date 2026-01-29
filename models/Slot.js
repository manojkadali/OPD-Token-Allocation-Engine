const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: [true, 'Doctor ID is required']
    },
    date: {
        type: Date,
        required: [true, 'Date is required']
    },
    startTime: {
        type: String,
        required: [true, 'Start time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)']
    },
    endTime: {
        type: String,
        required: [true, 'End time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)']
    },
    maxCapacity: {
        type: Number,
        required: true,
        min: [1, 'Capacity must be at least 1'],
        default: 20
    },
    currentCount: {
        type: Number,
        default: 0,
        min: 0
    },
    status: {
        type: String,
        enum: ['active', 'full', 'over-capacity', 'cancelled'],
        default: 'active'
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Compound index for efficient slot queries
slotSchema.index({ doctorId: 1, date: 1, startTime: 1 });
slotSchema.index({ date: 1, status: 1 });

// Virtual for available slots
slotSchema.virtual('availableSlots').get(function () {
    return Math.max(0, this.maxCapacity - this.currentCount);
});

// Method to check if slot can accept new token
slotSchema.methods.canAcceptToken = function (isEmergency = false) {
    if (!this.isActive || this.status === 'cancelled') {
        return false;
    }

    if (isEmergency) {
        // Emergency can go beyond capacity with a limit
        const overCapacityLimit = parseInt(process.env.EMERGENCY_ALLOWED_OVER_CAPACITY) || 5;
        return (this.currentCount - this.maxCapacity) < overCapacityLimit;
    }

    return this.currentCount < this.maxCapacity;
};

// Method to update slot status based on current count
slotSchema.methods.updateStatus = function () {
    if (!this.isActive) {
        this.status = 'cancelled';
    } else if (this.currentCount > this.maxCapacity) {
        this.status = 'over-capacity';
    } else if (this.currentCount >= this.maxCapacity) {
        this.status = 'full';
    } else {
        this.status = 'active';
    }
};

// Pre-save hook to update status
slotSchema.pre('save', async function () {
    this.updateStatus();
});

module.exports = mongoose.model('Slot', slotSchema);
