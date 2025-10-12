const express = require('express');
const router = express.Router();
const { auth, requireBeekeeperOrAdmin } = require('../middleware/auth');
const Hive = require('../models/Hive');

// 🔍 INSPECTION API ENDPOINTS

// @route   POST /api/hives/:hiveId/inspections
// @desc    Yeni muayene kaydı ekle
// @access  Private
router.post('/:hiveId/inspections', auth, async (req, res) => {
    try {
        const { hiveId } = req.params;
        const inspectionData = req.body;

        console.log('🔍 Adding inspection for hive:', hiveId);
        console.log('📝 Inspection data:', inspectionData);

        // Kovan kontrolü ve sahiplik kontrolü
        const hive = await Hive.findById(hiveId).populate('apiary');

        if (!hive) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı'
            });
        }

        if (hive.apiary.ownerId.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: 'Bu kovana erişim yetkiniz yok'
            });
        }

        // Muayene kaydını ekle
        const newInspection = {
            date: new Date(inspectionData.date),
            inspector: req.user.userId,
            findings: {
                queenPresent: inspectionData.queenPresent,
                broodPattern: inspectionData.broodPattern,
                temperament: inspectionData.temperament,
                population: inspectionData.population
            },
            actions: inspectionData.actions || [],
            notes: inspectionData.notes || '',
            weather: {
                conditions: inspectionData.weather
            }
        };

        hive.inspections.push(newInspection);
        await hive.save();

        console.log('✅ Inspection added successfully');

        res.json({
            success: true,
            message: 'Muayene kaydı başarıyla eklendi',
            data: {
                inspection: newInspection,
                totalInspections: hive.inspections.length
            }
        });

    } catch (error) {
        console.error('❌ Inspection creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Muayene kaydı eklenirken hata oluştu'
        });
    }
});

// @route   GET /api/hives/:hiveId/inspections
// @desc    Kovan muayene geçmişini getir
// @access  Private
router.get('/:hiveId/inspections', auth, async (req, res) => {
    try {
        const { hiveId } = req.params;

        console.log('📚 Getting inspection history for hive:', hiveId);

        // Kovan kontrolü ve sahiplik kontrolü
        const hive = await Hive.findById(hiveId)
            .populate('apiary')
            .populate('inspections.inspector', 'name email');

        if (!hive) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı'
            });
        }

        if (hive.apiary.ownerId.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: 'Bu kovana erişim yetkiniz yok'
            });
        }

        // Muayene kayıtlarını tarihe göre sırala (en yeni önce)
        const sortedInspections = hive.inspections.sort((a, b) => new Date(b.date) - new Date(a.date));

        console.log('📚 Found inspections:', sortedInspections.length);

        res.json({
            success: true,
            data: {
                inspections: sortedInspections,
                count: sortedInspections.length,
                hive: {
                    id: hive._id,
                    name: hive.name,
                    number: hive.number
                }
            }
        });

    } catch (error) {
        console.error('❌ Inspection history error:', error);
        res.status(500).json({
            success: false,
            message: 'Muayene geçmişi alınırken hata oluştu'
        });
    }
});

// MEVCUT HIVE ENDPOINTS

// @route   GET /api/hives
// @desc    Kullanıcının kovanlarını getir
// @access  Private (Beekeeper or Admin)
router.get('/', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🏠 Hives GET request - User:', req.user.userId);

        const hives = await Hive.find({ isActive: true })
            .populate({
                path: 'apiary',
                match: { ownerId: req.user.userId }  // owner -> ownerId
            });

        // Sahip olduğu arılıklardaki kovanları filtrele
        const userHives = hives.filter(hive => hive.apiary !== null);

        console.log('🏠 Found hives:', userHives.length);

        res.json({
            success: true,
            data: {
                hives: userHives,
                count: userHives.length
            }
        });

    } catch (error) {
        console.error('❌ Kovanları getirme hatası:', error);
        console.error('❌ Error message:', error.message);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   POST /api/hives
// @desc    Yeni kovan oluştur
// @access  Private
router.post('/', auth, async (req, res) => {
    try {
        console.log('📝 POST Hives request - User:', req.user.userId);
        console.log('📝 Request body:', req.body);

        const { sensor, routerId, routerType, sensorType, sensorId, ...hiveData } = req.body;

        // Frontend'den gelen yeni router alanları kontrolü
        if (routerId) {
            const existingRouterHive = await Hive.findOne({
                routerId: routerId
            });

            if (existingRouterHive) {
                return res.status(400).json({
                    success: false,
                    message: `Router ID "${routerId}" zaten başka bir kovan tarafından kullanılıyor. Her Router ID benzersiz olmalıdır.`
                });
            }
        }

        if (sensorId) {
            const existingSensorHive = await Hive.findOne({
                sensorId: sensorId
            });

            if (existingSensorHive) {
                return res.status(400).json({
                    success: false,
                    message: `Sensor ID "${sensorId}" zaten başka bir kovan tarafından kullanılıyor. Her Sensor ID benzersiz olmalıdır.`
                });
            }
        }

        // ESKİ SENSOR YAPISI kontrolü (backward compatibility)
        if (sensor) {
            if (sensor.routerId) {
                const existingRouterHive = await Hive.findOne({
                    'sensor.routerId': sensor.routerId
                });

                if (existingRouterHive) {
                    return res.status(400).json({
                        success: false,
                        message: `Router ID "${sensor.routerId}" zaten başka bir kovan tarafından kullanılıyor. Her Router ID benzersiz olmalıdır.`
                    });
                }
            }

            if (sensor.sensorId) {
                const existingSensorHive = await Hive.findOne({
                    'sensor.sensorId': sensor.sensorId
                });

                if (existingSensorHive) {
                    return res.status(400).json({
                        success: false,
                        message: `Sensor ID "${sensor.sensorId}" zaten başka bir kovan tarafından kullanılıyor. Her Sensor ID benzersiz olmalıdır.`
                    });
                }
            }
        }

        // Kovan verisi hazırla - YENİ ROUTER ALANLARI ile
        const completeHiveData = {
            ...hiveData,
            // Yeni router alanları (frontend form ile uyumlu)
            routerId: routerId || null,
            routerType: routerType || null,
            sensorType: sensorType || null,
            sensorId: sensorId || null,
            // Eski sensor yapısı (backward compatibility)
            sensor: sensor ? {
                routerId: sensor.routerId || routerId || null,
                sensorId: sensor.sensorId || sensorId || null,
                isConnected: !!(sensor.routerId && sensor.sensorId) || !!(routerId && sensorId),
                connectionStatus: (sensor.routerId && sensor.sensorId) || (routerId && sensorId) ? 'connected' : 'disconnected',
                lastDataReceived: null,
                calibrationDate: sensor.calibrationDate || null
            } : {
                routerId: routerId || null,
                sensorId: sensorId || null,
                isConnected: !!(routerId && sensorId),
                connectionStatus: (routerId && sensorId) ? 'connected' : 'disconnected',
                lastDataReceived: null,
                calibrationDate: null
            }
        };

        const hive = await Hive.create(completeHiveData);

        res.status(201).json({
            success: true,
            message: 'Kovan başarıyla oluşturuldu',
            data: { hive }
        });

    } catch (error) {
        console.error('❌ POST Hives hatası:', error);
        console.error('❌ Error message:', error.message);

        // Validation error handling
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({
                success: false,
                message: 'Validation hatası: ' + messages.join(', ')
            });
        }

        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   PUT /api/hives/:id/sensor
// @desc    Kovan ile sensör eşleştir
// @access  Private
router.put('/:id/sensor', auth, async (req, res) => {
    try {
        const { routerId, sensorId } = req.body;

        console.log('🔗 Sensor pairing request - Hive:', req.params.id);
        console.log('🔗 Router ID:', routerId, 'Sensor ID:', sensorId);

        // Önce kovanın kullanıcıya ait olduğunu kontrol et
        const hive = await Hive.findById(req.params.id).populate('apiary');

        if (!hive) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı'
            });
        }

        if (hive.apiary.ownerId.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: 'Bu kovanı yönetme yetkiniz yok'
            });
        }

        // GLOBAL Router/Sensor ID benzersizlik kontrolü
        if (routerId) {
            const existingRouterHive = await Hive.findOne({
                'sensor.routerId': routerId,
                _id: { $ne: req.params.id }
            });

            if (existingRouterHive) {
                return res.status(400).json({
                    success: false,
                    message: `Router ID "${routerId}" zaten başka bir kovan tarafından kullanılıyor. Her Router ID benzersiz olmalıdır.`
                });
            }
        }

        if (sensorId) {
            const existingSensorHive = await Hive.findOne({
                'sensor.sensorId': sensorId,
                _id: { $ne: req.params.id }
            });

            if (existingSensorHive) {
                return res.status(400).json({
                    success: false,
                    message: `Sensor ID "${sensorId}" zaten başka bir kovan tarafından kullanılıyor. Her Sensor ID benzersiz olmalıdır.`
                });
            }
        }

        // Sensör bilgilerini güncelle
        const updatedHive = await Hive.findByIdAndUpdate(
            req.params.id,
            {
                'sensor.routerId': routerId || null,
                'sensor.sensorId': sensorId || null,
                'sensor.isConnected': !!(routerId && sensorId),
                'sensor.connectionStatus': routerId && sensorId ? 'connected' : 'disconnected'
            },
            { new: true }
        ).populate('apiary');

        res.json({
            success: true,
            message: 'Sensör eşleştirmesi başarıyla güncellendi',
            data: { hive: updatedHive }
        });

    } catch (error) {
        console.error('❌ Sensor pairing error:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   GET /api/hives/:id/sensor-data
// @desc    Kovanın sensör verilerini getir
// @access  Private
router.get('/:id/sensor-data', auth, async (req, res) => {
    try {
        const { limit = 100, startDate, endDate } = req.query;

        // Kovanın kullanıcıya ait olduğunu kontrol et
        const hive = await Hive.findById(req.params.id).populate('apiary');

        if (!hive) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı'
            });
        }

        if (hive.apiary.ownerId.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: 'Bu kovanın verilerine erişim yetkiniz yok'
            });
        }

        if (!hive.sensor.routerId || !hive.sensor.sensorId) {
            return res.status(400).json({
                success: false,
                message: 'Bu kovana henüz sensör eşleştirilmemiş'
            });
        }

        // Sensör verilerini al (SensorReading modelinden)
        const SensorReading = require('../models/SensorReading');

        let query = {
            sensorId: hive.sensor.sensorId
        };

        // Tarih filtreleri
        if (startDate || endDate) {
            query.timestamp = {};
            if (startDate) query.timestamp.$gte = new Date(startDate);
            if (endDate) query.timestamp.$lte = new Date(endDate);
        }

        const sensorData = await SensorReading.find(query)
            .sort({ timestamp: -1 })
            .limit(parseInt(limit));

        res.json({
            success: true,
            data: {
                hive: {
                    id: hive._id,
                    name: hive.name,
                    sensor: hive.sensor
                },
                readings: sensorData,
                count: sensorData.length
            }
        });

    } catch (error) {
        console.error('❌ Sensor data fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   PUT /api/hives/:id
// @desc    Kovan güncelle
// @access  Private (Beekeeper or Admin)
router.put('/:id', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('✏️ PUT Hives request - Hive ID:', req.params.id, 'User:', req.user.userId);
        console.log('📝 Update data:', req.body);

        const { name, description, status, routerId, routerType, sensorType, sensorId, sensor, ...otherData } = req.body;

        // Kovanı bul ve owner kontrolü yap
        const hive = await Hive.findOne({
            _id: req.params.id,
            isActive: true
        }).populate({
            path: 'apiary',
            match: { ownerId: req.user.userId }
        });

        if (!hive || !hive.apiary) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı'
            });
        }

        // Router/Sensor ID benzersizlik kontrolü (sadece değişiyorsa)
        if (routerId && routerId !== hive.routerId) {
            const existingRouterHive = await Hive.findOne({
                routerId: routerId,
                _id: { $ne: req.params.id }
            });

            if (existingRouterHive) {
                return res.status(400).json({
                    success: false,
                    message: `Router ID "${routerId}" zaten başka bir kovan tarafından kullanılıyor.`
                });
            }
        }

        if (sensorId && sensorId !== hive.sensorId) {
            const existingSensorHive = await Hive.findOne({
                sensorId: sensorId,
                _id: { $ne: req.params.id }
            });

            if (existingSensorHive) {
                return res.status(400).json({
                    success: false,
                    message: `Sensor ID "${sensorId}" zaten başka bir kovan tarafından kullanılıyor.`
                });
            }
        }

        // Update data hazırla - YENİ ROUTER ALANLARI ile
        const updateData = {
            name: name || hive.name,
            description: description || hive.description,
            status: status || hive.status,
            // Yeni router alanları
            routerId: routerId !== undefined ? routerId : hive.routerId,
            routerType: routerType !== undefined ? routerType : hive.routerType,
            sensorType: sensorType !== undefined ? sensorType : hive.sensorType,
            sensorId: sensorId !== undefined ? sensorId : hive.sensorId,
            ...otherData
        };

        // Eski sensor yapısını da güncelle (backward compatibility)
        if (sensor || routerId || sensorId) {
            const newRouterId = routerId || sensor?.routerId || hive.routerId;
            const newSensorId = sensorId || sensor?.sensorId || hive.sensorId;

            updateData.sensor = {
                ...hive.sensor,
                routerId: newRouterId,
                sensorId: newSensorId,
                isConnected: !!(newRouterId && newSensorId),
                connectionStatus: (newRouterId && newSensorId) ? 'connected' : 'disconnected'
            };
        }

        const updatedHive = await Hive.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        ).populate('apiary');

        res.json({
            success: true,
            message: 'Kovan başarıyla güncellendi',
            data: { hive: updatedHive }
        });

    } catch (error) {
        console.error('❌ PUT Hives hatası:', error);

        // Validation error handling
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({
                success: false,
                message: 'Validation hatası: ' + messages.join(', ')
            });
        }

        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   DELETE /api/hives/:id
// @desc    Kovan sil
// @access  Private (Beekeeper or Admin)
router.delete('/:id', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🗑️ DELETE Hives request - Hive ID:', req.params.id, 'User:', req.user.userId);

        // Kovanı bul ve owner kontrolü yap
        const hive = await Hive.findOne({
            _id: req.params.id,
            isActive: true
        }).populate({
            path: 'apiary',
            match: { ownerId: req.user.userId }
        });

        if (!hive || !hive.apiary) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı'
            });
        }

        // Kovanla ilişkili sensörleri kontrol et
        const Sensor = require('../models/Sensor');
        const sensorCount = await Sensor.countDocuments({ hiveId: req.params.id, isActive: true });
        if (sensorCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Bu kovana ait ${sensorCount} adet sensör bulunuyor. Önce sensörleri silin.`
            });
        }

        // Soft delete
        await Hive.findByIdAndUpdate(req.params.id, { isActive: false });

        res.json({
            success: true,
            message: 'Kovan başarıyla silindi'
        });

    } catch (error) {
        console.error('❌ DELETE Hives hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   GET /api/hives/:hiveId/routers
// @desc    Kovan'ın router'larını getir
// @access  Private
router.get('/:hiveId/routers', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('📡 Getting routers for hive:', req.params.hiveId);

        const hive = await Hive.findById(req.params.hiveId).populate({
            path: 'apiary',
            match: { ownerId: req.user.userId }
        });

        if (!hive || !hive.apiary) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı veya erişim yetkiniz yok'
            });
        }

        const routers = hive.sensor?.hardwareDetails?.routers || [];

        res.json({
            success: true,
            data: {
                routers: routers,
                count: routers.length
            }
        });

    } catch (error) {
        console.error('❌ Router getirme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   POST /api/hives/:hiveId/routers
// @desc    Kovan'a yeni router ekle
// @access  Private
router.post('/:hiveId/routers', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('📡 Adding router to hive:', req.params.hiveId);
        console.log('📡 Router data:', req.body);

        const hive = await Hive.findById(req.params.hiveId).populate({
            path: 'apiary',
            match: { ownerId: req.user.userId }
        });

        if (!hive || !hive.apiary) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı veya erişim yetkiniz yok'
            });
        }

        const { routerId, routerType, routerName, address, sensors } = req.body;

        // Aynı tip router zaten var mı kontrol et
        const existingRouter = hive.routers?.find(r => r.routerType === routerType);
        if (existingRouter) {
            return res.status(400).json({
                success: false,
                message: `Bu kovan'da ${routerType} türünde router zaten mevcut`
            });
        }

        const newRouter = {
            routerId: routerId,
            routerType: routerType,
            routerName: routerName,
            address: address,
            sensors: sensors || [],
            createdAt: new Date(),
            isActive: true
        };

        // Router'ı kovan'a ekle
        if (!hive.routers) {
            hive.routers = [];
        }
        hive.routers.push(newRouter);

        await hive.save();

        console.log('✅ Router başarıyla eklendi:', newRouter.routerId);

        res.status(201).json({
            success: true,
            message: 'Router başarıyla eklendi',
            data: {
                router: newRouter
            }
        });

    } catch (error) {
        console.error('❌ Router ekleme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Router eklenirken sunucu hatası oluştu'
        });
    }
});

// @route   PUT /api/hives/:hiveId/routers/:routerId
// @desc    Kovan'daki router'ı güncelle
// @access  Private
router.put('/:hiveId/routers/:routerId', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('📡 Updating router:', req.params.routerId, 'in hive:', req.params.hiveId);

        const hive = await Hive.findById(req.params.hiveId).populate({
            path: 'apiary',
            match: { ownerId: req.user.userId }
        });

        if (!hive || !hive.apiary) {
            return res.status(404).json({
                success: false,
                message: 'Kovan bulunamadı veya erişim yetkiniz yok'
            });
        }

        const routerIndex = hive.routers?.findIndex(r => r.routerId === req.params.routerId);
        if (routerIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Router bulunamadı'
            });
        }

        // Router verilerini güncelle
        Object.assign(hive.routers[routerIndex], req.body);
        hive.routers[routerIndex].updatedAt = new Date();

        await hive.save();

        res.json({
            success: true,
            message: 'Router başarıyla güncellendi',
            data: {
                router: hive.routers[routerIndex]
            }
        });

    } catch (error) {
        console.error('❌ Router güncelleme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Router güncellenirken sunucu hatası oluştu'
        });
    }
});

module.exports = router;
