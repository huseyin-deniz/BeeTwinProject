const mongoose = require('mongoose');
const Apiary = require('./models/Apiary');

// Database connection
mongoose.connect('mongodb://localhost:27017/beetwin', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

async function debugApiaries() {
    try {
        console.log('🔍 Connecting to database...');

        const targetApiaryId = '6894a9114298d7091467f037';
        const targetUserId = '6894a9114298d7091467f035';

        console.log(`🔍 Looking for apiary: ${targetApiaryId}`);
        console.log(`🔍 Looking for user: ${targetUserId}`);

        // Get all apiaries
        const allApiaries = await Apiary.find({});
        console.log(`\n📊 Total apiaries in database: ${allApiaries.length}`);

        allApiaries.forEach((apiary, index) => {
            console.log(`\n🏡 Apiary ${index + 1}:`);
            console.log(`   ID: ${apiary._id}`);
            console.log(`   Name: ${apiary.name}`);
            console.log(`   Owner ID: ${apiary.ownerId}`);
            console.log(`   Has coordinates: ${apiary.location?.coordinates?.latitude ? 'Yes' : 'No'}`);

            if (apiary._id.toString() === targetApiaryId) {
                console.log(`   ✅ THIS IS THE TARGET APIARY!`);
                console.log(`   🔍 Owner ID matches target user: ${apiary.ownerId.toString() === targetUserId ? 'YES' : 'NO'}`);
            }
        });

        // Try exact match query
        console.log(`\n🔍 Testing exact ObjectId query...`);
        const apiaryObjectId = new mongoose.Types.ObjectId(targetApiaryId);
        const userObjectId = new mongoose.Types.ObjectId(targetUserId);

        const foundApiary = await Apiary.findOne({
            _id: apiaryObjectId,
            ownerId: userObjectId
        });

        console.log(`🔍 Query result: ${foundApiary ? 'FOUND' : 'NOT FOUND'}`);

        if (foundApiary) {
            console.log(`✅ Apiary found: ${foundApiary.name}`);
        } else {
            // Try finding just by ID
            const apiaryById = await Apiary.findById(apiaryObjectId);
            if (apiaryById) {
                console.log(`⚠️ Apiary exists but owner mismatch:`);
                console.log(`   Expected owner: ${userObjectId}`);
                console.log(`   Actual owner: ${apiaryById.ownerId}`);
            } else {
                console.log(`❌ Apiary with ID ${targetApiaryId} doesn't exist`);
            }
        }

    } catch (error) {
        console.error('❌ Debug error:', error);
    } finally {
        mongoose.connection.close();
    }
}

debugApiaries();
