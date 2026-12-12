process.env.NODE_ENV = 'test';
process.env.MONGO_URI_TEST = 'mongodb://127.0.0.1:27017/taskflow_test_debug';
process.env.MONGO_URI = process.env.MONGO_URI_TEST;
process.env.JWT_SECRET = 'taskflow-test-only-secret-not-for-production';
process.env.PORT = '3000';
