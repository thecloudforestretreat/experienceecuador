const chat = document.querySelector('#chat');
const photo = document.querySelector('#photo');

for (const button of document.querySelectorAll('[data-chat]')) {
  button.addEventListener('click', () => chat.showModal());
}

for (const button of document.querySelectorAll('[data-photo]')) {
  button.addEventListener('click', () => {
    const image = photo.querySelector('img');
    image.src = button.dataset.photo;
    image.alt = button.querySelector('img').alt;
    photo.showModal();
  });
}

for (const form of document.querySelectorAll('main form')) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const status = form.querySelector('[data-done]');
    status.textContent = status.dataset.done;
    form.reset();
  });
}
