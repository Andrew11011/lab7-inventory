require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const { Command } = require('commander');
const db = require('./db');
const createItemsRouter = require('./routes/items');
const searchRouter = require('./routes/search');

const { methodNotAllowed } = require('./helpers');

const program = new Command();

program
  .helpOption('--help', 'Display help for command')
  .requiredOption('--host <host>', 'Server host address')
  .requiredOption('--port <port>', 'Server port')
  .requiredOption('--cache <path>', 'Directory for storing photos');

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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const publicDir = path.join(__dirname, '..', 'public');

app.route('/RegisterForm.html')
  .get((req, res) => res.sendFile(path.join(publicDir, 'RegisterForm.html')))
  .all(methodNotAllowed(['GET']));

app.route('/SearchForm.html')
  .get((req, res) => res.sendFile(path.join(publicDir, 'SearchForm.html')))
  .all(methodNotAllowed(['GET']));

app.use('/items', createItemsRouter(photoDir));
app.use('/search', searchRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Photo file size exceeds 5 MB limit'
        : err.message;
    return res.status(400).json({ error: message });
  }
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
});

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