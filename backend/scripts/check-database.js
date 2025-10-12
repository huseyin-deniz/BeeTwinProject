const { MongoClient } = require('mongodb');

async function checkDatabase() {
    const client = new MongoClient('mongodb://localhost:27017');

    try {
        await client.connect();
        console.log('✅ MongoDB bağlantısı başarılı!');

        const db = client.db('beetwin');
        const collections = await db.listCollections().toArray();

        console.log('\n📂 Collections:');
        for (let col of collections) {
            const count = await db.collection(col.name).countDocuments();
            console.log(`  ${col.name}: ${count} documents`);
        }

        // Sample data check
        if (collections.length > 0) {
            console.log('\n📋 Sample data from first collection:');
            const firstCol = collections[0].name;
            const sampleDoc = await db.collection(firstCol).findOne();
            console.log(JSON.stringify(sampleDoc, null, 2));
        }

    } catch (error) {
        console.error('❌ Hata:', error.message);
    } finally {
        await client.close();
    }
}

checkDatabase();