const express = require('express');
const db      = require('../config/db');
const router  = express.Router();

// Generate invoice number
const generateInvoice = (type) => {
  const date = new Date();
  const d = date.toISOString().slice(0,10).replace(/-/g,'');
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `${type.toUpperCase()}-${d}-${rand}`;
};

// GET /api/transactions
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT t.*, p.name as product_name, p.unit_price
      FROM transactions t
      JOIN products p ON t.product_id = p.id
      ORDER BY t.created_at DESC
      LIMIT 100
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/transactions/summary — សរុបចំណូលចំណាយ
router.get('/summary', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        SUM(CASE WHEN type = 'in'  THEN total_price ELSE 0 END) as total_in_amount,
        SUM(CASE WHEN type = 'out' THEN total_price ELSE 0 END) as total_out_amount,
        SUM(CASE WHEN type = 'in'  THEN quantity ELSE 0 END) as total_in_qty,
        SUM(CASE WHEN type = 'out' THEN quantity ELSE 0 END) as total_out_qty,
        COUNT(*) as total_transactions
      FROM transactions
    `);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/transactions — Stock IN or OUT
router.post('/', async (req, res) => {
  const { product_id, type, quantity, note } = req.body;

  if (!product_id || !type || !quantity) {
    return res.status(400).json({ message: 'product_id, type, quantity required' });
  }

  try {
    const [products] = await db.query(
      'SELECT * FROM products WHERE id = ?', [product_id]
    );
    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = products[0];

    let newQty;
    if (type === 'in') {
      newQty = product.quantity + parseInt(quantity);
    } else if (type === 'out') {
      if (product.quantity < quantity) {
        return res.status(400).json({ message: 'Not enough stock!' });
      }
      newQty = product.quantity - parseInt(quantity);
    } else {
      return res.status(400).json({ message: 'Type must be in or out' });
    }

    // គណនា total price
    const total_price = parseInt(quantity) * parseFloat(product.unit_price || 0);

    // Generate invoice
    const invoice_number = generateInvoice(type);

    // Update quantity
    await db.query(
      'UPDATE products SET quantity = ? WHERE id = ?',
      [newQty, product_id]
    );

    // Save transaction
    await db.query(
      'INSERT INTO transactions (product_id, type, quantity, note, total_price, invoice_number) VALUES (?, ?, ?, ?, ?, ?)',
      [product_id, type, quantity, note || '', total_price, invoice_number]
    );

    // Check low stock
    if (newQty <= product.min_quantity) {
      await db.query(
        'INSERT INTO alerts (product_id) VALUES (?)',
        [product_id]
      );
    }

    res.status(201).json({
      message: `Stock ${type.toUpperCase()} recorded`,
      new_quantity: newQty,
      total_price,
      invoice_number,
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;