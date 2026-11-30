import { sessionStore } from './sessionStore';

const session = {
  token: 'abc',
  user: {
    id: '1',
    name: 'Ana',
    email: 'ana@urea.com',
    role: 'admin' as const,
    companyId: 'white-martins' as const,
  },
};

describe('sessionStore', () => {
  it('returns null when nothing is stored', () => {
    expect(sessionStore.load()).toBeNull();
  });

  it('persists across restarts when "remember" is on', () => {
    sessionStore.save(session, true);
    expect(window.localStorage.getItem('urea.session')).not.toBeNull();
    expect(window.sessionStorage.getItem('urea.session')).toBeNull();
    expect(sessionStore.load()).toEqual(session);
  });

  it('lasts only for the tab when "remember" is off', () => {
    sessionStore.save(session, false);
    expect(window.localStorage.getItem('urea.session')).toBeNull();
    expect(window.sessionStorage.getItem('urea.session')).not.toBeNull();
    expect(sessionStore.load()).toEqual(session);
  });

  it('never keeps the session in both storages', () => {
    sessionStore.save(session, true);
    sessionStore.save(session, false);
    expect(window.localStorage.getItem('urea.session')).toBeNull();
  });

  it('clears the session', () => {
    sessionStore.save(session, true);
    sessionStore.clear();
    expect(sessionStore.load()).toBeNull();
  });

  it('ignores corrupted or malformed data', () => {
    window.localStorage.setItem('urea.session', '{not json');
    expect(sessionStore.load()).toBeNull();
    window.localStorage.setItem('urea.session', JSON.stringify({ token: 1 }));
    expect(sessionStore.load()).toBeNull();
  });

  it('ignores sessions without a valid role', () => {
    const userWithoutRole = { id: '1', name: 'Ana', email: 'ana@urea.com' };
    window.localStorage.setItem(
      'urea.session',
      JSON.stringify({ ...session, user: userWithoutRole }),
    );
    expect(sessionStore.load()).toBeNull();
    window.localStorage.setItem(
      'urea.session',
      JSON.stringify({ ...session, user: { ...session.user, role: 'boss' } }),
    );
    expect(sessionStore.load()).toBeNull();
  });

  it('ignores sessions without a known company', () => {
    for (const companyId of [undefined, 'unknown-co']) {
      window.localStorage.setItem(
        'urea.session',
        JSON.stringify({ ...session, user: { ...session.user, companyId } }),
      );
      expect(sessionStore.load()).toBeNull();
    }
  });
});
