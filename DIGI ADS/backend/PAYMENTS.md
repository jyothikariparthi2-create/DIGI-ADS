# Legacy payment records

The public job application flow no longer charges an application fee or uses PhonePe QR/Razorpay checkout. The public payment pages, admin payment/application navigation, and legacy payment API routes are disabled. Existing payment and application records and schemas are retained for historical data and have not been deleted.

New job applications open the configured Google Form. For setup instructions and the submission-status callback, see [GOOGLE_FORMS.md](./GOOGLE_FORMS.md).

Do not enable `PAYMENT_MODE=razorpay` or use the legacy payment endpoints for new job applications unless the product requirement changes and the payment flow is intentionally reintroduced.
