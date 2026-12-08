'use strict';
process.env.TZ = 'UTC';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sourcePath = path.join(__dirname, '..', 'source', 'js', 'rules-academy.js');
const source = fs.readFileSync(sourcePath, 'utf8');
const start = source.indexOf(' function certificateModel(');
const end = source.indexOf(' async function downloadCertificateImage(', start);
assert.ok(start >= 0 && end > start, 'certificate renderer block must exist');
const renderer = source.slice(start, end);

const course = {
  id: 'course-1',
  title: 'The Putt Club Level 1 online Rules exam',
  titleFa: 'آزمون آنلاین قوانین پت کلاب',
  certificate: {
    title: 'Certificate of Completion',
    courseName: 'The Putt Club Level 1 online Rules exam',
    signer1: 'Elham Talebi',
    signer2: 'Babak Moradvand',
    signer1Signature: 'signature-elham.webp',
    signer2Signature: 'signature-babak.webp',
    logoUrl: 'assets/puttclub_logo.webp',
    verifyBaseUrl: 'https://puttclub.ir/certificate.html?c='
  }
};
const attempt = {
  id: 'attempt-1',
  started_at: '2026-10-21T10:00:00.000Z',
  finished_at: '2026-10-21T12:00:00.000Z'
};
const cert = {
  cert_id: '7d2f0f84-8d65-4f2f-9a51-0f8f3f0f9a11',
  attempt_id: 'attempt-1',
  course_id: 'course-1',
  issue_type: 'exam',
  holder_name: 'Babak Moradvand',
  course_name: 'The Putt Club Level 1 online Rules exam',
  score: 92,
  issued_at: '2026-10-21T12:00:00.000Z'
};

function makeQr() {
  return function qrcode() {
    return {
      value: '',
      addData(value) { this.value = value; },
      make() {},
      createImgTag() { return `<img data-qr="${this.value}" alt="QR">`; },
      getModuleCount() { return 21; },
      isDark(row, col) { return (row + col) % 2 === 0; }
    };
  };
}
class FakeImage {
  constructor() { this.complete = true; this.naturalWidth = 1200; this.naturalHeight = 400; }
  addEventListener() {}
  set src(value) { this._src = value; if (String(value).includes('bundled-certificate-background.webp')) { this.naturalWidth = 1491; this.naturalHeight = 1055; } }
  get src() { return this._src; }
}
function makeContext() {
  const calls = { text: [], images: [], rects: [], curves: 0 };
  const gradient = { addColorStop() {} };
  const ctx = {
    calls,
    measureText(text) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font || '16px'); return { width: String(text).length * Number(m ? m[1] : 16) * 0.55 }; },
    save() {}, restore() {}, beginPath() {}, closePath() {}, clip() {}, arc() {}, arcTo() {}, moveTo() {}, lineTo() {},
    bezierCurveTo() { calls.curves++; },
    fill() {}, stroke() {}, scale() {}, translate() {},
    fillRect(...args) { calls.rects.push(args); },
    strokeRect(...args) { calls.rects.push(args); },
    fillText(text, ...args) { calls.text.push(String(text)); },
    drawImage(...args) { calls.images.push(args); },
    createLinearGradient() { return gradient; },
    createRadialGradient() { return gradient; },
    createPattern() { return {}; }
  };
  return ctx;
}
function makeCanvas() {
  const ctx = makeContext();
  return { width: 0, height: 0, ctx, getContext() { return ctx; }, toDataURL() { return 'data:image/png;base64,synthetic'; } };
}
function loadRenderer(overrides = {}) {
  const qrcode = makeQr();
  const context = {
    allCourses: [course], attempts: [attempt], certificates: [], config: course,
    profile: () => ({ name: 'Fallback Name' }),
    safeLessonImage: value => value || '',
    esc: value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])),
    fa: new Intl.NumberFormat('fa-IR'),
    certificateLogoCache: new Map(), certificateLogoReadyCache: new Map(), certificateImageCache: new Map(),
    certificateSignatureCache: new Map(), certificateSignatureReadyCache: new Map(), certificateBackgroundCache: new Map(), certificateBackgroundReadyCache: new Map(),
    DEFAULT_CERTIFICATE_SIGNATURE_1: 'bundled-elham-signature.webp', DEFAULT_CERTIFICATE_SIGNATURE_2: 'bundled-babak-signature.webp', DEFAULT_CERTIFICATE_BACKGROUND: 'bundled-certificate-background.webp',
    Image: FakeImage, qrcode, window: { qrcode }, URL, TextEncoder, Blob,
    location: { href: 'https://adminpanel.puttclub.ir/academy/' },
    DEFAULT_CERTIFICATE_LOGO: 'bundled-logo.webp',
    document: { createElement: () => makeCanvas() },
    ...overrides
  };
  vm.createContext(context);
  vm.runInContext(renderer, context, { filename: 'certificate-renderer.js' });
  return context;
}
const forbidden = /PREVIEW|NOT VALID|SIMULATED|TEST DATA|TEST CERTIFICATE/i;

test('manual certificate form permits a non-member with name and course only', () => {
  assert.match(source, /id="ra-manual-link-account" type="checkbox"/);
  assert.match(source, /id="ra-manual-username"[^>]*disabled/);
  assert.match(source, /manualLinkToggle\?\.checked\?manualUsername\.value\.trim\(\):''/);
  assert.match(source, /reason=\$\('#ra-manual-reason',root\)\.value\.trim\(\)\|\|'صدور دستی توسط مدیر'/);
  assert.match(source, /id="ra-manual-score-enabled" type="checkbox">/);
  assert.match(source, /id="ra-manual-score"[^>]*disabled/);
  assert.match(source, /id="ra-manual-hours-enabled" type="checkbox">/);
});

test('legacy relative logo paths resolve to the bundled logo inside /academy/', () => {
  const api = loadRenderer();
  for (const value of ['assets/puttclub_logo.webp', '/source/assets/puttclub_logo.webp', 'source/assets/puttclub_logo.webp', 'assets/puttclub_certificate_logo.webp', '/source/assets/puttclub_certificate_logo.webp', 'https://panel.puttclub.ir/source/assets/puttclub_logo.webp']) {
    assert.equal(api.certificateLogoSource(value), 'bundled-logo.webp', value);
  }
  assert.equal(api.certificateLogoSource('https://example.com/custom-logo.png'), 'https://example.com/custom-logo.png');
  assert.equal(api.certificateLogoSource('data:image/webp;base64,AAAA'), 'data:image/webp;base64,AAAA');
  assert.equal(api.certificateModel(cert).logoUrl, 'bundled-logo.webp');
  assert.equal(api.certificateSignatureSource('assets/puttclub_elham_signature.webp', 0), 'bundled-elham-signature.webp');
  assert.equal(api.certificateSignatureSource('/source/assets/puttclub_babak_signature.webp', 1), 'bundled-babak-signature.webp');
  assert.equal(api.certificateSignatureSource('', 0), '');
});

test('exam certificate uses record-backed score, ID, date and matching attempt duration', () => {
  const api = loadRenderer();
  const model = api.certificateModel(cert);
  assert.equal(model.holder, 'Babak Moradvand');
  assert.equal(model.courseName, cert.course_name);
  assert.equal(model.score, 92);
  assert.equal(model.hours, 2);
  assert.equal(model.certId, cert.cert_id);
  assert.equal(model.issuedAt, cert.issued_at);
  assert.equal(model.verifyUrl, course.certificate.verifyBaseUrl + cert.cert_id);
});

test('legacy Persian completion titles render in English without changing custom award titles', async () => {
  const api = loadRenderer();
  for (const legacy of ['گواهی پایان دوره', '  گواهی‌ پایان دوره  ', 'گواهینامه پایان دوره', 'گواهی پایان آموزش']) {
    const model = api.certificateModel(cert, { certConfig: { title: legacy } });
    assert.equal(model.title, 'Certificate of Completion');
    assert.match(api.certificateHtml(model), /Certificate of Completion/);
    const manualRecord = { ...cert, issue_type: 'manual', award_title: legacy };
    const svg = await api.certificateSvgData(manualRecord, cert.cert_id);
    assert.match(svg, /Certificate of Completion/);
    assert.ok(!svg.includes(legacy));
    const manual = api.certificateModel(manualRecord);
    assert.equal(manual.title, 'Certificate of Completion');
  }
  assert.equal(api.certificateModel({ ...cert, issue_type: 'manual', award_title: 'Instructor Award' }).title, 'Instructor Award');
  assert.equal(api.certificateModel(cert, { certConfig: { title: 'گواهی مربیگری' } }).title, 'گواهی مربیگری');
});

test('Level 1 rules certificates always show the fixed three-hour course duration', async () => {
  const api = loadRenderer();
  const level = { ...cert, course_id: 'puttclub-level-1-rules' };
  for (const record of [
    { ...level, issue_type: 'manual', hours: null, display_fields: { hours: false } },
    { ...level, issue_type: 'manual', hours: 24, display_fields: { hours: true } },
    { ...level, issue_type: 'exam', hours: 1 },
    { ...level, issue_type: 'exam', hours: null }
  ]) {
    const model = api.certificateModel(record);
    assert.equal(model.hours, 3);
    assert.match(api.certificateHtml(model), /3 HOURS/);
    const svg = await api.certificateSvgData(record, record.cert_id);
    assert.match(svg, /3 HOURS/);
  }
  assert.equal(api.certificateModel({ ...cert, issue_type: 'manual', hours: null, display_fields: { hours: false } }).hours, null);
  assert.equal(api.certificateModel({ ...cert, issue_type: 'manual', hours: 4, display_fields: { hours: true } }).hours, 4);
  assert.equal(api.formatCertificateHours(1), '1 HOUR');
  assert.equal(api.formatCertificateHours(1.5), '1.5 HOURS');
  assert.equal(api.formatCertificateHours(null), '—');
  assert.match(source, /COURSE DURATION \(HOURS\)/);
  assert.match(source, /Times New Roman/);
  assert.doesNotMatch(source, /COURSE TIME \(MIN\.\)/);
});

test('issued certificate HTML matches the reference structure and contains no test wording', () => {
  const api = loadRenderer();
  const html = api.certificateHtml(api.certificateModel(cert));
  assert.match(html, /ra-certificate-wrap/);
  assert.match(html, /Certificate of Completion/);
  assert.match(html, /Babak Moradvand/);
  assert.match(html, /92%/);
  assert.match(html, /2 HOURS/);
  assert.match(html, /21 OCT 2026/);
  assert.match(html, /7d2f0f84-8d65-4f2f-9a51-0f8f3f0f9a11/);
  assert.match(html, /Elham Talebi/);
  assert.match(html, /Babak Moradvand/);
  assert.match(html, /SCAN TO VERIFY/);
  assert.match(html, /data-qr="https:\/\/puttclub\.ir\/certificate\.html\?c=/);
  assert.equal((html.match(/ra-cert-meta-box/g) || []).length, 4);
  assert.equal((html.match(/ra-signatures/g) || []).length, 1);
  assert.match(html, /class="ra-cert-signature-image" src="signature-elham\.webp"/);
  assert.match(html, /class="ra-cert-signature-image" src="signature-babak\.webp"/);
  assert.match(html, /PUTT CLUB GOLF ACADEMY/);
  assert.doesNotMatch(html, forbidden);
});

test('manual certificate omits disabled score and hours instead of inventing values', () => {
  const api = loadRenderer();
  const manual = { ...cert, issue_type: 'manual', award_title: 'Certificate of Recognition', score: 88, hours: 24, display_fields: { score: false, hours: false } };
  const model = api.certificateModel(manual);
  assert.equal(model.score, null);
  assert.equal(model.hours, null);
  assert.equal(model.scoreLabel, 'EVALUATION SCORE');
  const html = api.certificateHtml(model);
  assert.match(html, /Certificate of Recognition/);
  assert.match(html, /—/);
  assert.doesNotMatch(html, /88%|24\.00 H/);
  assert.doesNotMatch(html, forbidden);
});

test('duration is omitted when there is no valid matching attempt', () => {
  const api = loadRenderer({ attempts: [{ ...attempt, finished_at: '2026-10-21T09:00:00.000Z' }] });
  assert.equal(api.certificateModel(cert).hours, null);
  const noAttempt = loadRenderer({ attempts: [] });
  assert.equal(noAttempt.certificateModel(cert).hours, null);
});

test('certificate text is escaped and missing values remain blank markers', () => {
  const api = loadRenderer();
  const html = api.certificateHtml(api.certificateModel({ ...cert, holder_name: '<script>alert(1)</script>', score: null, issued_at: null }));
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /—/);
  assert.doesNotMatch(html, forbidden);
});

test('admin design preview uses the same renderer without test or simulated wording', () => {
  const api = loadRenderer();
  const html = api.certificateDesignPreview();
  assert.match(html, /ra-certificate-wrap/);
  assert.match(html, /ra-cert-qr-placeholder/);
  assert.doesNotMatch(html, forbidden);
});

test('landscape PNG renderer draws the supplied background, QR, signatures and real fields', () => {
  const api = loadRenderer();
  const canvas = api.certificateCanvas(cert, cert.cert_id, 'landscape');
  assert.equal(canvas.width, 1600);
  assert.equal(canvas.height, 1120);
  assert.equal(canvas.ctx.calls.images.length, 4, 'background, logo and both real signatures must be drawn');
  const backgroundDraw = canvas.ctx.calls.images[0];
  assert.equal(backgroundDraw.length, 5);
  assert.ok(Math.abs(backgroundDraw[3] / backgroundDraw[4] - 1491 / 1055) < 0.000001, 'background aspect ratio must be preserved');
  const text = canvas.ctx.calls.text.join('\n');
  assert.match(text, /Babak Moradvand/);
  assert.match(text, /The Putt Club Level 1 online Rules exam/);
  assert.match(text, /92%/);
  assert.match(text, /2 HOURS/);
  assert.match(text, /21 OCT 2026/);
  assert.match(text, /7d2f0f84-8d65-4f2f-9a51-0f8f3f0f9a11/);
  assert.ok(canvas.ctx.calls.rects.length > 100, 'QR modules must be drawn');
  assert.ok(canvas.ctx.calls.images.length >= 3, 'both signature images must be drawn');
  assert.match(source, /drawCertificateLogo\(ctx,m\.logoUrl,800,136,112\)/);
  assert.match(source, /center\('PUTT CLUB GOLF ACADEMY',216,26,dark/);
  assert.match(source, /drawCertificateSignature\(ctx,580,850,330,0,m\.signer1Signature\)/);
  assert.match(source, /drawCertificateSignature\(ctx,1020,850,330,1,m\.signer2Signature\)/);
  assert.match(source, /ctx\.moveTo\(415,900\);ctx\.lineTo\(745,900\)/);
  assert.match(source, /paintCertificateText\(ctx,name,x,928,330,dark/);
  assert.match(source, /paintCertificateText\(ctx,role,x,954,330,'#665c43'/);
  assert.ok(!canvas.ctx.calls.text.includes('P'), 'synthetic P emblem must not be drawn');
  assert.doesNotMatch(text, forbidden);
});

test('print-resolution PNG renderer scales the whole sheet without changing layout', () => {
  const api = loadRenderer();
  const canvas = api.certificateCanvas(cert, cert.cert_id, 'landscape', 3);
  assert.equal(canvas.width, 4800);
  assert.equal(canvas.height, 3360);
  assert.equal(canvas.ctx.calls.images.length, 4);
});

test('vector SVG export embeds the paper relief through the printed ink and both signatures', async () => {
  const api = loadRenderer();
  const svg = await api.certificateSvgData(cert, cert.cert_id);
  assert.match(svg, /<svg[^>]*viewBox="0 0 1600 1120"/);
  assert.match(svg, /certificate-background/);
  assert.match(svg, /filter id="certificate-paper-ink"/);
  assert.match(svg, /<g filter="url\(#certificate-paper-ink\)">/);
  assert.match(svg, /feBlend in="ink" in2="paperInk" mode="multiply"/);
  assert.match(svg, /feFuncA type="linear" slope="\.32"/);
  assert.match(svg, /feComposite in="paperPrinted" in2="SourceAlpha" operator="in"/);
  assert.match(svg, /fill-opacity=".14"/);
  assert.match(svg, /preserveAspectRatio="xMidYMid meet"/);
  assert.doesNotMatch(svg, /certificate-emboss/);
  assert.match(source, /function certificateReliefTexture/);
  assert.match(source, /function certificateCompositeInk/);
  assert.match(source, /destination-in/);
  assert.match(source, /hard-light/);
  assert.match(source, /ctx\.globalAlpha=\.32;ctx\.drawImage\(layer\.paper/);
  assert.match(svg, /signature-elham\.webp/);
  assert.match(svg, /signature-babak\.webp/);
  assert.match(svg, /<circle cx="800" cy="136" r="56"\/>/);
  assert.match(svg, /x="744" y="80" width="112" height="112"/);
  assert.match(svg, /<text x="800" y="216"[^>]*>PUTT CLUB GOLF ACADEMY<\/text>/);
  assert.match(svg, /x1="415" y1="900" x2="745" y2="900"/);
  assert.match(svg, /x1="855" y1="900" x2="1185" y2="900"/);
  assert.match(svg, /x="580" y="928"/);
  assert.match(svg, /x="1020" y="928"/);
  assert.match(svg, /x="580" y="954"/);
  assert.match(svg, /x="1020" y="954"/);
  assert.match(svg, /fill="#08452d"/);
  assert.match(svg, /fill="#10271c"/);
  assert.match(svg, /Babak Moradvand/);
  assert.ok(svg.indexOf('</g><rect x="432"') > svg.indexOf('SCAN TO VERIFY'), 'QR and gold rule stay outside the textured ink group');
  assert.doesNotMatch(svg, forbidden);
});

test('print PDF is a single image-only A4 landscape sheet', async () => {
  const api = loadRenderer();
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const blob = api.certificatePdfFromJpeg(jpeg, 4800, 3360);
  assert.equal(blob.type, 'application/pdf');
  const pdf = Buffer.from(await blob.arrayBuffer()).toString('latin1');
  assert.match(pdf, /^%PDF-1\.4/);
  assert.match(pdf, /\/Type \/Catalog/);
  assert.match(pdf, /\/Count 1/);
  assert.match(pdf, /\/MediaBox \[0 0 841\.89 595\.28\]/);
  assert.match(pdf, /\/Subtype \/Image/);
  assert.match(pdf, /\/Width 4800 \/Height 3360/);
  assert.match(pdf, /\/Filter \/DCTDecode/);
  assert.doesNotMatch(pdf, /\/Font/);
});

test('preview cache and PNG export use the same canvas renderer', async () => {
  const api = loadRenderer();
  const first = await api.certificateImageData(cert, cert.cert_id, 'landscape');
  const second = await api.certificateImageData(cert, cert.cert_id, 'landscape');
  assert.equal(first, 'data:image/png;base64,synthetic');
  assert.equal(second, first);
  assert.equal(api.certificateImageCache.size, 1);
  const printReady = await api.certificateImageData(cert, cert.cert_id, 'landscape', 3);
  assert.equal(printReady, first);
  assert.equal(api.certificateImageCache.size, 2);
});

test('certificate CSS keeps one responsive reference-matched renderer', () => {
  assert.match(source, /\.ra-certificate-wrap\{[^}]*container-type:inline-size/);
  assert.match(source, /\.ra-certificate\{[^}]*aspect-ratio:10\/7/);
  assert.match(source, /puttclub_certificate_background\.webp/);
  assert.match(source, /background-size:contain/);
  assert.match(source, /paintCertificateText/);
  assert.match(source, /rgba\(255,252,244,\.14\)/);
  assert.match(source, /mix-blend-mode:multiply/);
  assert.match(source, /drop-shadow/);
  assert.match(source, /\.ra-cert-brand\{[^}]*margin-top:1\.125cqw/);
  assert.match(source, /\.ra-cert-title\{margin:\.075cqw 0 0;color:#08452d/);
  assert.match(source, /\.ra-signatures\{position:absolute;left:23\.625cqw;top:48\.25cqw/);
  assert.match(source, /<b>Certificate of Completion<\/b>/);
  assert.doesNotMatch(source, /<b>گواهی پایان دوره<\/b>/);
  assert.match(source, /#08452d/);
  assert.match(source, /#10271c/);
  assert.match(source, /#31493b/);
  assert.doesNotMatch(source, /puttclub_paper_texture\.webp/);
  assert.match(source, /\.ra-cert-signature-image/);
  assert.match(source, /\.ra-cert-meta-grid\{[^}]*grid-template-columns:repeat\(4/);
  assert.match(source, /data-download-cert-pdf=/);
  assert.match(source, /دانلود PDF چاپی/);
  assert.doesNotMatch(source, /data-print/);
  assert.doesNotMatch(source, /\.ra-cert-verified\{/);
});
