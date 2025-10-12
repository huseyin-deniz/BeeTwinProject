const bcrypt = require('bcryptjs');
const { MongoClient } = require('mongodb');

async function updateUserPassword() {
    const client = new MongoClient('mongodb://localhost:27017');

    try {
        await client.connect();
        console.log('✅ MongoDB bağlantısı başarılı!');

        const db = client.db('beetwin');

        // Hash new password
        const newPassword = 'Hsyndeniz1234567';
        const hashedPassword = await bcrypt.hash(newPassword, 12);

        // Update user password
        const result = await db.collection('users').updateOne(
            { email: 'dnzhsyn@gmail.com' },
            {
                $set: {
                    password: hashedPassword,
                    updatedAt: new Date()
                }
            }
        );

        if (result.matchedCount > 0) {
            console.log('✅ Password güncellendi!');
            console.log(`📧 Email: dnzhsyn@gmail.com`);
            console.log(`🔑 Password: ${newPassword}`);
            console.log(`🔐 Hash: ${hashedPassword}`);
        } else {
            console.log('❌ User bulunamadı!');
        }

    } catch (error) {
        console.error('❌ Hata:', error.message);
    } finally {
        await client.close();
    }
}

updateUserPassword();