const express = require('express');
const db      = require('../config/db');
const router  = express.Router();

// GET all suppliers
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM suppliers ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error('GET suppliers error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// POST add supplier
router.post('/', async (req, res) => {
  try {
    const { name, contact_name, phone, email, address, category, status, delivery_company, rating } = req.body;
    console.log('POST supplier body:', req.body);
    if (!name) return res.status(400).json({ message: 'Name is required' });

    // Check which columns exist
    const [cols] = await db.query(`SHOW COLUMNS FROM suppliers`);
    const colNames = cols.map(c => c.Field);
    console.log('Columns:', colNames);

    let sql, vals;
    if (colNames.includes('status') && colNames.includes('delivery_company') && colNames.includes('rating')) {
      sql  = 'INSERT INTO suppliers (name, contact_name, phone, email, address, category, status, delivery_company, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
      vals = [name, contact_name||'', phone||'', email||'', address||'', category||'General', status||'active', delivery_company||'', parseFloat(rating)||5.0];
    } else {
      sql  = 'INSERT INTO suppliers (name, contact_name, phone, email, address) VALUES (?, ?, ?, ?, ?)';
      vals = [name, contact_name||'', phone||'', email||'', address||''];
    }

    const [result] = await db.query(sql, vals);
    res.status(201).json({ message: 'Supplier added', id: result.insertId });
  } catch (err) {
    console.error('POST supplier error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// PUT update supplier
router.put('/:id', async (req, res) => {
  try {
    const { name, contact_name, phone, email, address, category, status, delivery_company, rating } = req.body;

    const [cols] = await db.query(`SHOW COLUMNS FROM suppliers`);
    const colNames = cols.map(c => c.Field);

    let sql, vals;
    if (colNames.includes('status') && colNames.includes('delivery_company') && colNames.includes('rating')) {
      sql  = 'UPDATE suppliers SET name=?, contact_name=?, phone=?, email=?, address=?, category=?, status=?, delivery_company=?, rating=? WHERE id=?';
      vals = [name, contact_name||'', phone||'', email||'', address||'', category||'General', status||'active', delivery_company||'', parseFloat(rating)||5.0, req.params.id];
    } else {
      sql  = 'UPDATE suppliers SET name=?, contact_name=?, phone=?, email=?, address=? WHERE id=?';
      vals = [name, contact_name||'', phone||'', email||'', address||'', req.params.id];
    }

    await db.query(sql, vals);
    res.json({ message: 'Supplier updated' });
  } catch (err) {
    console.error('PUT supplier error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// DELETE supplier
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM suppliers WHERE id = ?', [req.params.id]);
    res.json({ message: 'Supplier deleted' });
  } catch (err) {
    console.error('DELETE supplier error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;