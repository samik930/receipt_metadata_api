const { query } = require('../config/db');

const ALLOWED_UPDATE_COLUMNS = {
  receipt_reference: 'receipt_reference',
  merchant: 'merchant',
  amount: 'amount',
  currency: 'currency',
  purchase_date: 'purchase_date',
};

const create = async ({
  receipt_reference,
  user_id,
  merchant,
  amount,
  currency,
  purchase_date,
}) => {
  const result = await query(
    `INSERT INTO receipts (receipt_reference, user_id, merchant, amount, currency, purchase_date)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, receipt_reference, user_id, merchant, amount, currency, purchase_date, created_at, updated_at`,
    [receipt_reference, user_id, merchant, amount, currency, purchase_date]
  );
  return result.rows[0];
};

const findAllByUserId = async (userId) => {
  const result = await query(
    `SELECT id, receipt_reference, user_id, merchant, amount, currency, purchase_date, created_at, updated_at
     FROM receipts
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );
  return result.rows;
};

const findById = async (receiptId) => {
  const result = await query(
    `SELECT id, receipt_reference, user_id, merchant, amount, currency, purchase_date, created_at, updated_at
     FROM receipts
     WHERE id = $1`,
    [receiptId]
  );
  return result.rows[0] || null;
};

const updateById = async (receiptId, updates) => {
  const setClauses = [];
  const values = [];
  let paramIndex = 1;

  for (const [key, column] of Object.entries(ALLOWED_UPDATE_COLUMNS)) {
    if (updates[key] !== undefined) {
      setClauses.push(`${column} = $${paramIndex}`);
      values.push(updates[key]);
      paramIndex += 1;
    }
  }

  if (setClauses.length === 0) {
    return findById(receiptId);
  }

  setClauses.push('updated_at = NOW()');
  values.push(receiptId);

  const result = await query(
    `UPDATE receipts
     SET ${setClauses.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING id, receipt_reference, user_id, merchant, amount, currency, purchase_date, created_at, updated_at`,
    values
  );
  return result.rows[0] || null;
};

const deleteById = async (receiptId) => {
  const result = await query(
    `DELETE FROM receipts
     WHERE id = $1
     RETURNING id, receipt_reference`,
    [receiptId]
  );
  return result.rows[0] || null;
};

module.exports = {
  create,
  findAllByUserId,
  findById,
  updateById,
  deleteById,
};

