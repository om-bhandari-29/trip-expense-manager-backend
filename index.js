const express = require('express');
const { testConnection } = require('./src/config/database');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

async function start() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error('Startup failed:', error.message);
  process.exit(1);
});
