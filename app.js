/*
  SUPABASE: cole a URL do projeto e a chave anon/public aqui.
  Nunca use a chave service_role no navegador.
*/
const SUPABASE_URL = "COLE_AQUI_A_URL_DO_SEU_PROJETO";
const SUPABASE_ANON_KEY = "COLE_AQUI_SUA_CHAVE_ANON_PUBLICA";
const BUCKET = "wedding-photos";

const $ = id => document.getElementById(id);
const video = $("camera");
const preview = $("photoPreview");
const overlay = $("filterOverlay");
const placeholder = $("cameraPlaceholder");
const liveTag = $("liveTag");
const canvas = $("exportCanvas");
const ctx = canvas.getContext("2d");

let stream = null;
let selectedFile = null;
let photoMode = "original";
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
  const visible = photoMode === "wedding";
  overlay.style.display = visible ? "block" : "none";
  liveTag.style.display = visible ? "block" : "none";
}

function choosePhotoMode(mode) {
  photoMode = mode;
  document.querySelectorAll(".mode-choice").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
  syncOverlay();
  setStatus(mode === "wedding"
    ? "Filtro do casamento ativado. A arte aparece na prévia da câmera."
    : "Modo foto original ativado. Nenhuma arte será adicionada.");
}

document.querySelectorAll(".mode-choice").forEach(button => {
  button.addEventListener("click", () => choosePhotoMode(button.dataset.mode));
});

function stopCamera() {
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
}

async function startCamera() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Este navegador não liberou a câmera. Abra pelo Live Server em localhost ou por HTTPS.");
    }
    stopCamera();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1600 } }
    });
    video.srcObject = stream;
    video.classList.add("mirror");
    await video.play();

    selectedFile = null;
    placeholder.style.display = "none";
    preview.style.display = "none";
    video.style.display = "block";
    $("capturePhoto").disabled = false;
    $("downloadPhoto").disabled = true;
    $("sharePhoto").disabled = true;
    $("savePhoto").disabled = true;
    syncOverlay();
    setStatus("Câmera aberta! Escolha o estilo e toque em Tirar foto.");
  } catch (error) {
    console.error("Erro ao abrir câmera:", error);
    setStatus(error.message || "Não foi possível abrir a câmera. Confira a permissão do Safari para a câmera.", true);
  }
}

$("startCamera").addEventListener("click", startCamera);

function showSelectedPhoto(file) {
  selectedFile = file;
  stopCamera();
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

function drawWeddingOverlay(target, width, height) {
  target.save();
  target.scale(width / 600, height / 900);
  target.strokeStyle = "#d7b65e";
  target.lineWidth = 1.7;
  target.globalAlpha = .98;
  const paths = [
    "M48 170V70H150 M450 70H552V170 M48 730V830H150 M450 830H552V730",
    "M72 188 C90 150 108 145 125 110 C122 145 105 174 72 188 M528 188 C510 150 492 145 475 110 C478 145 495 174 528 188",
    "M72 712 C90 750 108 755 125 790 C122 755 105 726 72 712 M528 712 C510 750 492 755 475 790 C478 755 495 726 528 712"
  ];
  paths.forEach(path => target.stroke(new Path2D(path)));
  target.fillStyle = "#d7a500";
  target.textAlign = "center";
  target.font = "22px Arial";
  target.fillText("09/01/2027", 300, 105);
  target.font = "italic 25px Georgia";
  target.fillText("Chiara & Darlei", 300, 795);
  target.fillStyle = "rgba(91, 97, 76, 0.58)";
  target.beginPath();
  target.roundRect(190, 808, 220, 30, 15);
  target.fill();
  target.fillStyle = "#ffffff";
  target.font = "bold 10px Arial";
  target.letterSpacing = "2px";
  target.fillText("FILTRO DO CASAMENTO", 300, 827);
  target.letterSpacing = "0px";
  target.restore();
}

async function makeFinalBlob() {
  let source;
  let width;
  let height;

  if (selectedFile) {
    source = preview;
    await source.decode();
    width = source.naturalWidth;
    height = source.naturalHeight;
  } else if (stream && video.videoWidth) {
    source = video;
    width = video.videoWidth;
    height = video.videoHeight;
  } else {
    throw new Error("Primeiro tire uma foto ou escolha uma imagem da galeria.");
  }

  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);

  if (!selectedFile && video.classList.contains("mirror")) {
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, 0, 0, width, height);
    ctx.restore();
  } else {
    ctx.drawImage(source, 0, 0, width, height);
  }

  if (photoMode === "wedding") drawWeddingOverlay(ctx, width, height);

  return new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .92));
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
choosePhotoMode("wedding");
loadGallery();
window.addEventListener("beforeunload", stopCamera);
