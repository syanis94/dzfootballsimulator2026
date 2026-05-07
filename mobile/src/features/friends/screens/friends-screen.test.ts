import {
  normalizeFriendSearchInput,
  resolveFriendRemovalId,
} from './friends-screen';

describe('friends screen helpers', () => {
  it('uppercases compact friend codes without damaging manager-name searches', () => {
    expect(normalizeFriendSearchInput('km4x7b2r')).toBe('KM4X7B2R');
    expect(normalizeFriendSearchInput('usm alger')).toBe('usm alger');
    expect(normalizeFriendSearchInput('Équipe Nord')).toBe('Équipe Nord');
  });

  it('uses the friendship id, not the user id, when removing a friend', () => {
    expect(
      resolveFriendRemovalId({
        friendshipId: 'friendship-1',
        id: 'user-2',
      }),
    ).toBe('friendship-1');
  });
});
