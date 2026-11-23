document.getElementById('contactForm').addEventListener('submit', function (e) {
  e.preventDefault();

  const nama = document.getElementById('nama').value;
  const fokus = document.getElementById('fokus').value;
  const msg = document.getElementById('formMessage');

  msg.textContent = `Terima kasih, ${nama}! Permintaan konsultasi untuk fokus "${fokus}" telah tercatat.`;
  this.reset();
});