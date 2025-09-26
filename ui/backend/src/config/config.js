require('dotenv').config();

const config = {
    solis: {  // Federation layer
      apiUrl: process.env.REACT_APP_STEPZEN_ENDPOINT || 'http://127.0.0.1:9002/api/zenctl/__graphql',
      apiToken: process.env.REACT_APP_STEPZEN_API_KEY || process.env.REACT_APP_STEPZEN_LOCAL_API_KEY
    },
    instana: {
      apiUrl: process.env.REACT_APP_STEPZEN_ENDPOINT || 'http://127.0.0.1:9002/api/zenctl/__graphql',
      apiToken: process.env.REACT_APP_STEPZEN_API_KEY || process.env.REACT_APP_STEPZEN_LOCAL_API_KEY
    },
    concert: {
        apiUrl: process.env.REACT_APP_STEPZEN_ENDPOINT || 'http://127.0.0.1:9002/api/zenctl/__graphql',
        apiToken: process.env.REACT_APP_STEPZEN_API_KEY || process.env.REACT_APP_STEPZEN_LOCAL_API_KEY
    },
    turbo: {
      apiUrl: process.env.REACT_APP_STEPZEN_ENDPOINT || 'http://127.0.0.1:9002/api/zenctl/__graphql',
      apiToken: process.env.REACT_APP_STEPZEN_API_KEY || process.env.REACT_APP_STEPZEN_LOCAL_API_KEY
    }
  };
  
  module.exports = config;