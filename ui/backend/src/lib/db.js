const mongoose = require('mongoose');

let connection = null;

const connect = async () => {
  if (connection) return connection;

  const mongoUsername = process.env.MONGO_USERNAME;
  const mongoPassword = process.env.MONGO_PWD;
  const mongodbHostname = process.env.MONGO_DB_HOSTNAME || 'mongodb.mongodb.svc.cluster.local';
  const mongodbPort = process.env.MONGO_DB_PORT || '27017';
  const dbName = process.env.MONGO_DB_NAME || 'quikboard';

  const mongodbUrl = `mongodb://${mongoUsername}:${mongoPassword}@${mongodbHostname}:${mongodbPort}/${dbName}?authSource=admin&directConnection=true`;

  try {
    connection = await mongoose.connect(mongodbUrl);
    console.log('Successfully connected to database.');
    return connection;
  } catch (error) {
    console.error('Error connecting to database:', error);
    throw error;
  }
};

const getConnection = () => {
  if (!connection) {
    throw new Error('Call connect() before using the database.');
  }
  return connection;
};

module.exports = { connect, getConnection };