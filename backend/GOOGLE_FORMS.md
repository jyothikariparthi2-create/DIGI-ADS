# Google Forms job applications

The public Apply button opens the Digital Ads Google Form without charging an application fee. The application status changes to **Applied** only after Google Forms submits a response and its linked spreadsheet trigger calls the backend webhook. The project stores a SHA-256 hash of the tracking token, the job association, and the submission timestamp; it does not store Google Form answers.

The browser stores the opaque tracking token locally, so the Applied status is available in that browser/device. The Google Form response spreadsheet remains the source of candidate answers.

## Employer job-posting request form

The public header's **Post a Job** button opens `https://forms.gle/cb6ij3p4bemgkNqq9` in a new tab. The backend records the click in the existing `ClickEvent` table; submitted employer answers remain in the Google Form response spreadsheet and are not copied into Digital Ads.

The backend defaults `JOB_POSTING_GOOGLE_FORM_URL` to the supplied form. Set this variable in `backend/.env` if the form URL changes. Click tracking uses the existing events table and does not require a separate migration.

## Configure the Google Form

1. Open the form in edit mode and link it to a Google Sheets response spreadsheet.
2. Add a required **Short answer** question named exactly `Application tracking code`. Candidates should leave its prefilled value unchanged.
3. Use the form's **Get pre-filled link** action. Enter a sample UUID in the tracking-code question and generate the link. The URL will contain a parameter like `entry.123456789=...`; put only the digits after `entry.` in `GOOGLE_FORM_TRACKING_ENTRY_ID`.

## Configure the backend

Add these values to `backend/.env`:

```env
GOOGLE_FORM_TRACKING_ENTRY_ID=123456789
GOOGLE_FORM_WEBHOOK_SECRET=your-generated-random-secret
```

Generate a secret locally in PowerShell with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste that output in place of `your-generated-random-secret` and into the Apps Script property. Do not send it in chat or commit it. The project already defaults `GOOGLE_FORM_URL` to the supplied form; set it only if the form URL changes. Restart the backend after saving `.env`.

Before deploying the new schema, back up the database and verify `DATABASE_URL` points to the intended database. Apply migrations from `backend`:

```powershell
npm run db:migrate:deploy
```

## Install the response callback

1. From the linked response spreadsheet, open **Extensions → Apps Script** and paste the contents of `backend/google-form-application-webhook.gs`.
2. In Apps Script **Project Settings → Script properties**, add:
   - `GOOGLE_FORM_WEBHOOK_URL`: `https://<public-api-host>/api/v1/google-form-applications/webhook`
   - `GOOGLE_FORM_WEBHOOK_SECRET`: the same secret as `GOOGLE_FORM_WEBHOOK_SECRET` in the backend `.env`.
3. Select and run `installGoogleFormSubmitTrigger` once, then approve Google's requested permissions. This installs the spreadsheet's form-submit trigger.
4. The backend URL must be publicly reachable over HTTPS. Google Apps Script cannot call `localhost` on the developer's laptop.

## Verify

Open a published job and click Apply. The Google Form should open with a prefilled tracking code. Submit a test response, then return to the job page; its button should change to **Applied** once the callback is accepted. Check Apps Script **Executions** if the callback fails. Do not remove the tracking question or edit the prefilled code while testing.
