const { z } = require('zod');

const isValidCalendarDate = (dateStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const receiptReferenceField = z
  .string({ required_error: 'receipt_reference is required' })
  .trim()
  .regex(
    /^[A-Za-z0-9_-]{3,100}$/,
    'receipt_reference must be 3-100 alphanumeric characters, hyphens, or underscores'
  );

const merchantField = z
  .string({ required_error: 'merchant is required' })
  .trim()
  .min(2, 'merchant must be at least 2 characters')
  .max(255, 'merchant must not exceed 255 characters');

const amountField = z
  .number({
    required_error: 'amount is required',
    invalid_type_error: 'amount must be a number',
  })
  .positive('amount must be greater than 0')
  .max(9999999999.99, 'amount exceeds maximum allowed value');

const currencyField = z
  .string({ required_error: 'currency is required' })
  .trim()
  .regex(/^[A-Z]{3}$/, 'currency must be a 3-letter uppercase ISO code (e.g. INR, USD)');

const purchaseDateField = z
  .string({ required_error: 'purchase_date is required' })
  .trim()
  .refine(isValidCalendarDate, 'purchase_date must be a valid YYYY-MM-DD date');

const receiptIdParamSchema = z.object({
  params: z.object({
    receiptId: z.string().uuid('Invalid receipt ID format (expected UUID)'),
  }),
});

const createReceiptSchema = z.object({
  body: z
    .object({
      receipt_reference: receiptReferenceField,
      merchant: merchantField,
      amount: amountField,
      currency: currencyField,
      purchase_date: purchaseDateField,
    })
    .strict(),
});

const updateReceiptSchema = z.object({
  params: z.object({
    receiptId: z.string().uuid('Invalid receipt ID format (expected UUID)'),
  }),
  body: z
    .object({
      receipt_reference: receiptReferenceField,
      merchant: merchantField,
      amount: amountField,
      currency: currencyField,
      purchase_date: purchaseDateField,
    })
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one updatable field must be provided',
    }),
});

module.exports = {
  createReceiptSchema,
  updateReceiptSchema,
  receiptIdParamSchema,
};

