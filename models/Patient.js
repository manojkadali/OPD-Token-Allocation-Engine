const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Patient name is required'],
        trim: true
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        match: [/^\d{10}$/, 'Please provide a valid 10-digit phone number']
    },
    age: {
        type: Number,
        required: [true, 'Age is required'],
        min: [0, 'Age cannot be negative'],
        max: [150, 'Please provide a valid age']
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other'],
        required: true
    },
    visitHistory: [{
        tokenId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Token'
        },
        visitDate: {
            type: Date,
            default: Date.now
        },
        doctorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Doctor'
        }
    }],
    isFollowUp: {
        type: Boolean,
        default: false
    },
    lastVisitDate: {
        type: Date
    }
}, {
    timestamps: true
});

// Index for quick phone lookup
patientSchema.index({ phone: 1 });

// Method to check if patient qualifies for follow-up priority
patientSchema.methods.checkFollowUpEligibility = function () {
    if (!this.lastVisitDate) return false;
    const daysSinceLastVisit = (Date.now() - this.lastVisitDate) / (1000 * 60 * 60 * 24);
    return daysSinceLastVisit <= 30; // Follow-up within 30 days
};

module.exports = mongoose.model('Patient', patientSchema);
