document.addEventListener('DOMContentLoaded', () => {
  const watermark = document.createElement('div');

  watermark.className = 'devik-watermark';
  watermark.textContent = '© Devik Chourasiya';

  document.body.appendChild(watermark);
});