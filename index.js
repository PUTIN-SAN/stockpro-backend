const express = require('express');
const cors    = require('cors');
require('dotenv').config();

const app = express();

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

const authRoutes     = require('./routes/auth');
const productRoutes  = require('./routes/products');
const txRoutes       = require('./routes/transactions');
const supplierRoutes = require('./routes/suppliers');
const purchaseRoutes = require('./routes/purchaseOrders');

app.use('/api/auth',         authRoutes);
app.use('/api/products',     productRoutes);
app.use('/api/transactions', txRoutes);
app.use('/api/suppliers',    supplierRoutes);
app.use('/api/purchases',    purchaseRoutes);

app.get('/', (req, res) => res.json({ message: '✅ StockPro API is running!' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));