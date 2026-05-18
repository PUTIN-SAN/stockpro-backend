const express = require('express');
const db      = require('../config/db');
const router  = express.Router();

// Generate invoice number
const genInvoice = () => {
  const d    = new Date();
  const date = d.toISOString().slice(0,10).replace(/-/g,'');
  const rand = Math.floor(Math.random()*9000)+1000;
  return `PO-${date}-${rand}`;
};

// GET all purchase orders
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT po.*, s.name as supplier_name
      FROM purchase_orders po
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      ORDER BY po.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single purchase order with items
router.get('/:id', async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT po.*, s.name as supplier_name, s.phone as supplier_phone,
             s.email as supplier_email, s.address as supplier_address
      FROM purchase_orders po
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      WHERE po.id = ?
    `, [req.params.id]);

    if (orders.length === 0) return res.status(404).json({ message: 'Order not found' });

    const [items] = await db.query(
      'SELECT * FROM purchase_order_items WHERE order_id = ?',
      [req.params.id]
    );

    res.json({ ...orders[0], items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create purchase order
router.post('/', async (req, res) => {
  const { supplier_id, order_date, due_date, items, shipping_cost, tax, payment_method, note } = req.body;

  if (!order_date || !items || items.length === 0) {
    return res.status(400).json({ message: 'order_date and items are required' });
  }

  try {
    const invoice_number = genInvoice();
    const subtotal = items.reduce((s, item) => s + (item.quantity * item.unit_price), 0);
    const shipping  = parseFloat(shipping_cost) || 0;
    const taxAmt    = parseFloat(tax) || 0;
    const total     = subtotal + shipping + taxAmt;

    const [result] = await db.query(
      `INSERT INTO purchase_orders
        (invoice_number, supplier_id, order_date, due_date, status, subtotal, shipping_cost, tax, total, payment_method, note)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
      [invoice_number, supplier_id||null, order_date, due_date||null, subtotal, shipping, taxAmt, total, payment_method||'cash', note||'']
    );

    const orderId = result.insertId;

    // Insert items
    for (const item of items) {
      await db.query(
        `INSERT INTO purchase_order_items (order_id, product_id, product_name, quantity, unit_price, total_price)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.product_id||null, item.product_name, item.quantity, item.unit_price, item.quantity * item.unit_price]
      );
    }

    res.status(201).json({ message: 'Purchase order created', id: orderId, invoice_number });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT update status
router.put('/:id/status', async (req, res) => {
  const { status } = req.body;
  try {
    await db.query('UPDATE purchase_orders SET status=? WHERE id=?', [status, req.params.id]);
    res.json({ message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE purchase order
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM purchase_orders WHERE id=?', [req.params.id]);
    res.json({ message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;