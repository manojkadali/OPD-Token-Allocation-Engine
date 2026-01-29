const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Doctor name is required'],
        trim: true
    },
    specialization: {
        type: String,
        required: [true, 'Specialization is required'],
        enum: ['General', 'Cardiology', 'Orthopedics', 'Pediatrics', 'Dermatology', 'ENT', 'Neurology', 'Other']
    },
    qualification: {
        type: String,
        required: true
    },
    registrationNumber: {
        type: String,
        required: true,
        unique: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    workingDays: [{
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    }],
    defaultSlotDuration: {
        type: Number,
        default: 60, // in minutes
        min: 15,
        max: 120
    },
    defaultSlotCapacity: {
        type: Number,
        default: 20,
        min: 1,
        max: 100
    }
}, {
    timestamps: true
});

// Index for active doctors lookup
doctorSchema.index({ isActive: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
