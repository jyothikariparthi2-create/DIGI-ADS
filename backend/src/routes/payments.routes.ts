import { Router } from 'express';
import {
  adminPaymentsController,
  adminRefundController,
  adminReviewPhonePePaymentController,
  cancelPaymentController,
  createPaymentOrderController,
  employerRedirectController,
  getPaymentStatusController,
  paidJobApplicationDetailsController,
  paymentConfigurationController,
  paymentWebhookController,
  securePaymentHistoryController,
  secureReceiptController,
  submitPhonePePaymentReferenceController,
  verifyPaymentController,
} from '../controllers/payments.controller.js';
import { authenticateAdmin } from '../middlewares/authenticateAdmin.js';
import { parseApplicationFiles } from '../middlewares/parseApplicationFiles.js';
import {
  candidateJobApplicationController,
  requireVerifiedPaymentForApplication,
  submitJobApplicationController,
} from '../controllers/applications.controller.js';

export const paymentsRouter = Router();
export const adminPaymentsRouter = Router();

paymentsRouter.get('/configuration', paymentConfigurationController);
paymentsRouter.post('/orders', createPaymentOrderController);
paymentsRouter.post('/history', securePaymentHistoryController);
paymentsRouter.post('/webhooks/razorpay', paymentWebhookController);
paymentsRouter.get('/:id/application', candidateJobApplicationController);
paymentsRouter.post(
  '/:id/application',
  requireVerifiedPaymentForApplication,
  parseApplicationFiles,
  submitJobApplicationController,
);
paymentsRouter.get('/:id/job', paidJobApplicationDetailsController);
paymentsRouter.get('/:id', getPaymentStatusController);
paymentsRouter.post('/:id/phonepe-reference', submitPhonePePaymentReferenceController);
paymentsRouter.post('/:id/verify', verifyPaymentController);
paymentsRouter.post('/:id/cancel', cancelPaymentController);
paymentsRouter.post('/:id/employer-redirect', employerRedirectController);
paymentsRouter.get('/:id/receipt', secureReceiptController);

adminPaymentsRouter.use(authenticateAdmin);
adminPaymentsRouter.get('/', adminPaymentsController);
adminPaymentsRouter.post('/:id/review-phonepe', adminReviewPhonePePaymentController);
adminPaymentsRouter.post('/:id/refund', adminRefundController);
