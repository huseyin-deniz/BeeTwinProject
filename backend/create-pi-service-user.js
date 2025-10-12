const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

async function createPiServiceUser() {
    try {
        // MongoDB bağlantısı
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/beetwin');
        console.log('🔗 MongoDB connected');

        // Pi Service user var mı kontrol et
        const existingUser = await User.findOne({ email: 'pi-service@beetwin.com' });

        if (existingUser) {
            console.log('🍓 Pi Service user already exists');
            console.log('   Email:', existingUser.email);
            console.log('   ID:', existingUser._id);
            return;
        }

        // Pi Service user oluştur
        const hashedPassword = await bcrypt.hash('pi_service_2024', 12);

        const piServiceUser = new User({
            firstName: 'Pi',
            lastName: 'Service',
            email: 'pi-service@beetwin.com',
            password: hashedPassword,
            location: 'Raspberry Pi Bridge',
            userType: 'admin',
            isActive: true,
            apiaries: []
        });

        await piServiceUser.save();

        console.log('✅ Pi Service user created successfully!');
        console.log('   Email: pi-service@beetwin.com');
        console.log('   Password: pi_service_2024');
        console.log('   User ID:', piServiceUser._id);
        console.log('   User Type: admin');

    } catch (error) {
        console.error('❌ Error creating Pi Service user:', error);
    } finally {
        await mongoose.disconnect();
        console.log('🔚 MongoDB disconnected');
    }
}

// Çalıştır
createPiServiceUser();