# System Architecture and Algorithm Design

## 1. System Overview

Project: IoT-Enabled Real-Time Patient Monitoring and Alert System
Student: Alisher Babadjanov (230271)
University: Central Asian University

The current MVP is a browser-based patient monitoring system
using manually entered and simulated vital-sign readings.

The implementation is separated into three files:

- index.html: User interface structure.
- src/styles.css: Visual presentation.
- src/app.js: Application logic and data processing.

## 2. Architecture Diagram

```mermaid
flowchart TD
    U[Manual Input] --> R[Reading Processing]
    V[Virtual Sensor] --> R
    R --> C{Device Online?}
    C -->|No| X[Reject Reading]
    C -->|Yes| S[Patient State and History]
    S --> T[Threshold Evaluation]
    T --> A[Alert Management]
    W[Periodic Watchdog] --> A
    W --> V
    A --> D[Dashboard]
    S --> D
    S --> P[Persistence Manager]
    A --> P
    P --> L[(Browser localStorage)]
    L -->|Application Initialization| S
```

The architecture represents the implemented software MVP.
Physical sensors, MQTT and a centralized backend are planned
for future Capstone development.

## 3. Logical Components

| Component | Functions | Responsibility |
|---|---|---|
| Patient management | mk, form | Create and manage patient records |
| Reading processor | reading | Accept readings from online devices |
| Threshold engine | evalTh | Detect out-of-range values |
| Alert manager | alert_, beep | Generate and communicate alerts |
| Persistence manager | save, persist, init | Store and restore patient data |
| Visualization | render, draw, tabs | Display readings, trends and alerts |
| Virtual sensor | setInterval | Generate synthetic readings |
| Device watchdog | setInterval | Detect simulated disconnection |

These are logical components within app.js rather than
independent services or separately encapsulated modules.

## 4. Data Schema

### 4.1 Patient Record

| Field | Type | Description |
|---|---|---|
| id | String | Intended unique patient identifier |
| name | String | Patient name or synthetic code |
| ph | String | Intra-op or Post-op |
| ward | String | Ward or room |
| vit | Object | Current vital signs |
| th | Object | Patient-specific thresholds |
| online | Boolean | Simulated device connection status |
| live | Boolean | Automatic simulation status |
| miss | Boolean | Missing-data condition |
| offAt | Number | Disconnection timestamp in milliseconds |
| act | Object | Active threshold violations |
| hist | Array | Historical readings |
| alerts | Array | Alert records |
| rev | Number | Record revision counter |

Runtime-only fields include _pend and _lr.
Fields beginning with an underscore are excluded from persistence.

### 4.2 Vital Signs

| Field | Type | Unit |
|---|---|---|
| hr | Number | beats per minute |
| sp | Number | percent |
| tp | Number | degrees Celsius |

### 4.3 Reading Record

| Field | Type | Description |
|---|---|---|
| t | Number | Unix timestamp in milliseconds |
| src | String | manual or auto |
| hr | Number | Heart rate |
| sp | Number | Oxygen saturation |
| tp | Number | Temperature |

### 4.4 Alert Record

| Field | Type | Description |
|---|---|---|
| id | Number | Generated alert identifier |
| t | String | Local time representation |
| type | String | crit, warn or ok |
| msg | String | Alert message |
| ack | Boolean | Acknowledgement status |

### 4.5 Default Thresholds

| Parameter | Lower Limit | Upper Limit |
|---|---:|---:|
| Heart rate | 50 | 120 |
| Oxygen saturation | 92 | Not configured |
| Temperature | 35.5 | 38.0 |

Values equal to a configured boundary are not classified
as violations.

These are configurable experimental thresholds, not
clinically validated recommendations.

### 4.6 Data Relationships

```mermaid
erDiagram
    PATIENT ||--|| VITAL_SIGNS : contains
    PATIENT ||--|| THRESHOLDS : configures
    PATIENT ||--o{ READING : stores
    PATIENT ||--o{ ALERT : generates
```

The diagram represents logical relationships between nested
JavaScript objects, not a relational database.

Patient records are indexed by their id in the state object S.

Each patient stores up to 500 historical readings and 30 alerts.
The history table displays the latest 100 readings.
Trend charts display the latest 40 readings.

## 5. Reading Processing Flowchart

```mermaid
flowchart TD
    A([Receive Reading]) --> B{Device Online?}
    B -->|No| C[Return False]
    B -->|Yes| D[Update Current Vital Signs]
    D --> E[Append Historical Reading]
    E --> F{History Exceeds 500?}
    F -->|Yes| G[Remove Oldest Reading]
    F -->|No| H[Evaluate Thresholds]
    G --> H
    H --> I{Threshold Violation?}
    I -->|Yes| J{New Violation or Manual Reading?}
    J -->|Yes| K[Generate Critical Alert]
    J -->|No| N[Keep Existing Active State]
    I -->|No| L{Previously Active Violation?}
    L -->|Yes| M[Clear Violation and Log Recovery]
    L -->|No| N
    K --> O([Return True])
    M --> O
    N --> O
```

Threshold evaluation is performed separately for each of
the three vital-sign parameters.

## 6. Algorithm 1: Reading Processing

Input: Patient p, reading r, source src.
Output: Boolean indicating acceptance.

```text
ALGORITHM ProcessReading(p, r, src)

    IF p.online = false THEN
        RETURN false
    END IF

    p.vit <- COPY(r)

    APPEND timestamp, src and r TO p.hist

    IF LENGTH(p.hist) > 500 THEN
        REMOVE oldest reading
    END IF

    EvaluateThresholds(p, r, src)

    RETURN true
```

## 7. Algorithm 2: Threshold Evaluation

Input: Patient p, reading r, source src.
Output: Updated active violations and alert records.

```text
ALGORITHM EvaluateThresholds(p, r, src)

    FOR EACH vital sign k DO

        violation <- value below configured minimum
                     OR value above configured maximum

        IF violation AND
           (k is not active OR src = manual) THEN

            MARK k as active
            GENERATE critical alert
            REQUEST audible notification

        ELSE IF NOT violation AND k is active THEN

            REMOVE k from active violations
            GENERATE recovery notification

        END IF

    END FOR
```

Repeated automatic abnormal readings do not generate duplicate
critical alerts while the same violation remains active.

Manual abnormal readings can generate repeated alerts.

## 8. Algorithm 3: Device Watchdog

Input: Patient collection S and current timestamp.
Output: Updated missing-data states and warning alerts.

```text
ALGORITHM Watchdog(S, currentTime)

    FOR EACH patient p IN S DO

        IF p.online = false AND p.miss = false THEN

            elapsed <- currentTime - p.offAt

            IF elapsed > 5000 milliseconds THEN

                p.miss <- true
                GENERATE missing-data warning
                SCHEDULE persistence

            END IF

        END IF

    END FOR
```

The periodic callback executes approximately every 2000 ms.

Under ideal timer scheduling, a simulated disconnection
is detected after more than 5 seconds and within approximately
7 seconds.

Actual timing depends on browser scheduling and workload.

The watchdog detects explicitly simulated device disconnections.
It does not independently detect network packet loss or silence
from a device that remains marked online.

## 9. Computational Complexity

Definitions:

- N: Number of patients.
- K: Number of monitored vital-sign parameters.
- H: Number of historical readings per patient.
- A: Number of alerts per patient.

| Operation | Time Complexity |
|---|---|
| Patient lookup by identifier | Expected O(1) |
| Threshold evaluation | O(K + A) |
| Reading processing | O(H + K + A) |
| Alert insertion | O(A) |
| Watchdog scan | O(N) |
| Dashboard rendering | O(N * A + H + A) |
| Full localStorage serialization | O(N * (H + A + K)) |

History removal and alert insertion may shift array elements.

The current implementation bounds K to 3, H to 500 and A to 30.

With these fixed limits:

- Per-patient reading processing is bounded.
- Watchdog scanning scales linearly with patient count.
- Dashboard rendering scales approximately linearly with patient count.
- Full-state persistence scales linearly with patient count.

Overall application data storage complexity:

O(N * (H + A + K))

These are theoretical operation-level estimates, not measured
browser execution times. Browser layout, Canvas rendering,
garbage collection and storage implementation affect actual
performance.

## 10. Persistence and Deployment

The public application is deployed using GitHub Pages.

Patient records are serialized as JSON under the localStorage
key named patients.

The application attempts to restore stored records on startup.

An optional host-provided database adapter exists in the source,
but it is not available on standard GitHub Pages and was not
evaluated in the experiments.

## 11. Engineering Limitations

- The current system uses synthetic and manual readings.
- Patient identifier generation does not guarantee uniqueness.
- Input validation is limited.
- Local storage failures are not explicitly reported to the user.
- Application state is shared across functions.
- No authentication or centralized patient database is implemented.
- The watchdog is based on simulated device connection state.
- No clinical effectiveness or medical-device compliance is established.

## 12. Experimental Traceability

Automated tests are maintained in tests/.
Benchmark scripts are maintained in benchmarks/.
Raw measurements and statistical summaries are maintained in results/.
The experimental environment is documented in test-environment.md.

The main benchmark measurements were collected before separating
the original single-file implementation into HTML, CSS and
JavaScript files.

The refactoring preserves the existing application algorithms.
Automated regression tests are used to check functionality.
Performance measurements have not been repeated after refactoring.
