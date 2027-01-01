const video = document.querySelector('#video');
const studio = document.querySelector('#studio');
const filtersSection = document.querySelector('.filters');
const changeFilterButton = document.querySelector('#changeFilter');
const liveOverlay = document.querySelector('#liveOverlay');
const placeholder = document.querySelector('#placeholder');
const canvas = document.querySelector('#photoCanvas');
const result = document.querySelector('#result');
const resultImage = document.querySelector('#resultImage');
const startButton = document.querySelector('#startCamera');
const switchButton = document.querySelector('#switchCamera');
const saveButton = document.querySelector('#savePhoto');
const shareButton = document.querySelector('#sharePhoto');
const retakeButton = document.querySelector('#retakePhoto');
const cameraActions = document.querySelector('#cameraActions');
const cameraHint = document.querySelector('#cameraHint');
const studioTitle = document.querySelector('#studioTitle');
let stream = null;
let facingMode = 'user';
let selectedFilter = 1;
let photoBlob = null;
let photoUrl = null;

const filterPaths = {1: 'assets/filtro-1.png', 2: 'assets/filtro-2.png'};

document.querySelectorAll('.filter-card').forEach(button => {
  button.addEventListener('click', () => {
    selectedFilter = Number(button.dataset.filter);
    document.querySelectorAll('.filter-card').forEach(card => {
      const active = card === button;
      card.classList.toggle('selected', active);
      card.setAttribute('aria-pressed', String(active));
    });
    liveOverlay.src = filterPaths[selectedFilter];
    studioTitle.textContent = `Seu momento, com o Filtro ${selectedFilter}`;
    studio.hidden = false;
    result.hidden = true;
    cameraActions.hidden = false;
    cameraHint.hidden = false;
    startButton.textContent = 'Tirar foto';
    photoBlob = null;
    if (photoUrl) { URL.revokeObjectURL(photoUrl); photoUrl = null; }
    studio.scrollIntoView({behavior: 'smooth', block: 'start'});
    openCamera();
  });
});

async function openCamera() {
  try {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {facingMode: {ideal: facingMode}, width: {ideal: 1080}, height: {ideal: 1920}}
    });
    video.srcObject = stream;
    await video.play();
    video.style.transform = facingMode === 'user' ? 'scaleX(-1)' : 'none';
    placeholder.hidden = true;
    startButton.textContent = 'Tirar foto';
    switchButton.disabled = false;
    cameraHint.textContent = 'Dica: toque em “Tirar foto” quando estiver tudo pronto.';
  } catch (error) {
    cameraHint.textContent = 'Não foi possível abrir a câmera. Verifique a permissão do navegador e tente novamente.';
    startButton.textContent = 'Tentar novamente';
  }
}

function capturePhoto() {
  if (!stream || !video.videoWidth) return;
  const width = 1080;
  const height = 1920;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const sourceRatio = video.videoWidth / video.videoHeight;
  const targetRatio = width / height;
  let sx = 0, sy = 0, sw = video.videoWidth, sh = video.videoHeight;
  if (sourceRatio > targetRatio) {
    sw = video.videoHeight * targetRatio;
    sx = (video.videoWidth - sw) / 2;
  } else {
    sh = video.videoWidth / targetRatio;
    sy = (video.videoHeight - sh) / 2;
  }
  if (facingMode === 'user') {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
  if (facingMode === 'user') { ctx.setTransform(1, 0, 0, 1, 0, 0); }
  const overlay = new Image();
  overlay.onload = () => {
    ctx.drawImage(overlay, 0, 0, width, height);
    canvas.toBlob(blob => {
      if (!blob) return;
      photoBlob = blob;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      photoUrl = URL.createObjectURL(blob);
      resultImage.src = photoUrl;
      result.hidden = false;
      cameraActions.hidden = true;
      cameraHint.hidden = true;
      result.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 'image/jpeg', 0.94);
  };
  overlay.src = filterPaths[selectedFilter];
}

startButton.addEventListener('click', () => {
  if (stream && video.readyState >= 2) capturePhoto();
  else openCamera();
});
switchButton.addEventListener('click', async () => {
  facingMode = facingMode === 'user' ? 'environment' : 'user';
  await openCamera();
});

function downloadPhoto() {
  if (!photoBlob) return;
  const url = URL.createObjectURL(photoBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'foto-chiara-e-darlei.jpg';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
saveButton.addEventListener('click', downloadPhoto);
shareButton.addEventListener('click', async () => {
  if (!photoBlob) return;
  const file = new File([photoBlob], 'foto-chiara-e-darlei.jpg', {type: 'image/jpeg'});
  if (navigator.canShare && navigator.canShare({files: [file]})) {
    try { await navigator.share({files: [file], title: 'Chiara & Darlei'}); }
    catch (error) { if (error.name !== 'AbortError') downloadPhoto(); }
  } else {
    downloadPhoto();
    document.querySelector('#shareHint').textContent = 'A foto foi preparada para salvar. Depois, abra o Instagram ou WhatsApp e escolha a imagem na galeria do celular.';
  }
});
retakeButton.addEventListener('click', () => {
  result.hidden = true;
  cameraActions.hidden = false;
  cameraHint.hidden = false;
  startButton.textContent = 'Tirar foto';
  resultImage.removeAttribute('src');
  photoBlob = null;
  if (photoUrl) { URL.revokeObjectURL(photoUrl); photoUrl = null; }
});
changeFilterButton.addEventListener('click', () => {
  if (stream) { stream.getTracks().forEach(track => track.stop()); stream = null; }
  studio.hidden = true;
  filtersSection.scrollIntoView({behavior: 'smooth', block: 'start'});
});
window.addEventListener('pagehide', () => {
  if (stream) stream.getTracks().forEach(track => track.stop());
  if (photoUrl) URL.revokeObjectURL(photoUrl);
});
