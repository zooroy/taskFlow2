import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest 沒有開啟 globals，Testing Library 不會自動清除畫面，所以在這裡手動清除。
afterEach(() => {
  cleanup();
});
