const { MongoClient, ObjectId } = require('mongodb');

// MongoDB bağlantı bilgileri
const MONGO_URI = 'mongodb://localhost:27017/beeTwin';

async function createRouter109Sensor() {
    let client;

    try {
        console.log('🔧 Router 109 için Sensor kaydı oluşturuluyor...');

        client = new MongoClient(MONGO_URI);
        await client.connect();
        console.log('✅ MongoDB bağlantısı kuruldu');

        const db = client.db();

        // Kullanıcıyı bul
        const userId = '6894a9114298d7091467f035'; // Log'dan aldığımız user ID

        // Router 109'u kontrol et
        const existingRouter = await db.collection('routers').findOne({
            routerId: "109"
        });

        if (!existingRouter) {
            console.log('❌ Router 109 bulunamadı');
            return;
        }

        console.log('✅ Router 109 bulundu:', existingRouter._id);

        // Sensor kaydının var olup olmadığını kontrol et
        const existingSensor = await db.collection('sensors').findOne({
            routerId: "109",
            ownerId: new ObjectId(userId)
        });

        if (existingSensor) {
            console.log('✅ Sensor kaydı zaten mevcut');
            return;
        }

        // Sensor kaydı oluştur
        const sensorData = {
            deviceId: `BT109`,
            routerId: "109",
            sensorId: "1010",
            name: "HX711 Ağırlık Sensörü",
            apiaryId: existingRouter.apiaryId || null,
            ownerId: new ObjectId(userId),
            sensorTypes: ["weight"],
            status: "active",
            isActive: true,
            lastReading: null,
            lastReadingTime: null,
            calibrationOffset: 0,
            alertThresholds: {
                min: -5,
                max: 150,
                change: 10
            },
            metadata: {
                sensorType: "HX711",
                description: "Load Cell Ağırlık Sensörü",
                unit: "kg",
                adcResolution: 24,
                calibrationFactor: 2280.0
            },
            createdAt: new Date(),
            updatedAt: new Date(),
            createdBy: new ObjectId(userId)
        };

        const sensorResult = await db.collection('sensors').insertOne(sensorData);
        console.log('✅ Router 109 Sensor kaydı oluşturuldu:', sensorResult.insertedId);

        console.log('\n🎯 Router 109 Load Cell Sensor Kurulumu Tamamlandı!');
        console.log('📊 Dashboard artık Router 109 verilerini çekebilecek');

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
createRouter109Sensor();
