# IoT-Enabled Real-Time Patient Monitoring and Alert System

**University:** Central Asian University
**Student:** Alisher Babadjanov (230271)
**Course:** Scientific Research and Communication (4-SRC-10-804)

## Live Demonstration

https://mooregamer12-hue.github.io/monitoring/

## Project Overview

This research project investigates a web-based patient monitoring
and alert system for intraoperative and postoperative care.

The current MVP uses synthetic and manually entered vital-sign
readings. Physical medical sensors will be integrated during
the future Capstone development stage.

This is a research prototype, not a certified medical device.

## Research Questions

- RQ1: How can an IoT system collect and display patient vital
  signs in near real time?
- RQ2: To what extent can reliable data handling maintain timely
  monitoring during interruptions?
- RQ3: How can visualization and threshold alerts improve
  identification of abnormal readings?

## Implemented Features

- Patient creation, editing, selection and deletion.
- Heart rate, oxygen saturation and temperature monitoring.
- Manual and automatic simulated readings.
- Configurable patient-specific thresholds.
- Critical alerts and alert acknowledgement.
- Device disconnection and reconnection simulation.
- Missing-data detection.
- Historical readings and trend visualization.
- Browser-local data persistence.
- Automatic update intervals of 120, 30 and 10 seconds.

## System Architecture

Manual input / Virtual sensor
    -> Reading processing
    -> Threshold evaluation
    -> Alert generation
    -> Dashboard and historical visualization
    -> Browser localStorage

A periodic watchdog detects simulated device interruptions.

The application uses HTML, CSS, vanilla JavaScript and Canvas.
No external backend is required for the current MVP.

## Prerequisites

For the application:
- A modern web browser.

For automated testing and benchmarking:
- Git
- Node.js
- npm
- Playwright Chromium

The exact experimental environment is documented in
docs/test-environment.md.

## Installation

Clone the repository:

    git clone https://github.com/mooregamer12-hue/monitoring.git
    cd monitoring

Install testing dependencies:

    npm ci
    npx playwright install chromium

On Windows PowerShell, npm.cmd and npx.cmd may be used
if script execution is restricted.

## Running the Application

Open index.html in a modern web browser.

Alternatively, use the public GitHub Pages deployment.

Select Add 3 demo patients or create a patient manually.
Select a patient to enter readings, configure thresholds,
enable simulation or simulate device disconnection.

## Automated Testing

Run all functional and reliability tests:

    npm test

Generate an HTML test report:

    npm run test:report
    npx playwright show-report

## Reproducing the Experiments

Run all benchmarks:

    npm run benchmark

Individual experiments:

    npm run benchmark:stress
    npm run benchmark:extended
    npm run benchmark:boundary
    npm run benchmark:alerts
    npm run benchmark:baseline
    npm run benchmark:recovery

Benchmark execution overwrites the corresponding result files.
Archive existing results before reproducing the experiments.

## Experimental Results

| Experiment | Result |
|---|---|
| Automated tests | 12 passed |
| Stress testing | 540 batch measurements |
| Alert evaluation | 390 trials |
| Baseline comparison | 480 measurements |
| Recovery testing | 90 measurements |
| Total benchmark measurements | 1500 |
| Alert sensitivity | 100% on synthetic test cases |
| Alert specificity | 100% on synthetic test cases |
| Alert display P95 | 2 ms |
| Maximum tested workload | 5000 virtual patients |
| Highest tested workload meeting stress P95 target | 500 patients |
| First tested workload exceeding stress P95 target | 600 patients |
| Recovery P95 before high workload | 6.5 ms |
| Recovery P95 after high workload | 5.5 ms |

The target batch latency is P95 <= 100 ms.

All results refer to controlled browser-based experiments.
They do not represent clinical accuracy or real sensor-to-server
communication performance.

## Baseline

The baseline is a simplified numeric monitoring interface.

It displays vital signs without the full history, threshold
evaluation, alert handling and visualization features of the MVP.

Both configurations were evaluated using identical synthetic
input workloads and 30 repetitions per workload.

The comparison measures the computational overhead of the
additional MVP functionality.

## Diagnostic Experiments

Fault injection is implemented through simulated device
disconnection and reconnection.

Threshold sensitivity is evaluated using synthetic readings
below, at and above configured threshold boundaries.

## Repository Structure

    monitoring/
    |-- index.html
    |-- src/
    |   |-- styles.css
    |   |-- app.js
    |-- README.md
    |-- package.json
    |-- package-lock.json
    |-- tests/
    |-- benchmarks/
    |-- results/
    |-- docs/

- src/: Application logic and stylesheet.
- tests/: Automated functional and reliability tests.
- benchmarks/: Reproducible experimental scripts.
- results/: Raw CSV telemetry and statistical summaries.
- docs/: Research documentation and experimental environment.

## Data and Ethics

All experimental patient records and measurements are synthetic.
No real patient data were used in the evaluation.

## Limitations

- Physical medical sensors are not yet integrated.
- No real MQTT or sensor-to-server communication was evaluated.
- Browser-local storage does not synchronize between devices.
- Experiments were performed on one computer.
- Latency measures browser processing and layout, not physical
  screen presentation or end-to-end network latency.
- Memory measurements represent JavaScript heap usage.
- Clinical effectiveness and usability have not been validated.
- Long-duration endurance testing was not completed.
- The stress benchmarks do not include persistent storage costs.

## Future Work

- Arduino UNO R4 WiFi integration.
- Physical vital-sign sensors.
- MQTT communication.
- Server-side processing and centralized storage.
- Authentication and access control.
- Reference-device validation and further reliability testing.

## Author

Alisher Babadjanov (230271)
Central Asian University

