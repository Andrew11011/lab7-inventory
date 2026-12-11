require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const { Command } = require('commander');
const db = require('./db');

const program = new Command();

program
  .helpOption('--help', 'Display help for command')
  .requiredOption('-h, --host <host>', 'Server host address')
  .requiredOption('-p, --port <port>', 'Server port')
  .requiredOption('-c, --cache <path>', 'Directory for storing photos');

program.parse(process.argv);

const options = program.opts();
const host = options.host;
const port = Number(options.port);
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Error: invalid port "${options.port}". Port must be an integer between 1 and 65535.`);
  process.exit(1);
}

const photoDir = path.resolve(options.cache);
fs.mkdirSync(photoDir, { recursive: true });

const app = express();
const openapiPath = path.join(__dirname, '..', 'openapi.yaml');
const swaggerSpec = YAML.parse(fs.readFileSync(openapiPath, 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

async function start() {
  try {
    const result = await db.one('SELECT NOW() AS now');
    console.log(`Connected to PostgreSQL (server time: ${result.now})`);
  } catch (err) {
    console.error('Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }

  app.listen(port, host, () => {
    console.log(`Server running at http://${host}:${port}`);
    console.log(`Photo storage directory: ${photoDir}`);
  });
}

start();