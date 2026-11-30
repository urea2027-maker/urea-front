import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import i18n from '@/i18n';
import { resetMatchMedia } from './matchMedia';

beforeEach(async () => {
  resetMatchMedia();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  await i18n.changeLanguage('en'); // tests assert English copy
});

afterEach(() => {
  cleanup();
});
