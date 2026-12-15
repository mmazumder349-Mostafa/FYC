import { put, del } from '@vercel/blob';
import { readItems, writeItem, verifyToken, parseBody, makeId, serverReady } from './_lib.js';
import { SEED_EXAMS, SEED_MOCK_SETS, SEED_GALLERY, SEED_ARTICLES, SEED_PAYMENT_SETTINGS } from './_seed.js';

/**
 * Site content: public gallery, articles, exams, mock tests and payment numbers.
 * GET returns all public content (stored lists merged with seed defaults).
 * POST handles admin actions after checking the signed admin token.
 */
function contentFrom(items) {
  return {
    gallery: Array.isArray(items.gallery) ? items.gallery : SEED_GALLERY,
    articles: Array.isArray(items.articles) ? items.articles : SEED_ARTICLES,
    exams: Array.isArray(items.exams) ? items.exams : SEED_EXAMS,
    mockSets: Array.isArray(items.mockSets) ? items.mockSets : SEED_MOCK_SETS,
    paymentSettings: items.paymentSettings && typeof items.paymentSettings === 'object' ? items.paymentSettings : SEED_PAYMENT_SETTINGS,
  };
}

/** Accept an https image URL or a compressed data URL (max ~3.6 MB). */
function validImage(value) {
  const text = String(value || '');
  if (/^https:\/\//.test(text) && text.length < 600) return text;
  if (/^data:image\/(jpeg|png|webp);base64,/.test(text) && text.length < 3_600_000) return text;
  return '';
}

function cleanText(value, max) { return String(value || '').trim().slice(0, max); }
function bengaliDate(iso) {
  const date = iso ? new Date(`${iso}T00:00:00Z`) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const digits = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
  return `${digits(date.getUTCDate())} ${months[date.getUTCMonth()]} ${digits(date.getUTCFullYear())}`;
}

export default async function handler(req, res) {
  if (!serverReady) { res.status(503).json({ error: 'সার্ভার এখনো প্রস্তুত নয়।' }); return; }
  try {
    if (req.method === 'GET') {
      const items = await readItems();
      res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=300');
      res.status(200).json(contentFrom(items));
      return;
    }
    if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

    const body = parseBody(req);
    if (!verifyToken(body.token)) { res.status(401).json({ error: 'অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।' }); return; }

    const items = await readItems();
    const content = contentFrom(items);
    const action = body.action;
    let message = 'সংরক্ষণ হয়েছে।';

    if (action === 'gallery.create' || action === 'gallery.update') {
      const title = cleanText(body.title, 140);
      const caption = cleanText(body.caption, 600);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : new Date().toISOString().slice(0, 10);
      const slots = Math.min(12, Math.max(1, Number(body.slots) || 4));
      const images = (Array.isArray(body.images) ? body.images : []).map(validImage).filter(Boolean).slice(0, slots);
      if (title.length < 2) { res.status(400).json({ error: 'আইটেমের শিরোনাম লিখুন।' }); return; }
      if (action === 'gallery.create') {
        if (!images.length) { res.status(400).json({ error: 'অন্তত একটি ছবি যোগ করুন।' }); return; }
        const entry = { id: makeId('g'), title, caption, date, images, slots, event: Boolean(body.event) };
        content.gallery = [entry, ...content.gallery];
        message = 'গ্যালারিতে নতুন আইটেম যোগ হয়েছে।';
      } else {
        const index = content.gallery.findIndex((g) => g.id === body.id);
        if (index < 0) { res.status(404).json({ error: 'আইটেমটি পাওয়া যায়নি।' }); return; }
        const old = content.gallery[index];
        content.gallery[index] = { ...old, title, caption: caption || old.caption, date, slots: Math.max(slots, Array.isArray(body.images) ? images.length : 0), images: Array.isArray(body.images) ? images : old.images };
        message = 'গ্যালারি আইটেম আপডেট হয়েছে।';
      }
      await writeItem('gallery', content.gallery);
    } else if (action === 'gallery.addPhoto' || action === 'gallery.removePhoto') {
      const index = content.gallery.findIndex((g) => g.id === body.id);
      if (index < 0) { res.status(404).json({ error: 'আইটেমটি পাওয়া যায়নি।' }); return; }
      const entry = content.gallery[index];
      const slots = Math.max(1, Number(entry.slots) || 4);
      const images = Array.isArray(entry.images) ? [...entry.images] : [];
      if (action === 'gallery.addPhoto') {
        const image = validImage(body.image);
        if (!image) { res.status(400).json({ error: 'ছবিটি পড়া যায়নি বা অনেক বড়। অন্য ছবি বাছুন।' }); return; }
        if (images.length >= slots) { res.status(400).json({ error: 'এই আইটেমের সব ছবির জায়গা ভরা হয়ে গেছে।' }); return; }
        images.push(image);
        let stored = images;
        if (images.length === 1 || images.every((src) => src.startsWith('data:'))) {
          try {
            const uploaded = await uploadImages(entry.id, images);
            stored = uploaded;
          } catch { stored = images; }
        }
        content.gallery[index] = { ...entry, slots, images: stored };
        message = 'ছবি যোগ হয়েছে।';
      } else {
        const slot = Number(body.index);
        if (!Number.isInteger(slot) || slot < 0 || slot >= images.length) { res.status(400).json({ error: 'ছবিটি পাওয়া যায়নি।' }); return; }
        const removed = images[slot];
        images.splice(slot, 1);
        content.gallery[index] = { ...entry, slots, images };
        if (removed.startsWith('https://')) { try { await del(removed); } catch { /* ignore */ } }
        message = 'ছবি সরানো হয়েছে।';
      }
      await writeItem('gallery', content.gallery);
    } else if (action === 'gallery.delete') {
      const entry = content.gallery.find((g) => g.id === body.id);
      if (!entry) { res.status(404).json({ error: 'আইটেমটি পাওয়া যায়নি।' }); return; }
      const remaining = content.gallery.filter((g) => g.id !== body.id);
      await writeItem('gallery', remaining);
      for (const src of entry.images || []) { if (String(src).startsWith('https://')) { try { await del(src); } catch { /* ignore */ } } }
      content.gallery = remaining;
      message = 'আইটেমটি মুছে ফেলা হয়েছে।';
    } else if (action === 'article.create' || action === 'article.update') {
      const title = cleanText(body.title, 160);
      const summary = cleanText(body.summary, 400);
      const rawBody = Array.isArray(body.body) ? body.body : String(body.body || '').split(/\n\s*\n/);
      const paragraphs = rawBody.map((p) => cleanText(p, 4000)).filter(Boolean);
      const category = cleanText(body.category, 30) || 'সংবাদ';
      const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : new Date().toISOString().slice(0, 10);
      const titleEn = cleanText(body.titleEn, 180);
      const galleryId = cleanText(body.galleryId, 80);
      if (title.length < 2) { res.status(400).json({ error: 'শিরোনাম লিখুন।' }); return; }
      if (!paragraphs.length) { res.status(400).json({ error: 'অন্তত একটি অনুচ্ছেদ লিখুন।' }); return; }
      if (action === 'article.create') {
        const entry = { id: makeId('a'), title, titleEn, category, date, summary, body: paragraphs, galleryId };
        content.articles = [entry, ...content.articles];
        message = 'নতুন লেখা প্রকাশ হয়েছে।';
      } else {
        const index = content.articles.findIndex((a) => a.id === body.id);
        if (index < 0) { res.status(404).json({ error: 'লেখাটি পাওয়া যায়নি।' }); return; }
        const old = content.articles[index];
        content.articles[index] = { ...old, title, titleEn, category, date, summary, body: paragraphs, galleryId };
        message = 'লেখা আপডেট হয়েছে।';
      }
      await writeItem('articles', content.articles);
    } else if (action === 'article.delete') {
      const remaining = content.articles.filter((a) => a.id !== body.id);
      await writeItem('articles', remaining);
      content.articles = remaining;
      message = 'লেখাটি মুছে ফেলা হয়েছে।';
    } else if (action === 'paymentSettings.update') {
      const bkash = cleanText(body.bkash, 20);
      const nagad = cleanText(body.nagad, 20);
      content.paymentSettings = { bkash, nagad };
      await writeItem('paymentSettings', content.paymentSettings);
      message = 'পেমেন্ট নম্বর সংরক্ষণ হয়েছে।';
    } else {
      res.status(400).json({ error: 'Unknown action' });
      return;
    }

    res.status(200).json({ message, content });
  } catch (error) {
    res.status(500).json({ error: error.message || 'সার্ভারে সমস্যা হয়েছে।' });
  }
}

/** Move data-URL photos of a gallery item to Vercel Blob and return public URLs. */
async function uploadImages(entryId, images) {
  const out = [];
  for (let i = 0; i < images.length; i += 1) {
    const src = images[i];
    if (src.startsWith('https://')) { out.push(src); continue; }
    const match = src.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);
    if (!match) { out.push(src); continue; }
    const buffer = Buffer.from(match[2], 'base64');
    const blob = await put(`gallery/${entryId}/${Date.now()}-${i}.jpg`, buffer, { access: 'public', contentType: 'image/jpeg', addRandomSuffix: true });
    out.push(blob.url);
  }
  return out;
}
