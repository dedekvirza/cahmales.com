import * as crypto from 'crypto';

export const midtrans = {
  serverKey: process.env.MIDTRANS_SERVER_KEY || '',
  clientKey: process.env.MIDTRANS_CLIENT_KEY || '',
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',

  verifySignature(orderId: string, statusCode: string, grossAmount: string, signatureKey: string): boolean {
    if (!this.serverKey) return false;
    const input = `${orderId}${statusCode}${grossAmount}${this.serverKey}`;
    const hash = crypto.createHash('sha512').update(input).digest('hex');
    return hash === signatureKey;
  },

  snapTokenUrl(orderId: string, grossAmount: number): string {
    return this.isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
  }
};
