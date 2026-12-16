const CONFIG_KEYS = ['action', 'method', 'target'];
const INPUT_TYPES = ['text', 'email', 'tel', 'url', 'number', 'password', 'date', 'search'];

function cellValue(cell) {
  if (!cell) return '';
  const link = cell.querySelector('a');
  return (link ? link.getAttribute('href') : cell.textContent).trim();
}

function toName(text, index) {
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || `field-${index}`;
}

function uid(name) {
  return `form-${name}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildField({
  label, type, name, required, extra,
}, index) {
  const fieldName = name || toName(label, index);

  if (type === 'hidden') {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = fieldName;
    input.value = extra;
    return input;
  }

  if (type === 'submit' || type === 'button') {
    const button = document.createElement('button');
    button.type = 'submit';
    button.className = 'form-submit';
    button.textContent = label || 'Submit';
    if (name) button.name = name;
    return button;
  }

  const wrapper = document.createElement('div');
  wrapper.className = `form-field form-field-${type}`;
  const id = uid(fieldName);

  const labelEl = document.createElement('label');
  labelEl.setAttribute('for', id);
  labelEl.textContent = label;
  if (required) {
    const marker = document.createElement('span');
    marker.className = 'form-required';
    marker.textContent = ' (*Required)';
    labelEl.append(marker);
  }

  let control;
  if (type === 'textarea') {
    control = document.createElement('textarea');
  } else {
    control = document.createElement('input');
    control.type = INPUT_TYPES.includes(type) ? type : 'text';
    if (control.type === 'email') control.autocomplete = 'email';
  }
  control.id = id;
  control.name = fieldName;
  if (required) control.required = true;
  if (extra) control.placeholder = extra;

  const error = document.createElement('span');
  error.className = 'form-error';
  error.id = `${id}-error`;
  error.setAttribute('aria-live', 'polite');
  control.setAttribute('aria-describedby', error.id);
  control.addEventListener('invalid', () => {
    error.textContent = control.validationMessage;
    wrapper.classList.add('is-invalid');
  });
  control.addEventListener('input', () => {
    if (control.validity.valid) {
      error.textContent = '';
      wrapper.classList.remove('is-invalid');
    }
  });

  wrapper.append(labelEl, control, error);
  return wrapper;
}

export default function decorate(block) {
  const config = {};
  const fields = [];

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const first = cells[0]?.textContent.trim() || '';
    const key = first.toLowerCase();
    if (CONFIG_KEYS.includes(key) && cells.length > 1) {
      config[key] = cellValue(cells[1]);
      return;
    }
    const type = cells[1]?.textContent.trim().toLowerCase() || 'text';
    fields.push({
      label: first,
      type,
      name: cells[2]?.textContent.trim() || '',
      required: /^(required|yes|true)$/i.test(cells[3]?.textContent.trim() || ''),
      extra: cells[4]?.textContent.trim() || '',
    });
  });

  const form = document.createElement('form');
  form.className = 'form-form';
  if (config.action) form.action = config.action;
  form.method = /^post$/i.test(config.method || '') ? 'post' : 'get';
  if (config.target) form.target = config.target;

  const controls = document.createElement('div');
  controls.className = 'form-controls';
  fields.forEach((field, i) => {
    const el = buildField(field, i);
    if (el.tagName === 'INPUT') form.append(el);
    else controls.append(el);
  });

  if (!controls.querySelector('.form-submit')) {
    controls.append(buildField({ label: 'Submit', type: 'submit' }, fields.length));
  }
  form.append(controls);

  const status = document.createElement('p');
  status.className = 'form-status';
  status.setAttribute('role', 'status');
  form.append(status);

  form.addEventListener('submit', (e) => {
    if (!form.checkValidity()) {
      e.preventDefault();
      form.querySelector(':invalid')?.focus();
      return;
    }
    if (!config.action) {
      // no endpoint authored: keep the user on the page
      e.preventDefault();
      status.textContent = 'Thank you.';
      form.reset();
    }
  });

  block.replaceChildren(form);
}
