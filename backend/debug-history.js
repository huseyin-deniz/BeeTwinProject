const mongoose = require('mongoose');
require('./config/database');
const SensorReading = require('./models/SensorReading');

setTimeout(async () => {
    try {
        console.log('🔍 Testing Router 107 historical data query...');

        // Simple query for Router 107
        const simpleQuery = await SensorReading.find({ routerId: '107' }).limit(5);
        console.log('📊 Simple Router 107 query result count:', simpleQuery.length);

        if (simpleQuery.length > 0) {
            console.log('🔍 First record timestamp:', simpleQuery[0].timestamp);
            console.log('🔍 First record data keys:', Object.keys(simpleQuery[0].data || {}));
        }

        // Time-based query (last 6 hours)
        const endTime = new Date();
        const startTime = new Date(endTime.getTime() - (6 * 60 * 60 * 1000));

        const timeQuery = await SensorReading.find({
            routerId: '107',
            timestamp: {
                $gte: startTime,
                $lte: endTime
            }
        }).limit(5);

        console.log('⏰ Time-based query (6 hours) result count:', timeQuery.length);
        console.log('🕐 Query time range:', {
            start: startTime.toISOString(),
            end: endTime.toISOString()
        });

        // Check when the latest records were created
        const latestRecords = await SensorReading.find({ routerId: '107' })
            .sort({ timestamp: -1 })
            .limit(3);

        console.log('🔍 Latest 3 Router 107 records timestamps:');
        latestRecords.forEach((record, i) => {
            console.log(`Record ${i + 1}: ${record.timestamp.toISOString()}`);
            const hoursAgo = (Date.now() - record.timestamp.getTime()) / (1000 * 60 * 60);
            console.log(`  -> ${hoursAgo.toFixed(1)} hours ago`);
        });

        // Try longer time range (24 hours)
        const startTime24h = new Date(endTime.getTime() - (24 * 60 * 60 * 1000));
        const timeQuery24h = await SensorReading.find({
            routerId: '107',
            timestamp: {
                $gte: startTime24h,
                $lte: endTime
            }
        }).limit(5);

        console.log('📅 24-hour query result count:', timeQuery24h.length);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}, 2000);
