/** Supabase's message when the check is missing or failed, in plain words. */
export const captchaMessage = (message: string) =>
  /captcha/i.test(message) ? "Please wait for the security check under the form to finish, then try again." : message;
