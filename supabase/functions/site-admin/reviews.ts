// Called only after site-admin verifies the user's Auth token and admin_users membership.
export const reviewFields = 'id,book_id,book_title,name,email,review,review_en,review_original,created_at,approved,source,source_url,external_review_id,source_language,source_date,ai_translation_consent,is_duplicate';
const sources = new Set(['website','rokomari','facebook','bdbooks','goodreads','iqaamah']);
const languages = new Set(['bn','en','mixed']);
const PAGE_SIZE = 50;
function text(value: unknown, max: number, label: string, required = false): string | null {
  if (value != null && typeof value !== 'string') throw new Error('Invalid '+label+'.');
  const s = String(value ?? '').trim();
  if ((required && !s) || [...s].length > max) throw new Error('Invalid '+label+'.');
  return s || null;
}
export function reviewData(input: any) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Review data is required.');
  const book_id = text(input.book_id, 250, 'book ID', true);
  const name = text(input.name, 100, 'reviewer name', true);
  const review = text(input.review, 10000, 'review text', true);
  if ([...review!].length < 2) throw new Error('Review text must contain at least 2 characters.');
  const source = text(input.source, 50, 'source', true);
  if (!sources.has(source!)) throw new Error('Invalid review source.');
  const source_language = text(input.source_language, 10, 'source language');
  if (source_language && !languages.has(source_language)) throw new Error('Invalid source language.');
  const source_url = text(input.source_url, 4096, 'source URL');
  if (source_url) {
    let url: URL;
    try { url = new URL(source_url); } catch { throw new Error('Enter a complete source URL.'); }
    if (!['https:','http:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid source URL.');
  }
  const source_date = text(input.source_date, 10, 'source date');
  if (source_date && (!/^\d{4}-\d{2}-\d{2}$/.test(source_date) || !Number.isFinite(Date.parse(source_date)) || new Date(source_date).toISOString().slice(0,10)!==source_date)) throw new Error('Invalid source date.');
  const email = text(input.email, 320, 'email');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email.');
  return {
    book_id, book_title:text(input.book_title,1000,'book title'), name, email, review,
    review_en:text(input.review_en,10000,'English review'), source, source_url,
    external_review_id:text(input.external_review_id,1000,'external review ID'), source_language, source_date
  };
}
export async function manageReview(p: any, baseUrl: string, serviceKey: string, request = fetch) {
  if (!baseUrl || !serviceKey) throw new Error('Review administration is not configured.');
  const headers = {apikey:serviceKey, Authorization:'Bearer '+serviceKey, 'Content-Type':'application/json'};
  const url = new URL(baseUrl.replace(/\/$/,'')+'/rest/v1/book_reviews');
  url.searchParams.set('select',reviewFields);
  if (p.action === 'review-list') {
    if (typeof p.approved !== 'boolean') throw new Error('Invalid review status.');
    const page = Number(p.page ?? 0);
    if (!Number.isSafeInteger(page) || page < 0 || page > 100000) throw new Error('Invalid review page.');
    url.searchParams.set('approved','eq.'+p.approved);
    url.searchParams.set('order','created_at.desc,id.desc');
    url.searchParams.set('limit',String(PAGE_SIZE+1));
    url.searchParams.set('offset',String(page*PAGE_SIZE));
    const response = await request(url,{headers:{...headers,Prefer:'count=exact'}});
    if (!response.ok) throw new Error('Could not load reviews ('+response.status+').');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Invalid review list response.');
    const total = Number(response.headers.get('content-range')?.split('/')[1]);
    return {ok:true,items:rows.slice(0,PAGE_SIZE),hasMore:rows.length>PAGE_SIZE,total:Number.isFinite(total)?total:null,page};
  }
  if (!['review-save','review-delete'].includes(p.action)) throw new Error('Unknown review action.');
  const id = String(p.id??'');
  if (!/^[1-9]\d{0,18}$/.test(id) || typeof p.expectedApproved !== 'boolean') throw new Error('Invalid review ID or status.');
  url.searchParams.set('id','eq.'+id);
  // Do not overwrite/delete a row that has moved to another review queue.
  url.searchParams.set('approved','eq.'+p.expectedApproved);
  const deleting = p.action === 'review-delete';
  if (!deleting && typeof p.approved !== 'boolean') throw new Error('Invalid publication status.');
  const body = deleting ? undefined : JSON.stringify({...reviewData(p.data),approved:p.approved});
  const response = await request(url,{method:deleting?'DELETE':'PATCH',headers:{...headers,Prefer:'return=representation'},body});
  if (!response.ok) throw new Error('Could not '+(deleting?'delete':'save')+' review ('+response.status+'). Check the fields and retry.');
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length!==1) throw new Error('This review changed or was removed. Refresh the list and try again.');
  return {ok:true,item:rows[0]};
}
