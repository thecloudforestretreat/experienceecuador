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

for (const form of document.querySelectorAll('main form')) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const status = form.querySelector('[data-done]');
    status.textContent = status.dataset.done;
    form.reset();
  });
}
