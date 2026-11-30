import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import i18n from '@/i18n';
import { resetMatchMedia } from './matchMedia';

// Test files run in parallel; a busy machine can make the first render slower than the 1s default.
configure({ asyncUtilTimeout: 5000 });

// jsdom does not implement layout APIs.
Element.prototype.scrollIntoView = () => {};

// jsdom does not implement the modal part of <dialog>.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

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
