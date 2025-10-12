const express = require('express');
const router = express.Router();
const LoRaDataProcessor = require('../services/loraProcessor');
const { body, validationResult } = require('express-validator');

// LoRa Processor instance - WebSocket ile birlikte initialize edilecek
let loraProcessor = null;

// 🇹🇷 Türkiye Timezone Utility Functions
const moment = require('moment-timezone');

// Türkiye saatine çevir
const convertToTurkeyTime = (timestamp) => {
    if (!timestamp) {
        return moment().tz('Europe/Istanbul').toDate();
    }
    return moment(timestamp).tz('Europe/Istanbul').toDate();
};

// Türkiye saati formatında string döndür
const getTurkeyTimeString = (timestamp) => {
    return moment(timestamp || new Date()).tz('Europe/Istanbul').format('YYYY-MM-DD HH:mm:ss');
};

// Türkiye saati offset bilgisi
const getTurkeyOffset = () => {
    const now = moment().tz('Europe/Istanbul');
    return {
        offset: now.format('Z'),
        isDST: now.isDST(),
        timezone: 'Europe/Istanbul'
    };
};

// WebSocket instance'ı set etmek için fonksiyon
const setWebSocketInstance = (io) => {
    loraProcessor = new LoRaDataProcessor(io);
    console.log('🔌 LoRa Processor WebSocket instance set');
};

// Fallback için WebSocket olmadan processor
if (!loraProcessor) {
    loraProcessor = new LoRaDataProcessor();
}

/**
 * Router ID ve gelen veriye göre sensor konfigürasyonunu belirle
 */
function determineSensorConfig(routerId, sensorData) {
    // Router ID'ye göre özel konfigürasyonlar
    switch (routerId) {
        case '107':
            return {
                name: `Router ${routerId} - BMP280 Environmental`,
                type: 'BMP280',
                parameters: ['temperature', 'humidity', 'pressure', 'altitude'],
                dataKeys: {
                    'WT': 'temperature',
                    'WH': 'humidity',
                    'PR': 'pressure',
                    'AL': 'altitude'
                }
            };

        case '108':
            return {
                name: `Router ${routerId} - MICS-4514 Air Quality`,
                type: 'MICS-4514',
                parameters: ['co', 'no2'],
                dataKeys: {
                    'CO': 'co',
                    'NO': 'no2'
                }
            };

        case '110':
            return {
                name: `Router ${routerId} - MQ-2 Gas Sensor`,
                type: 'MQ2',
                parameters: ['hydrogen', 'lpg', 'carbon_monoxide', 'alcohol', 'propane'],
                dataKeys: {
                    'HC': 'hydrogen',
                    'LC': 'lpg',
                    'CC': 'carbon_monoxide',
                    'AC': 'alcohol',
                    'PC': 'propane'
                }
            };

        default:
            // Gelen veriye göre otomatik belirle
            const detectedParams = Object.keys(sensorData);
            return {
                name: `Router ${routerId} - Auto-detected`,
                type: 'Custom',
                parameters: detectedParams,
                dataKeys: detectedParams.reduce((acc, param) => {
                    acc[param.toUpperCase().substring(0, 2)] = param;
                    return acc;
                }, {})
            };
    }
}

/**
 * @route   POST /api/lora/data
 * @desc    Coordinator'dan gelen wireless veriyi al
 * @access  Public (Arduino'dan geldiği için auth yok)
 * @body    {
 *   "deviceId": "BT001",
 *   "sensorData": {
 *     "temperature": 25.5,
 *     "humidity": 65.2,
 *     "weight": 45.8,
 *     "gasLevel": 0.85
 *   },
 *   "batteryLevel": 85,
 *   "signalStrength": -65,
 *   "timestamp": "2025-07-24T10:30:15Z"
 * }
 */
router.post('/data', [
    // Validation middleware
    body('deviceId')
        .notEmpty()
        .withMessage('Device ID gerekli')
        .isLength({ min: 3, max: 20 })
        .withMessage('Device ID 3-20 karakter olmalı'),

    body('routerId')
        .optional()
        .isString()
        .withMessage('Router ID string olmalı'),

    body('sensorId')
        .optional()
        .isString()
        .withMessage('Sensor ID string olmalı'),

    body('sensorData')
        .isObject()
        .withMessage('Sensor data object olmalı'),

    body('sensorData.temperature')
        .optional()
        .isFloat({ min: -50, max: 100 })
        .withMessage('Sıcaklık -50 ile 100 arasında olmalı'),

    body('sensorData.humidity')
        .optional()
        .isFloat({ min: 0, max: 100 })
        .withMessage('Nem 0 ile 100 arasında olmalı'),

    body('sensorData.weight')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Ağırlık 0 dan büyük olmalı'),

    body('sensorData.pressure')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Basınç 0 dan büyük olmalı'),

    body('sensorData.altitude')
        .optional()
        .isFloat()
        .withMessage('Yükseklik sayısal olmalı'),

    body('sensorData.gasLevel')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Gaz seviyesi 0 dan büyük olmalı'),

    body('sensorData.no2Level')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('NO2 seviyesi 0 dan büyük olmalı'),

    body('timestamp')
        .optional()
        .isISO8601()
        .withMessage('Timestamp ISO8601 formatında olmalı')

], async (req, res) => {
    try {
        console.log('\n🎯 ===== LORA POST ENDPOINT HIT ===== ');
        console.log('📅 Timestamp:', new Date().toISOString());
        console.log('📥 Full Request Body:', JSON.stringify(req.body, null, 2));
        console.log('🔧 Headers:', JSON.stringify(req.headers, null, 2));

        // Validation hatalarını kontrol et
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('❌ Validation errors:', errors.array());
            return res.status(400).json({
                success: false,
                message: 'Geçersiz veri formatı',
                errors: errors.array()
            });
        }

        const { deviceId, routerId, sensorId, sensorData, timestamp } = req.body;

        console.log('� PARSED DATA:');
        console.log('   📡 Device ID:', deviceId);
        console.log('   🎯 Router ID:', routerId, '(type:', typeof routerId, ')');
        console.log('   🔌 Sensor ID:', sensorId, '(type:', typeof sensorId, ')');
        console.log('   📊 Sensor Data:', JSON.stringify(sensorData, null, 4));
        console.log('   📅 Timestamp:', timestamp);
        console.log('   🔋 Battery Level:', req.body.batteryLevel);
        console.log('   📶 Signal Strength:', req.body.signalStrength);

        // Basit veri kaydetme - direkt SensorReading'e yaz
        const SensorReading = require('../models/SensorReading');
        const Sensor = require('../models/Sensor');

        // Sensörü bul veya oluştur
        let sensor = await Sensor.findOne({ routerId, deviceId });

        if (!sensor) {
            console.log('🆕 New router detected, creating sensor record...');
            console.log('📡 Router ID:', routerId, '- Device ID:', deviceId, '- Sensor ID:', sensorId);

            // Router tipini ve parametreleri belirle
            const sensorConfig = determineSensorConfig(routerId, sensorData);
            console.log('🔧 Sensor config:', sensorConfig);

            // Varsayılan admin kullanıcısını bul (gerçek uygulamada bu farklı olabilir)
            const User = require('../models/User');
            const defaultUser = await User.findOne().sort({ createdAt: 1 }); // İlk kullanıcı

            if (!defaultUser) {
                console.log('❌ No user found for auto-sensor creation');
                return res.json({
                    success: false,
                    message: 'Sensor oluşturulamadı - kullanıcı bulunamadı'
                });
            }

            // Yeni sensor kaydı oluştur
            sensor = await Sensor.create({
                deviceId,
                routerId,
                sensorId,
                name: sensorConfig.name,
                type: sensorConfig.type,
                location: `Auto-created for Router ${routerId}`,
                isActive: true,
                parameters: sensorConfig.parameters,
                dataKeys: sensorConfig.dataKeys,
                batteryLevel: req.body.batteryLevel || 100,
                signalStrength: req.body.signalStrength || -50,
                lastSeen: new Date(),
                ownerId: defaultUser._id
            });

            console.log('✅ New sensor created:', sensor._id);
            console.log('📊 Type:', sensor.type, '- Parameters:', sensor.parameters);
        }

        // 🔧 ROUTER 110 ÖZEL İŞLEMİ: Multi-gas sensör için merge logic
        if (routerId === '110') {
            console.log('\n🔥 ===== ROUTER 110 MERGE LOGIC ===== ');

            const now = new Date();
            const fiveSecondsAgo = new Date(now.getTime() - 5000); // 5 saniye önce (30'dan 5'e düşürdük)

            console.log('⏰ Time window check:');
            console.log('   📅 Now:', now.toISOString());
            console.log('   📅 5 seconds ago:', fiveSecondsAgo.toISOString());
            console.log('   🔍 Looking for records after:', fiveSecondsAgo.toISOString());

            // Son 5 saniye içinde aynı router'dan kayıt var mı?
            let existingReading = await SensorReading.findOne({
                sensorId: sensor._id,
                routerId: routerId,
                timestamp: { $gte: fiveSecondsAgo }
            }).sort({ timestamp: -1 });

            console.log('🔍 Database search result:');
            if (existingReading) {
                console.log('   ✅ Found existing record:');
                console.log('   � Record ID:', existingReading._id);
                console.log('   📅 Record timestamp:', existingReading.timestamp.toISOString());
                console.log('   📊 Existing data:', JSON.stringify(existingReading.data, null, 6));
                console.log('   🆕 New sensor data:', JSON.stringify(sensorData, null, 6));

                // Mevcut kaydı güncelle - merge data
                console.log('🔄 MERGING DATA:');
                const mergedData = {
                    ...existingReading.data,
                    ...sensorData
                };
                console.log('   🎯 Merged result:', JSON.stringify(mergedData, null, 6));

                existingReading.data = mergedData;
                existingReading.timestamp = new Date(); // ⚡ Her zaman şu anki timestamp kullan

                const saveResult = await existingReading.save();
                console.log('💾 Save result - Record ID:', saveResult._id);
                console.log('💾 Save result - New timestamp:', saveResult.timestamp.toISOString());
                console.log('💾 Save result - Merged data:', JSON.stringify(saveResult.data, null, 2));

                console.log('✅ Router 110 data merged and saved successfully!');
                console.log('===== ROUTER 110 MERGE COMPLETE ===== \n');

                res.json({
                    success: true,
                    message: 'Veri başarıyla birleştirildi',
                    data: {
                        deviceId,
                        recordId: existingReading._id,
                        merged: true,
                        receivedAt: new Date()
                    }
                });
                return;
            } else {
                console.log('   ❌ No existing record found within 5 seconds');
                console.log('   💡 Will create new record for Router 110');
                console.log('===== ROUTER 110 NEW RECORD ===== \n');
            }
        }

        // Normal kayıt işlemi (Router 110 ilk kayıt veya diğer router'lar)
        console.log('\n📝 ===== CREATING NEW RECORD ===== ');
        console.log('🎯 Router ID:', routerId);
        console.log('🔌 Sensor ID (ObjectId):', sensor._id);
        console.log('📊 Data to save:', JSON.stringify(sensorData, null, 4));
        console.log('📅 Timestamp:', timestamp || 'Using current time');

        const reading = await SensorReading.create({
            sensorId: sensor._id,
            routerId: routerId,  // ⭐ Router ID eklendi
            data: sensorData,
            timestamp: timestamp || new Date(),
            metadata: {
                source: 'coordinator',
                routerId,
                sensorId
            }
        });

        console.log('✅ NEW RECORD CREATED:');
        console.log('   📝 Record ID:', reading._id);
        console.log('   📊 Saved data:', JSON.stringify(reading.data, null, 4));
        console.log('   📅 Saved timestamp:', reading.timestamp.toISOString());
        console.log('===== RECORD CREATION COMPLETE ===== \n');

        res.json({
            success: true,
            message: 'Veri başarıyla işlendi',
            data: {
                deviceId,
                recordId: reading._id,
                receivedAt: new Date()
            }
        });

    } catch (error) {
        console.error('❌ LoRa data processing error:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
        });
    }
});

/**
 * @route   GET /api/lora/devices
 * @desc    Aktif cihazları listele (son 30 dakikada veri gönderen)
 * @access  Public
 */
router.get('/devices', async (req, res) => {
    try {
        const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

        const Sensor = require('../models/Sensor');
        const SensorReading = require('../models/SensorReading');

        // Son 30 dakikada veri gönderen cihazlar
        const activeDevices = await SensorReading.aggregate([
            {
                $match: {
                    timestamp: { $gte: thirtyMinutesAgo }
                }
            },
            {
                $lookup: {
                    from: 'sensors',
                    localField: 'sensorId',
                    foreignField: '_id',
                    as: 'sensor'
                }
            },
            {
                $unwind: '$sensor'
            },
            {
                $group: {
                    _id: '$sensor.deviceId',
                    lastSeen: { $max: '$timestamp' },
                    batteryLevel: { $last: '$batteryLevel' },
                    signalStrength: { $last: '$signalStrength' },
                    dataCount: { $sum: 1 }
                }
            },
            {
                $sort: { lastSeen: -1 }
            }
        ]);

        res.json({
            success: true,
            data: {
                activeDevices,
                count: activeDevices.length,
                checkTime: new Date()
            }
        });

    } catch (error) {
        console.error('❌ Active devices query error:', error);
        res.status(500).json({
            success: false,
            message: 'Aktif cihazlar sorgulanırken hata oluştu'
        });
    }
});

/**
 * @route   GET /api/lora/health/:deviceId
 * @desc    Belirli bir cihazın sağlık durumunu kontrol et
 * @access  Public
 */
router.get('/health/:deviceId', async (req, res) => {
    try {
        const { deviceId } = req.params;
        const twentyMinutesAgo = new Date(Date.now() - 20 * 60 * 1000);

        const SensorReading = require('../models/SensorReading');
        const Sensor = require('../models/Sensor');

        // Cihazı bul
        const sensor = await Sensor.findOne({ deviceId });
        if (!sensor) {
            return res.status(404).json({
                success: false,
                message: 'Cihaz bulunamadı'
            });
        }

        // Son veriyi bul
        const lastReading = await SensorReading.findOne({
            sensorId: sensor._id
        }).sort({ timestamp: -1 });

        // Son 20 dakikada veri var mı kontrol et (10 dk + 10 dk tolerance)
        const isOnline = lastReading && lastReading.timestamp > twentyMinutesAgo;

        res.json({
            success: true,
            data: {
                deviceId,
                isOnline,
                lastSeen: lastReading?.timestamp,
                batteryLevel: lastReading?.batteryLevel,
                signalStrength: lastReading?.signalStrength,
                status: isOnline ? 'ONLINE' : 'OFFLINE',
                missedHeartbeats: isOnline ? 0 : Math.floor((Date.now() - new Date(lastReading?.timestamp || 0)) / (10 * 60 * 1000))
            }
        });

    } catch (error) {
        console.error('❌ Device health check error:', error);
        res.status(500).json({
            success: false,
            message: 'Cihaz sağlığı kontrol edilirken hata oluştu'
        });
    }
});

/**
 * @route   GET /api/lora/timezone
 * @desc    Türkiye timezone bilgisini döndür
 * @access  Public
 */
router.get('/timezone', (req, res) => {
    try {
        const turkeyTime = convertToTurkeyTime();
        const turkeyOffset = getTurkeyOffset();

        res.json({
            success: true,
            data: {
                currentTime: turkeyTime,
                currentTimeTurkey: getTurkeyTimeString(turkeyTime),
                utcTime: new Date().toISOString(),
                timezone: turkeyOffset.timezone,
                offset: turkeyOffset.offset,
                isDST: turkeyOffset.isDST
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Timezone bilgisi alınamadı'
        });
    }
});

module.exports = {
    router,
    setWebSocketInstance,
    // Timezone utility'leri export et
    convertToTurkeyTime,
    getTurkeyTimeString,
    getTurkeyOffset
};
