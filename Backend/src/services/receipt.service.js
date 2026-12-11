const receiptRepository = require('../repositories/receipt.repository');
const AppError = require('../utils/AppError');

const verifyOwnership = async (receiptId, userId) => {
  const receipt = await receiptRepository.findById(receiptId);

  if (!receipt) {
    throw new AppError('Receipt not found', 404, 'RECEIPT_NOT_FOUND');
  }

  if (receipt.user_id !== userId) {
    throw new AppError(
      'Access denied: you do not have permission to access this receipt',
      403,
      'ACCESS_DENIED'
    );
  }

  return receipt;
};

const createReceipt = async (userId, receiptData) => {
  try {
    const receipt = await receiptRepository.create({
      ...receiptData,
      user_id: userId,
    });
    return receipt;
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(
        'A receipt with this reference already exists for your account',
        409,
        'DUPLICATE_RECEIPT_REFERENCE'
      );
    }
    throw err;
  }
};

const getAllReceipts = async (userId) => {
  return receiptRepository.findAllByUserId(userId);
};

const getReceiptById = async (receiptId, userId) => {
  return verifyOwnership(receiptId, userId);
};

const updateReceipt = async (receiptId, userId, updates) => {
  await verifyOwnership(receiptId, userId);

  try {
    const updatedReceipt = await receiptRepository.updateById(receiptId, updates);
    return updatedReceipt;
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(
        'A receipt with this reference already exists for your account',
        409,
        'DUPLICATE_RECEIPT_REFERENCE'
      );
    }
    throw err;
  }
};

const deleteReceipt = async (receiptId, userId) => {
  await verifyOwnership(receiptId, userId);
  return receiptRepository.deleteById(receiptId);
};

module.exports = {
  createReceipt,
  getAllReceipts,
  getReceiptById,
  updateReceipt,
  deleteReceipt,
};

