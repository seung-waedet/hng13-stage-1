
const swaggerJSDoc = require('swagger-jsdoc');

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'String Analyzer API',
    version: '1.0.0',
    description: 'A RESTful API to analyze strings.',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server',
    },
  ],
};

const options = {
  swaggerDefinition,
  apis: ['./routes/*.js'], // Path to the API routes in your project
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
