const axios = require("axios");
const crypto = require("crypto");

const CONFIG = {
    BASE_URL: "http://localhost:3000",
    ENDPOINT: "/device/real/query",
    TOKEN: "interview_token_123",
    TOTAL_DEVICES: 500,
    BATCH_SIZE: 10,
    RATE_LIMIT_MS: 1050, // 1050ms to be safe (1 req/sec)
};

/**
 * Generate serial numbers from SN-000 to SN-499
 */
function generateSerialNumbers(count) {
    const snList = [];
    for (let i = 0; i < count; i++) {
        snList.push(`SN-${i.toString().padStart(3, "0")}`);
    }
    return snList;
}

/**
 * Calculate MD5 signature: MD5(URL + Token + Timestamp)
 */
function calculateSignature(url, token, timestamp) {
    return crypto
        .createHash("md5")
        .update(url + token + timestamp)
        .digest("hex");
}

/**
 * Fetch telemetry for a batch of serial numbers
 */
async function fetchBatch(snBatch) {
    const timestamp = Date.now().toString();
    const signature = calculateSignature(CONFIG.ENDPOINT, CONFIG.TOKEN, timestamp);

    try {
        const response = await axios.post(
            `${CONFIG.BASE_URL}${CONFIG.ENDPOINT}`,
            { sn_list: snBatch },
            {
                headers: {
                    timestamp: timestamp,
                    signature: signature,
                    "Content-Type": "application/json",
                },
            }
        );
        return response.data.data;
    } catch (error) {
        if (error.response) {
            console.error(`[Error] ${error.response.status}: ${JSON.stringify(error.response.data)}`);
        } else {
            console.error(`[Error] ${error.message}`);
        }
        return null;
    }
}

/**
 * Main execution function
 */
async function run() {
    console.log("🚀 Starting EnergyGrid Data Aggregator...");
    const allSerialNumbers = generateSerialNumbers(CONFIG.TOTAL_DEVICES);
    const aggregatedResults = [];

    const totalBatches = Math.ceil(CONFIG.TOTAL_DEVICES / CONFIG.BATCH_SIZE);
    console.log(`📊 Processing ${CONFIG.TOTAL_DEVICES} devices in ${totalBatches} batches.`);

    for (let i = 0; i < allSerialNumbers.length; i += CONFIG.BATCH_SIZE) {
        const batch = allSerialNumbers.slice(i, i + CONFIG.BATCH_SIZE);
        const batchIndex = i / CONFIG.BATCH_SIZE + 1;

        console.log(`[${batchIndex}/${totalBatches}] Fetching batch: ${batch[0]} to ${batch[batch.length - 1]}...`);

        const startTime = Date.now();
        const results = await fetchBatch(batch);

        if (results) {
            aggregatedResults.push(...results);
        } else {
            console.error(`[${batchIndex}/${totalBatches}] Failed to fetch batch. Skipping...`);
        }

        // Rate limiting: wait if necessary
        const elapsed = Date.now() - startTime;
        if (elapsed < CONFIG.RATE_LIMIT_MS && batchIndex < totalBatches) {
            const waitTime = CONFIG.RATE_LIMIT_MS - elapsed;
            await new Promise((resolve) => setTimeout(resolve, waitTime));
        }
    }

    console.log("\n✅ Data Aggregation Complete!");
    console.log(`Total devices queried: ${allSerialNumbers.length}`);
    console.log(`Total records received: ${aggregatedResults.length}`);

    // Summary Report
    const onlineCount = aggregatedResults.filter(r => r.status === "Online").length;
    const offlineCount = aggregatedResults.length - onlineCount;

    console.log("\n--- Summary Report ---");
    console.log(`Online:  ${onlineCount}`);
    console.log(`Offline: ${offlineCount}`);
    console.log("----------------------");

    // Save results to a file (optional but good for verification)
    const fs = require("fs");
    fs.writeFileSync("aggregation_report.json", JSON.stringify(aggregatedResults, null, 2));
    console.log("Report saved to aggregation_report.json");
}

run().catch(err => console.error("Fatal Error:", err));
