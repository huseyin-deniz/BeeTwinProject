const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function createAdmin() {
    try {
        // MongoDB bağlantısı
        await mongoose.connect('mongodb://localhost:27017/beetwin');
        console.log('🔗 MongoDB bağlandı');

        // Admin user kontrolü
        const existingAdmin = await User.findOne({ email: 'dnzhsyn@gmail.com' });
        if (existingAdmin) {
            console.log('✅ Admin kullanıcı zaten mevcut:', existingAdmin.email);
            process.exit(0);
        }

        // Şifreyi hash'le
        const hashedPassword = await bcrypt.hash('Hsyndeniz1234567', 10);

        // Admin kullanıcı oluştur
        const adminUser = new User({
            username: 'admin',
            email: 'dnzhsyn@gmail.com',
            password: hashedPassword,
            role: 'admin',
            firstName: 'Hüseyin',
            lastName: 'Deniz',
            location: 'Ankara, Turkey',
            isActive: true
        });

        await adminUser.save();
        console.log('🎉 Admin kullanıcı başarıyla oluşturuldu!');
        console.log('📧 Email:', adminUser.email);
        console.log('🔑 Password: Hsyndeniz1234567');
        console.log('👤 Role:', adminUser.role);

    } catch (error) {
        console.error('❌ Admin oluşturma hatası:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 MongoDB bağlantısı kapatıldı');
        process.exit(0);
    }
}

createAdmin();
