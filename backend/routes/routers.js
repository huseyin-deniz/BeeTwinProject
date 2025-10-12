const express = require('express');
const Router = require('../models/Router');
const { auth, requireBeekeeperOrAdmin } = require('../middleware/auth');
const {
    validateRouterData,
    createRouterConfig,
    getSupportedSensorTypes,
    getSensorTypeKeys
} = require('../config/routerConfig');

const router = express.Router();

/**
 * @route   GET /api/routers
 * @desc    Kullanıcının tüm router'larını listele
 * @access  Private
 */
router.get('/', auth, async (req, res) => {
    try {
        const routers = await Router.find({ ownerId: req.user.id })
            .sort({ createdAt: -1 });

        console.log('✅ Routers loaded for user:', req.user.id, 'Count:', routers.length);

        res.json({
            success: true,
            data: routers,
            count: routers.length
        });

    } catch (error) {
        console.error('❌ Get routers error:', error);
        res.status(500).json({
            success: false,
            message: 'Router\'lar alınamadı',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/routers/sensor-types
 * @desc    Desteklenen sensör tiplerini listele
 * @access  Private
 */
router.get('/sensor-types', auth, async (req, res) => {
    try {
        const sensorTypes = getSupportedSensorTypes();

        res.json({
            success: true,
            sensorTypes
        });

    } catch (error) {
        console.error('Sensör tipleri alınamadı:', error);
        res.status(500).json({
            success: false,
            message: 'Sensör tipleri alınamadı',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/routers
 * @desc    Yeni router oluştur (basit endpoint)
 * @access  Private
 */
router.post('/', auth, async (req, res) => {
    try {
        const { routerId, sensors, description, location, userId, apiaryId } = req.body;

        // Basit validasyon
        if (!routerId || !sensors || !Array.isArray(sensors) || sensors.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Router ID ve sensor bilgileri gereklidir'
            });
        }

        // Aynı Router ID'nin başka bir kullanıcıda olup olmadığını kontrol et
        const existingRouter = await Router.findOne({
            routerId: routerId.toString()
        });

        if (existingRouter) {
            return res.status(409).json({
                success: false,
                message: `Router ID ${routerId} zaten kullanımda`
            });
        }

        // Yeni router oluştur
        const newRouter = new Router({
            routerId: routerId.toString(),
            name: `Router ${routerId}`, // name alanını ekle
            sensors: sensors,
            description: description || `Router ${routerId}`,
            location: location || 'Belirtilmemiş',
            apiaryId: apiaryId || null, // apiaryId alanını ekle
            isActive: true,
            ownerId: req.user.id,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        await newRouter.save();
        console.log('✅ Router created:', routerId);

        // 🚀 YENİ: Her sensor için Sensor tablosuna kayıt oluştur
        const Sensor = require('../models/Sensor');
        const createdSensors = [];

        for (const sensorData of sensors) {
            // Sensor tipi mappingi
            const sensorTypeMapping = {
                'BMP280': ['temperature', 'pressure'],
                'DHT22': ['temperature', 'humidity'],
                'DHT11': ['temperature', 'humidity'],
                'DS18B20': ['temperature'],
                'MQ2': ['gasLevel', 'smoke'],
                'HX711': ['weight'], // 🎯 Load cell mapping
                'MICS-4514': ['co', 'no2'],
                'MQ135': ['gasLevel']
            };

            const sensorTypes = sensorTypeMapping[sensorData.sensorType] || ['unknown'];

            const newSensor = new Sensor({
                deviceId: `BT${routerId}`,
                routerId: routerId.toString(),
                sensorId: sensorData.sensorId,
                name: `${sensorData.sensorType} Sensör`,
                apiaryId: apiaryId || null,
                ownerId: req.user.id,
                sensorTypes: sensorTypes,
                status: 'active',
                isActive: true,
                lastReading: null,
                lastReadingTime: null,
                calibrationOffset: 0,
                alertThresholds: {
                    min: sensorData.sensorType === 'HX711' ? -5 : 0,
                    max: sensorData.sensorType === 'HX711' ? 150 : 100,
                    change: sensorData.sensorType === 'HX711' ? 10 : 5
                },
                metadata: {
                    sensorType: sensorData.sensorType,
                    description: sensorData.description || `${sensorData.sensorType} sensörü`,
                    unit: sensorData.sensorType === 'HX711' ? 'kg' :
                        sensorTypes.includes('temperature') ? '°C' :
                            sensorTypes.includes('humidity') ? '%' :
                                sensorTypes.includes('pressure') ? 'hPa' : ''
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                createdBy: req.user.id
            });

            const savedSensor = await newSensor.save();
            createdSensors.push(savedSensor);
            console.log(`✅ Sensor created: ${sensorData.sensorType} (${sensorData.sensorId})`);
        }

        console.log('✅ Router and sensors creation complete:', {
            routerId: routerId,
            userId: req.user.id,
            sensorsCreated: createdSensors.length
        });

        res.status(201).json({
            success: true,
            message: `Router ${routerId} ve sensörleri başarıyla oluşturuldu`,
            data: {
                router: newRouter,
                sensors: createdSensors
            }
        });

    } catch (error) {
        console.error('❌ Router creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Router oluşturulurken hata oluştu',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/routers/create
 * @desc    Yeni router oluştur (manuel giriş ile)
 * @access  Private
 */
router.post('/create', auth, async (req, res) => {
    try {
        const routerData = req.body;

        // Validasyon
        const validation = validateRouterData(routerData);
        if (!validation.isValid) {
            return res.status(400).json({
                success: false,
                message: 'Router verilerinde hata',
                errors: validation.errors
            });
        }

        // Aynı Router ID'nin başka bir kullanıcıda olup olmadığını kontrol et
        const existingRouter = await Router.findOne({
            routerId: routerData.routerId.toString()
        });

        if (existingRouter && existingRouter.ownerId.toString() !== req.user.id) {
            return res.status(409).json({
                success: false,
                message: `Router ID ${routerData.routerId} başka bir kullanıcı tarafından kullanılıyor`
            });
        }

        // Router konfigürasyonu oluştur
        const routerConfig = createRouterConfig(routerData);

        // Yeni router oluştur veya mevcut olanı güncelle
        let routerDoc;
        if (existingRouter) {
            // Kullanıcı kendi router'ını güncelliyor
            routerDoc = await Router.findOneAndUpdate(
                { routerId: routerData.routerId.toString(), ownerId: req.user.id },
                {
                    ...routerConfig,
                    ownerId: req.user.id,
                    hiveId: routerData.hiveId || null,
                    apiaryId: routerData.apiaryId || null,
                    status: 'active',
                    lastSeen: new Date()
                },
                { new: true, upsert: true }
            );
        } else {
            routerDoc = new Router({
                ...routerConfig,
                ownerId: req.user.id,
                hiveId: routerData.hiveId || null,
                apiaryId: routerData.apiaryId || null,
                status: 'active'
            });
            await routerDoc.save();
        }

        res.json({
            success: true,
            router: routerDoc,
            message: 'Router başarıyla oluşturuldu'
        });

    } catch (error) {
        console.error('Router oluşturma hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Router oluşturulamadı',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/routers/user
 * @desc    Kullanıcının router'larını listele
 * @access  Private
 */
router.get('/user', auth, async (req, res) => {
    try {
        const routers = await Router.find({ ownerId: req.user.id })
            .populate('apiaryId hiveId')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            routers
        });

    } catch (error) {
        console.error('Kullanıcı router listesi alınamadı:', error);
        res.status(500).json({
            success: false,
            message: 'Router listesi alınamadı',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/routers/:routerId
 * @desc    Belirli bir router'ın detaylarını getir
 * @access  Private
 */
router.get('/:routerId', auth, async (req, res) => {
    try {
        const { routerId } = req.params;

        const routerDoc = await Router.findOne({
            routerId,
            ownerId: req.user.id
        }).populate('apiaryId hiveId');

        if (!routerDoc) {
            return res.status(404).json({
                success: false,
                message: 'Router bulunamadı'
            });
        }

        res.json({
            success: true,
            router: routerDoc
        });

    } catch (error) {
        console.error('Router detay hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Router detayları alınamadı',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/routers/:routerId
 * @desc    Router'ı güncelle
 * @access  Private
 */
router.put('/:routerId', auth, async (req, res) => {
    try {
        const { routerId } = req.params;
        const updateData = req.body;

        const router = await Router.findOneAndUpdate(
            { routerId, ownerId: req.user.id },
            {
                ...updateData,
                lastSeen: new Date()
            },
            { new: true }
        );

        if (!router) {
            return res.status(404).json({
                success: false,
                message: 'Router bulunamadı'
            });
        }

        res.json({
            success: true,
            router,
            message: 'Router güncellendi'
        });

    } catch (error) {
        console.error('Router güncelleme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Router güncellenemedi',
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/routers/:routerId
 * @desc    Router'ı sil
 * @access  Private
 */
router.delete('/:routerId', auth, async (req, res) => {
    try {
        const { routerId } = req.params;
        console.log(`🗑️ Router ${routerId} siliniyor... User: ${req.user.id}`);

        // Router'ı sil
        const deletedRouter = await Router.findOneAndDelete({
            routerId,
            ownerId: req.user.id
        });

        if (!deletedRouter) {
            return res.status(404).json({
                success: false,
                message: 'Router bulunamadı'
            });
        }

        console.log(`✅ Router ${routerId} silindi`);

        // 🔧 YENİ: İlgili sensörleri de sil
        const Sensor = require('../models/Sensor');
        const deletedSensors = await Sensor.deleteMany({
            routerId: routerId,
            ownerId: req.user.id
        });

        console.log(`🗑️ ${deletedSensors.deletedCount} sensor silindi`);

        // 🔧 YENİ: İlgili sensor verilerini de sil (opsiyonel)
        const SensorReading = require('../models/SensorReading');
        const deletedReadings = await SensorReading.deleteMany({
            routerId: parseInt(routerId)
        });

        console.log(`🗑️ ${deletedReadings.deletedCount} sensor verisi silindi`);

        res.json({
            success: true,
            message: `Router ${routerId} ve ${deletedSensors.deletedCount} sensörü başarıyla silindi`,
            data: {
                router: deletedRouter,
                deletedSensors: deletedSensors.deletedCount,
                deletedReadings: deletedReadings.deletedCount
            }
        });

    } catch (error) {
        console.error('Router silme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Router silinirken hata oluştu',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/routers/sensor-types/:sensorType/keys
 * @desc    Belirli bir sensör tipinin desteklediği veri anahtarlarını getir
 * @access  Private
 */
router.get('/sensor-types/:sensorType/keys', auth, async (req, res) => {
    try {
        const { sensorType } = req.params;
        const keys = getSensorTypeKeys(sensorType);

        if (!keys) {
            return res.status(404).json({
                success: false,
                message: 'Sensör tipi bulunamadı'
            });
        }

        res.json({
            success: true,
            sensorType,
            keys
        });

    } catch (error) {
        console.error('Sensör tipi anahtarları alınamadı:', error);
        res.status(500).json({
            success: false,
            message: 'Sensör tipi anahtarları alınamadı',
            error: error.message
        });
    }
});

module.exports = router;
