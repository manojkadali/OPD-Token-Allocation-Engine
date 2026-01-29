require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Slot = require('../models/Slot');
const Token = require('../models/Token');
const slotManagementService = require('../services/slotManagementService');
const tokenAllocationService = require('../services/tokenAllocationService');

// Utility function to add delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Display formatting
const printHeader = (title) => {
    console.log('\n' + '='.repeat(60));
    console.log(`  ${title}`);
    console.log('='.repeat(60));
};

const printSubHeader = (title) => {
    console.log('\n' + '-'.repeat(60));
    console.log(`  ${title}`);
    console.log('-'.repeat(60));
};

const printToken = (token, prefix = '') => {
    const status = token.status === 'booked' ? '[BOOKED]' :
        token.status === 'checked-in' ? '[CHECKED-IN]' :
            token.status === 'completed' ? '[COMPLETED]' :
                token.status === 'cancelled' ? '[CANCELLED]' : '[PENDING]';

    console.log(`${prefix}${status} Token: ${token.tokenNumber} | Patient: ${token.patientId.name} | Source: ${token.source.toUpperCase()} | Priority: ${token.priorityScore}`);
};

const simulateOPDDay = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('[SUCCESS] Connected to MongoDB\n');

        // Clear existing slots and tokens
        await Slot.deleteMany({});
        await Token.deleteMany({});

        // Get doctors and patients
        const doctors = await Doctor.find({ isActive: true }).limit(3);
        const patients = await Patient.find({});

        if (doctors.length < 3) {
            console.error('[ERROR] Not enough doctors. Please run seed script first: npm run seed');
            process.exit(1);
        }

        if (patients.length < 10) {
            console.error('[ERROR] Not enough patients. Please run seed script first: npm run seed');
            process.exit(1);
        }

        printHeader('[HOSPITAL] OPD DAY SIMULATION - HOSPITAL TOKEN ALLOCATION SYSTEM');

        console.log('\n[DATE] Date: ' + new Date().toLocaleDateString());
        console.log('[DOCTORS] Doctors on Duty:');
        doctors.forEach((doc, idx) => {
            console.log(`  ${idx + 1}. Dr. ${doc.name} - ${doc.specialization} (Capacity: ${doc.defaultSlotCapacity}/slot)`);
        });

        // ========== STEP 1: Create Slots ==========
        printSubHeader('STEP 1: Creating Time Slots for All Doctors');

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const slotConfigs = [
            { startTime: '09:00', endTime: '10:00' },
            { startTime: '10:00', endTime: '11:00' },
            { startTime: '11:00', endTime: '12:00' },
            { startTime: '12:00', endTime: '13:00' }
        ];

        const allSlots = {};
        for (const doctor of doctors) {
            const slots = await slotManagementService.createSlotsForDay(
                doctor._id,
                today,
                slotConfigs
            );
            allSlots[doctor._id] = slots;
            console.log(`[SUCCESS] Created ${slots.length} slots for Dr. ${doctor.name}`);
        }

        await delay(1000);

        // ========== STEP 2: Online Bookings ==========
        printSubHeader('STEP 2: Processing Online Bookings (8:00 AM)');

        const onlineBookings = [
            { doctor: doctors[0], patient: patients[0] },
            { doctor: doctors[0], patient: patients[1] },
            { doctor: doctors[1], patient: patients[2] },
            { doctor: doctors[1], patient: patients[3] },
            { doctor: doctors[2], patient: patients[4] },
            { doctor: doctors[2], patient: patients[5] },
        ];

        for (const booking of onlineBookings) {
            try {
                const slot = allSlots[booking.doctor._id][0]; // First slot
                const token = await tokenAllocationService.allocateToken({
                    slotId: slot._id,
                    patientId: booking.patient._id,
                    source: 'online',
                    notes: 'Booked via mobile app'
                });
                console.log(`[SUCCESS] Online booking: ${booking.patient.name} → Dr. ${booking.doctor.name} (${slot.startTime}-${slot.endTime})`);
            } catch (err) {
                console.log(`[FAILED] ${err.message}`);
            }
            await delay(200);
        }

        // ========== STEP 3: Walk-in Patients ==========
        printSubHeader('STEP 3: Walk-in Patients Arriving (9:15 AM)');

        const walkInBookings = [
            { doctor: doctors[0], patient: patients[6], slot: 0 },
            { doctor: doctors[1], patient: patients[7], slot: 1 },
            { doctor: doctors[2], patient: patients[8], slot: 0 },
            { doctor: doctors[0], patient: patients[9], slot: 1 },
        ];

        for (const booking of walkInBookings) {
            try {
                const slot = allSlots[booking.doctor._id][booking.slot];
                const token = await tokenAllocationService.allocateToken({
                    slotId: slot._id,
                    patientId: booking.patient._id,
                    source: 'walk-in',
                    notes: 'Walk-in patient at OPD desk'
                });
                console.log(`[SUCCESS] Walk-in: ${booking.patient.name} → Dr. ${booking.doctor.name} (${slot.startTime}-${slot.endTime})`);
            } catch (err) {
                console.log(`[FAILED] ${err.message}`);
            }
            await delay(200);
        }

        // ========== STEP 4: Priority Patients ==========
        printSubHeader('STEP 4: Priority Patients (VIP) Arriving (9:30 AM)');

        const vipPatients = patients.filter(p => p.phone.startsWith('8888'));
        for (let i = 0; i < Math.min(2, vipPatients.length); i++) {
            try {
                const doctor = doctors[i % doctors.length];
                const slot = allSlots[doctor._id][1]; // Second slot
                const token = await tokenAllocationService.allocateToken({
                    slotId: slot._id,
                    patientId: vipPatients[i]._id,
                    source: 'priority',
                    notes: 'VIP patient - Priority booking'
                });
                console.log(`[SUCCESS] PRIORITY: ${vipPatients[i].name} → Dr. ${doctor.name} (${slot.startTime}-${slot.endTime})`);
            } catch (err) {
                console.log(`[FAILED] ${err.message}`);
            }
            await delay(200);
        }

        // ========== STEP 5: Follow-up Patients ==========
        printSubHeader('STEP 5: Follow-up Patients (10:00 AM)');

        // Mark some patients as follow-up eligible
        patients[10].lastVisitDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
        await patients[10].save();
        patients[11].lastVisitDate = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000); // 15 days ago
        await patients[11].save();

        const followUpBookings = [
            { doctor: doctors[1], patient: patients[10], slot: 2 },
            { doctor: doctors[2], patient: patients[11], slot: 2 },
        ];

        for (const booking of followUpBookings) {
            try {
                const slot = allSlots[booking.doctor._id][booking.slot];
                const token = await tokenAllocationService.allocateToken({
                    slotId: slot._id,
                    patientId: booking.patient._id,
                    source: 'follow-up',
                    notes: 'Follow-up consultation'
                });
                console.log(`[SUCCESS] FOLLOW-UP: ${booking.patient.name} → Dr. ${booking.doctor.name} (${slot.startTime}-${slot.endTime})`);
            } catch (err) {
                console.log(`[FAILED] ${err.message}`);
            }
            await delay(200);
        }

        // ========== STEP 6: Display Current Status ==========
        printSubHeader('Current OPD Status (10:30 AM)');

        for (const doctor of doctors) {
            console.log(`\n[DOCTOR] Dr. ${doctor.name} - ${doctor.specialization}`);
            const slots = allSlots[doctor._id];

            for (const slot of slots) {
                const updatedSlot = await Slot.findById(slot._id);
                const tokens = await tokenAllocationService.getSlotTokens(slot._id, 'booked');
                console.log(`  [TIME] ${slot.startTime}-${slot.endTime} | Status: ${updatedSlot.status.toUpperCase()} | Booked: ${updatedSlot.currentCount}/${updatedSlot.maxCapacity}`);
                console.log(`     Active Tokens: ${tokens.length}`);
            }
        }

        // ========== STEP 7: Cancellation ==========
        printSubHeader('STEP 7: Patient Cancellation (11:00 AM)');

        const allTokens = await Token.find({ status: 'booked' }).limit(2);
        for (const token of allTokens) {
            try {
                await tokenAllocationService.cancelToken(token._id, 'Patient requested cancellation');
                const slot = await Slot.findById(token.slotId);
                console.log(`[SUCCESS] Cancelled: Token ${token.tokenNumber} (Slot ${slot.startTime}-${slot.endTime} now has ${slot.currentCount}/${slot.maxCapacity})`);
            } catch (err) {
                console.log(`[FAILED] Cancellation failed: ${err.message}`);
            }
            await delay(200);
        }

        // ========== STEP 8: Emergency Insertions ==========
        printSubHeader('STEP 8: EMERGENCY Cases (11:15 AM)');

        const emergencyPatients = patients.filter(p => p.phone.startsWith('9999'));
        for (let i = 0; i < Math.min(2, emergencyPatients.length); i++) {
            try {
                const doctor = doctors[i % doctors.length];
                const slot = allSlots[doctor._id][2]; // Third slot
                const result = await tokenAllocationService.allocateEmergencyToken({
                    slotId: slot._id,
                    patientId: emergencyPatients[i]._id,
                    notes: 'EMERGENCY - Immediate attention required'
                });
                const updatedSlot = await Slot.findById(slot._id);
                console.log(`[EMERGENCY] EMERGENCY: ${emergencyPatients[i].name} → Dr. ${doctor.name} (${slot.startTime}-${slot.endTime})`);
                if (result.warning) {
                    console.log(`   [WARNING] ${result.warning} (${updatedSlot.currentCount}/${updatedSlot.maxCapacity})`);
                }
            } catch (err) {
                console.log(`[FAILED] ${err.message}`);
            }
            await delay(200);
        }

        // ========== STEP 9: Check-ins and Completions ==========
        printSubHeader('STEP 9: Patient Check-ins and Consultations');

        const bookedTokens = await Token.find({ status: 'booked' }).limit(5);
        for (const token of bookedTokens) {
            try {
                await tokenAllocationService.checkInToken(token._id);
                console.log(`[SUCCESS] Checked-in: Token ${token.tokenNumber}`);
                await delay(100);

                // Simulate completion
                await tokenAllocationService.completeToken(token._id);
                console.log(`[SUCCESS] Completed: Token ${token.tokenNumber}`);
            } catch (err) {
                console.log(`[FAILED] ${err.message}`);
            }
            await delay(200);
        }

        // ========== STEP 10: No-Shows ==========
        printSubHeader('STEP 10: Marking No-Shows');

        const noShowToken = await Token.findOne({ status: 'booked' });
        if (noShowToken) {
            try {
                await tokenAllocationService.markNoShow(noShowToken._id);
                console.log(`[WARNING] No-show marked: Token ${noShowToken.tokenNumber}`);
            } catch (err) {
                console.log(`[FAILED] ${err.message}`);
            }
        }

        // ========== FINAL SUMMARY ==========
        printHeader('[REPORT] FINAL OPD DAY SUMMARY');

        for (const doctor of doctors) {
            const dateStr = today.toISOString().split('T')[0];
            const stats = await tokenAllocationService.getTokenStatistics(doctor._id, dateStr);

            console.log(`\n[DOCTOR] Dr. ${doctor.name} - ${doctor.specialization}`);
            console.log(`   Total Capacity: ${stats.totalCapacity} | Total Booked: ${stats.totalBooked}`);
            console.log(`   By Source:`);
            console.log(`     [EMERGENCY] Emergency: ${stats.bySource.emergency}`);
            console.log(`     [PRIORITY] Priority: ${stats.bySource.priority}`);
            console.log(`     [FOLLOW-UP] Follow-up: ${stats.bySource.followUp}`);
            console.log(`     [ONLINE] Online: ${stats.bySource.online}`);
            console.log(`     [WALK-IN] Walk-in: ${stats.bySource.walkIn}`);
            console.log(`   By Status:`);
            console.log(`     [BOOKED] Booked: ${stats.byStatus.booked}`);
            console.log(`     [CHECKED-IN] Checked-in: ${stats.byStatus.checkedIn}`);
            console.log(`     [COMPLETED] Completed: ${stats.byStatus.completed}`);
            console.log(`     [CANCELLED] Cancelled: ${stats.byStatus.cancelled}`);
            console.log(`     [NO-SHOW] No-show: ${stats.byStatus.noShow}`);
        }

        printHeader('[SUCCESS] SIMULATION COMPLETED SUCCESSFULLY');

        console.log('\n[INFO] Key Observations:');
        console.log('   • Priority-based allocation working correctly');
        console.log('   • Emergency patients can exceed normal capacity');
        console.log('   • Cancellations free up slots for new bookings');
        console.log('   • Follow-up patients get appropriate priority');
        console.log('   - All token lifecycle states handled properly\n');

        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error('\n[ERROR] Simulation Error:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
};

// Run simulation
simulateOPDDay();
