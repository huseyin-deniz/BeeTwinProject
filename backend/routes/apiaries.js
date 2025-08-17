const express = require('express');
const router = express.Router();
const { auth, requireBeekeeperOrAdmin } = require('../middleware/auth');
const Apiary = require('../models/Apiary');

// @route   GET /api/apiaries
// @desc    Kullanıcının arılıklarını getir
// @access  Private (Beekeeper or Admin)
router.get('/', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🏡 Apiaries GET request - User:', req.user.userId);

        const apiaries = await Apiary.find({
            ownerId: req.user.userId,  // owner -> ownerId
            isActive: true
        }).populate('hives');

        console.log('🏡 Found apiaries:', apiaries.length);

        res.json({
            success: true,
            data: {
                apiaries,
                count: apiaries.length
            }
        });

    } catch (error) {
        console.error('❌ Arılıkları getirme hatası:', error);
        console.error('❌ Error message:', error.message);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   GET /api/apiaries-new (Geçici endpoint - Modern Yönetim için)
// @desc    Kullanıcının arılıklarını getir (alias)
// @access  Private (Beekeeper or Admin)
router.get('-new', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🏡 Apiaries-NEW GET request - User:', req.user.userId);

        const apiaries = await Apiary.find({
            ownerId: req.user.userId,
            isActive: true
        }).populate('hives');

        console.log('🏡 Found apiaries (new endpoint):', apiaries.length);

        res.json({
            success: true,
            data: {
                apiaries,
                count: apiaries.length
            }
        });

    } catch (error) {
        console.error('❌ Arılıkları getirme hatası (new endpoint):', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası',
            error: error.message
        });
    }
});

// @route   GET /api/apiaries/:id
// @desc    Tek arılık detayını getir
// @access  Private (Beekeeper or Admin)
router.get('/:id', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🏡 Single Apiary GET request - ID:', req.params.id, 'User:', req.user.userId);

        const apiary = await Apiary.findOne({
            _id: req.params.id,
            ownerId: req.user.userId,
            isActive: true
        }).populate('hives');

        if (!apiary) {
            return res.status(404).json({
                success: false,
                message: 'Arılık bulunamadı'
            });
        }

        console.log('🏡 Found apiary:', apiary.name);

        res.json({
            success: true,
            apiary
        });

    } catch (error) {
        console.error('❌ Tek arılık getirme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   GET /api/apiaries/:id/hives
// @desc    Arılığa ait kovanları getir
// @access  Private (Beekeeper or Admin)
router.get('/:id/hives', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🐝 Apiary Hives GET request - Apiary ID:', req.params.id, 'User:', req.user.userId);

        const apiary = await Apiary.findOne({
            _id: req.params.id,
            ownerId: req.user.userId,
            isActive: true
        }).populate({
            path: 'hives',
            options: { sort: { number: 1 } } // Kovan numarasına göre sırala
        });

        if (!apiary) {
            return res.status(404).json({
                success: false,
                message: 'Arılık bulunamadı'
            });
        }

        console.log('🐝 Found hives for apiary:', apiary.hives.length);

        res.json({
            success: true,
            hives: apiary.hives || []
        });

    } catch (error) {
        console.error('❌ Arılık kovanlarını getirme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   POST /api/apiaries/:id/hives
// @desc    Arılığa yeni kovan ekle
// @access  Private (Beekeeper or Admin)
router.post('/:id/hives', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🐝 Add Hive to Apiary - Apiary ID:', req.params.id, 'User:', req.user.userId);
        console.log('🐝 Hive data:', req.body);

        const Hive = require('../models/Hive');

        // Arılığın var olduğunu ve kullanıcıya ait olduğunu kontrol et
        const apiary = await Apiary.findOne({
            _id: req.params.id,
            ownerId: req.user.userId,
            isActive: true
        });

        if (!apiary) {
            return res.status(404).json({
                success: false,
                message: 'Arılık bulunamadı'
            });
        }

        // Yeni kovan oluştur
        const hiveData = {
            ...req.body,
            apiary: req.params.id,
            owner: req.user.userId
        };

        const hive = await Hive.create(hiveData);

        // Arılığın kovan listesine ekle
        await Apiary.findByIdAndUpdate(req.params.id, {
            $push: { hives: hive._id },
            $inc: { hiveCount: 1 }
        });

        console.log('🐝 Hive created successfully:', hive._id);

        res.status(201).json({
            success: true,
            message: 'Kovan başarıyla eklendi',
            hive
        });

    } catch (error) {
        console.error('❌ Kovan ekleme hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   POST /api/apiaries
// @desc    Yeni arılık oluştur
// @access  Private
router.post('/', auth, async (req, res) => {
    try {
        console.log('📝 POST Apiaries request - User:', req.user.userId);
        console.log('📝 Request body:', req.body);

        const apiaryData = {
            ...req.body,
            ownerId: req.user.userId  // owner -> ownerId
        };

        console.log('📝 Final apiary data:', apiaryData);

        const apiary = await Apiary.create(apiaryData);

        res.status(201).json({
            success: true,
            message: 'Arılık başarıyla oluşturuldu',
            data: { apiary }
        });

    } catch (error) {
        console.error('❌ POST Apiaries hatası:', error);
        console.error('❌ Error message:', error.message);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   PUT /api/apiaries/:id
// @desc    Arılık güncelle
// @access  Private (Beekeeper or Admin)
router.put('/:id', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('✏️ PUT Apiaries request - Apiary ID:', req.params.id, 'User:', req.user.userId);
        console.log('📝 Update data:', req.body);

        const { name, location, latitude, longitude, description } = req.body;

        // Arılığı bul ve owner kontrolü yap
        const apiary = await Apiary.findOne({
            _id: req.params.id,
            ownerId: req.user.userId,
            isActive: true
        });

        if (!apiary) {
            return res.status(404).json({
                success: false,
                message: 'Arılık bulunamadı'
            });
        }

        // Update data hazırla
        const updateData = {
            name: name || apiary.name,
            location: location || apiary.location,
            description: description || apiary.description
        };

        // Koordinatları güncelle
        if (latitude !== undefined && longitude !== undefined) {
            if (latitude && longitude) {
                updateData.coordinates = {
                    latitude: parseFloat(latitude),
                    longitude: parseFloat(longitude)
                };
            } else {
                updateData.coordinates = null;
            }
        }

        const updatedApiary = await Apiary.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            message: 'Arılık başarıyla güncellendi',
            data: { apiary: updatedApiary }
        });

    } catch (error) {
        console.error('❌ PUT Apiaries hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

// @route   DELETE /api/apiaries/:id
// @desc    Arılık sil
// @access  Private (Beekeeper or Admin)
router.delete('/:id', auth, requireBeekeeperOrAdmin, async (req, res) => {
    try {
        console.log('🗑️ DELETE Apiaries request - Apiary ID:', req.params.id, 'User:', req.user.userId);

        // Arılığı bul ve owner kontrolü yap
        const apiary = await Apiary.findOne({
            _id: req.params.id,
            ownerId: req.user.userId,
            isActive: true
        });

        if (!apiary) {
            return res.status(404).json({
                success: false,
                message: 'Arılık bulunamadı'
            });
        }

        // Arılığa ait kovanları kontrol et
        const hiveCount = await Hive.countDocuments({ apiaryId: req.params.id, isActive: true });
        if (hiveCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Bu arılığa ait ${hiveCount} adet kovan bulunuyor. Önce kovanları silin.`
            });
        }

        // Soft delete
        await Apiary.findByIdAndUpdate(req.params.id, { isActive: false });

        res.json({
            success: true,
            message: 'Arılık başarıyla silindi'
        });

    } catch (error) {
        console.error('❌ DELETE Apiaries hatası:', error);
        res.status(500).json({
            success: false,
            message: 'Sunucu hatası oluştu'
        });
    }
});

module.exports = router;
