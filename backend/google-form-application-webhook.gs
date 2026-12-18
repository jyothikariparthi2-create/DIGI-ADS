function onGoogleFormSubmit(event) {
  if (!event || !event.namedValues) {
    throw new Error('This function must be run by the spreadsheet form-submit trigger.');
  }

  const trackingToken = (event.namedValues['Application tracking code'] || [])[0];
  if (!trackingToken || !/^[0-9a-f-]{36}$/i.test(trackingToken.trim())) {
    throw new Error('The application tracking code is missing or invalid.');
  }

  const properties = PropertiesService.getScriptProperties();
  const webhookUrl = properties.getProperty('GOOGLE_FORM_WEBHOOK_URL');
  const webhookSecret = properties.getProperty('GOOGLE_FORM_WEBHOOK_SECRET');
  if (!webhookUrl || !webhookSecret) {
    throw new Error('Set the Google Form webhook URL and secret in Script Properties.');
  }

  const response = UrlFetchApp.fetch(webhookUrl, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${webhookSecret}` },
    payload: JSON.stringify({ trackingToken: trackingToken.trim() }),
    muteHttpExceptions: true,
  });
  const status = response.getResponseCode();
  if (status < 200 || status >= 300) {
    throw new Error(`The application status callback failed with HTTP ${status}.`);
  }
}

function installGoogleFormSubmitTrigger() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('Open this script from the Google Form response spreadsheet.');
  }

  ScriptApp.getProjectTriggers()
    .filter((trigger) => trigger.getHandlerFunction() === 'onGoogleFormSubmit')
    .forEach((trigger) => ScriptApp.deleteTrigger(trigger));

  ScriptApp.newTrigger('onGoogleFormSubmit')
    .forSpreadsheet(spreadsheet)
    .onFormSubmit()
    .create();
}
