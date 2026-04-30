import { registerSchema } from './register-schema';

describe('registerSchema', () => {
  it('accepts matching passwords', () => {
    expect(
      registerSchema.safeParse({
        confirmPassword: 'terrain2026',
        email: 'manager@club.dz',
        managerName: 'Manager DZ',
        password: 'terrain2026',
      }).success,
    ).toBe(true);
  });

  it('rejects mismatched passwords', () => {
    expect(
      registerSchema.safeParse({
        confirmPassword: 'terrain2027',
        email: 'manager@club.dz',
        managerName: 'Manager DZ',
        password: 'terrain2026',
      }).success,
    ).toBe(false);
  });
});
