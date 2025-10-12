const mongoose = require('mongoose');
const Router = require('../models/Router');
const Sensor = require('../models/Sensor');

async function createRouters() {
    try {
        // MongoDB bağlantısı
        await mongoose.connect('mongodb://localhost:27017/beetwin');
        console.log('🔗 MongoDB bağlandı');

        // Router'ları temizle
        await Router.deleteMany({});
        await Sensor.deleteMany({});
        console.log('🗑️ Eski router'lar ve sensor'lar temizlendi');

        // Router 107 - BME280
        const router107 = new Router({
            routerId: '107',
            name: 'BME280 Weather Station',
            location: 'Apiary 1',
            isActive: true,
            lastSeen: new Date(),
            batteryLevel: 85
        });
        await router107.save();

        const sensor107_temp = new Sensor({
            sensorId: '1007',
            routerId: '107',
            name: 'Temperature Sensor',
            type: 'temperature',
            unit: '°C',
            isActive: true
        });
        await sensor107_temp.save();

        const sensor107_hum = new Sensor({
            sensorId: '1008',
            routerId: '107',
            name: 'Humidity Sensor',
            type: 'humidity',
            unit: '%',
            isActive: true
        });
        await sensor107_hum.save();

        // Router 108 - MICS4514
        const router108 = new Router({
            routerId: '108',
            name: 'MICS4514 Gas Sensor',
            location: 'Apiary 1',
            isActive: true,
            lastSeen: new Date(),
            batteryLevel: 92
        });
        await router108.save();

        const sensor108 = new Sensor({
            sensorId: '1008',
            routerId: '108',
            name: 'Gas Sensor MICS4514',
            type: 'gas',
            unit: 'ppm',
            isActive: true
        });
        await sensor108.save();

        // Router 109 - Load Cell
        const router109 = new Router({
            routerId: '109',
            name: 'HX711 Load Cell',
            location: 'Apiary 1',
            isActive: true,
            lastSeen: new Date(),
            batteryLevel: 78
        });
        await router109.save();

        const sensor109 = new Sensor({
            sensorId: '1009',
            routerId: '109',
            name: 'Weight Sensor HX711',
            type: 'weight',
            unit: 'kg',
            isActive: true
        });
        await sensor109.save();

        // Router 110 - MQ2 Multi-gas
        const router110 = new Router({
            routerId: '110',
            name: 'MQ2 Multi-gas Sensor',
            location: 'Apiary 1',
            isActive: true,
            lastSeen: new Date(),
            batteryLevel: 89
        });
        await router110.save();

        const sensor110 = new Sensor({
            sensorId: '1009',
            routerId: '110',
            name: 'MQ2 Multi-gas Sensor',
            type: 'gas',
            unit: 'ppm',
            isActive: true
        });
        await sensor110.save();

        console.log('🎉 Tüm router'lar ve sensor'lar başarıyla oluşturuldu!');
        console.log('📊 Router 107: BME280 (Temperature, Humidity)');
        console.log('📊 Router 108: MICS4514 (Gas)');
        console.log('📊 Router 109: HX711 (Weight)');
        console.log('📊 Router 110: MQ2 (Multi-gas)');

    } catch (error) {
        console.error('❌ Router oluşturma hatası:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 MongoDB bağlantısı kapatıldı');
        process.exit(0);
    }
}

createRouters();