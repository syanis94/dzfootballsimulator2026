import { loginSchema } from './login-schema';

describe('loginSchema', () => {
  it('accepts a valid email and password', () => {
    expect(
      loginSchema.safeParse({
        email: 'coach@dz-foot.test',
        password: 'terrain2026',
      }).success,
    ).toBe(true);
  });

  it('rejects invalid credentials', () => {
    expect(
      loginSchema.safeParse({
        email: 'coach',
        password: 'short',
      }).success,
    ).toBe(false);
  });
});
