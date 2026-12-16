function pad(n) {
  return String(n).padStart(2, '0');
}

export default function decorate(block) {
  const ol = document.createElement('ol');
  ol.className = 'cards-numbered-list';
  // Safari drops list semantics from a list styled with list-style: none and display: grid
  ol.setAttribute('role', 'list');

  [...block.children].forEach((row, i) => {
    const li = document.createElement('li');
    li.className = 'cards-numbered-item';

    const number = document.createElement('span');
    number.className = 'cards-numbered-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = pad(i + 1);

    const body = document.createElement('div');
    body.className = 'cards-numbered-body';
    [...row.children].forEach((cell) => {
      while (cell.firstChild) body.append(cell.firstChild);
    });

    // first link is the item title; strip button decoration added by decorateButtons
    const titleLink = body.querySelector('a');
    if (titleLink) {
      titleLink.classList.remove('button', 'primary', 'secondary');
      titleLink.classList.add('cards-numbered-title');
      const container = titleLink.closest('p, h2, h3, h4, h5, h6');
      if (container) {
        container.classList.remove('button-container');
        container.classList.add('cards-numbered-heading');
      }
    }
    body.querySelectorAll('p:not(.cards-numbered-heading)').forEach((p) => p.classList.add('cards-numbered-description'));

    li.append(number, body);
    ol.append(li);
  });

  block.replaceChildren(ol);
}
