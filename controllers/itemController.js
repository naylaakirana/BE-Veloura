const pool = require('../config/db');
const { success, error } = require('../utils/response');

function validateRequiredFields(fields, res) {
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || String(value).trim() === '') {
      return error(res, `Field '${key}' is required`, 'VALIDATION_ERROR', 400);
    }
  }
  return null;
}

function parseMoney(value) {
  // allow numbers or numeric strings
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

// GET ALL ITEMS (public)
exports.getAllItems = async (req, res) => {
  try {
    const [items] = await pool.execute(
      `SELECT
        id,
        name,
        description,
        category,
        initial_price,
        target_price,
        image_url
      FROM items`
    );

    return success(res, 'Items fetched successfully', items);
  } catch (error) {
    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);
  }
};

// GET ITEM BY ID
exports.getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const parsedId = Number(id);
    if (!Number.isInteger(parsedId)) {
      return error(res, 'Invalid item id', 'VALIDATION_ERROR', 400);
    }

    const [items] = await pool.execute(
      `SELECT
        id,
        name,
        description,
        category,
        initial_price,
        target_price,
        image_url
      FROM items WHERE id = ?`,
      [parsedId]
    );

    if (items.length === 0) {
      return error(res, 'Barang tidak ditemukan', 'NOT_FOUND', 404);
    }

    return success(res, 'Item fetched successfully', items[0]);
  } catch (error) {
    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);
  }
};

// CREATE ITEM (admin)
exports.createItem = async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      initial_price,
      target_price
    } = req.body;

    const validationError = validateRequiredFields(
      {
        name,
        description,
        category,
        initial_price,
        target_price
      },
      res
    );
    if (validationError) return validationError;

    const parsedInitial = parseMoney(initial_price);
    const parsedTarget = parseMoney(target_price);
    if (parsedInitial === null || parsedTarget === null) {
      return error(res, 'initial_price and target_price must be numbers', 'VALIDATION_ERROR', 400);
    }

    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await pool.execute(
      `INSERT INTO items
      (name, description, category, initial_price, target_price, image_url)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [name, description, category, parsedInitial, parsedTarget, image_url]
    );

    return success(res, 'Barang berhasil ditambahkan', { itemId: result.insertId }, undefined, 201);
  } catch (error) {
    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);
  }
};

// UPDATE ITEM
exports.updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const parsedId = Number(id);
    if (!Number.isInteger(parsedId)) {
      return error(res, 'Invalid item id', 'VALIDATION_ERROR', 400);
    }

    const {
      name,
      description,
      category,
      initial_price,
      target_price
    } = req.body;

    const validationError = validateRequiredFields(
      {
        name,
        description,
        category,
        initial_price,
        target_price
      },
      res
    );
    if (validationError) return validationError;

    const parsedInitial = parseMoney(initial_price);
    const parsedTarget = parseMoney(target_price);
    if (parsedInitial === null || parsedTarget === null) {
      return error(res, 'initial_price and target_price must be numbers', 'VALIDATION_ERROR', 400);
    }

    let image_url;
    if (req.file) {
      image_url = `/uploads/${req.file.filename}`;
    } else {
      const [oldItem] = await pool.execute(
        'SELECT image_url FROM items WHERE id = ?',
        [parsedId]
      );
      if (oldItem.length === 0) {
        return error(res, 'Barang tidak ditemukan', 'NOT_FOUND', 404);
      }
      image_url = oldItem[0].image_url;
    }

    const [result] = await pool.execute(
      `UPDATE items
      SET
        name = ?,
        description = ?,
        category = ?,
        initial_price = ?,
        target_price = ?,
        image_url = ?
      WHERE id = ?`,
      [name, description, category, parsedInitial, parsedTarget, image_url, parsedId]
    );

    if (result.affectedRows === 0) {
      return error(res, 'Barang tidak ditemukan', 'NOT_FOUND', 404);
    }

    return success(res, 'Barang berhasil diupdate', { updated: true });
  } catch (error) {
    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);
  }
};

// DELETE ITEM
exports.deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const parsedId = Number(id);
    if (!Number.isInteger(parsedId)) {
      return error(res, 'Invalid item id', 'VALIDATION_ERROR', 400);
    }

    const [result] = await pool.execute(
      'DELETE FROM items WHERE id = ?',
      [parsedId]
    );

    if (result.affectedRows === 0) {
      return error(res, 'Barang tidak ditemukan', 'NOT_FOUND', 404);
    }

    return success(res, 'Barang berhasil dihapus', { deleted: true });
  } catch (error) {
    return error(res, 'Database error', 'SERVER_ERROR', 500, error.message);
  }
};

