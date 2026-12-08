import { afterEach } from 'vitest';

afterEach(() => {
  // Clean up any DOM modifications between tests
  document.body.innerHTML = '';
});
