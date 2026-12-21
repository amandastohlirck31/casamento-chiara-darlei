/*
  SUPABASE: cole a URL do projeto e a chave anon/public aqui.
  Nunca use a chave service_role no navegador.
*/
const SUPABASE_URL = "https://gvawevxemwuwqlzlluum.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tYgMGjabFYbuApfFIeoNTA_2cMU6Jkv";
const BUCKET = "wedding-photos";

const $ = id => document.getElementById(id);
const video = $("camera");
const preview = $("photoPreview");
const overlay = $("filterOverlay");
const placeholder = $("cameraPlaceholder");
const canvas = $("exportCanvas");
const ctx = canvas.getContext("2d");

let stream = null;
let selectedFile = null;
let photoMode = "wedding1";
let cameraFacing = "user";
let supabaseClient = null;

function setStatus(message, error = false) {
  $("status").textContent = message;
  $("status").style.color = error ? "#a13d35" : "var(--olive)";
}

function isSupabaseConfigured() {
  return SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("COLE_AQUI") &&
    SUPABASE_ANON_KEY.length > 30 &&
    !SUPABASE_ANON_KEY.includes("COLE_AQUI");
}

if (window.supabase && isSupabaseConfigured()) {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

function syncOverlay() {
  const visible = photoMode !== "original";
  overlay.style.display = visible ? "block" : "none";
  const artwork = $("filterArtwork");
  if (visible) artwork.src = photoMode === "wedding2" ? "assets/filtro-2.png" : "assets/filtro-1.png";
}

function choosePhotoMode(mode) {
  photoMode = mode;
  document.querySelectorAll(".mode-choice").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
  syncOverlay();
  const messages = {
    wedding1: "Arte floral clássica selecionada.",
    wedding2: "Arte floral romântica selecionada.",
    original: "Foto original selecionada. Nenhuma arte será adicionada."
  };
  setStatus(messages[mode] || "Opção selecionada.");
}

document.querySelectorAll(".mode-choice").forEach(button => {
  button.addEventListener("click", () => choosePhotoMode(button.dataset.mode));
});

function stopCamera() {
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
}

async function startCamera(facing = cameraFacing) {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Este navegador não liberou a câmera. Abra o site por HTTPS e permita o acesso à câmera.");
    }
    stopCamera();
    cameraFacing = facing;
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facing },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    });
    const track = stream.getVideoTracks()[0];
    // Quando o aparelho oferece controle de zoom, solicita o nível neutro (1x).
    try {
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      if (caps.zoom && caps.zoom.min <= 1 && caps.zoom.max >= 1) {
        await track.applyConstraints({ advanced: [{ zoom: 1 }] });
      }
    } catch (_) { /* Alguns navegadores não expõem controle de zoom. */ }

    video.srcObject = stream;
    video.classList.toggle("mirror", facing === "user");
    await video.play();

    selectedFile = null;
    placeholder.style.display = "none";
    preview.style.display = "none";
    video.style.display = "block";
    $("cameraOptions").hidden = false;
    updateCameraChoice();
    $("capturePhoto").disabled = false;
    $("downloadPhoto").disabled = true;
    $("sharePhoto").disabled = true;
    $("savePhoto").disabled = true;
    syncOverlay();
    setStatus(facing === "user" ? "Câmera frontal ativada para selfie. Toque em Tirar foto." : "Câmera traseira ativada. Toque em Tirar foto.");
  } catch (error) {
    console.error("Erro ao abrir câmera:", error);
    setStatus(error.message || "Não foi possível abrir a câmera. Confira a permissão do Safari.", true);
  }
}

function updateCameraChoice() {
  const selfie = cameraFacing === "user";
  $("selfieCamera").classList.toggle("active", selfie);
  $("rearCamera").classList.toggle("active", !selfie);
  $("selfieCamera").setAttribute("aria-pressed", String(selfie));
  $("rearCamera").setAttribute("aria-pressed", String(!selfie));
}

$("startCamera").addEventListener("click", () => startCamera(cameraFacing));
$("selfieCamera").addEventListener("click", () => startCamera("user"));
$("rearCamera").addEventListener("click", () => startCamera("environment"));

// Permite fotografar tocando diretamente na prévia da câmera.
$("cameraStage").addEventListener("click", () => {
  if (stream && video.style.display === "block" && !$("capturePhoto").disabled) {
    $("capturePhoto").click();
  }
});

function showSelectedPhoto(file) {
  selectedFile = file;
  stopCamera();
  $("cameraOptions").hidden = true;
  preview.src = URL.createObjectURL(file);
  preview.onload = () => {
    placeholder.style.display = "none";
    preview.style.display = "block";
    video.style.display = "none";
    $("capturePhoto").disabled = true;
    $("downloadPhoto").disabled = false;
    $("sharePhoto").disabled = false;
    $("savePhoto").disabled = false;
    syncOverlay();
    setStatus("Foto carregada! Escolha foto original ou filtro do casamento.");
  };
}

$("galleryInput").addEventListener("change", event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    setStatus("Escolha um arquivo de imagem.", true);
    return;
  }
  if (file.size > 15 * 1024 * 1024) {
    setStatus("A foto deve ter até 15 MB.", true);
    return;
  }
  showSelectedPhoto(file);
  event.target.value = "";
});

const weddingArtworks = {
  wedding1: new Image(),
  wedding2: new Image()
};
weddingArtworks.wedding1.src = "assets/filtro-1.png";
weddingArtworks.wedding2.src = "assets/filtro-2.png";

async function drawWeddingOverlay(target, width, height) {
  if (photoMode === "original") return;
  const artwork = weddingArtworks[photoMode];
  if (!artwork.complete) {
    await new Promise((resolve, reject) => {
      artwork.onload = resolve;
      artwork.onerror = () => reject(new Error("Não foi possível carregar a arte escolhida."));
    });
  }
  target.drawImage(artwork, 0, 0, width, height);
}

async function makeFinalBlob() {
  let source;
  let sourceWidth;
  let sourceHeight;

  if (selectedFile) {
    source = preview;
    await source.decode();
    sourceWidth = source.naturalWidth;
    sourceHeight = source.naturalHeight;
  } else if (stream && video.videoWidth) {
    source = video;
    sourceWidth = video.videoWidth;
    sourceHeight = video.videoHeight;
  } else {
    throw new Error("Primeiro tire uma foto ou escolha uma imagem da galeria.");
  }

  // Mantém o arquivo vertical 9:16 sem ampliar nem cortar a imagem.
  // Se a câmera produzir outro formato, completa as laterais com fundo neutro.
  const outputWidth = 1080;
  const outputHeight = 1920;
  const scale = Math.min(outputWidth / sourceWidth, outputHeight / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const offsetX = (outputWidth - drawWidth) / 2;
  const offsetY = (outputHeight - drawHeight) / 2;

  canvas.width = outputWidth;
  canvas.height = outputHeight;
  ctx.fillStyle = "#25251f";
  ctx.fillRect(0, 0, outputWidth, outputHeight);
  ctx.save();
  if (!selectedFile && video.classList.contains("mirror")) {
    ctx.translate(outputWidth, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, offsetX, offsetY, drawWidth, drawHeight);
  } else {
    ctx.drawImage(source, offsetX, offsetY, drawWidth, drawHeight);
  }
  ctx.restore();

  await drawWeddingOverlay(ctx, outputWidth, outputHeight);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Não foi possível preparar a foto.")), "image/jpeg", .92));
}

$("capturePhoto").addEventListener("click", async () => {
  try {
    if (!stream || !video.videoWidth) {
      setStatus("Abra a câmera primeiro e permita o acesso quando o navegador perguntar.", true);
      return;
    }
    // Captura a imagem limpa. O filtro gráfico é aplicado na prévia/exportação,
    // para que a pessoa possa alternar entre original e arte até salvar.
    const width = video.videoWidth;
    const height = video.videoHeight;
    canvas.width = width;
    canvas.height = height;
    ctx.save();
    if (video.classList.contains("mirror")) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);
    ctx.restore();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .92));
    selectedFile = new File([blob], `chiara-darlei-captura-${Date.now()}.jpg`, { type: "image/jpeg" });
    preview.src = URL.createObjectURL(blob);
    await preview.decode();
    preview.style.display = "block";
    video.style.display = "none";
    placeholder.style.display = "none";
    $("cameraOptions").hidden = true;
    $("capturePhoto").disabled = true;
    $("downloadPhoto").disabled = false;
    $("sharePhoto").disabled = false;
    $("savePhoto").disabled = false;
    stopCamera();
    syncOverlay();
    setStatus("Foto pronta! Você ainda pode alternar entre original e filtro do casamento.");
  } catch (error) {
    console.error(error);
    setStatus(error.message || "Não foi possível capturar a foto.", true);
  }
});

async function downloadCurrentPhoto() {
  const blob = await makeFinalBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "memoria-chiara-darlei.jpg";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("downloadPhoto").addEventListener("click", async () => {
  try {
    await downloadCurrentPhoto();
    setStatus("Foto salva no dispositivo. ❤️");
  } catch (error) {
    setStatus(error.message, true);
  }
});

$("sharePhoto").addEventListener("click", async () => {
  try {
    const blob = await makeFinalBlob();
    const file = new File([blob], "memoria-chiara-darlei.jpg", { type: "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Chiara & Darlei", text: "Uma lembrança desse dia especial! ♥" });
    } else {
      await downloadCurrentPhoto();
      setStatus("A foto foi baixada. Agora você pode anexá-la ao Instagram ou WhatsApp.");
    }
  } catch (error) {
    if (error.name !== "AbortError") setStatus(error.message || "Não foi possível compartilhar.", true);
  }
});

$("savePhoto").addEventListener("click", async () => {
  if (!supabaseClient) {
    setStatus("O álbum compartilhado ainda não está conectado. Configure a URL e a chave pública do Supabase no app.js e execute supabase-schema.sql.", true);
    return;
  }
  try {
    $("savePhoto").disabled = true;
    setStatus("Enviando sua foto para o álbum...");
    const blob = await makeFinalBlob();
    const path = `${Date.now()}-${crypto.randomUUID()}.jpg`;
    const { error: uploadError } = await supabaseClient.storage
      .from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (uploadError) throw uploadError;

    const { data: publicData } = supabaseClient.storage.from(BUCKET).getPublicUrl(path);
    const caption = $("caption").value.trim();
    const { error: insertError } = await supabaseClient.from("photos").insert({
      image_url: publicData.publicUrl,
      storage_path: path,
      caption: caption || null
    });
    if (insertError) {
      await supabaseClient.storage.from(BUCKET).remove([path]);
      throw insertError;
    }
    $("caption").value = "";
    setStatus("Sua foto foi enviada para o álbum! Obrigado por compartilhar. ♥");
    await loadGallery();
  } catch (error) {
    console.error("Erro no envio:", error);
    setStatus(`Não foi possível enviar: ${error.message || "verifique a configuração do Supabase."}`, true);
  } finally {
    $("savePhoto").disabled = false;
  }
});

async function loadGallery() {
  if (!supabaseClient) {
    $("gallery").innerHTML = '<div class="empty-gallery">O álbum compartilhado aparecerá aqui depois que o Supabase for conectado.</div>';
    return;
  }
  const { data, error } = await supabaseClient
    .from("photos")
    .select("id,image_url,caption,created_at")
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) {
    $("gallery").innerHTML = '<div class="empty-gallery">Não foi possível carregar as fotos. Confira as políticas do banco de dados.</div>';
    return;
  }
  if (!data.length) {
    $("gallery").innerHTML = '<div class="empty-gallery">As primeiras lembranças aparecerão aqui. ✨</div>';
    return;
  }

  $("gallery").innerHTML = "";
  data.forEach(item => {
    const card = document.createElement("article");
    card.className = "gallery-item";
    const image = document.createElement("img");
    image.src = item.image_url;
    image.alt = "Foto compartilhada no casamento";
    card.appendChild(image);
    if (item.caption) {
      const caption = document.createElement("div");
      caption.className = "gallery-caption";
      caption.textContent = item.caption;
      card.appendChild(caption);
    }
    $("gallery").appendChild(card);
  });
}

$("refreshGallery").addEventListener("click", loadGallery);
choosePhotoMode("wedding1");
loadGallery();
window.addEventListener("beforeunload", stopCamera);
