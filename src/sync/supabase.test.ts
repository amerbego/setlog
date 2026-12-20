import { describe, expect, it } from 'vitest';
import { parseLoginInput } from './supabase';

describe('parseLoginInput', () => {
  it('herkent een code', () => {
    expect(parseLoginInput(' 123 456 ')).toEqual({ kind: 'code', code: '123456' });
  });
  it('haalt de sleutel uit een geplakte inloglink', () => {
    const link = 'https://xkbzvxyjxlaatnwvdese.supabase.co/auth/v1/verify?token=abc123def&type=magiclink&redirect_to=http://localhost:3000';
    expect(parseLoginInput(link)).toEqual({ kind: 'link', tokenHash: 'abc123def', type: 'magiclink' });
  });
  it('bevestigingsmail van een nieuw account', () => {
    expect(parseLoginInput('https://x.supabase.co/auth/v1/verify?token=t1&type=signup')).toMatchObject({ type: 'signup' });
  });
  it('onzin geeft null', () => {
    expect(parseLoginInput('hallo')).toBeNull();
    expect(parseLoginInput('https://example.com/zonder-token')).toBeNull();
  });
});
