const mongoose = require('mongoose');
require('dotenv').config();

// MongoDB'ye bağlan
async function connectMongo() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB bağlantısı başarılı!');
        console.log('📊 Database:', process.env.MONGODB_URI);
        return true;
    } catch (error) {
        console.error('❌ MongoDB bağlantı hatası:', error.message);
        return false;
    }
}

// Ana fonksiyon - Burada sorgularını yaz
async function main() {
    const connected = await connectMongo();
    if (!connected) return;

    try {
        // Burada istediğin sorguları yazabilirsin
        const SensorReading = require('./models/SensorReading');

        console.log('\n🔍 1. Toplam kayıt sayısını kontrol ediliyor...');
        const totalCount = await SensorReading.countDocuments();
        console.log('📊 Toplam SensorReading kayıtları:', totalCount);

        if (totalCount > 0) {
            console.log('\n🔍 2. En son kaydı getiriliyor...');
            const latestReading = await SensorReading.findOne().sort({ timestamp: -1 });
            console.log('⏰ En son kayıt tarihi:', latestReading.timestamp);
            console.log('🤖 En son kayıt router ID:', latestReading.routerId);
            console.log('📊 En son kayıt verisi:', JSON.stringify(latestReading.data, null, 2));

            console.log('\n🔍 3. Farklı router ID\'leri getiriliyor...');
            const routerIds = await SensorReading.distinct('routerId');
            console.log('🔢 Farklı router ID\'leri:', routerIds);

            console.log('\n🔍 4. Router 107 kayıtlarını kontrol ediliyor...');
            const router107Count = await SensorReading.countDocuments({ routerId: '107' });
            console.log('🎯 Router 107 toplam kayıt:', router107Count);

            if (router107Count > 0) {
                const router107Latest = await SensorReading.find({ routerId: '107' })
                    .sort({ timestamp: -1 })
                    .limit(5);
                console.log('📊 Router 107 son 5 kayıt:');
                router107Latest.forEach((record, i) => {
                    console.log(`   ${i + 1}. ${record.timestamp} - Temp: ${record.data?.temperature || record.data?.WT || 'N/A'}, Press: ${record.data?.pressure || record.data?.PR || 'N/A'}`);
                });
            }
        } else {
            console.log('⚠️ Hiç SensorReading kaydı bulunamadı!');
        }

        console.log('\n✅ Tüm kontroller tamamlandı!');

    } catch (error) {
        console.error('❌ Sorgu hatası:', error.message);
    } finally {
        await mongoose.connection.close();
        console.log('👋 MongoDB bağlantısı kapatıldı.');
    }
}

// Script'i çalıştır
main();
