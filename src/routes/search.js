const express = require('express');
const db = require('../db');
const { formatItem, methodNotAllowed, parsePositiveInt } = require('../helpers');

const router = express.Router();

router
  .route('/')
  .post(async (req, res) => {
    const id = parsePositiveInt(req.body?.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid item id' });
    }

    const includePhoto =
      req.body?.includePhoto === 'on' ||
      req.body?.includePhoto === 'true' ||
      req.body?.includePhoto === true;

    const row = await db.oneOrNone('SELECT * FROM items WHERE id = $1', [id]);
    if (!row) {
      return res.status(404).json({ error: 'Item not found' });
    }

    return res.json(formatItem(row, { includePhoto }));
  })
  .all(methodNotAllowed(['POST']));

module.exports = router;
