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


function isLandscapeDevice() {
  return window.matchMedia('(orientation: landscape)').matches;
}

function updateCameraOrientation() {
  const sourceIsLandscape = video.videoWidth > video.videoHeight;
  const deviceIsLandscape = isLandscapeDevice();
  const rotate = sourceIsLandscape && !deviceIsLandscape;
  video.classList.toggle('rotate-camera', rotate);
  video.classList.toggle('mirror-camera', facingMode === 'user');
  video.classList.toggle('landscape-device', deviceIsLandscape);
}

async function openCamera() {
  try {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: {ideal: facingMode},
        width: {ideal: 1920},
        height: {ideal: 1080},
        aspectRatio: {ideal: 16 / 9}
      }
    });
    video.srcObject = stream;
    await video.play();
    updateCameraOrientation();
    video.onloadedmetadata = updateCameraOrientation;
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
  if (!stream || !video.videoWidth || !video.videoHeight) return;

  const landscape = isLandscapeDevice();
  const width = landscape ? 1920 : 1080;
  const height = landscape ? 1080 : 1920;
  const sourceLandscape = video.videoWidth > video.videoHeight;
  const rotate = sourceLandscape && !landscape;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e9e5dc';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  if (facingMode === 'user') {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }

  if (rotate) {
    // Sensor entrega paisagem; gira para acompanhar o celular em pé.
    ctx.translate(width, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(video, 0, 0, height, width);
  } else {
    const scale = Math.min(width / video.videoWidth, height / video.videoHeight);
    const drawWidth = video.videoWidth * scale;
    const drawHeight = video.videoHeight * scale;
    ctx.drawImage(video, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
  }
  ctx.restore();

  const overlay = new Image();
  overlay.onload = () => {
    if (landscape) {
      ctx.save();
      ctx.translate(width, 0);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(overlay, 0, 0, height, width);
      ctx.restore();
    } else {
      ctx.drawImage(overlay, 0, 0, width, height);
    }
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
window.addEventListener('orientationchange', () => setTimeout(updateCameraOrientation, 250));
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
