import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('navigator', { userAgent: '', maxTouchPoints: 0 });
const { deviceOf } = await import('./install');
const SAFARI = 'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0', CHROME = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0';

describe('passos para instalar', () => {
  it('reconhece cada aparelho', () => {
    expect(deviceOf(`Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) ${SAFARI} Mobile/15E148 Safari/604.1`, 5)).toBe('iphone');
    expect(deviceOf(`Mozilla/5.0 (Linux; Android 16; Pixel 9) ${CHROME} Mobile Safari/537.36`, 5)).toBe('android');
    expect(deviceOf(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36`, 0)).toBe('computer');
  });
  it('separa o iPad do Mac, e o Safari do Chrome', () => {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
    expect(deviceOf(`${mac} ${SAFARI} Safari/605.1.15`, 5)).toBe('iphone');
    expect(deviceOf(`${mac} ${SAFARI} Safari/605.1.15`, 0)).toBe('mac');
    expect(deviceOf(`${mac} ${CHROME} Safari/537.36`, 0)).toBe('computer');
  });
});
