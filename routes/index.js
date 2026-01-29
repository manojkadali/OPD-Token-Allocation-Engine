const express = require('express');
const router = express.Router();
const { DoctorController, PatientController } = require('../controllers/doctorPatientController');

// Doctor routes
router.post('/doctors', DoctorController.registerDoctor.bind(DoctorController));
router.get('/doctors', DoctorController.getAllDoctors.bind(DoctorController));
router.get('/doctors/:id', DoctorController.getDoctorById.bind(DoctorController));
router.put('/doctors/:id', DoctorController.updateDoctor.bind(DoctorController));

// Patient routes
router.post('/patients', PatientController.registerPatient.bind(PatientController));
router.get('/patients/phone/:phone', PatientController.getPatientByPhone.bind(PatientController));
router.get('/patients/:id', PatientController.getPatientById.bind(PatientController));

module.exports = router;
