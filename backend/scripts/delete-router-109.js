const { MongoClient } = require('mongodb');

const MONGO_URI = 'mongodb://localhost:27017/beeTwin';

async function deleteRouter109() {
  let client;

  try {
    console.log('🗑️ Router 109 siliniyor...');

    client = new MongoClient(MONGO_URI);
    await client.connect();
    console.log('✅ MongoDB bağlantısı kuruldu');

    const db = client.db();
    
    // Router 109'u sil
    const routerResult = await db.collection('routers').deleteMany({ 
      routerId: "109" 
    });
    console.log(`🗑️ Silinen router: ${routerResult.deletedCount}`);

    // Router 109'un sensörlerini sil
    const sensorResult = await db.collection('sensors').deleteMany({ 
      routerId: "109" 
    });
    console.log(`🗑️ Silinen sensor: ${sensorResult.deletedCount}`);

    // Router 109'un verilerini sil (opsiyonel)
    const readingResult = await db.collection('sensorreadings').deleteMany({ 
      routerId: 109 
    });
    console.log(`🗑️ Silinen veri: ${readingResult.deletedCount}`);

    console.log('\n✅ Router 109 tamamen temizlendi!');
    console.log('🔄 Şimdi frontend\'den tekrar ekleyebilirsiniz');
    
  } catch (error) {
    console.error('❌ Silme hatası:', error);
  } finally {
    if (client) {
      await client.close();
      console.log('🔒 MongoDB bağlantısı kapatıldı');
    }
  }
}

deleteRouter109();
