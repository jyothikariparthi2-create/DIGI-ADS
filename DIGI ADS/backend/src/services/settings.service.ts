import { prisma } from '../prisma/client.js';
import type { UpdateSiteSettingsInput } from '../validators/settings.validator.js';

export const defaultSiteSettings = {
  siteName: 'Digital Ads',
  contactEmail: 'jyothikariparthi2@gmail.com',
  phoneNumber: '9849291479',
  enableExternalRedirects: true,
};

function toSettingsResponse(settings: {
  siteName: string;
  contactEmail: string;
  phoneNumber: string;
  enableExternalRedirects: boolean;
}) {
  return {
    siteName: settings.siteName,
    contactEmail: settings.contactEmail,
    phoneNumber: settings.phoneNumber,
    enableExternalRedirects: settings.enableExternalRedirects,
  };
}

export async function getSiteSettings() {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 'global' } });
  return settings ? toSettingsResponse(settings) : defaultSiteSettings;
}

export async function updateSiteSettings(input: UpdateSiteSettingsInput) {
  const settings = await prisma.siteSettings.upsert({
    where: { id: 'global' },
    create: { id: 'global', ...input },
    update: input,
  });
  return toSettingsResponse(settings);
}
