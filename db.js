const { Pool } = require('pg');
require('dotenv').config();

// Base configuration shared by both databases
const baseConfig = {
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
};

// Create a pool specifically for the members database
const membersPool = new Pool({
  ...baseConfig,
  database: process.env.DB_MEMBERS_NAME,
});

// Create a pool specifically for the messages database
const messagesPool = new Pool({
  ...baseConfig,
  database: process.env.DB_MESSAGES_NAME,
});

module.exports = {
  membersPool,
  messagesPool
};
