const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Joi = require('joi');

class DoctorController {
    /**
     * Register a new doctor
     * POST /api/doctors
     */
    async registerDoctor(req, res) {
        try {
            const schema = Joi.object({
                name: Joi.string().required(),
                specialization: Joi.string().valid('General', 'Cardiology', 'Orthopedics', 'Pediatrics', 'Dermatology', 'ENT', 'Neurology', 'Other').required(),
                qualification: Joi.string().required(),
                registrationNumber: Joi.string().required(),
                workingDays: Joi.array().items(Joi.string().valid('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')).optional(),
                defaultSlotDuration: Joi.number().min(15).max(120).optional(),
                defaultSlotCapacity: Joi.number().min(1).max(100).optional()
            });

            const { error, value } = schema.validate(req.body);
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: 'Validation error',
                    error: error.details[0].message
                });
            }

            const doctor = new Doctor(value);
            await doctor.save();

            res.status(201).json({
                success: true,
                message: 'Doctor registered successfully',
                data: doctor
            });
        } catch (err) {
            if (err.code === 11000) {
                return res.status(400).json({
                    success: false,
                    message: 'Registration number already exists'
                });
            }
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get all doctors
     * GET /api/doctors
     */
    async getAllDoctors(req, res) {
        try {
            const { active } = req.query;
            const query = active !== undefined ? { isActive: active === 'true' } : {};

            const doctors = await Doctor.find(query).sort({ name: 1 });

            res.json({
                success: true,
                count: doctors.length,
                data: doctors
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get doctor by ID
     * GET /api/doctors/:id
     */
    async getDoctorById(req, res) {
        try {
            const { id } = req.params;

            const doctor = await Doctor.findById(id);
            if (!doctor) {
                return res.status(404).json({
                    success: false,
                    message: 'Doctor not found'
                });
            }

            res.json({
                success: true,
                data: doctor
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Update doctor
     * PUT /api/doctors/:id
     */
    async updateDoctor(req, res) {
        try {
            const { id } = req.params;

            const doctor = await Doctor.findByIdAndUpdate(id, req.body, {
                new: true,
                runValidators: true
            });

            if (!doctor) {
                return res.status(404).json({
                    success: false,
                    message: 'Doctor not found'
                });
            }

            res.json({
                success: true,
                message: 'Doctor updated successfully',
                data: doctor
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }
}

class PatientController {
    /**
     * Register a new patient
     * POST /api/patients
     */
    async registerPatient(req, res) {
        try {
            const schema = Joi.object({
                name: Joi.string().required(),
                phone: Joi.string().pattern(/^\d{10}$/).required(),
                age: Joi.number().min(0).max(150).required(),
                gender: Joi.string().valid('Male', 'Female', 'Other').required()
            });

            const { error, value } = schema.validate(req.body);
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: 'Validation error',
                    error: error.details[0].message
                });
            }

            // Check if patient exists
            let patient = await Patient.findOne({ phone: value.phone });
            if (patient) {
                return res.status(400).json({
                    success: false,
                    message: 'Patient with this phone number already exists',
                    data: patient
                });
            }

            patient = new Patient(value);
            await patient.save();

            res.status(201).json({
                success: true,
                message: 'Patient registered successfully',
                data: patient
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get or find patient by phone
     * GET /api/patients/phone/:phone
     */
    async getPatientByPhone(req, res) {
        try {
            const { phone } = req.params;

            const patient = await Patient.findOne({ phone });
            if (!patient) {
                return res.status(404).json({
                    success: false,
                    message: 'Patient not found'
                });
            }

            res.json({
                success: true,
                data: patient
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }

    /**
     * Get patient by ID
     * GET /api/patients/:id
     */
    async getPatientById(req, res) {
        try {
            const { id } = req.params;

            const patient = await Patient.findById(id);
            if (!patient) {
                return res.status(404).json({
                    success: false,
                    message: 'Patient not found'
                });
            }

            res.json({
                success: true,
                data: patient
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message
            });
        }
    }
}

module.exports = {
    DoctorController: new DoctorController(),
    PatientController: new PatientController()
};
