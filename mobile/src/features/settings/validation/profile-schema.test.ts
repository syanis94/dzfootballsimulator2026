import { profileSchema } from './profile-schema';

describe('profileSchema', () => {
  it('accepts a valid display name', () => {
    expect(profileSchema.safeParse({ displayName: 'Equipe mobile' }).success).toBe(true);
  });

  it('rejects a short display name', () => {
    expect(profileSchema.safeParse({ displayName: 'A' }).success).toBe(false);
  });
});
