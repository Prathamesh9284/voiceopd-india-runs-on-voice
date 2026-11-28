import { describe, expect, it } from 'vitest';
import { whatsappUrl } from '@/lib/domain/whatsapp';

describe('whatsappUrl', () => {
  it('adds India country code to 10-digit numbers and encodes the message', () => {
    expect(whatsappUrl('98765 43210', 'hi there')).toBe('https://wa.me/919876543210?text=hi%20there');
  });

  it('keeps numbers that already have a country code', () => {
    expect(whatsappUrl('+44 7700 900123', 'x')).toBe('https://wa.me/447700900123?text=x');
  });
});
