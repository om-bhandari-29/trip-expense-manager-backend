const express = require('express');
const { testConnection } = require('./src/config/database');
const { initializeSchema } = require('./src/config/schema');
const healthRoutes = require('./src/routes/health');
const tripRoutes = require('./src/routes/trips');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use('/health', healthRoutes);
app.use('/trips', tripRoutes);

async function start() {
  await testConnection();
  await initializeSchema();
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error('Startup failed:', error.message);
  process.exit(1);
});
