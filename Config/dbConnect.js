const { Sequelize, DataTypes } = require('sequelize');


const sequelize = new Sequelize('u965678723_flikp', 'u965678723_flikp', 'Shyam@#$123', {
  host: 'auth-db677.hstgr.io',
  dialect: 'mysql',
  port: 3306, // default MySQL port
  logging: false, // optional
});

async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }
}

testConnection();


module.exports = sequelize