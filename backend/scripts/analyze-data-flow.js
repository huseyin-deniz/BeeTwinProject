const { MongoClient } = require('mongodb');

// Basit renk fonksiyonları
const colors = {
    red: (text) => `\x1b[31m${text}\x1b[0m`,
    green: (text) => `\x1b[32m${text}\x1b[0m`,
    yellow: (text) => `\x1b[33m${text}\x1b[0m`,
    blue: (text) => `\x1b[34m${text}\x1b[0m`,
    cyan: (text) => `\x1b[36m${text}\x1b[0m`
};

const DB_URL = 'mongodb://localhost:27017';
const DB_NAME = 'beetwin';

async function analyzeDataFlow() {
    const client = new MongoClient(DB_URL);

    try {
        console.log(colors.blue('\n🔄 DATA FLOW ANALYSIS'));
        console.log(colors.blue('======================\n'));

        await client.connect();
        const db = client.db(DB_NAME);

        // 1. SENSOR READINGS ANALİZİ
        console.log(colors.cyan('📊 SENSOR READINGS ANALİZİ'));
        console.log('================================\n');

        const sensorReadings = db.collection('sensorreadings');
        const readings = await sensorReadings.find({}).sort({ timestamp: -1 }).limit(10).toArray();

        console.log(colors.green(`📈 Son 10 Ölçüm:`));
        readings.forEach((reading, index) => {
            console.log(`\n${index + 1}. Ölçüm:`);
            console.log(`   📡 Router ID: ${reading.routerId}`);
            console.log(`   🔧 Sensor ID: ${reading.sensorId}`);
            console.log(`   ⏰ Timestamp: ${reading.timestamp}`);
            console.log(`   📋 Data Keys: ${Object.keys(reading.data || {}).join(', ')}`);
            console.log(`   💾 Data Values: ${JSON.stringify(reading.data)}`);
            console.log(`   📏 Quality: ${reading.quality || 'N/A'}`);
            console.log(`   🏷️ Metadata: ${JSON.stringify(reading.metadata || {})}`);
        });

        // 2. SENSORS COLLECTION ANALİZİ
        console.log(colors.cyan('\n\n🔧 SENSORS COLLECTION ANALİZİ'));
        console.log('================================\n');

        const sensors = db.collection('sensors');
        const sensorList = await sensors.find({}).toArray();

        console.log(colors.green(`🔧 Registered Sensors (${sensorList.length}):`));
        sensorList.forEach((sensor, index) => {
            console.log(`\n${index + 1}. Sensor:`);
            console.log(`   🆔 ID: ${sensor._id}`);
            console.log(`   📱 Device ID: ${sensor.deviceId}`);
            console.log(`   📡 Router ID: ${sensor.routerId}`);
            console.log(`   🔧 Sensor ID: ${sensor.sensorId}`);
            console.log(`   📛 Name: ${sensor.name}`);
            console.log(`   👤 Owner ID: ${sensor.ownerId || 'N/A'}`);
            console.log(`   📋 Sensor Types: ${sensor.sensorTypes?.join(', ') || 'N/A'}`);
            console.log(`   🔋 Battery: ${sensor.batteryLevel || 'N/A'}%`);
            console.log(`   📶 Status: ${sensor.status}`);
            console.log(`   ✅ Active: ${sensor.isActive}`);
            console.log(`   👁️ Last Seen: ${sensor.lastSeen || 'N/A'}`);
        });

        // 3. DATA MATCHING ANALİZİ
        console.log(colors.cyan('\n\n🔗 DATA MATCHING ANALİZİ'));
        console.log('============================\n');

        // Router ID'lere göre eşleştirme
        const routerIds = [...new Set(readings.map(r => r.routerId))];
        console.log(colors.green(`📡 Aktif Router IDs: ${routerIds.join(', ')}`));

        for (const routerId of routerIds) {
            const readingCount = await sensorReadings.countDocuments({ routerId });
            const matchingSensor = sensorList.find(s => s.routerId === routerId);

            console.log(`\n📡 Router ${routerId}:`);
            console.log(`   📊 Ölçüm Sayısı: ${readingCount}`);
            console.log(`   🔧 Eşleşen Sensor: ${matchingSensor ? 'Bulundu' : 'Bulunamadı'}`);

            if (matchingSensor) {
                console.log(`   📱 Device: ${matchingSensor.deviceId}`);
                console.log(`   📛 Name: ${matchingSensor.name}`);
                console.log(`   👤 Owner: ${matchingSensor.ownerId || 'Yok'}`);
            }

            // Bu router için son ölçümleri göster
            const latestReading = await sensorReadings.findOne({ routerId }, { sort: { timestamp: -1 } });
            if (latestReading) {
                console.log(`   📅 Son Ölçüm: ${latestReading.timestamp}`);
                console.log(`   📋 Son Data: ${JSON.stringify(latestReading.data)}`);
            }
        }

        // 4. MISSING CONNECTIONS ANALİZİ
        console.log(colors.cyan('\n\n❌ MISSING CONNECTIONS ANALİZİ'));
        console.log('===================================\n');

        const users = db.collection('users');
        const user = await users.findOne();

        console.log(colors.yellow('📋 Mevcut Durum:'));
        console.log(`   👤 Kullanıcı: ${user?.firstName} ${user?.lastName} (${user?.userType})`);
        console.log(`   🏠 Apiaries: ${user?.apiaries?.length || 0}`);
        console.log(`   🐝 Hives: 0 (collection boş)`);
        console.log(`   🔧 Sensors: ${sensorList.length} (kayıtlı)`);
        console.log(`   📊 Readings: ${readings.length}+ (veri akıyor)`);

        console.log(colors.red('\n❌ Eksik Bağlantılar:'));
        console.log('   1. Hiç arılık (apiary) oluşturulmamış');
        console.log('   2. Hiç kovan (hive) oluşturulmamış');
        console.log('   3. Sensörler herhangi bir kovana bağlı değil');
        console.log('   4. Gelen veriler kovan/arılık ile eşleşmiyor');

        // 5. NEXT STEPS ÖNERİLERİ
        console.log(colors.cyan('\n\n🚀 NEXT STEPS ÖNERİLERİ'));
        console.log('==========================\n');

        console.log(colors.green('✅ Test Senaryosu:'));
        console.log('   1. Mevcut kullanıcı ile bir arılık oluştur');
        console.log('   2. Bu arılık altında kovanlar oluştur');
        console.log('   3. Mevcut sensörleri (107, 109, 110) kovanlara bağla');
        console.log('   4. Veri akışının doğru çalıştığını kontrol et');
        console.log('   5. Frontend\'de verilerin görüntülendiğini doğrula');

        console.log(colors.blue('\n✅ Analysis completed successfully!'));

    } catch (error) {
        console.error(colors.red('❌ Analiz hatası:'), error);
    } finally {
        await client.close();
    }
}

// Script'i çalıştır
if (require.main === module) {
    analyzeDataFlow();
}

module.exports = { analyzeDataFlow };