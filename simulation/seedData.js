require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

const seedData = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('[SUCCESS] Connected to MongoDB');

        // Clear existing data
        await Doctor.deleteMany({});
        await Patient.deleteMany({});
        console.log('[DELETE] Cleared existing data');

        // Seed Doctors
        const doctors = [
            {
                name: 'Dr. Rajesh Kumar',
                specialization: 'Cardiology',
                qualification: 'MD (Cardiology), DM',
                registrationNumber: 'MCI-CARD-2015-001',
                workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                defaultSlotDuration: 60,
                defaultSlotCapacity: 25,
                isActive: true
            },
            {
                name: 'Dr. Priya Sharma',
                specialization: 'Orthopedics',
                qualification: 'MS (Orthopedics)',
                registrationNumber: 'MCI-ORTHO-2018-045',
                workingDays: ['Monday', 'Tuesday', 'Thursday', 'Friday', 'Saturday'],
                defaultSlotDuration: 60,
                defaultSlotCapacity: 20,
                isActive: true
            },
            {
                name: 'Dr. Amit Patel',
                specialization: 'General',
                qualification: 'MBBS, MD (General Medicine)',
                registrationNumber: 'MCI-GEN-2012-089',
                workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                defaultSlotDuration: 60,
                defaultSlotCapacity: 30,
                isActive: true
            }
        ];

        const createdDoctors = await Doctor.insertMany(doctors);
        console.log(`[SUCCESS] Created ${createdDoctors.length} doctors`);

        // Seed Patients
        const patients = [
            { name: 'Ramesh Singh', phone: '9876543210', age: 45, gender: 'Male' },
            { name: 'Sunita Devi', phone: '9876543211', age: 38, gender: 'Female' },
            { name: 'Vikram Rao', phone: '9876543212', age: 52, gender: 'Male' },
            { name: 'Anjali Mehta', phone: '9876543213', age: 29, gender: 'Female' },
            { name: 'Suresh Reddy', phone: '9876543214', age: 61, gender: 'Male' },
            { name: 'Kavita Joshi', phone: '9876543215', age: 34, gender: 'Female' },
            { name: 'Manoj Gupta', phone: '9876543216', age: 48, gender: 'Male' },
            { name: 'Deepa Nair', phone: '9876543217', age: 41, gender: 'Female' },
            { name: 'Arun Kumar', phone: '9876543218', age: 55, gender: 'Male' },
            { name: 'Meera Iyer', phone: '9876543219', age: 27, gender: 'Female' },
            { name: 'Rohit Sharma', phone: '9876543220', age: 33, gender: 'Male' },
            { name: 'Pooja Verma', phone: '9876543221', age: 36, gender: 'Female' },
            { name: 'Karthik Menon', phone: '9876543222', age: 44, gender: 'Male' },
            { name: 'Shalini Das', phone: '9876543223', age: 31, gender: 'Female' },
            { name: 'Praveen Reddy', phone: '9876543224', age: 58, gender: 'Male' },
            { name: 'Lakshmi Pillai', phone: '9876543225', age: 42, gender: 'Female' },
            { name: 'Ganesh Yadav', phone: '9876543226', age: 39, gender: 'Male' },
            { name: 'Radha Krishna', phone: '9876543227', age: 50, gender: 'Female' },
            { name: 'Harish Patel', phone: '9876543228', age: 35, gender: 'Male' },
            { name: 'Nisha Kapoor', phone: '9876543229', age: 28, gender: 'Female' },
            // Emergency patients
            { name: 'Emergency Patient 1', phone: '9999999991', age: 60, gender: 'Male' },
            { name: 'Emergency Patient 2', phone: '9999999992', age: 45, gender: 'Female' },
            // Priority patients
            { name: 'VIP Patient 1', phone: '8888888881', age: 55, gender: 'Male' },
            { name: 'VIP Patient 2', phone: '8888888882', age: 40, gender: 'Female' }
        ];

        const createdPatients = await Patient.insertMany(patients);
        console.log(`[SUCCESS] Created ${createdPatients.length} patients`);

        console.log('\n' + '='.repeat(50));
        console.log('[DATA] Seed Data Summary');
        console.log('='.repeat(50));
        console.log('\n[DOCTORS] Doctors:');
        createdDoctors.forEach((doc, idx) => {
            console.log(`  ${idx + 1}. ${doc.name} (${doc.specialization}) - ID: ${doc._id}`);
        });

        console.log('\n[PATIENTS] Sample Patients (showing first 5):');
        createdPatients.slice(0, 5).forEach((patient, idx) => {
            console.log(`  ${idx + 1}. ${patient.name} - Phone: ${patient.phone} - ID: ${patient._id}`);
        });
        console.log(`  ... and ${createdPatients.length - 5} more patients`);

        console.log('\n[SUCCESS] Seeding completed successfully!');
        console.log('='.repeat(50) + '\n');

        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error('[ERROR] Error seeding data:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
};

seedData();
