import { describe, expect, it } from 'vitest';
import { waitlistLink } from './links';

const form = 'https://docs.google.com/forms/d/e/abc/viewform';

describe('waitlistLink', () => {
  it('is null until a form is set, so nothing broken ships', () => {
    expect(waitlistLink('extension', '', '')).toBeNull();
  });

  it('fills in the hidden source answer', () => {
    const url = new URL(waitlistLink('extension', form, 'entry.42')!);
    expect(url.origin + url.pathname).toBe(form);
    expect(url.searchParams.get('usp')).toBe('pp_url');
    expect(url.searchParams.get('entry.42')).toBe('extension');
  });

  it('works without a source field', () => {
    expect(waitlistLink('site', form, '')).toBe(form);
  });
});
