import { describe, expect, it } from 'vitest';
import { blogContentHtml, sanitizeHtml } from '@/features/marketing/blog/lib/sanitize-html';

describe('blog content sanitizing (DOMPurify)', () => {
  it('drops scripts, event handlers and javascript: links', () => {
    const out = sanitizeHtml(
      '<p onclick="steal()">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">x</a><img src="x" onerror="boom()"><iframe src="https://evil"></iframe>',
    );
    expect(out).not.toMatch(/script|onclick|onerror|javascript:|iframe/i);
    expect(out).toContain('<p>Hi</p>');
  });

  it.each([
    ['svg onload', '<svg onload="alert(1)"><circle /></svg>ok'],
    ['obfuscated javascript url', '<a href="jav&#x09;ascript:alert(1)">x</a>'],
    ['upper-case scheme', '<a href="JAVASCRIPT:alert(1)">x</a>'],
    ['data html link', '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>'],
    ['style tag', '<style>body{background:url(javascript:alert(1))}</style>ok'],
    ['inline style', '<p style="background:url(javascript:alert(1))">ok</p>'],
    ['form', '<form action="https://evil"><input name="p"></form>ok'],
    ['object/embed', '<object data="x.swf"></object><embed src="x.swf">ok'],
    ['meta refresh', '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">ok'],
    ['mutation xss', '<noscript><p title="</noscript><img src=x onerror=alert(1)>">'],
    ['vbscript', '<a href="vbscript:msgbox(1)">x</a>'],
  ])('neutralises %s', (_name, payload) => {
    const out = sanitizeHtml(payload);
    expect(out).not.toMatch(/<script|onload|onerror|javascript:|vbscript:|data:text|<style|style=|<form|<input|<object|<embed|<meta|<svg/i);
  });

  it('keeps data:image sources on images only', () => {
    expect(sanitizeHtml('<img src="data:image/png;base64,AAAA" alt="a">')).toContain('src="data:image/png;base64,AAAA"');
  });

  it('keeps ordinary formatting and opens external links safely', () => {
    const out = sanitizeHtml('<h2>Title</h2><ul><li>One</li></ul><a href="https://ispbd.com">site</a>');
    expect(out).toContain('<h2>Title</h2>');
    expect(out).toContain('<li>One</li>');
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });

  it('does not open relative links in a new tab', () => {
    const out = sanitizeHtml('<a href="/pricing" target="_blank">p</a>');
    expect(out).not.toContain('target=');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });

  it('turns plain-text posts into escaped paragraphs', () => {
    expect(blogContentHtml('a\nb\n\nc')).toBe('<p>a<br>b</p><p>c</p>');
    expect(blogContentHtml('1 < 2 & 3 > 2')).toBe('<p>1 &lt; 2 &amp; 3 &gt; 2</p>');
  });
});
