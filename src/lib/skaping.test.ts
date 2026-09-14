import { describe, expect, it } from 'vitest';
import { isSkapingPath, latestStill, skapingPageUrl } from './skaping';

const S3 = 'https://skaping.s3.gra.io.cloud.ovh.net';

describe('isSkapingPath', () => {
  it('accepts the paths OpenCCTV lists', () => {
    expect(isSkapingPath('damgan/arzal-camoel/panoramique')).toBe(true);
    expect(isSkapingPath('damgan/arzal-camoel/video/aval')).toBe(true);
    expect(isSkapingPath('lorient/maison-de-l_agglomeration/video/2')).toBe(true);
  });

  it('refuses anything that could leave www.skaping.com', () => {
    for (const p of ['', '../etc/passwd', 'damgan/../../x', 'https://evil.example', 'damgan//x', 'a/b?c=d', null, 42]) {
      expect(isSkapingPath(p), String(p)).toBe(false);
    }
  });

  it('builds the public page URL', () => {
    expect(skapingPageUrl('saint-malo/intra-muros')).toBe('https://www.skaping.com/saint-malo/intra-muros');
  });
});

describe('latestStill', () => {
  it('takes the large capture of a panoramic camera', () => {
    // As on the Damgan page: the large still three times, the plain one once, same capture.
    const html = `<img src="${S3}/damgan/port-d_arzal-camoel/panoramique/2026/09/12/large/22-00.jpg">`
      + `<a href="${S3}/damgan/port-d_arzal-camoel/panoramique/2026/09/12/22-00.jpg">`
      + `<meta content="${S3}/damgan/port-d_arzal-camoel/panoramique/2026/09/12/large/22-00.jpg">`;
    expect(latestStill(html)).toBe(`${S3}/damgan/port-d_arzal-camoel/panoramique/2026/09/12/large/22-00.jpg`);
  });

  it('takes the still published beside a video camera clip', () => {
    const html = `<video src="${S3}/ile-de-groix/2026/09/12/22-10.mp4" poster="${S3}/ile-de-groix/2026/09/12/22-20.jpg">`;
    expect(latestStill(html)).toBe(`${S3}/ile-de-groix/2026/09/12/22-20.jpg`);
  });

  it('prefers the most recent capture, across days', () => {
    const html = `${S3}/saint-malo/mairie/2026/09/11/large/23-50.jpg ${S3}/saint-malo/mairie/2026/09/12/large/00-10.jpg ${S3}/saint-malo/mairie/2026/09/12/large/00-00.jpg`;
    expect(latestStill(html)).toBe(`${S3}/saint-malo/mairie/2026/09/12/large/00-10.jpg`);
  });

  it('finds nothing on a page without a capture', () => {
    expect(latestStill('<html><img src="https://www.skaping.com/logo.png"></html>')).toBeNull();
  });
});
