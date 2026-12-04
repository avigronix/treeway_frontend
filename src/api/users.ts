import { api, apiEnvelope } from './client';
import type { Schema } from './schema';

export type Me = Schema<'Me'>;
export type PublicUser = Schema<'PublicUser'>;
export type LoginToken = Schema<'LoginToken'>;
export type LoginOtpNeeded = Schema<'LoginOtpNeeded'>;
export type SponsorCheck = Schema<'SponsorCheck'>;
export type SignupDone = Schema<'SignupDone'>;
export type RegisterBody = Schema<'RegisterModel'>;

export function isOtpNeeded(x: LoginToken | LoginOtpNeeded): x is LoginOtpNeeded {
  return 'otp_required' in x && x.otp_required;
}

const enc = encodeURIComponent;

export const usersApi = {
  me: (signal?: AbortSignal) => api<Me>('/users/me', { signal }),

  /** Members get a token. Admins get {otp_required, login_ticket, email} first. */
  login: (login_id: string, password: string) =>
    api<LoginToken | LoginOtpNeeded>('/users/login', { json: { login_id, password } }),
  loginOtp: (login_ticket: string, otp: string) =>
    api<LoginToken>('/users/login/otp', { json: { login_ticket, otp } }),
  logoutAll: () => api<unknown>('/users/logout-all', { method: 'POST' }),

  /** Free sign-up: makes the inactive ID and logs in (no email OTP, 20 Oct). The same form again gives the same ID. */
  register: (body: RegisterBody) => api<SignupDone>('/users/register', { json: body }),
  /** Bot protection: a proof-of-work challenge for the sign-up form (see lib/usePow). */
  registerChallenge: () => api<Schema<'PowChallenge'>>('/users/register/challenge'),
  /** 400 when the sponsor is not valid or not active. */
  validateSponsor: (code: string, signal?: AbortSignal) =>
    api<SponsorCheck>(`/users/${enc(code)}/validate-sponsor`, { signal }),
  /** Limited to 20 a minute per IP: call it debounced. */
  mobileCheck: (mobile: string, signal?: AbortSignal) =>
    api<Schema<'MobileCheck'>>(`/users/mobile-check/${enc(mobile)}`, { signal }),

  /** Only changed fields. A new email needs the OTP sent to the CURRENT email (emailChangeOtp). */
  updateProfile: (body: Schema<'ProfileModel'>) => api<unknown>('/users/me', { method: 'PATCH', json: body }),
  emailChangeOtp: () => api<Schema<'MaskedEmail'>>('/users/email-change/otp', { method: 'POST' }),
  /** OTP to the current email, then saveBank with it. Withdrawals pause for 24 h after a change. */
  bankOtp: () => api<Schema<'MaskedEmail'>>('/users/bank-detail/otp', { method: 'POST' }),
  saveBank: (body: Schema<'BankModel'>) => api<unknown>('/users/bank-detail', { method: 'PUT', json: body }),
  /** OTP to the current email, then saveUpi with it. UPI changes do NOT pause withdrawals (Vinay 4 Dec). */
  upiOtp: () => api<Schema<'MaskedEmail'>>('/users/upi-detail/otp', { method: 'POST' }),
  /** UPI ID and / or QR picture. Returns the server's message ("saved" or "removed"). */
  saveUpi: async (
    fields: { upi_id: string; pan: string; otp: string },
    qr: File | null,
    removeQr: boolean,
  ) => {
    const form = new FormData();
    for (const [k, val] of Object.entries(fields)) if (val) form.set(k, val);
    if (!fields.upi_id) form.set('upi_id', ''); // empty = remove the UPI ID
    if (qr) form.set('qr', qr);
    else if (removeQr) form.set('qr_remove', '1');
    return (await apiEnvelope<unknown>('/users/upi-detail', { method: 'PUT', form, timeoutMs: 60_000 })).msg;
  },
  /** Returns a new token: every other device is logged out (token_version). */
  changePassword: (old_password: string, new_password: string) =>
    api<Schema<'TokenOnly'>>('/users/change-password', { json: { old_password, new_password } }),

  /** Member ID only (no mobile). Returns the masked email. */
  forgotOtp: (user_code: string) =>
    api<Schema<'MaskedEmail'>>('/users/forgot-password/otp', { json: { user_code } }),
  forgotReset: (user_code: string, otp: string, new_password: string) =>
    api<unknown>('/users/forgot-password/reset', { json: { user_code, otp, new_password } }),
  /** The link from the admin's "Send password reset" (once, 24 h). 400 {error: 'LinkExpired'} when used / old. */
  resetByLink: (token: string, new_password: string) =>
    api<unknown>('/users/password-reset/link', { json: { token, new_password } }),
};
