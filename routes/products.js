const express = require('express');
const db      = require('../config/db');
const router  = express.Router();

// GET /api/products — បង្ហាញ products ទាំងអស់
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM products ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/products/:id — បង្ហាញ product តែមួយ
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM products WHERE id = ?', [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Product not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/products — បន្ថែម product ថ្មី
router.post('/', async (req, res) => {
  const { name, category, qty, price, min_quantity } = req.body;
  if (!name || qty === undefined) {
    return res.status(400).json({ message: 'Name and quantity are required' });
  }
  try {
    const [result] = await db.query(
      'INSERT INTO products (name, category, quantity, unit_price, min_quantity) VALUES (?, ?, ?, ?, ?)',
      [name, category || 'General', qty, price || 0, min_quantity || 10]
    );
    res.status(201).json({ message: 'Product added', id: result.insertId });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/products/:id — កែប្រែ product
router.put('/:id', async (req, res) => {
  const { name, category, price, min_quantity } = req.body;
  try {
    await db.query(
      'UPDATE products SET name=?, category=?, unit_price=?, min_quantity=? WHERE id=?',
      [name, category, price, min_quantity, req.params.id]
    );
    res.json({ message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/products/:id — លុប product
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;