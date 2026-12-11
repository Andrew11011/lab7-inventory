const express = require('express');
const db = require('../db');
const { formatItem, methodNotAllowed } = require('../helpers');
const { createUpload, removeFileSafe } = require('../upload');

function createItemsRouter(photoDir) {
  const router = express.Router();
  const upload = createUpload(photoDir);

  router
    .route('/')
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
    .all(methodNotAllowed(['POST']));

  return router;
}

module.exports = createItemsRouter;