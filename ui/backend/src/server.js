const dotenv = require('dotenv');
const express = require('express');
const cors = require('cors');
const routes = require('./routes');

require('dotenv').config();

dotenv.config();

const app = express();
const BACKEND_PORT = process.env.BACKEND_PORT || 9002;

// Set up middleware and routes
app.use(cors());
app.use(express.json());
app.use('/api', routes);
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Start the server
app.listen(BACKEND_PORT, () => {
  console.log(`Server is running on port ${BACKEND_PORT}`);
});

module.exports = app;