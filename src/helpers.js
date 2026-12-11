function methodNotAllowed(allowedMethods) {
  const allowHeader = allowedMethods.join(', ');
  return (req, res) => {
    res
      .status(405)
      .set('Allow', allowHeader)
      .json({ error: `Method ${req.method} not allowed` });
  };
}

function parsePositiveInt(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return null;
  }
  const str = String(value).trim();
  if (!/^[1-9]\d*$/.test(str)) {
    return null;
  }
  return Number(str);
}

function formatItem(row, { includePhoto = true } = {}) {
  const item = {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };

  if (includePhoto) {
    item.photoUrl = row.photo_filename ? `/items/${row.id}/photo` : null;
  }

  return item;
}

module.exports = {
  methodNotAllowed,
  parsePositiveInt,
  formatItem,
};