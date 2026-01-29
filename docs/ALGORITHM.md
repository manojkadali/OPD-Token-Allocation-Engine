# Token Allocation Algorithm - Technical Documentation

## Overview

The OPD Token Allocation Engine implements a priority-based, capacity-aware scheduling algorithm that handles multiple token sources while maintaining strict per-slot capacity limits and supporting dynamic reallocation.

---

## Core Algorithm

### 1. Token Allocation Flow

```
┌─────────────────────────────────────────────────────────────┐
│  STEP 1: Request Validation                                 │
│  ✓ Validate slot exists and is active                       │
│  ✓ Validate patient exists                                  │
│  ✓ Check patient eligibility (follow-up status)             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 2: Priority Calculation                               │
│  • Calculate priority score based on source                 │
│  • Upgrade to follow-up if patient visited within 30 days   │
│  • Emergency always gets highest priority (100)             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 3: Capacity Check                                     │
│  IF emergency:                                              │
│    ✓ Allow if (currentCount - maxCapacity) < 5             │
│  ELSE:                                                      │
│    ✓ Allow only if currentCount < maxCapacity              │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 4: Token Generation                                   │
│  • Generate unique token number (format: DATE-DOC-SLOT-SEQ) │
│  • Create token with all metadata                           │
│  • Status = 'booked'                                        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 5: Slot Update (Atomic Transaction)                  │
│  • Increment slot currentCount                              │
│  • Update slot status (active/full/over-capacity)           │
│  • Update patient visit history                             │
│  • Commit or rollback as atomic operation                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Priority Scoring System

### Scoring Matrix

```javascript
const priorityMap = {
  'emergency': 100,    // Critical - always highest
  'priority': 75,      // VIP/Paid patients
  'follow-up': 50,     // Return patients
  'online': 25,        // Pre-booked
  'walk-in': 10        // Lowest priority
};
```

### Dynamic Priority Upgrade

**Follow-up Detection Logic:**
```javascript
function checkFollowUpEligibility(patient) {
  if (!patient.lastVisitDate) return false;
  
  const daysSinceLastVisit = 
    (Date.now() - patient.lastVisitDate) / (1000 * 60 * 60 * 24);
  
  return daysSinceLastVisit <= 30; // 30-day window
}
```

**When to Upgrade:**
- If patient has visited within 30 days
- AND booking source is 'online'
- THEN upgrade priority from 25 → 50

---

## Capacity Management

### Hard Limits (Regular Tokens)

```
currentCount < maxCapacity
```

**Enforcement:**
- Online bookings: BLOCKED if full
- Walk-in: BLOCKED if full
- Priority: BLOCKED if full
- Follow-up: BLOCKED if full

### Soft Limits (Emergency Tokens)

```
(currentCount - maxCapacity) < EMERGENCY_ALLOWED_OVER_CAPACITY
```

**Default:** `EMERGENCY_ALLOWED_OVER_CAPACITY = 5`

**Behavior:**
- Slot with capacity 20 can accept up to 25 emergency tokens
- Beyond 25, even emergency is rejected
- Slot status changes to 'over-capacity'

### Slot Status State Machine

```
┌──────────┐
│  active  │ ◄─── Initial state (currentCount < maxCapacity)
└────┬─────┘
     │ currentCount reaches maxCapacity
     ▼
┌──────────┐
│   full   │ ◄─── No regular tokens, emergencies allowed
└────┬─────┘
     │ emergency exceeds maxCapacity
     ▼
┌─────────────────┐
│ over-capacity   │ ◄─── Emergency exceeded, limited slots
└────┬────────────┘
     │ slot.isActive = false
     ▼
┌──────────┐
│cancelled │ ◄─── No more tokens allowed
└──────────┘
```

---

## Dynamic Reallocation

### Cancellation Handling

**Workflow:**
```
1. Mark token as 'cancelled'
2. Decrement slot.currentCount
3. Update slot status (may change from 'full' to 'active')
4. Capacity now available for new bookings
```

**Transaction Safety:**
```javascript
async cancelToken(tokenId) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    // 1. Cancel token
    token.status = 'cancelled';
    await token.save({ session });
    
    // 2. Free capacity
    slot.currentCount -= 1;
    await slot.save({ session });
    
    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  }
}
```

### No-Show Handling

**Current Behavior:**
- Token marked as 'no-show'
- Capacity **NOT** freed (to maintain records)
- Can be configured to free capacity

**Alternative Strategy:**
```javascript
// Option: Free capacity on no-show
async markNoShow(tokenId) {
  token.status = 'no-show';
  await decrementSlotCount(token.slotId);
}
```

---

## Edge Cases

### 1. Simultaneous Bookings (Race Condition)

**Problem:** Two requests try to book the last slot simultaneously

**Solution:** MongoDB transactions with optimistic locking
```javascript
// Transaction ensures atomicity
const session = await mongoose.startSession();
session.startTransaction();

// Both operations succeed or both fail
await token.save({ session });
await slot.save({ session });

await session.commitTransaction();
```

### 2. Cancellation of Non-Cancellable Tokens

**Rules:**
- Can cancel: `booked`, `checked-in`
- ❌ Cannot cancel: `completed`, `cancelled`, `no-show`

**Implementation:**
```javascript
cancel(reason) {
  if (!['booked', 'checked-in'].includes(this.status)) {
    return false; // Reject
  }
  this.status = 'cancelled';
  return true;
}
```

### 3. Capacity Reduction Below Current Count

**Problem:** Admin reduces capacity from 30 to 15, but 20 tokens already booked

**Solution:** Reject capacity update
```javascript
updateSlotCapacity(slotId, newCapacity) {
  if (newCapacity < slot.currentCount) {
    throw new Error('Cannot set capacity below current token count');
  }
  slot.maxCapacity = newCapacity;
}
```

**Alternative:** Allow but mark as over-capacity

### 4. Emergency Beyond Emergency Limit

**Scenario:** 
- Slot capacity: 20
- Current count: 25 (emergency limit reached)
- New emergency request arrives

**Behavior:**
```javascript
if (isEmergency) {
  const overCapacityLimit = 5;
  if ((currentCount - maxCapacity) >= overCapacityLimit) {
    throw new Error('Emergency capacity limit exceeded');
  }
}
```

### 5. Follow-up Patient with No History

**Handling:**
```javascript
const isFollowUp = patient.checkFollowUpEligibility();
// Returns false if lastVisitDate is null
// Patient gets normal priority for their source
```

### 6. Multiple Cancellations in Same Slot

**Thread-Safe Decrement:**
```javascript
async decrementSlotCount(slotId, session) {
  const slot = await Slot.findById(slotId).session(session);
  
  if (slot.currentCount > 0) {
    slot.currentCount -= 1;
  }
  // Prevents negative counts
  
  await slot.save({ session });
}
```

---

## Failure Handling

### Database Connection Loss

**Strategy:** Graceful shutdown
```javascript
mongoose.connection.on('error', (err) => {
  console.error('MongoDB error:', err);
  // Reject new requests, complete in-flight operations
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  process.exit(0);
});
```

### Transaction Failures

**Rollback Mechanism:**
```javascript
try {
  // Perform operations
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error; // Propagate to caller
} finally {
  session.endSession();
}
```

### Validation Failures

**Early Exit:**
- Validate all inputs before database operations
- Return descriptive error messages
- HTTP 400 for validation errors
- HTTP 404 for not found
- HTTP 500 for server errors

---

## Performance Optimizations

### 1. Database Indexes

```javascript
// Compound index for slot queries
slotSchema.index({ doctorId: 1, date: 1, startTime: 1 });

// Token lookup indexes
tokenSchema.index({ slotId: 1, status: 1 });
tokenSchema.index({ patientId: 1, bookedAt: -1 });
```

### 2. Connection Pooling

```javascript
mongoose.connect(uri, {
  maxPoolSize: 10,  // Reuse connections
  serverSelectionTimeoutMS: 5000
});
```

### 3. Query Optimization

```javascript
// Populate only needed fields
.populate('doctorId', 'name specialization')
.populate('patientId', 'name phone age')

// Limit results
.limit(10)
```

---

## Trade-offs

| Decision | Pros | Cons |
|----------|------|------|
| **MongoDB Transactions** | Data consistency, atomicity | Slight performance overhead |
| **Emergency Soft Limit** | Handles critical cases | Can exceed capacity |
| **No-show doesn't free capacity** | Maintains records | Reduces available slots |
| **Follow-up auto-upgrade** | Better patient experience | May surprise walk-ins |
| **Sequential token numbers** | Easy tracking | Reveals booking order |

---

## Future Enhancements

1. **Waitlist System:** Auto-assign cancelled slots to waitlisted patients
2. **Smart Scheduling:** ML-based prediction of no-shows
3. **Overbooking:** Intentional overbooking based on historical no-show rates
4. **Time-based Priority:** Earlier arrival time gets preference within same priority
5. **Slot Splitting:** Break large slots into smaller ones dynamically
6. **Load Balancing:** Suggest less-busy doctors to patients

---

## Conclusion

This algorithm balances:
- **Strict capacity control** (prevents overcrowding)
- **Flexible emergency handling** (saves lives)
- **Fair prioritization** (rewards loyalty, serves urgent needs)
- **Dynamic adaptation** (handles cancellations, no-shows)
- **Data integrity** (transaction safety)

The design is production-ready, handles real-world edge cases, and provides a solid foundation for hospital OPD operations.
