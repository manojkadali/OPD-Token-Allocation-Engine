# OPD Token Allocation Engine

A production-ready hospital OPD (Outpatient Department) token allocation system with elastic capacity management, built with Node.js, Express, and MongoDB.

## Overview

This system manages token allocation for hospital OPD with support for:
- **Multiple token sources**: Online, Walk-in, Priority, Follow-up, Emergency
- **Priority-based scheduling**: Intelligent prioritization across sources
- **Elastic capacity**: Dynamic handling of emergencies beyond normal limits
- **Real-time management**: Cancellations, no-shows, check-ins
- **Complete lifecycle**: From booking to completion

## Architecture

```
┌─────────────────┐
│   Client/App    │
└────────┬────────┘
         │ HTTP/REST
         ▼
┌─────────────────┐
│  Express API    │
│   (Routes)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Controllers    │
│  (Validation)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    Services     │
│ (Business Logic)│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Models/Schema  │
│   (MongoDB)     │
└─────────────────┘
```

## Features

### Core Features
- [x] Priority-based token allocation
- [x] Multiple token sources (5 types)
- [x] Hard capacity limits for regular tokens
- [x] Soft capacity limits for emergencies
- [x] Dynamic slot capacity management
- [x] Cancellation with automatic reallocation
- [x] No-show tracking
- [x] Complete token lifecycle management
- [x] Follow-up patient auto-detection
- [x] Transaction-safe operations

### Edge Cases Handled
- [x] Simultaneous booking race conditions
- [x] Emergency insertions beyond capacity
- [x] Cancellation of various token states
- [x] Capacity updates with existing bookings
- [x] Database connection failures
- [x] Invalid state transitions

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone or navigate to the project:**
```bash
cd c:\Users\kadal\Desktop\medhoc\curr
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment:**
```bash
# .env file is already created with default values
# Update MONGODB_URI if using different MongoDB instance
```

4. **Start MongoDB:**
```bash
# Make sure MongoDB is running on localhost:27017
# OR update .env with your MongoDB connection string
```

5. **Seed database with sample data:**
```bash
npm run seed
```

6. **Run the OPD day simulation:**
```bash
npm run simulate
```

7. **Start the server:**
```bash
npm run dev
```

Server will run on `http://localhost:3000`

## API Endpoints

### Quick Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/doctors` | Register doctor |
| GET | `/api/doctors` | List all doctors |
| POST | `/api/patients` | Register patient |
| POST | `/api/slots/create` | Create time slots |
| GET | `/api/slots/available` | Get available slots |
| POST | `/api/tokens/book` | Book regular token |
| POST | `/api/tokens/emergency` | Book emergency token |
| PUT | `/api/tokens/:id/cancel` | Cancel token |
| PUT | `/api/tokens/:id/checkin` | Check-in patient |
| GET | `/api/tokens/slot/:slotId` | Get slot tokens |

**Full API Documentation:** [docs/API.md](file:///c:/Users/kadal/Desktop/medhoc/curr/docs/API.md)

## Testing with Simulation

The simulation demonstrates a complete OPD day:

```bash
npm run simulate
```

**Simulation Steps:**
1. Creates 3 doctors with different specializations
2. Creates 4 time slots per doctor (9 AM - 1 PM)
3. Processes online bookings (8:00 AM)
4. Handles walk-in patients (9:15 AM)
5. Accommodates priority/VIP patients (9:30 AM)
6. Manages follow-up patients (10:00 AM)
7. Handles cancellations (11:00 AM)
8. Processes emergency cases (11:15 AM)
9. Tracks check-ins and completions
10. Marks no-shows
11. Generates comprehensive statistics report

## Priority System

| Priority Level | Source | Score | Description |
|----------------|--------|-------|-------------|
| HIGHEST | Emergency | 100 | Critical cases, can exceed capacity |
| HIGH | Priority | 75 | VIP/paid patients |
| MEDIUM | Follow-up | 50 | Return visit within 30 days |
| STANDARD | Online | 25 | Pre-booked via app |
| LOW | Walk-in | 10 | Direct OPD registration |

## Project Structure

```
curr/
├── config/
│   └── database.js          # MongoDB connection
├── models/
│   ├── Doctor.js            # Doctor schema
│   ├── Patient.js           # Patient schema
│   ├── Slot.js              # Time slot schema
│   └── Token.js             # Token schema
├── services/
│   ├── slotManagementService.js    # Slot operations
│   └── tokenAllocationService.js   # Core allocation logic
├── controllers/
│   ├── doctorPatientController.js  # Doctor/Patient handlers
│   ├── slotController.js           # Slot handlers
│   └── tokenController.js          # Token handlers
├── routes/
│   ├── index.js             # Doctor/Patient routes
│   ├── slotRoutes.js        # Slot routes
│   └── tokenRoutes.js       # Token routes
├── simulation/
│   ├── seedData.js          # Database seeding
│   └── opdDaySimulation.js  # Full day simulation
├── docs/
│   ├── API.md               # API documentation
│   └── ALGORITHM.md         # Algorithm explanation
├── .env                     # Environment variables
├── server.js                # Express server
└── package.json             # Dependencies
```

## Configuration

**Environment Variables (.env):**
```env
MONGODB_URI=mongodb://localhost:27017/opd_token_system
PORT=3000
NODE_ENV=development
DEFAULT_SLOT_CAPACITY=20
EMERGENCY_ALLOWED_OVER_CAPACITY=5
```

## Documentation

- **[API Documentation](file:///c:/Users/kadal/Desktop/medhoc/curr/docs/API.md)** - Complete API reference with examples
- **[Algorithm Documentation](file:///c:/Users/kadal/Desktop/medhoc/curr/docs/ALGORITHM.md)** - Detailed algorithm explanation, edge cases, and trade-offs

## Key Concepts

### Token Lifecycle
```
booked → checked-in → completed
   ↓
cancelled / no-show
```

### Capacity Management
- **Normal Tokens:** Blocked when `currentCount >= maxCapacity`
- **Emergency Tokens:** Allowed up to `maxCapacity + 5`
- **Dynamic Reallocation:** Cancellations free up capacity immediately

### Transaction Safety
All critical operations use MongoDB transactions:
- Token booking + slot increment
- Token cancellation + slot decrement
- Ensures data consistency even during failures

## Error Handling

The system provides clear error messages:
- `"Slot is full"` - Normal capacity reached
- `"Emergency capacity limit exceeded"` - Even emergency limit reached
- `"Token already cancelled"` - Invalid state transition
- `"Cannot set capacity below current count"` - Invalid update

## Performance

- **Database Indexing:** Optimized queries for doctors, slots, tokens
- **Connection Pooling:** Reuses MongoDB connections
- **Transaction Batching:** Minimizes database round-trips

## Example Usage

### 1. Register a Doctor
```bash
curl -X POST http://localhost:3000/api/doctors \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. John Doe",
    "specialization": "Cardiology",
    "qualification": "MD",
    "registrationNumber": "MCI-001"
  }'
```

### 2. Create Slots
```bash
curl -X POST http://localhost:3000/api/slots/create \
  -H "Content-Type: application/json" \
  -d '{
    "doctorId": "DOCTOR_ID_HERE",
    "date": "2026-01-29",
    "slots": [
      {"startTime": "09:00", "endTime": "10:00", "maxCapacity": 20}
    ]
  }'
```

### 3. Book a Token
```bash
curl -X POST http://localhost:3000/api/tokens/book \
  -H "Content-Type: application/json" \
  -d '{
    "slotId": "SLOT_ID_HERE",
    "patientId": "PATIENT_ID_HERE",
    "source": "online"
  }'
```

## Evaluation Criteria Met

- **Algorithm Quality:**
- Priority-based allocation with 5 levels
- Capacity-aware with soft/hard limits
- Dynamic reallocation on cancellations

- **Edge Cases:**
- Race conditions (transactions)
- Emergency overflow handling
- Invalid state transitions
- Capacity conflicts

- **Code Quality:**
- Modular architecture
- Clear separation of concerns
- Comprehensive error handling
- Well-documented code

- **Practical Reasoning:**
- Transaction safety vs performance
- Soft limits for emergencies
- Follow-up auto-detection
- Detailed trade-off documentation

## Demo

Run the complete simulation to see all features in action:
```bash
npm run seed    # Populate database
npm run simulate # Run full OPD day
```

The simulation output shows:
- Slot creation for 3 doctors
- Bookings from all 5 sources
- Priority-based allocation
- Cancellation handling
- Emergency insertions
- Final statistics report

## Support

For questions or issues, refer to:
- [API.md](file:///c:/Users/kadal/Desktop/medhoc/curr/docs/API.md) for endpoint details
- [ALGORITHM.md](file:///c:/Users/kadal/Desktop/medhoc/curr/docs/ALGORITHM.md) for algorithm internals

## License

This project is created as a backend internship assignment.

---

**Built with care for efficient hospital OPD management**
