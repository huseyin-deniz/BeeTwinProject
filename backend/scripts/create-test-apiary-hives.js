const mongoose = require('mongoose');
require('../models/User');
require('../models/Apiary');
require('../models/Hive');

const User = mongoose.model('User');
const Apiary = mongoose.model('Apiary');
const Hive = mongoose.model('Hive');

// Basit renk fonksiyonları
const colors = {
    red: (text) => `\x1b[31m${text}\x1b[0m`,
    green: (text) => `\x1b[32m${text}\x1b[0m`,
    yellow: (text) => `\x1b[33m${text}\x1b[0m`,
    blue: (text) => `\x1b[34m${text}\x1b[0m`,
    cyan: (text) => `\x1b[36m${text}\x1b[0m`
};

async function createTestApiaryAndHives() {
    try {
        console.log(colors.blue('\n🏗️ TEST APIARY VE HIVES OLUŞTURMA'));
        console.log(colors.blue('=====================================\n'));

        // MongoDB bağlantısı
        await mongoose.connect('mongodb://localhost:27017/beetwin');
        console.log(colors.green('✅ MongoDB bağlantısı başarılı'));

        // Mevcut kullanıcıyı bul
        const user = await User.findOne({ userType: 'beekeeper' });
        if (!user) {
            console.log(colors.red('❌ Beekeeper kullanıcı bulunamadı'));
            return;
        }

        console.log(colors.cyan(`👤 Kullanıcı: ${user.firstName} ${user.lastName} (${user.email})`));

        // Test arılığı oluştur
        console.log(colors.yellow('\n🏠 Test Arılığı Oluşturuluyor...'));

        const testApiary = await Apiary.create({
            name: 'Test Arılığı',
            location: {
                address: 'İstanbul, Türkiye',
                coordinates: {
                    latitude: 41.0082,
                    longitude: 28.9784
                },
                city: 'İstanbul',
                district: 'Beşiktaş'
            },
            ownerId: user._id,
            hiveCount: 3,
            type: 'modern',
            environment: {
                vegetation: ['urban', 'forest'],
                waterSource: 'artificial',
                climate: 'temperate'
            },
            notes: 'Test için oluşturulan arılık - Router 107, 109, 110 sensörleri ile'
        });

        console.log(colors.green(`✅ Arılık oluşturuldu: ${testApiary.name} (ID: ${testApiary._id})`));

        // Kullanıcıya arılık referansını ekle
        user.apiaries.push(testApiary._id);
        await user.save();
        console.log(colors.green('✅ Kullanıcıya arılık referansı eklendi'));

        // Test kovanları oluştur (sensör bağlantıları ile)
        console.log(colors.yellow('\n🐝 Test Kovanları Oluşturuluyor...'));

        // Kovan 1 - Router 107 (BME280 Environmental)
        const hive1 = await Hive.create({
            name: 'Kovan 1 - Environmental',
            number: 1,
            apiary: testApiary._id,
            type: 'langstroth',
            status: 'active',
            queen: {
                present: true,
                age: 12,
                marked: true,
                color: 'yellow',
                breed: 'anatolian',
                productivity: 'good'
            },
            population: {
                strength: 'strong',
                brood: 'good'
            },
            frames: {
                total: 10,
                brood: 6,
                honey: 3,
                empty: 1
            },
            sensor: {
                routerId: '107',
                sensorId: '1013',
                isConnected: true,
                connectionStatus: 'connected',
                lastDataReceived: new Date(),
                calibrationDate: new Date(),
                hardwareDetails: {
                    coordinatorAddress: '34',
                    channel: 23,
                    systemType: 'legacy',
                    routers: []
                }
            },
            notes: 'Router 107 - BME280 sensörü ile bağlı. Sıcaklık ve nem ölçümü yapıyor.'
        });

        // Kovan 2 - Router 109 (Load Cell Weight)
        const hive2 = await Hive.create({
            name: 'Kovan 2 - Weight Monitor',
            number: 2,
            apiary: testApiary._id,
            type: 'langstroth',
            status: 'active',
            queen: {
                present: true,
                age: 8,
                marked: false,
                breed: 'caucasian',
                productivity: 'excellent'
            },
            population: {
                strength: 'very-strong',
                brood: 'abundant'
            },
            frames: {
                total: 12,
                brood: 8,
                honey: 4,
                empty: 0
            },
            sensor: {
                routerId: '109',
                sensorId: '1010',
                isConnected: true,
                connectionStatus: 'connected',
                lastDataReceived: new Date(),
                calibrationDate: new Date(),
                hardwareDetails: {
                    coordinatorAddress: '34',
                    channel: 23,
                    systemType: 'legacy',
                    routers: []
                }
            },
            notes: 'Router 109 - HX711 Load Cell ile bağlı. Kovan ağırlığını ölçüyor.'
        });

        // Kovan 3 - Router 110 (MQ-2 Gas Sensor)
        const hive3 = await Hive.create({
            name: 'Kovan 3 - Gas Monitor',
            number: 3,
            apiary: testApiary._id,
            type: 'langstroth',
            status: 'active',
            queen: {
                present: true,
                age: 15,
                marked: true,
                color: 'blue',
                breed: 'italian',
                productivity: 'good'
            },
            population: {
                strength: 'medium',
                brood: 'good'
            },
            frames: {
                total: 10,
                brood: 5,
                honey: 4,
                empty: 1
            },
            sensor: {
                routerId: '110',
                sensorId: '1009',
                isConnected: true,
                connectionStatus: 'connected',
                lastDataReceived: new Date(),
                calibrationDate: new Date(),
                hardwareDetails: {
                    coordinatorAddress: '34',
                    channel: 23,
                    systemType: 'legacy',
                    routers: []
                }
            },
            notes: 'Router 110 - MQ-2 gaz sensörü ile bağlı. Hava kalitesi ölçümü yapıyor.'
        });

        console.log(colors.green(`✅ Kovan 1 oluşturuldu: ${hive1.name} (Router 107)`));
        console.log(colors.green(`✅ Kovan 2 oluşturuldu: ${hive2.name} (Router 109)`));
        console.log(colors.green(`✅ Kovan 3 oluşturuldu: ${hive3.name} (Router 110)`));

        // Arılık kovan sayısını güncelle
        testApiary.hiveCount = 3;
        await testApiary.save();

        // Sonuçları özetle
        console.log(colors.blue('\n📊 OLUŞTURULAN TEST VERİLERİ'));
        console.log(colors.blue('===============================\n'));

        console.log(colors.cyan('👤 Kullanıcı:'));
        console.log(`   📛 Ad: ${user.firstName} ${user.lastName}`);
        console.log(`   📧 Email: ${user.email}`);
        console.log(`   🏠 Arılık Sayısı: ${user.apiaries.length}`);

        console.log(colors.cyan('\n🏠 Arılık:'));
        console.log(`   📛 Ad: ${testApiary.name}`);
        console.log(`   📍 Konum: ${testApiary.location.address}`);
        console.log(`   🐝 Kovan Sayısı: ${testApiary.hiveCount}`);

        console.log(colors.cyan('\n🐝 Kovanlar:'));
        console.log(`   1. ${hive1.name} → Router ${hive1.sensor.routerId} (Sensor ${hive1.sensor.sensorId})`);
        console.log(`   2. ${hive2.name} → Router ${hive2.sensor.routerId} (Sensor ${hive2.sensor.sensorId})`);
        console.log(`   3. ${hive3.name} → Router ${hive3.sensor.routerId} (Sensor ${hive3.sensor.sensorId})`);

        console.log(colors.green('\n✅ Test veriler başarıyla oluşturuldu!'));
        console.log(colors.yellow('🔄 Artık sensor readings ile hive dataları eşleşebilir.'));

    } catch (error) {
        console.error(colors.red('❌ Hata:'), error);
    } finally {
        await mongoose.disconnect();
        console.log(colors.blue('\n🔌 MongoDB bağlantısı kapatıldı'));
    }
}

// Script'i çalıştır
if (require.main === module) {
    createTestApiaryAndHives();
}

module.exports = { createTestApiaryAndHives };