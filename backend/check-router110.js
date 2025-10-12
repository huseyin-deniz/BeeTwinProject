const { MongoClient } = require('mongodb');

(async () => {
    try {
        const client = new MongoClient('mongodb://localhost:27017');
        await client.connect();
        console.log('✅ MongoDB bağlantısı başarılı');

        const db = client.db('beeTwin');
        const readings = db.collection('sensorreadings');

        console.log('\n🔍 Router 110 son 10 kayıt:');
        const router110Data = await readings.find({ routerId: '110' })
            .sort({ timestamp: -1 })
            .limit(10)
            .toArray();

        if (router110Data.length === 0) {
            console.log('❌ Router 110 için hiç kayıt bulunamadı!');
        } else {
            router110Data.forEach((r, i) => {
                const date = new Date(r.timestamp).toLocaleString('tr-TR');
                const data = JSON.stringify(r.sensorData);
                console.log(`${i + 1}. ${date} - ${data}`);
            });
        }

        console.log('\n📊 Router 110 istatistikleri:');
        const count = await readings.countDocuments({ routerId: '110' });
        console.log(`Toplam kayıt: ${count}`);

        // Son 24 saat içindeki kayıtları kontrol et
        const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const recent = await readings.countDocuments({
            routerId: '110',
            timestamp: { $gte: last24Hours }
        });
        console.log(`Son 24 saat: ${recent} kayıt`);

        // En son kayıt tarihi
        if (router110Data.length > 0) {
            const lastUpdate = new Date(router110Data[0].timestamp);
            const hoursSince = Math.floor((Date.now() - lastUpdate.getTime()) / (1000 * 60 * 60));
            console.log(`Son güncelleme: ${hoursSince} saat önce`);
        }

        await client.close();

    } catch (error) {
        console.error('❌ Hata:', error.message);
    }
})();
