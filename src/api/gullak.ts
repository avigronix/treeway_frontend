import { api, apiEnvelope } from './client';
import type { Schema } from './schema';

// Gullak (routes/gullakApis.py, gullakEngine.py; Vinay + bhaiya 4 Dec): bought once for ₹100 by UTR (payment
// request purpose 'gullak'), ₹50 to the direct sponsor + ₹50 into the autopool, then savings from the Income
// Wallet (no charge, 12% a year after 12 months). The server decides every number; the app only shows them.
export type GullakView = Schema<'GullakView-Output'>;
export type GullakDeposit = GullakView['deposits'][number];
export type AutopoolSpot = GullakView['autopool']['spots'][number];

export const gullakApi = {
  get: (signal?: AbortSignal) => api<GullakView>('/gullak', { signal }),
  /** The ₹100 from my Income or Fund Wallet: the Gullak opens at once (bhaiya, 4 Dec). */
  buy: (wallet: 'income' | 'fund') => api<unknown>('/gullak/buy', { json: { wallet } }),
  /** Own earnings from the Income Wallet into the Gullak. */
  deposit: (amount: number) => api<Schema<'GullakDeposited'>>('/gullak/deposits', { json: { amount } }),
  /** One deposit back to the Income Wallet (+ interest after its 6-month date). Returns the server's message too. */
  withdraw: (id: number) =>
    apiEnvelope<Schema<'GullakWithdrawn'>>(`/gullak/deposits/${id}/withdraw`, { method: 'POST' }),
};
