const receiptService = require('../services/receipt.service');
const asyncHandler = require('../utils/asyncHandler');

const createReceipt = asyncHandler(async (req, res) => {
  const receipt = await receiptService.createReceipt(req.user.id, req.body);

  res.status(201).json({
    success: true,
    message: 'Receipt created successfully',
    data: receipt,
  });
});

const getAllReceipts = asyncHandler(async (req, res) => {
  const receipts = await receiptService.getAllReceipts(req.user.id);

  res.status(200).json({
    success: true,
    message:
      receipts.length > 0
        ? 'Receipts retrieved successfully'
        : 'No receipts found for the authenticated user',
    data: receipts,
  });
});

const getReceiptById = asyncHandler(async (req, res) => {
  const receipt = await receiptService.getReceiptById(
    req.params.receiptId,
    req.user.id
  );

  res.status(200).json({
    success: true,
    message: 'Receipt retrieved successfully',
    data: receipt,
  });
});

const updateReceipt = asyncHandler(async (req, res) => {
  const receipt = await receiptService.updateReceipt(
    req.params.receiptId,
    req.user.id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: 'Receipt updated successfully',
    data: receipt,
  });
});

const deleteReceipt = asyncHandler(async (req, res) => {
  const deleted = await receiptService.deleteReceipt(
    req.params.receiptId,
    req.user.id
  );

  res.status(200).json({
    success: true,
    message: 'Receipt deleted successfully',
    data: deleted,
  });
});

module.exports = {
  createReceipt,
  getAllReceipts,
  getReceiptById,
  updateReceipt,
  deleteReceipt,
};

