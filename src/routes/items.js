const fs = require('fs');
const path = require('path');
const express = require('express');
const db = require('../db');
const { formatItem, methodNotAllowed, parsePositiveInt } = require('../helpers');
const { createUpload, removeFileSafe } = require('../upload');

function createItemsRouter(photoDir) {
  const router = express.Router();
  const upload = createUpload(photoDir);

  router
    .route('/')
    .get(async (req, res) => {
      const rows = await db.any('SELECT * FROM items ORDER BY id ASC');
      return res.json(rows.map((row) => formatItem(row)));
    })
    .post(upload.single('photo'), async (req, res, next) => {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';

      if (!name) {
        await removeFileSafe(req.file?.path);
        return res.status(400).json({ error: 'Field "name" is required' });
      }

      const photoFilename = req.file ? req.file.filename : null;
      const photoMimetype = req.file ? req.file.mimetype : null;

      try {
        const item = await db.one(
          `INSERT INTO items (name, description, photo_filename, photo_mimetype)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [name, description, photoFilename, photoMimetype]
        );

        return res
          .status(201)
          .location(`/items/${item.id}`)
          .json(formatItem(item));
      } catch (err) {
        await removeFileSafe(req.file?.path);
        return next(err);
      }
    })
    .all(methodNotAllowed(['GET', 'POST']));

  router
    .route('/:id')
    .get(async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid item id' });
      }

      const row = await db.oneOrNone('SELECT * FROM items WHERE id = $1', [id]);
      if (!row) {
        return res.status(404).json({ error: 'Item not found' });
      }

      return res.json(formatItem(row));
    })
    .patch(async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid item id' });
      }

      const body = req.body;
      if (!body || typeof body !== 'object') {
        return res.status(400).json({ error: 'JSON object body is required' });
      }

      const hasName = Object.prototype.hasOwnProperty.call(body, 'name');
      const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');

      if (!hasName && !hasDescription) {
        return res
          .status(400)
          .json({ error: 'At least one of "name" or "description" is required' });
      }

      const updates = [];
      const values = [];

      if (hasName) {
        if (typeof body.name !== 'string' || !body.name.trim()) {
          return res.status(400).json({ error: 'Field "name" must be a non-empty string' });
        }
        values.push(body.name.trim());
        updates.push(`name = $${values.length}`);
      }

      if (hasDescription) {
        if (typeof body.description !== 'string') {
          return res.status(400).json({ error: 'Field "description" must be a string' });
        }
        values.push(body.description.trim());
        updates.push(`description = $${values.length}`);
      }

      values.push(id);
      const updated = await db.oneOrNone(
        `UPDATE items SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`,
        values
      );

      if (!updated) {
        return res.status(404).json({ error: 'Item not found' });
      }

      return res.json(formatItem(updated));
    })
    .delete(async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid item id' });
      }

      const deleted = await db.oneOrNone(
        'DELETE FROM items WHERE id = $1 RETURNING photo_filename',
        [id]
      );
      if (!deleted) {
        return res.status(404).json({ error: 'Item not found' });
      }

      if (deleted.photo_filename) {
        await removeFileSafe(path.join(photoDir, deleted.photo_filename));
      }

      return res.status(204).end();
    })
    .all(methodNotAllowed(['GET', 'PATCH', 'DELETE']));

  router
    .route('/:id/photo')
    .get(async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid item id' });
      }

      const row = await db.oneOrNone(
        'SELECT photo_filename, photo_mimetype FROM items WHERE id = $1',
        [id]
      );
      if (!row) {
        return res.status(404).json({ error: 'Item not found' });
      }
      if (!row.photo_filename) {
        return res.status(404).json({ error: 'Photo not found' });
      }

      const filePath = path.join(photoDir, row.photo_filename);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Photo file not found' });
      }

      return res.type(row.photo_mimetype).sendFile(filePath);
    })
    .put(upload.single('photo'), async (req, res, next) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        await removeFileSafe(req.file?.path);
        return res.status(400).json({ error: 'Invalid item id' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'Photo file is required' });
      }

      try {
        const existing = await db.oneOrNone(
          'SELECT id, photo_filename FROM items WHERE id = $1',
          [id]
        );
        if (!existing) {
          await removeFileSafe(req.file.path);
          return res.status(404).json({ error: 'Item not found' });
        }

        const updated = await db.one(
          `UPDATE items
           SET photo_filename = $1, photo_mimetype = $2
           WHERE id = $3
           RETURNING *`,
          [req.file.filename, req.file.mimetype, id]
        );

        if (existing.photo_filename) {
          await removeFileSafe(path.join(photoDir, existing.photo_filename));
        }

        return res.json(formatItem(updated));
      } catch (err) {
        await removeFileSafe(req.file.path);
        return next(err);
      }
    })
    .all(methodNotAllowed(['GET', 'PUT']));

  return router;
}

module.exports = createItemsRouter;