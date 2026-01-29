const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
    tokenNumber: {
        type: String,
        required: true,
        unique: true
    },
    slotId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Slot',
        required: [true, 'Slot ID is required']
    },
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: [true, 'Patient ID is required']
    },
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: [true, 'Doctor ID is required']
    },
    source: {
        type: String,
        enum: ['online', 'walk-in', 'priority', 'follow-up', 'emergency'],
        required: [true, 'Token source is required']
    },
    priorityScore: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    status: {
        type: String,
        enum: ['booked', 'checked-in', 'completed', 'cancelled', 'no-show'],
        default: 'booked'
    },
    bookedAt: {
        type: Date,
        default: Date.now
    },
    checkedInAt: {
        type: Date
    },
    completedAt: {
        type: Date
    },
    cancelledAt: {
        type: Date
    },
    cancellationReason: {
        type: String
    },
    notes: {
        type: String
    }
}, {
    timestamps: true
});

// Compound indexes for efficient queries
tokenSchema.index({ slotId: 1, status: 1 });
tokenSchema.index({ patientId: 1, bookedAt: -1 });
tokenSchema.index({ doctorId: 1, status: 1 });
// Note: tokenNumber index is automatically created by unique: true in schema

// Static method to calculate priority score based on source
tokenSchema.statics.calculatePriority = function (source, isFollowUp = false) {
    const priorityMap = {
        'emergency': 100,
        'priority': 75,
        'follow-up': 50,
        'online': 25,
        'walk-in': 10
    };

    // If marked as follow-up from patient history, upgrade priority
    if (isFollowUp && source === 'online') {
        return priorityMap['follow-up'];
    }

    return priorityMap[source] || 10;
};

// Static method to generate token number
tokenSchema.statics.generateTokenNumber = async function (slotId, doctorId) {
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');

    // Get count of tokens for this slot
    const count = await this.countDocuments({ slotId });
    const tokenNum = String(count + 1).padStart(3, '0');

    // Format: YYYYMMDD-DOCID-SLOTID-NUM
    const docIdShort = doctorId.toString().slice(-4);
    const slotIdShort = slotId.toString().slice(-4);

    return `${dateStr}-${docIdShort}-${slotIdShort}-${tokenNum}`;
};

// Method to mark as checked in
tokenSchema.methods.checkIn = function () {
    if (this.status === 'booked') {
        this.status = 'checked-in';
        this.checkedInAt = new Date();
        return true;
    }
    return false;
};

// Method to cancel token
tokenSchema.methods.cancel = function (reason = '') {
    if (this.status === 'booked' || this.status === 'checked-in') {
        this.status = 'cancelled';
        this.cancelledAt = new Date();
        this.cancellationReason = reason;
        return true;
    }
    return false;
};

// Method to mark as no-show
tokenSchema.methods.markNoShow = function () {
    if (this.status === 'booked' || this.status === 'checked-in') {
        this.status = 'no-show';
        return true;
    }
    return false;
};

// Method to mark as completed
tokenSchema.methods.complete = function () {
    if (this.status === 'checked-in') {
        this.status = 'completed';
        this.completedAt = new Date();
        return true;
    }
    return false;
};

module.exports = mongoose.model('Token', tokenSchema);
