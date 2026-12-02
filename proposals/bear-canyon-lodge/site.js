const chat = document.querySelector('#chat');
const photo = document.querySelector('#photo');
const hero = document.querySelector('.hero');
const floatingChat = document.querySelector('.float');

if ('IntersectionObserver' in window && floatingChat && hero) {
  const observer = new IntersectionObserver(([entry]) => {
    floatingChat.hidden = entry.isIntersecting;
  });
  observer.observe(hero);
}

for (const button of document.querySelectorAll('[data-chat]')) {
  button.addEventListener('click', () => chat.showModal());
}

for (const button of document.querySelectorAll('[data-photo]')) {
  button.addEventListener('click', () => {
    const image = photo.querySelector('img');
    const thumbnail = button.querySelector('img');
    image.src = thumbnail.currentSrc || thumbnail.src;
    image.alt = thumbnail.alt;
    photo.showModal();
  });
}

for (const form of document.querySelectorAll('[data-inquiry]')) {
  const intent = form.querySelector('[data-intent]');
  const tripFields = form.querySelector('[data-trip-fields]');
  const result = form.querySelector('[data-inquiry-result]');

  function updateFields() {
    const showTripFields = intent.value === 'stay' || intent.value === 'expedition';
    tripFields.hidden = !showTripFields;
    tripFields.disabled = !showTripFields;
    result.textContent = '';
  }

  intent.addEventListener('change', updateFields);
  form.addEventListener('submit', event => {
    event.preventDefault();
    result.textContent = intent.selectedOptions[0].dataset.result;
  });
  updateFields();
  form.querySelector('button[type="submit"]').disabled = false;
}
