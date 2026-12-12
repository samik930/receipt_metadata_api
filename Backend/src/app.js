const express = require('express');
const authRoutes = require('./routes/auth.routes');
const receiptRoutes = require('./routes/receipt.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Receipt Metadata API is running',
    data: {
      status: 'ok',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/receipts', receiptRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

