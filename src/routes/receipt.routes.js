const express = require('express');
const receiptController = require('../controllers/receipt.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createReceiptSchema,
  updateReceiptSchema,
  receiptIdParamSchema,
} = require('../validators/receipt.validator');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createReceiptSchema), receiptController.createReceipt);
router.get('/', receiptController.getAllReceipts);
router.get(
  '/:receiptId',
  validate(receiptIdParamSchema),
  receiptController.getReceiptById
);
router.patch(
  '/:receiptId',
  validate(updateReceiptSchema),
  receiptController.updateReceipt
);
router.delete(
  '/:receiptId',
  validate(receiptIdParamSchema),
  receiptController.deleteReceipt
);

module.exports = router;

