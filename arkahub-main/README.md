# EnergyGrid Data Aggregator

This project integrates with a legacy "EnergyGrid" API to fetch telemetry data from 500 solar inverters.

## Constraints
- **Rate Limit**: 1 request per second.
- **Batch Size**: Max 10 devices per request.
- **Security**: Custom `MD5(URL + Token + Timestamp)` signature header.

## Setup & Execution

### 1. Start the Mock API
```bash
cd mock-api
npm install
node server.js
```

### 2. Run the Aggregator
In a new terminal:
```bash
npm install
node aggregator.js
```

## Approach
- **Batching**: The 500 serial numbers are grouped into 50 batches (10 devices each) to maximize throughput while staying within limit.
- **Throttling**: A delay of ~1050ms is enforced between requests to strictly respect the 1 request/second rule.
- **Security**: The MD5 signature is calculated for each request using the required formula and current timestamp.
- **Aggregation**: Results are collected in memory and exported to `aggregation_report.json` upon completion.
