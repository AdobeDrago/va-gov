/* eslint-disable */
/* global WebImporter */

/**
 * Parser: form
 * Source: https://www.va.gov/ — #homepage-newsletter-section form (GovDelivery signup)
 * Block rows (5 columns): Label | Type | Name | required | Placeholder (value for hidden)
 *   hidden inputs (utf8, topic_id), the visible field(s) from <va-text-input>,
 *   submit row from <va-button text>, then config rows: action | <URL>, method | post.
 * The source's hidden "email" input is a JS mirror of the visible email field, so it is
 * skipped when a visible field with the same name exists.
 */
const COLS = 5;

function row(values) {
  const r = values.slice(0, COLS);
  while (r.length < COLS) r.push('');
  return r;
}

function slug(text) {
  return (text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function parse(element, { document }) {
  const cells = [];

  // Visible fields (web components on the live page, plain inputs as fallback)
  const visible = [];
  element.querySelectorAll('va-text-input, va-textarea, input:not([type="hidden"]):not([type="submit"]), textarea').forEach((f) => {
    const tag = f.tagName.toLowerCase();
    const label = f.getAttribute('label') || f.getAttribute('aria-label') || f.getAttribute('placeholder') || '';
    let type = (f.getAttribute('type') || '').toLowerCase();
    if (tag === 'va-textarea' || tag === 'textarea') type = 'textarea';
    if (!type) type = f.getAttribute('autocomplete') === 'email' ? 'email' : 'text';
    const name = f.getAttribute('name') || (type === 'email' ? 'email' : slug(label));
    const required = f.hasAttribute('required') ? 'required' : '';
    const placeholder = f.getAttribute('placeholder') || '';
    if (!label && !name) return;
    visible.push({ label: label || name, type, name, required, placeholder });
  });
  const visibleNames = new Set(visible.map((v) => v.name));

  // Hidden inputs first (they are emitted as hidden <input>s by the block)
  element.querySelectorAll('input[type="hidden"]').forEach((input) => {
    const name = input.getAttribute('name');
    if (!name || visibleNames.has(name)) return;
    cells.push(row([name, 'hidden', name, '', input.getAttribute('value') || '']));
  });

  visible.forEach((v) => {
    cells.push(row([v.label, v.type, v.name, v.required, v.placeholder]));
  });

  // Submit
  const submit = element.querySelector('va-button, button[type="submit"], input[type="submit"], button');
  const submitText = (submit && (submit.getAttribute('text') || submit.getAttribute('value') || submit.textContent.trim())) || 'Sign up';
  cells.push(row([submitText, 'submit']));

  // Config rows
  const action = element.getAttribute('action');
  if (action) {
    const a = document.createElement('a');
    a.href = action;
    a.textContent = action;
    cells.push(row(['action', a]));
  }
  const method = (element.getAttribute('method') || '').toLowerCase();
  if (method === 'post') cells.push(row(['method', 'post']));

  const block = WebImporter.Blocks.createBlock(document, { name: 'form', cells });
  element.replaceWith(block);
}
