
## Response Format
All API responses follow this structure:
```json
{
  "success": true/false,
  "message": "Description",
  "data": { ... },
  "count": 0  // for list endpoints
}
```

---

## 1. Doctor Endpoints

### Register a Doctor
**POST** `/doctors`

**Request Body:**
```json
{
  "name": "Dr. Rajesh Kumar",
  "specialization": "Cardiology",
  "qualification": "MD (Cardiology), DM",
  "registrationNumber": "MCI-CARD-2015-001",
  "workingDays": ["Monday", "Tuesday", "Wednesday"],
  "defaultSlotDuration": 60,
  "defaultSlotCapacity": 25
}
```

**Response:**
```json
{
  "success": true,
  "message": "Doctor registered successfully",
  "data": { /* doctor object */ }
}
```

### Get All Doctors
**GET** `/doctors?active=true`

### Get Doctor by ID
**GET** `/doctors/:id`

### Update Doctor
**PUT** `/doctors/:id`

---

## 2. Patient Endpoints

### Register a Patient
**POST** `/patients`

**Request Body:**
```json
{
  "name": "Ramesh Singh",
  "phone": "9876543210",
  "age": 45,
  "gender": "Male"
}
```

### Get Patient by Phone
**GET** `/patients/phone/:phone`

### Get Patient by ID
**GET** `/patients/:id`

---

## 3. Slot Endpoints

### Create Slots
**POST** `/slots/create`

**Request Body:**
```json
{
  "doctorId": "507f1f77bcf86cd799439011",
  "date": "2026-01-29",
  "slots": [
    {
      "startTime": "09:00",
      "endTime": "10:00",
      "maxCapacity": 25
    },
    {
      "startTime": "10:00",
      "endTime": "11:00",
      "maxCapacity": 25
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Slots created successfully",
  "count": 2,
  "data": [ /* array of slots */ ]
}
```

### Get Available Slots
**GET** `/slots/available?doctorId=507f1f77bcf86cd799439011&date=2026-01-29`

**Response:**
```json
{
  "success": true,
  "count": 4,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "doctorId": { "name": "Dr. Rajesh Kumar", "specialization": "Cardiology" },
      "date": "2026-01-29T00:00:00.000Z",
      "startTime": "09:00",
      "endTime": "10:00",
      "maxCapacity": 25,
      "currentCount": 5,
      "status": "active"
    }
  ]
}
```

### Get Slot by ID
**GET** `/slots/:id`

### Update Slot Capacity
**PUT** `/slots/:id/capacity`

**Request Body:**
```json
{
  "maxCapacity": 30
}
```

### Get Slot Statistics
**GET** `/slots/:id/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "slotId": "507f1f77bcf86cd799439012",
    "maxCapacity": 25,
    "currentCount": 15,
    "availableSlots": 10,
    "status": "active",
    "tokenBreakdown": {
      "booked": 12,
      "checkedIn": 2,
      "completed": 0,
      "cancelled": 1,
      "noShow": 0
    }
  }
}
```

### Cancel a Slot
**PUT** `/slots/:id/cancel`

**Request Body:**
```json
{
  "reason": "Doctor unavailable"
}
```

---

## 4. Token Endpoints

### Book a Token
**POST** `/tokens/book`

**Request Body:**
```json
{
  "slotId": "507f1f77bcf86cd799439012",
  "patientId": "507f1f77bcf86cd799439013",
  "source": "online",
  "notes": "First consultation"
}
```

**Valid Sources:** `online`, `walk-in`, `priority`, `follow-up`

**Response:**
```json
{
  "success": true,
  "message": "Token booked successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439014",
    "tokenNumber": "20260129-0011-0012-001",
    "slotId": { /* slot details */ },
    "patientId": { "name": "Ramesh Singh", "phone": "9876543210" },
    "doctorId": { "name": "Dr. Rajesh Kumar" },
    "source": "online",
    "priorityScore": 25,
    "status": "booked",
    "bookedAt": "2026-01-29T04:30:00.000Z"
  }
}
```

### Book Emergency Token
**POST** `/tokens/emergency`

**Request Body:**
```json
{
  "slotId": "507f1f77bcf86cd799439012",
  "patientId": "507f1f77bcf86cd799439013",
  "notes": "Critical condition"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Emergency token allocated",
  "data": { /* token object */ },
  "warning": "Emergency token allocated beyond normal capacity"
}
```

### Cancel a Token
**PUT** `/tokens/:id/cancel`

**Request Body:**
```json
{
  "reason": "Patient unable to visit"
}
```

### Check-in a Token
**PUT** `/tokens/:id/checkin`

**Response:**
```json
{
  "success": true,
  "message": "Patient checked in successfully",
  "data": { /* token with status: 'checked-in' */ }
}
```

### Mark as No-Show
**PUT** `/tokens/:id/noshow`

### Complete a Token
**PUT** `/tokens/:id/complete`

### Get Tokens for a Slot
**GET** `/tokens/slot/:slotId?status=booked`

**Optional Query Params:**
- `status`: Filter by status (booked, checked-in, completed, cancelled, no-show)

### Get Patient's Tokens
**GET** `/tokens/patient/:patientId?limit=10`

**Optional Query Params:**
- `limit`: Number of tokens to return (default: 10)

### Get Token Statistics
**GET** `/tokens/stats/:doctorId/:date`

**Example:** `/tokens/stats/507f1f77bcf86cd799439011/2026-01-29`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSlots": 4,
    "totalCapacity": 100,
    "totalBooked": 45,
    "bySource": {
      "emergency": 2,
      "priority": 5,
      "followUp": 8,
      "online": 20,
      "walkIn": 10
    },
    "byStatus": {
      "booked": 30,
      "checkedIn": 5,
      "completed": 7,
      "cancelled": 2,
      "noShow": 1
    }
  }
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation error",
  "error": "slotId is required"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Doctor not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

---

## Common Error Messages

- `"Slot is full"` - Normal capacity reached (emergency can still book)
- `"Emergency capacity limit exceeded"` - Even emergency limit reached
- `"Doctor not found or inactive"` - Invalid doctor
- `"Slot not found or inactive"` - Invalid slot
- `"Token already cancelled"` - Cannot cancel again
- `"Cannot cancel completed token"` - Token already completed
- `"Only checked-in tokens can be completed"` - Must check-in first
- `"Cannot set capacity below current token count"` - Invalid capacity update

---

## Priority Scoring

The system automatically assigns priority scores:

| Source | Score | Description |
|--------|-------|-------------|
| Emergency | 100 | Immediate attention required |
| Priority | 75 | VIP/paid priority patients |
| Follow-up | 50 | Return visit within 30 days |
| Online | 25 | Pre-booked via app/website |
| Walk-in | 10 | Direct OPD desk registration |

Notes:
- Patients with visits within 30 days automatically get follow-up priority
- Emergency tokens can exceed normal slot capacity
- Cancellations free up capacity for new bookings
