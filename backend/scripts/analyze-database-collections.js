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

async function analyzeCollections() {
    const client = new MongoClient(DB_URL);

    try {
        console.log(colors.blue('\n🔍 DATABASE COLLECTIONS ANALYSIS'));
        console.log(colors.blue('=====================================\n'));

        await client.connect();
        const db = client.db(DB_NAME);

        // Tüm collection'ları listele
        const collections = await db.listCollections().toArray();
        console.log(colors.green(`📊 Toplam Collection Sayısı: ${collections.length}\n`));

        for (const collection of collections) {
            const collectionName = collection.name;
            const coll = db.collection(collectionName);

            // Collection istatistikleri
            const count = await coll.countDocuments();
            const firstDocument = await coll.findOne();

            console.log(colors.cyan(`📁 Collection: ${collectionName}`));
            console.log(`   📈 Kayıt Sayısı: ${count}`);

            if (firstDocument) {
                console.log(`   🔑 Örnek Keys: ${Object.keys(firstDocument).join(', ')}`);

                // ID referansları kontrol et
                const idFields = Object.keys(firstDocument).filter(key =>
                    key.includes('Id') || key.includes('_id') || key === 'apiary' || key === 'ownerId'
                );
                if (idFields.length > 0) {
                    console.log(`   🔗 ID Referansları: ${idFields.join(', ')}`);
                }
            }

            console.log(''); // Boş satır
        }

        // Koleksiyonlar arası ilişkileri analiz et
        console.log(colors.yellow('\n🔗 COLLECTION İLİŞKİLERİ'));
        console.log(colors.yellow('=======================\n'));

        // Users collection analizi
        const users = db.collection('users');
        const userCount = await users.countDocuments();
        const sampleUser = await users.findOne();

        console.log(colors.green('👤 USERS Collection:'));
        console.log(`   📊 Kullanıcı Sayısı: ${userCount}`);
        if (sampleUser) {
            console.log(`   📋 User Types: ${sampleUser.userType || 'N/A'}`);
            console.log(`   🏠 Apiary References: ${sampleUser.apiaries?.length || 0}`);
        }

        // Apiaries collection analizi
        const apiaries = db.collection('apiaries');
        const apiaryCount = await apiaries.countDocuments();
        const sampleApiary = await apiaries.findOne();

        console.log(colors.green('\n🏠 APIARIES Collection:'));
        console.log(`   📊 Arılık Sayısı: ${apiaryCount}`);
        if (sampleApiary) {
            console.log(`   👤 Owner ID: ${sampleApiary.ownerId || 'N/A'}`);
            console.log(`   🐝 Kovan Sayısı: ${sampleApiary.hiveCount || 0}`);
        }

        // Hives collection analizi
        const hives = db.collection('hives');
        const hiveCount = await hives.countDocuments();
        const sampleHive = await hives.findOne();

        console.log(colors.green('\n🐝 HIVES Collection:'));
        console.log(`   📊 Kovan Sayısı: ${hiveCount}`);
        if (sampleHive) {
            console.log(`   🏠 Apiary Reference: ${sampleHive.apiary || 'N/A'}`);
            console.log(`   📡 Router ID: ${sampleHive.sensor?.routerId || sampleHive.routerId || 'N/A'}`);
            console.log(`   🔧 Sensor ID: ${sampleHive.sensor?.sensorId || sampleHive.sensorId || 'N/A'}`);
        }

        // Sensor Readings collection analizi
        const sensorReadings = db.collection('sensorreadings');
        const readingCount = await sensorReadings.countDocuments();
        const latestReading = await sensorReadings.findOne({}, { sort: { timestamp: -1 } });

        console.log(colors.green('\n📊 SENSOR READINGS Collection:'));
        console.log(`   📈 Ölçüm Sayısı: ${readingCount}`);
        if (latestReading) {
            console.log(`   📡 Son Router ID: ${latestReading.routerId || 'N/A'}`);
            console.log(`   🔧 Son Sensor ID: ${latestReading.sensorId || 'N/A'}`);
            console.log(`   ⏰ Son Ölçüm: ${latestReading.timestamp || 'N/A'}`);
            console.log(`   📋 Veri Types: ${Object.keys(latestReading.data || {}).join(', ')}`);
        }

        // Sensors collection analizi (eğer varsa)
        const sensors = db.collection('sensors');
        const sensorCount = await sensors.countDocuments();

        console.log(colors.green('\n🔧 SENSORS Collection:'));
        console.log(`   📊 Sensör Sayısı: ${sensorCount}`);

        if (sensorCount > 0) {
            const sampleSensor = await sensors.findOne();
            if (sampleSensor) {
                console.log(`   📡 Router ID: ${sampleSensor.routerId || 'N/A'}`);
                console.log(`   🔧 Sensor ID: ${sampleSensor.sensorId || 'N/A'}`);
                console.log(`   🏠 Hive Reference: ${sampleSensor.hive || 'N/A'}`);
            }
        }

        console.log(colors.blue('\n✅ Analysis completed successfully!'));

    } catch (error) {
        console.error(colors.red('❌ Analiz hatası:'), error);
    } finally {
        await client.close();
    }
}

// Script'i çalıştır
if (require.main === module) {
    analyzeCollections();
}

module.exports = { analyzeCollections };