const axios = require('axios');

class WeatherService {
    constructor() {
        // Google Weather API Configuration - Secure environment variables
        this.GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
        this.GOOGLE_MAPS_KEY = process.env.GOOGLE_MAPS_KEY;

        // Warn if API keys are not set
        if (!this.GOOGLE_API_KEY) {
            console.warn('⚠️ GOOGLE_API_KEY environment variable not set - Weather service will use mock data');
        }
        if (!this.GOOGLE_MAPS_KEY) {
            console.warn('⚠️ GOOGLE_MAPS_KEY environment variable not set - Location services limited');
        }

        // Google Services URLs
        this.GOOGLE_GEOCODING_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

        // Google Weather alternatives
        this.USE_GOOGLE_WEATHER = true; // Google'ın kendi weather service'ini kullan
        this.GOOGLE_WEATHER_URL = 'https://weather.googleapis.com/v1/current'; // Gerçek Google Weather API

        // Fallback: OpenWeatherMap (eğer Google Weather çalışmazsa)
        this.OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
        this.OPENWEATHER_URL = 'https://api.openweathermap.org/data/2.5';

        if (!this.OPENWEATHER_API_KEY) {
            console.warn('⚠️ OPENWEATHER_API_KEY environment variable not set - Using mock weather data only');
        }

        console.log('🌤️ WeatherService initialized with Google Weather API');
    }

    /**
     * Google Geocoding ile koordinatları adres bilgisi ile zenginleştir
     * @param {number} latitude - Enlem
     * @param {number} longitude - Boylam
     * @returns {object} Detaylı konum bilgisi
     */
    async getLocationInfo(latitude, longitude) {
        try {
            // Google Maps API key yoksa basit bir fallback döndür
            if (!this.GOOGLE_MAPS_KEY || this.GOOGLE_MAPS_KEY.includes('your-google-maps-api-key-here')) {
                console.log('🗺️ Google Maps API key yok, basit konum bilgisi kullanılıyor');
                return {
                    formattedAddress: `${latitude}, ${longitude}`,
                    city: 'Bilinmeyen Şehir',
                    district: null,
                    country: 'TR',
                    postalCode: null
                };
            }

            const response = await axios.get(this.GOOGLE_GEOCODING_URL, {
                params: {
                    latlng: `${latitude},${longitude}`,
                    key: this.GOOGLE_MAPS_KEY,
                    language: 'tr'
                }
            });

            if (response.data.results && response.data.results.length > 0) {
                const result = response.data.results[0];
                const components = result.address_components;

                return {
                    formattedAddress: result.formatted_address,
                    city: this.extractComponent(components, 'locality') ||
                        this.extractComponent(components, 'administrative_area_level_1'),
                    district: this.extractComponent(components, 'administrative_area_level_2'),
                    country: this.extractComponent(components, 'country'),
                    postalCode: this.extractComponent(components, 'postal_code')
                };
            }

            return null;
        } catch (error) {
            console.error('🗺️ Google Geocoding Error:', error.message);
            return {
                formattedAddress: `${latitude}, ${longitude}`,
                city: 'Konum Alınamadı',
                district: null,
                country: 'TR',
                postalCode: null
            };
        }
    }    /**
     * Google Geocoding response'dan component çıkar
     */
    extractComponent(components, type) {
        const component = components.find(comp => comp.types.includes(type));
        return component ? component.long_name : null;
    }

    /**
     * Google Weather API ile hava durumu al
     * @param {number} latitude - Enlem
     * @param {number} longitude - Boylam
     * @returns {object} Google Weather API'sinden gelen hava durumu verisi
     */
    async getGoogleWeatherByCoordinates(latitude, longitude) {
        try {
            console.log(`🌤️ Google Weather API call for: ${latitude}, ${longitude}`);

            const response = await axios.get(this.GOOGLE_WEATHER_URL, {
                params: {
                    location: `${latitude},${longitude}`,
                    key: this.GOOGLE_API_KEY,
                    language: 'tr',
                    units: 'metric'
                }
            });

            const data = response.data;
            console.log('🌤️ Google Weather API response received');

            return {
                location: {
                    city: data.location?.city || 'Bilinmeyen',
                    country: data.location?.country || 'TR',
                    coordinates: { latitude, longitude }
                },
                current: {
                    temperature: Math.round(data.current?.temperature || 20),
                    feelsLike: Math.round(data.current?.feelsLike || 20),
                    humidity: data.current?.humidity || 50,
                    pressure: data.current?.pressure || 1013,
                    description: data.current?.description || 'Açık',
                    icon: this.mapGoogleWeatherIcon(data.current?.icon || 'sunny'),
                    windSpeed: data.current?.windSpeed || 0,
                    windDirection: data.current?.windDirection || 0,
                    visibility: data.current?.visibility || 10,
                    uvIndex: data.current?.uvIndex || 3,
                    cloudiness: data.current?.cloudiness || 0
                },
                timestamps: {
                    sunrise: new Date(data.current?.sunrise || Date.now()),
                    sunset: new Date(data.current?.sunset || Date.now()),
                    lastUpdated: new Date()
                },
                source: 'Google Weather API'
            };

        } catch (error) {
            console.error('🌤️ Google Weather API Error:', error.message);
            console.log('🌤️ Falling back to mock data...');

            // Google API başarısız olursa mock veri döndür
            return this.getMockWeatherData(latitude, longitude);
        }
    }

    /**
     * Google weather icon'larını standard icon'lara çevir
     */
    mapGoogleWeatherIcon(googleIcon) {
        const iconMap = {
            'sunny': '01d',
            'partly_cloudy_day': '02d',
            'cloudy': '03d',
            'rain': '10d',
            'snow': '13d',
            'fog': '50d'
        };
        return iconMap[googleIcon] || '01d';
    }

    /**
     * Mock hava durumu verisi (API çalışmadığında)
     */
    getMockWeatherData(latitude, longitude) {
        console.log('🌤️ Generating mock weather data...');

        // Rastgele ama gerçekçi veriler
        const temp = 18 + Math.floor(Math.random() * 10);
        const descriptions = ['Açık', 'Parçalı Bulutlu', 'Bulutlu', 'Hafif Yağmurlu'];
        const icons = ['01d', '02d', '03d', '10d'];
        const randomIndex = Math.floor(Math.random() * descriptions.length);

        return {
            location: {
                city: 'Test Şehir',
                country: 'TR',
                coordinates: { latitude, longitude }
            },
            current: {
                temperature: temp,
                feelsLike: temp + Math.floor(Math.random() * 3),
                humidity: 40 + Math.floor(Math.random() * 30),
                pressure: 1010 + Math.floor(Math.random() * 15),
                description: descriptions[randomIndex],
                icon: icons[randomIndex],
                windSpeed: Math.random() * 5,
                windDirection: Math.floor(Math.random() * 360),
                visibility: 8 + Math.random() * 2,
                uvIndex: Math.floor(Math.random() * 8),
                cloudiness: Math.floor(Math.random() * 50)
            },
            timestamps: {
                sunrise: new Date(),
                sunset: new Date(),
                lastUpdated: new Date()
            },
            source: 'Mock Weather Service (Fallback)'
        };
    }
    /**
     * Koordinatlara göre hava durumu getir (Google Weather API öncelikli)
     * @param {number} latitude - Enlem
     * @param {number} longitude - Boylam
     * @returns {object} Google ile zenginleştirilmiş hava durumu verisi
     */
    async getWeatherByCoordinates(latitude, longitude) {
        try {
            console.log(`🌤️ Getting weather data for coordinates: ${latitude}, ${longitude}`);

            // Google Location bilgisi al
            const locationInfo = await this.getLocationInfo(latitude, longitude);

            let weatherData;

            if (this.USE_GOOGLE_WEATHER) {
                // Önce Google Weather API'sini dene
                try {
                    weatherData = await this.getGoogleWeatherByCoordinates(latitude, longitude);
                    console.log('✅ Google Weather API successful');
                } catch (googleError) {
                    console.log('⚠️ Google Weather API failed, trying mock data...');
                    weatherData = this.getMockWeatherData(latitude, longitude);
                }
            } else {
                // Mock veri kullan
                weatherData = this.getMockWeatherData(latitude, longitude);
            }

            // Location bilgisini zenginleştir
            if (locationInfo) {
                weatherData.location = {
                    ...weatherData.location,
                    city: locationInfo.city || weatherData.location.city,
                    district: locationInfo.district,
                    country: locationInfo.country || 'TR',
                    formattedAddress: locationInfo.formattedAddress,
                    coordinates: { latitude, longitude }
                };
            }

            console.log(`🌤️ Weather data prepared for ${weatherData.location.city}: ${weatherData.current.temperature}°C`);
            return weatherData;

        } catch (error) {
            console.error('🌤️ Weather service error:', error.message);

            // Hata durumunda basit mock veri döndür
            return this.getMockWeatherData(latitude, longitude);
        }
    }

    /**
     * Arılık ID'sine göre hava durumu getir
     * @param {string} apiaryId - Arılık MongoDB ID'si
     * @param {string} userId - Kullanıcı ID (güvenlik için)
     * @returns {object} Hava durumu verisi
     */
    async getWeatherByApiary(apiaryId, userId) {
        try {
            const Apiary = require('../models/Apiary');
            const mongoose = require('mongoose');

            console.log(`🔍 Weather - Searching apiary: ${apiaryId} for user: ${userId}`);
            console.log(`🔍 Weather - Converting IDs to ObjectId...`);

            const apiaryObjectId = new mongoose.Types.ObjectId(apiaryId);
            const userObjectId = new mongoose.Types.ObjectId(userId);

            console.log(`🔍 Weather - Apiary ObjectId: ${apiaryObjectId}`);
            console.log(`🔍 Weather - User ObjectId: ${userObjectId}`);

            // Kullanıcının arılığını kontrol et
            const apiary = await Apiary.findOne({
                _id: apiaryObjectId,
                ownerId: userObjectId
            });

            console.log(`🔍 Weather - Apiary query executed`);
            console.log(`🔍 Weather - Apiary found:`, apiary ? 'Yes' : 'No');

            if (apiary) {
                console.log(`🔍 Weather - Apiary name: ${apiary.name}`);
                console.log(`🔍 Weather - Apiary coordinates: lat=${apiary.location?.coordinates?.latitude}, lng=${apiary.location?.coordinates?.longitude}`);
            } else {
                console.log(`🔍 Weather - Debugging why apiary not found...`);
                // Check if apiary exists by ID only
                const apiaryById = await Apiary.findById(apiaryObjectId);
                if (apiaryById) {
                    console.log(`🔍 Weather - Apiary exists but owner mismatch: expected ${userObjectId}, got ${apiaryById.ownerId}`);
                } else {
                    console.log(`🔍 Weather - Apiary with ID ${apiaryObjectId} does not exist`);
                }
            }

            if (!apiary) {
                throw new Error('Arılık bulunamadı veya erişim yetkisi yok');
            }

            if (!apiary.location.coordinates.latitude || !apiary.location.coordinates.longitude) {
                throw new Error('Arılık koordinatları eksik');
            }

            const weather = await this.getWeatherByCoordinates(
                apiary.location.coordinates.latitude,
                apiary.location.coordinates.longitude
            );

            return {
                ...weather,
                apiary: {
                    id: apiary._id,
                    name: apiary.name,
                    address: apiary.location.address
                }
            };

        } catch (error) {
            console.error('🌤️ Apiary Weather Error:', error.message);
            throw error;
        }
    }

    /**
     * Google hava durumu tahmini (Mock verilerle)
     * @param {number} latitude - Enlem  
     * @param {number} longitude - Boylam
     * @param {number} days - Tahmin günü (max 7)
     * @returns {object} Google Weather forecast
     */
    async getWeatherForecast(latitude, longitude, days = 5) {
        try {
            console.log(`🌤️ Getting ${days}-day forecast for: ${latitude}, ${longitude}`);

            // Location bilgisi al
            const locationInfo = await this.getLocationInfo(latitude, longitude);

            // Şimdilik mock forecast verisi (Google Weather API forecast endpoint'i eklenebilir)
            const forecasts = [];
            const baseTemp = 18 + Math.floor(Math.random() * 8);

            for (let i = 0; i < days; i++) {
                const date = new Date();
                date.setDate(date.getDate() + i);

                const dayTemp = baseTemp + Math.floor(Math.random() * 6) - 3;
                const descriptions = ['Güneşli', 'Parçalı Bulutlu', 'Bulutlu', 'Hafif Yağmurlu', 'Açık'];
                const icons = ['01d', '02d', '03d', '10d', '01d'];
                const descIndex = Math.floor(Math.random() * descriptions.length);

                forecasts.push({
                    date: date,
                    temperature: {
                        min: Math.round(dayTemp - 3),
                        max: Math.round(dayTemp + 4),
                        avg: Math.round(dayTemp)
                    },
                    humidity: Math.round(40 + Math.random() * 35),
                    pressure: Math.round(1008 + Math.random() * 15),
                    description: descriptions[descIndex],
                    icon: icons[descIndex],
                    windSpeed: Math.round(Math.random() * 6 * 10) / 10,
                    rainChance: Math.round(Math.random() * 40),
                    cloudiness: Math.round(Math.random() * 70)
                });
            }

            const result = {
                location: {
                    city: locationInfo?.city || 'Test Şehir',
                    district: locationInfo?.district,
                    country: locationInfo?.country || 'TR',
                    formattedAddress: locationInfo?.formattedAddress,
                    coordinates: { latitude, longitude }
                },
                forecast: forecasts,
                source: 'Google Weather Forecast (Mock Data)',
                generatedAt: new Date()
            };

            console.log(`🌤️ ${days}-day forecast generated for ${result.location.city}`);
            return result;

        } catch (error) {
            console.error('🌤️ Weather Forecast Error:', error.message);
            throw new Error('Hava durumu tahmini alınamadı: ' + error.message);
        }
    }

    /**
     * Forecast verilerini günlere göre grupla
     */
    groupForecastByDay(forecastList) {
        const grouped = {};

        forecastList.forEach(item => {
            const date = new Date(item.dt * 1000).toDateString();
            if (!grouped[date]) {
                grouped[date] = [];
            }
            grouped[date].push(item);
        });

        return Object.values(grouped);
    }
}

module.exports = new WeatherService();
