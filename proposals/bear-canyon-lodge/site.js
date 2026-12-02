const chat = document.querySelector('#chat');
const photo = document.querySelector('#photo');

for (const button of document.querySelectorAll('[data-chat]')) {
  button.addEventListener('click', () => chat.showModal());
}

const photoButtons = [...document.querySelectorAll('[data-photo]')];
const photoImage = photo.querySelector('img');
const photoCaption = photo.querySelector('[data-photo-caption]');
let activePhoto = 0;

function showPhoto(index) {
  activePhoto = (index + photoButtons.length) % photoButtons.length;
  const button = photoButtons[activePhoto];
  const thumbnail = button.querySelector('img');
  const caption = button.closest('figure')?.querySelector('figcaption');
  photoImage.src = thumbnail.currentSrc || thumbnail.src;
  photoImage.alt = thumbnail.alt;
  photoCaption.textContent = `${activePhoto + 1} / ${photoButtons.length} — ${caption?.textContent || thumbnail.alt}`;
}

photoButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    showPhoto(index);
    photo.showModal();
  });
});

photo.querySelector('[data-photo-prev]').addEventListener('click', () => showPhoto(activePhoto - 1));
photo.querySelector('[data-photo-next]').addEventListener('click', () => showPhoto(activePhoto + 1));
photo.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showPhoto(activePhoto + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});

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
