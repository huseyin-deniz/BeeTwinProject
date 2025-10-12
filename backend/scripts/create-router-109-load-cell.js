const { MongoClient } = require('mongodb');

// MongoDB bağlantı bilgilerini backend/config/database.js'den alıyoruz
const MONGO_URI = 'mongodb://localhost:27017/beeTwin';

async function createRouter109() {
    let client;

    try {
        console.log('🔧 Router 109 Load Cell sensörü oluşturuluyor...');

        client = new MongoClient(MONGO_URI);
        await client.connect();
        console.log('✅ MongoDB bağlantısı kuruldu');

        const db = client.db();

        // Kullanıcıyı bul
        const userId = '6894a9114298d7091467f035'; // Log'dan aldığımız user ID
        const user = await db.collection('users').findOne({ _id: { $oid: userId } });

        if (!user) {
            console.log('❌ Kullanıcı bulunamadı:', userId);
            return;
        }

        console.log('✅ Kullanıcı bulundu:', user.email);

        // Router 109'u kontrol et
        const existingRouter = await db.collection('routers').findOne({
            routerId: 109,
            userId: { $oid: userId }
        });

        if (existingRouter) {
            console.log('✅ Router 109 zaten mevcut');
            return;
        }

        // Router 109'u oluştur (Load Cell sensörü için)
        const router109 = {
            routerId: 109,
            name: 'BT109 Load Cell Router',
            description: 'HX711 Load Cell Ağırlık Sensörü',
            userId: { $oid: userId },
            location: 'Kovan Altı',
            isActive: true,
            lastSeen: new Date(),
            batteryLevel: 85,
            signalStrength: -65,
            createdAt: new Date(),
            updatedAt: new Date(),
            sensorTypes: ['weight', 'load_cell'],
            hardwareVersion: 'v2.1',
            firmwareVersion: '1.5.0'
        };

        const routerResult = await db.collection('routers').insertOne(router109);
        console.log('✅ Router 109 oluşturuldu:', routerResult.insertedId);

        // Load Cell sensörünü oluştur
        const loadCellSensor = {
            sensorId: 1010, // Load cell için özel sensor ID
            routerId: 109,
            userId: { $oid: userId },
            sensorType: 'HX711_LOAD_CELL',
            name: 'Kovan Ağırlık Sensörü',
            description: 'HX711 24-bit ADC Load Cell Amplifier',
            location: 'Kovan Altı',
            unit: 'kg',
            minValue: -50,
            maxValue: 200,
            calibrationFactor: 2280.0, // HX711 kalibrasyonu için
            tareOffset: 8388608, // 24-bit ADC sıfır noktası
            isActive: true,
            lastReading: null,
            lastReadingTime: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            alertThresholds: {
                min: -5.0,   // 5kg altına düşerse alarm
                max: 150.0,  // 150kg üstüne çıkarsa alarm
                change: 10.0 // 10kg ani değişim alarm
            },
            metadata: {
                adcResolution: 24,
                sampleRate: 10, // Hz
                filterType: 'moving_average',
                filterWindow: 5
            }
        };

        const sensorResult = await db.collection('sensors').insertOne(loadCellSensor);
        console.log('✅ Load Cell sensörü oluşturuldu:', sensorResult.insertedId);

        // İlk test verisi ekle
        const testReading = {
            routerId: 109,
            sensorId: 1010,
            userId: { $oid: userId },
            data: {
                WT: 0.0,        // Weight - Ağırlık
                rawValue: 8388608,  // Ham ADC değeri
                isStable: true,
                timestamp: new Date()
            },
            timestamp: new Date(),
            processed: false,
            source: 'arduino_hx711',
            deviceInfo: {
                routerId: 109,
                sensorType: 'HX711_LOAD_CELL',
                firmware: '1.5.0'
            }
        };

        const readingResult = await db.collection('sensorreadings').insertOne(testReading);
        console.log('✅ Test ağırlık verisi eklendi:', readingResult.insertedId);

        console.log('\n🎯 Router 109 Load Cell Kurulumu Tamamlandı!');
        console.log('📊 Dashboard artık Router 109 verilerini gösterecek');

    } catch (error) {
        console.error('❌ Hata:', error);
    } finally {
        if (client) {
            await client.close();
            console.log('🔒 MongoDB bağlantısı kapatıldı');
        }
    }
}

// Scripti çalıştır
createRouter109();
