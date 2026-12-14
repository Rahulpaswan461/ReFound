/**
 * Outside links. Fill these in before packaging; while WAITLIST_FORM is empty,
 * every early-list prompt stays hidden.
 */

/** The Google Form's "Get pre-filled link" URL, up to and including `viewform`. */
export const WAITLIST_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScRqdAWYbNxdMLhR4d0uWRw2g_wO690AM2C7nYhjltC02e9BA/viewform';
/** The pre-filled field for the hidden "Source" question, e.g. `entry.123456789`. */
export const WAITLIST_SOURCE_FIELD = 'entry.1658555742';
/** ReFound's Chrome Web Store page. */
export const STORE_URL = 'https://chromewebstore.google.com/detail/hleeibidjedcneeafgjpgdbeifcfeool';

export type WaitlistSource = 'extension' | 'site' | 'x' | 'linkedin';

/** The form link with its source answer filled in, or null when no form is set. */
export function waitlistLink(
  source: WaitlistSource,
  form = WAITLIST_FORM,
  field = WAITLIST_SOURCE_FIELD,
): string | null {
  if (!form) return null;
  const url = new URL(form);
  if (field) {
    url.searchParams.set('usp', 'pp_url');
    url.searchParams.set(field, source);
  }
  return url.toString();
}

/**
 * A one-question Google Form ("Why did you remove ReFound?"), opened by Chrome after an
 * uninstall. Empty means Chrome opens nothing.
 */
export const UNINSTALL_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSeDssAziYyJYmH4On77kdSRQnfYFHfOe0ekOur6mMu4Xe2EeQ/viewform';
/** A one-field Google Form ("What would make ReFound better?"). Empty hides the Settings link. */
export const FEEDBACK_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSd7IAu0A8Mbplal1xZcDKtk-25BKYvLPBi8oENLV71-NXtHxQ/viewform';
/** Where the one-time review line and Settings send people to rate ReFound. */
export const REVIEW_URL = `${STORE_URL}/reviews`;
