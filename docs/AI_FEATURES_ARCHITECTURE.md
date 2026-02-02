# AI-Driven Health & Interaction Features - Architecture Document

## Overview

This document describes the architecture and implementation of AI-driven health and interaction features for the Smart Dog Neckband platform. The system includes stress measurement, activity classification, sleep detection, medical reminders, and voice messaging capabilities.

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Mobile App (React Native)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Stress  │  │ Activity │  │  Sleep   │  │ Medical  │   │
│  │  Monitor │  │ Tracker  │  │ Tracker  │  │Reminders │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Voice Message Component                    │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────────────────┘
                       │ REST API
┌──────────────────────┴──────────────────────────────────────┐
│              Backend Services (Node.js/TypeScript)          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  API Routes Layer                                     │  │
│  │  - /api/health/*  (Stress, Activity, Sleep)         │  │
│  │  - /api/reminders/*  (Medical Reminders)            │  │
│  │  - /api/voice/*  (Voice Messages)                   │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                    │
│  ┌──────────────────────┴───────────────────────────────┐  │
│  │  Service Layer                                        │  │
│  │  - StressAnalysisService                              │  │
│  │  - ActivityClassificationService                     │  │
│  │  - SleepDetectionService                             │  │
│  │  - MedicalReminderService                            │  │
│  │  - VoiceMessageService                               │  │
│  │  - MQTTService                                       │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                    │
│  ┌──────────────────────┴───────────────────────────────┐  │
│  │  Database Layer (PostgreSQL)                        │  │
│  │  - device_data (extended with motion sensors)       │  │
│  │  - stress_events                                    │  │
│  │  - activity_classifications                        │  │
│  │  - sleep_sessions                                  │  │
│  │  - medical_reminders                               │  │
│  │  - voice_messages                                  │  │
│  │  - dog_profiles (baseline calibration)             │  │
│  └──────────────────────┬───────────────────────────────┘  │
└──────────────────────────┼───────────────────────────────────┘
                           │
┌──────────────────────────┴───────────────────────────────────┐
│              IoT Device (Neckband)                            │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Sensors: HR, Temp, Accelerometer, Gyroscope         │    │
│  │  Output: Speaker (Voice Messages)                    │    │
│  └──────────────────────┬─────────────────────────────┘    │
│                           │ MQTT                             │
│  ┌────────────────────────┴─────────────────────────────┐    │
│  │  MQTT Broker (Mosquitto / AWS IoT Core / HiveMQ)   │    │
│  └──────────────────────────────────────────────────────┘    │
└───────────────────────────────────────────────────────────────┘
```

## Feature Details

### 1. Stress Measurement (AI-Based)

**Goal**: Detect dog stress levels using sensor data with explainable insights.

**Inputs**:
- Heart rate & heart rate variability (HRV)
- Activity patterns
- Body temperature
- Time of day

**Outputs**:
- Stress score (0-100)
- Stress level (Low / Medium / High)
- Explainable insight message
- Contributing factors breakdown

**Algorithm**:
- **Baseline Calibration**: First 7 days of data establishes baseline HR, temp, HRV per dog
- **Breed Adjustment**: Breed-specific defaults applied if insufficient data
- **Scoring Formula**:
  - Heart rate deviation (40% weight)
  - HRV deviation (30% weight) - Lower HRV = Higher stress
  - Activity context mismatch (20% weight)
  - Time-of-day anomaly (10% weight)
- **Explainability**: Each factor contributing to stress score is tracked and displayed

**Database Schema**:
```sql
CREATE TABLE stress_events (
    id SERIAL PRIMARY KEY,
    dog_id INTEGER REFERENCES dogs(id),
    stress_score DECIMAL(3,1),
    stress_level VARCHAR(20),
    insight TEXT,
    contributing_factors JSONB,
    baseline_hr INTEGER,
    current_hr INTEGER,
    hrv_ms INTEGER,
    activity_context VARCHAR(50),
    timestamp TIMESTAMP
);
```

**API Endpoints**:
- `GET /api/health/stress/:dogId/analyze` - Analyze current stress
- `GET /api/health/stress/:dogId/trend` - Get stress history
- `GET /api/health/stress/:dogId/baseline` - Get baseline values

### 2. AI Motion & Activity Classification

**Goal**: Classify dog activities using motion sensor data.

**Inputs**:
- Accelerometer data (x, y, z axes)
- Gyroscope data (x, y, z axes)
- Time windows (5-10 seconds)

**Outputs**:
- Activity labels: walking, running, resting, scratching, excessive_movement, playing, sleeping
- Confidence score (0-1)
- Daily activity summary
- Behavior change detection

**Classification Algorithm**:
- **Feature Extraction**:
  - Mean acceleration magnitude
  - Standard deviation of acceleration
  - Maximum acceleration
  - Variance across axes
  - Dominant movement axis
  - Movement intensity (normalized 0-1)
  - Rotation intensity (if gyro available)

- **Rule-Based Classification** (Lightweight, suitable for edge inference):
  - Resting: Mean accel ~9.8 m/s², low variance
  - Walking: Moderate variance (1-3 m/s²), rhythmic pattern
  - Running: High variance (>3 m/s²), high max accel (>18 m/s²)
  - Scratching: High rotation intensity, irregular pattern
  - Excessive movement: Very high variance (>5 m/s²), erratic

**Database Schema**:
```sql
CREATE TABLE activity_classifications (
    id SERIAL PRIMARY KEY,
    dog_id INTEGER REFERENCES dogs(id),
    device_id VARCHAR(50),
    activity_label VARCHAR(50),
    confidence DECIMAL(5,4),
    motion_data JSONB,
    window_start TIMESTAMP,
    window_end TIMESTAMP
);
```

**API Endpoints**:
- `POST /api/health/activity/classify` - Classify activity from motion window
- `GET /api/health/activity/:dogId/summary` - Get daily activity summary

### 3. Sleep Pattern Detection

**Goal**: Track and analyze dog sleep quality.

**Inputs**:
- Motion inactivity (accelerometer)
- Heart rate trends
- Time-of-day context

**Outputs**:
- Sleep duration
- Sleep quality score (0-100)
- Sleep type (deep / light / restless)
- Wake events count
- Sleep history

**Detection Algorithm**:
- **Sleep Period Identification**: Motion < 1.5 m/s² for minimum 5 consecutive data points
- **Wake Event Detection**: Motion spike > 3 m/s² or HR increase > 20 BPM
- **Sleep Type Classification**:
  - Deep: No wake events, low HR variance, duration ≥ 60 min
  - Restless: ≥3 wake events OR high HR variance
  - Light: Everything else
- **Quality Score Calculation**:
  - Base: 100 points
  - Deduct for short sleep (<30 min: -30, <60 min: -15)
  - Deduct for wake events (each: -10, max -40)
  - Deduct for high HR variance (restless: -20, moderate: -10)
  - Bonus for optimal duration (8-12 hours: +10)

**Database Schema**:
```sql
CREATE TABLE sleep_sessions (
    id SERIAL PRIMARY KEY,
    dog_id INTEGER REFERENCES dogs(id),
    sleep_start TIMESTAMP,
    sleep_end TIMESTAMP,
    duration_minutes INTEGER,
    quality_score DECIMAL(3,1),
    sleep_type VARCHAR(20),
    wake_events INTEGER,
    avg_heart_rate INTEGER,
    is_night_sleep BOOLEAN
);
```

**API Endpoints**:
- `POST /api/health/sleep/:dogId/detect` - Detect sleep session
- `GET /api/health/sleep/:dogId/history` - Get sleep history
- `GET /api/health/sleep/:dogId/stats` - Get sleep statistics

### 4. Medical Reminder System

**Goal**: Notify owners about upcoming medical events.

**Features**:
- Configurable schedules
- Snooze / reschedule support
- Vet-approved templates
- Timezone-aware scheduling
- Push notification ready

**Reminder Types**:
- Vaccination (DHPP, Rabies, Bordetella)
- Medication (Heartworm, Flea & Tick)
- Checkup (Annual health exam)
- Custom reminders

**Database Schema**:
```sql
CREATE TABLE medical_reminders (
    id SERIAL PRIMARY KEY,
    dog_id INTEGER REFERENCES dogs(id),
    user_id INTEGER REFERENCES users(id),
    reminder_type VARCHAR(50),
    title VARCHAR(255),
    description TEXT,
    scheduled_date TIMESTAMP,
    timezone VARCHAR(50),
    is_completed BOOLEAN,
    completed_at TIMESTAMP,
    snooze_count INTEGER,
    snooze_until TIMESTAMP,
    vet_id INTEGER REFERENCES vets(id),
    template_id VARCHAR(100)
);
```

**API Endpoints**:
- `GET /api/reminders/templates` - Get available templates
- `POST /api/reminders` - Create reminder
- `GET /api/reminders/user/:userId` - Get user's reminders
- `GET /api/reminders/dog/:dogId` - Get dog's reminders
- `PATCH /api/reminders/:id/complete` - Mark as completed
- `PATCH /api/reminders/:id/snooze` - Snooze reminder
- `PATCH /api/reminders/:id/reschedule` - Reschedule reminder

### 5. Voice Message to Neckband

**Goal**: Allow owners to send voice messages to dog via neckband.

**Flow**:
1. User records voice message in mobile app
2. Audio compressed and uploaded (base64 or URL)
3. Backend validates constraints (max 30s, 500KB)
4. MQTT command sent to device
5. Device plays audio via speaker
6. Delivery & playback acknowledgments tracked

**Constraints**:
- Max duration: 30 seconds
- Max file size: 500 KB
- Supported formats: MP3, WAV, AAC
- Rate limiting: 10 messages per hour per user

**Database Schema**:
```sql
CREATE TABLE voice_messages (
    id SERIAL PRIMARY KEY,
    dog_id INTEGER REFERENCES dogs(id),
    user_id INTEGER REFERENCES users(id),
    device_id VARCHAR(50),
    audio_url TEXT,
    audio_base64 TEXT,
    duration_seconds INTEGER,
    file_size_bytes INTEGER,
    status VARCHAR(20),
    delivery_acknowledged BOOLEAN,
    playback_acknowledged BOOLEAN,
    error_message TEXT,
    mqtt_message_id VARCHAR(100),
    created_at TIMESTAMP,
    sent_at TIMESTAMP,
    delivered_at TIMESTAMP,
    played_at TIMESTAMP
);
```

**MQTT Integration**:
- Topic: `devices/{deviceId}/commands`
- Payload: `{ command: 'play_audio', data: { audio_base64, duration_seconds }, messageId }`
- QoS: 1 (At least once delivery)
- Acknowledgment topics: `devices/{deviceId}/acks`

**API Endpoints**:
- `POST /api/voice/send` - Send voice message
- `GET /api/voice/dog/:dogId/history` - Get message history
- `POST /api/voice/:id/ack/delivery` - Acknowledge delivery
- `POST /api/voice/:id/ack/playback` - Acknowledge playback
- `POST /api/voice/:id/failure` - Report failure
- `POST /api/voice/:id/retry` - Retry failed message

## Data Pipeline

### Real-Time Processing Flow

```
Device → MQTT Broker → Backend Ingestion → Database
                                    ↓
                          AI Services (Stress, Activity, Sleep)
                                    ↓
                          API Endpoints → Mobile App
```

### Batch Processing (Optional)

- Daily activity summaries
- Sleep pattern analysis
- Stress trend calculations
- Reminder scheduling (cron job)

## ML Model Strategy

### Current Implementation: Rule-Based + Statistical

- **Lightweight**: Suitable for real-time inference
- **Explainable**: Clear rules and thresholds
- **Edge-Ready**: Can run on device or cloud

### Future Enhancement: Trained ML Models

For production scaling, consider:
- **Random Forest** for activity classification
- **LSTM** for sleep pattern prediction
- **SVM** for stress detection
- **TinyML** for edge deployment

## Security & Privacy

- **Authentication**: JWT tokens for API access
- **Data Encryption**: HTTPS for all API calls
- **Audio Storage**: Base64 encoding, optional cloud storage
- **MQTT Security**: TLS encryption, device authentication
- **Rate Limiting**: Prevents abuse of voice messaging

## Scalability Considerations

- **Database Indexing**: Indexes on `dog_id`, `timestamp`, `user_id`
- **Caching**: Redis for frequently accessed baselines
- **Message Queue**: RabbitMQ/Kafka for high-volume device commands
- **Horizontal Scaling**: Stateless API services
- **Edge Computing**: On-device inference for activity classification

## Testing Strategy

1. **Unit Tests**: Service layer logic
2. **Integration Tests**: API endpoints
3. **E2E Tests**: Complete user flows
4. **Load Tests**: High-volume device data ingestion
5. **ML Validation**: Accuracy metrics for classifications

## Deployment

### Prerequisites
- PostgreSQL database
- MQTT broker (optional for voice messages)
- Node.js runtime

### Setup Steps
1. Run database migrations: `npm run setup-db`
2. Configure environment variables
3. Start backend server: `npm run dev`
4. Deploy frontend components to mobile app

## Monitoring & Observability

- **Metrics**: API response times, classification accuracy
- **Logging**: Structured logs for all AI decisions
- **Alerts**: High stress events, failed voice messages
- **Dashboards**: Real-time health metrics

## Future Enhancements

1. **Predictive Alerts**: ML-based health predictions
2. **Behavioral Patterns**: Long-term behavior analysis
3. **Multi-Dog Support**: Comparative analytics
4. **Vet Integration**: Direct vet access to health data
5. **Advanced ML**: Deep learning models for complex patterns
