const express = require('express');
const router = express.Router();
const weatherService = require('../services/weatherService');
const { auth } = require('../middleware/auth');

/**
 * @route   GET /api/weather/apiary/:apiaryId
 * @desc    Seçili arılığın mevcut hava durumu
 * @access  Private
 */
router.get('/apiary/:apiaryId', auth, async (req, res) => {
    try {
        const { apiaryId } = req.params;
        const userId = req.user.id || req.user.userId || req.user._id;

        console.log(`🌤️ Weather request for apiary: ${apiaryId}, user: ${userId}`);
        console.log(`🌤️ Full req.user object:`, req.user);

        const weather = await weatherService.getWeatherByApiary(apiaryId, userId);

        res.json({
            success: true,
            data: weather,
            message: 'Hava durumu başarıyla alındı'
        });

    } catch (error) {
        console.error('❌ Weather API Error:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/weather/apiary/:apiaryId/forecast
 * @desc    Seçili arılığın 5 günlük hava durumu tahmini
 * @access  Private
 */
router.get('/apiary/:apiaryId/forecast', auth, async (req, res) => {
    try {
        const { apiaryId } = req.params;
        const userId = req.user.id || req.user.userId || req.user._id;

        console.log(`🌤️ Forecast request for apiary: ${apiaryId}, user: ${userId}`);
        console.log(`🌤️ Full req.user object:`, req.user);

        const Apiary = require('../models/Apiary');

        // Kullanıcının arılığını kontrol et
        const apiary = await Apiary.findOne({
            _id: apiaryId,
            ownerId: userId
        });

        if (!apiary) {
            return res.status(404).json({
                success: false,
                error: 'Arılık bulunamadı'
            });
        }

        const forecast = await weatherService.getWeatherForecast(
            apiary.location.coordinates.latitude,
            apiary.location.coordinates.longitude
        );

        res.json({
            success: true,
            data: {
                ...forecast,
                apiary: {
                    id: apiary._id,
                    name: apiary.name
                }
            }
        });

    } catch (error) {
        console.error('❌ Weather Forecast Error:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/weather/user/apiaries
 * @desc    Kullanıcının tüm arılıklarının hava durumu özeti
 * @access  Private
 */
router.get('/user/apiaries', auth, async (req, res) => {
    try {
        const userId = req.user.id || req.user.userId || req.user._id;

        console.log(`🌤️ User apiaries weather request for user: ${userId}`);
        console.log(`🌤️ Full req.user object:`, req.user);

        const Apiary = require('../models/Apiary');

        // Kullanıcının tüm arılıklarını getir
        const apiaries = await Apiary.find({ ownerId: userId });

        if (apiaries.length === 0) {
            return res.json({
                success: true,
                data: [],
                message: 'Henüz arılığınız bulunmuyor'
            });
        }

        // Her arılık için hava durumu al
        const weatherPromises = apiaries
            .filter(apiary =>
                apiary.location.coordinates.latitude &&
                apiary.location.coordinates.longitude
            )
            .map(async (apiary) => {
                try {
                    const weather = await weatherService.getWeatherByCoordinates(
                        apiary.location.coordinates.latitude,
                        apiary.location.coordinates.longitude
                    );

                    return {
                        apiary: {
                            id: apiary._id,
                            name: apiary.name,
                            address: apiary.location.address
                        },
                        weather: weather.current,
                        location: weather.location
                    };
                } catch (error) {
                    console.error(`❌ Weather error for apiary ${apiary.name}:`, error.message);
                    return {
                        apiary: {
                            id: apiary._id,
                            name: apiary.name,
                            address: apiary.location.address
                        },
                        error: 'Hava durumu alınamadı'
                    };
                }
            });

        const results = await Promise.all(weatherPromises);

        res.json({
            success: true,
            data: results,
            count: results.length
        });

    } catch (error) {
        console.error('❌ User Apiaries Weather Error:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;
