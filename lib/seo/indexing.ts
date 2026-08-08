import { google } from 'googleapis';

export async function googleIndexing(params: {
  url: string;
  type: 'URL_UPDATED' | 'URL_DELETED';
}): Promise<{ success: boolean; error?: string }> {
  try {
    const creds = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    if (!creds) return { success: false, error: 'GOOGLE_SERVICE_ACCOUNT_JSON not set' };

    const auth = new google.auth.GoogleAuth({
      credentials: JSON.parse(creds),
      scopes: ['https://www.googleapis.com/auth/indexing']
    });
    const indexing = google.indexing({ version: 'v3', auth });
    await indexing.urlNotifications.publish({
      requestBody: { url: params.url, type: params.type }
    });
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Indexing error:', msg);
    return { success: false, error: msg };
  }
}