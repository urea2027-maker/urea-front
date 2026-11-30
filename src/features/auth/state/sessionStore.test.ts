import { sessionStore } from './sessionStore';

const session = { token: 'abc', user: { id: '1', name: 'Ana', email: 'ana@urea.com' } };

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
});
