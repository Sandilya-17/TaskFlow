const mongoose = require('mongoose');

test('MongoDB connection', async () => {
    try {
        await mongoose.connect(
            'mongodb://127.0.0.1:27017/taskflow_test_debug',
            { serverSelectionTimeoutMS: 5000 }
        );
        expect(mongoose.connection.readyState).toBe(1);
    } finally {
        await mongoose.disconnect();
    }
}, 15000);
