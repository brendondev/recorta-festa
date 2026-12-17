import "./style.css";
import {
  createIcons,
  Scissors,
  CircleHelp,
  ShieldCheck,
  ImagePlus,
  ArrowUpRight,
  ArrowRight,
  Link2,
  Link2Off,
  SlidersHorizontal,
  ChevronDown,
  RotateCw,
  Image as ImageIcon,
  LayoutGrid,
  Flower2,
  Files,
  TriangleAlert,
  Lightbulb,
  Printer,
  Heart,
  X,
  CircleCheck,
  Share2,
  Download,
} from "lucide";
import { jsPDF } from "jspdf";
import { calculateLayout, cropRect, traceShape, PAPER } from "./layout.js";

const icons = {
  Scissors,
  CircleHelp,
  ShieldCheck,
  ImagePlus,
  ArrowUpRight,
  ArrowRight,
  Link2,
  Link2Off,
  SlidersHorizontal,
  ChevronDown,
  RotateCw,
  Image: ImageIcon,
  LayoutGrid,
  Flower2,
  Files,
  TriangleAlert,
  Lightbulb,
  Printer,
  Heart,
  X,
  CircleCheck,
  Share2,
  Download,
};
const $ = (id) => document.getElementById(id);
const iconize = () => createIcons({ icons });
const state = {
  source: null,
  name: "",
  shape: "rounded",
  width: 50,
  height: 50,
  radius: 3,
  locked: false,
  zoom: 1,
  px: 0.5,
  py: 0.5,
  grid: false,
  layout: null,
  readyFile: null,
  printUrls: [],
  rotation: 0,
};
let originalImage = null,
  loadingVersion = 0,
  generationId = 0;
const fmt = (n) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n);

function setError(message = "") {
  $("error").textContent = message;
  $("error").hidden = !message;
}
function invalidate() {
  generationId++;
  state.readyFile = null;
  state.printUrls.forEach(URL.revokeObjectURL);
  state.printUrls = [];
  $("print-root").replaceChildren();
}

function paintArtwork(ctx, pixelsPerMm, layout, page = null) {
  ctx.save();
  ctx.scale(pixelsPerMm, pixelsPerMm);
  if (page) {
    ctx.beginPath();
    ctx.rect(PAPER.margin, PAPER.margin, page.width, page.height);
    ctx.clip();
    ctx.translate(PAPER.margin - page.x, PAPER.margin - page.y);
  }
  traceShape(ctx, layout.width, layout.height, state.shape, state.radius * 10);
  ctx.save();
  ctx.clip();
  const crop = cropRect(
    state.source.width,
    state.source.height,
    layout.width,
    layout.height,
    state.zoom,
    state.px,
    state.py,
  );
  ctx.drawImage(
    state.source,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    0,
    0,
    layout.width,
    layout.height,
  );
  ctx.restore();
  if ($("outline").checked) {
    // Offset the stroke inward so the outer half is not lost at the image boundary.
    ctx.save();
    traceShape(
      ctx,
      layout.width,
      layout.height,
      state.shape,
      state.radius * 10,
    );
    ctx.clip();
    ctx.strokeStyle = "#8c8192";
    ctx.lineWidth = 0.32;
    ctx.setLineDash([1.1, 1.1]);
    traceShape(
      ctx,
      layout.width,
      layout.height,
      state.shape,
      state.radius * 10,
    );
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function renderPreview() {
  if (!state.source || !state.layout) return;
  const l = state.layout,
    mat = $("mat");
  const maxW = mat.clientWidth - 58,
    maxH = mat.clientHeight - 90;
  const scale = Math.min(maxW / l.width, maxH / l.height);
  const w = Math.max(1, l.width * scale),
    h = Math.max(1, l.height * scale);
  const canvas = $("preview");
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  canvas.parentElement.style.width = `${w}px`;
  canvas.parentElement.style.height = `${h}px`;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  paintArtwork(ctx, canvas.width / l.width, l);
  $("measure-w").textContent = `${fmt(state.width)} cm de largura`;
  $("measure-h").textContent =
    `${fmt(state.height)} cm de altura · tamanho depois de montar`;
  const overlay = $("grid-overlay");
  overlay.replaceChildren();
  overlay.hidden = !state.grid;
  if (state.grid)
    l.pages.forEach((p) => {
      const cell = document.createElement("div");
      cell.className = "grid-cell";
      cell.style.cssText = `left:${(p.x / l.width) * 100}%;top:${(p.y / l.height) * 100}%;width:${(p.width / l.width) * 100}%;height:${(p.height / l.height) * 100}%`;
      const number = document.createElement("span");
      number.textContent = p.number;
      cell.append(number);
      overlay.append(cell);
    });
}

function update() {
  invalidate();
  setError();
  state.width = Number($("width").value);
  state.height = Number($("height").value);
  state.radius = Number($("radius").value);
  state.zoom = Number($("zoom").value);
  state.px = Number($("position-x").value) / 100;
  state.py = Number($("position-y").value) / 100;
  $("radius-value").textContent = `${fmt(state.radius)} cm`;
  $("radius-row").hidden = state.shape !== "rounded";
  $("height").disabled = state.shape === "circle";
  $("size-hint").textContent =
    state.shape === "circle"
      ? "No redondo, largura e altura são iguais: é o diâmetro."
      : "Medida final do painel, depois de juntar as folhas.";
  $("prepare").disabled = true;
  try {
    state.layout = calculateLayout(
      state.width,
      state.height,
      $("cols").value,
      $("rows").value,
    );
  } catch (e) {
    state.layout = null;
    setError(e.message);
    $("finish-summary").textContent =
      "Ajuste as medidas ou a divisão para continuar.";
    $("sheet-summary").textContent = "Vamos ajustar a divisão";
    $("sheet-detail").textContent = e.message;
    $("quality").hidden = true;
    return;
  }
  if (!state.source) return;
  $("empty").hidden = true;
  $("art-stage").hidden = false;
  const l = state.layout;
  $("sheet-summary").textContent =
    `${l.pages.length} ${l.pages.length === 1 ? "folha A4" : "folhas A4"} para o seu painel`;
  $("sheet-detail").textContent =
    `${l.cols} na horizontal × ${l.rows} na vertical · ${fmt(state.width)} × ${fmt(state.height)} cm ao montar`;
  $("finish-summary").textContent =
    `${l.pages.length} ${l.pages.length === 1 ? "folha A4 pronta" : "folhas A4 prontas"} para formar um painel de ${fmt(state.width)} × ${fmt(state.height)} cm.`;
  const crop = cropRect(
    state.source.width,
    state.source.height,
    l.width,
    l.height,
    state.zoom,
    state.px,
    state.py,
  );
  const dpi = Math.round(crop.sw / (l.width / 25.4));
  $("quality").hidden = dpi >= 100 || state.name === "Exemplo de festa";
  $("quality").querySelector("span").textContent =
    `Neste tamanho, a imagem pode ficar desfocada (${dpi} dpi). Uma foto maior ou um painel menor melhora a impressão.`;
  $("prepare").disabled = false;
  renderPreview();
}

async function loadImage(fileOrUrl, name) {
  const version = ++loadingVersion;
  const isFile = fileOrUrl instanceof File;
  if (isFile && fileOrUrl.size > 35 * 1024 * 1024) {
    setError("Essa imagem é muito grande. Escolha uma imagem de até 35 MB.");
    return;
  }
  const url = isFile ? URL.createObjectURL(fileOrUrl) : fileOrUrl;
  try {
    const img = new window.Image();
    img.src = url;
    await img.decode();
    if (version !== loadingVersion) return;
    // Normalize orientation and limit decoded working size for mobile memory.
    const maxSize = 6000,
      scale = Math.min(
        1,
        maxSize / Math.max(img.naturalWidth, img.naturalHeight),
      );
    const normalized = document.createElement("canvas");
    normalized.width = Math.round(img.naturalWidth * scale);
    normalized.height = Math.round(img.naturalHeight * scale);
    normalized
      .getContext("2d")
      .drawImage(img, 0, 0, normalized.width, normalized.height);
    originalImage = normalized;
    state.source = normalized;
    state.rotation = 0;
    state.name = name;
    $("upload-title").textContent = name;
    $("upload-subtitle").textContent = "Toque aqui para trocar a imagem";
    $("zoom").value = 1;
    $("position-x").value = 50;
    $("position-y").value = 50;
    if (state.locked && state.shape !== "circle")
      $("height").value = (
        (Number($("width").value) * normalized.height) /
        normalized.width
      ).toFixed(1);
    update();
  } catch {
    setError(
      "Não conseguimos abrir essa imagem. Escolha uma foto JPG, PNG ou WebP. Se for HEIC, salve uma cópia como JPG no celular.",
    );
  } finally {
    if (isFile) URL.revokeObjectURL(url);
    $("upload").value = "";
  }
}

for (const id of ["cols", "rows"])
  for (let n = 1; n <= 16; n++) {
    const option = document.createElement("option");
    option.value = n;
    option.textContent = `${n} ${n === 1 ? "parte" : "partes"}`;
    $(id).append(option);
  }
$("upload").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) loadImage(file, file.name);
});
for (const id of ["demo", "empty-demo"])
  $(id).onclick = () =>
    loadImage(import.meta.env.BASE_URL + "exemplo.svg", "Exemplo de festa");
for (const name of ["dragenter", "dragover"])
  $("dropzone").addEventListener(name, (e) => {
    e.preventDefault();
    $("dropzone").classList.add("dragging");
  });
for (const name of ["dragleave", "drop"])
  $("dropzone").addEventListener(name, (e) => {
    e.preventDefault();
    $("dropzone").classList.remove("dragging");
    if (name === "drop" && e.dataTransfer.files[0])
      loadImage(e.dataTransfer.files[0], e.dataTransfer.files[0].name);
  });
document.querySelectorAll("[data-shape]").forEach(
  (button) =>
    (button.onclick = () => {
      state.shape = button.dataset.shape;
      document
        .querySelectorAll("[data-shape]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      if (state.shape === "circle") $("height").value = $("width").value;
      update();
    }),
);
for (const id of ["width", "height"])
  $(id).addEventListener("input", () => {
    if (state.shape === "circle") $("height").value = $("width").value;
    else if (state.locked && state.source) {
      if (id === "width")
        $("height").value = (
          (Number($("width").value) * state.source.height) /
          state.source.width
        ).toFixed(1);
      else
        $("width").value = (
          (Number($("height").value) * state.source.width) /
          state.source.height
        ).toFixed(1);
    }
    update();
  });
for (const id of [
  "radius",
  "zoom",
  "position-x",
  "position-y",
  "cols",
  "rows",
  "outline",
])
  $(id).addEventListener("input", update);
$("lock").onclick = () => {
  state.locked = !state.locked;
  $("lock").setAttribute("aria-pressed", String(state.locked));
  $("lock").innerHTML =
    `<i data-lucide="${state.locked ? "link-2" : "link-2-off"}"></i>`;
  iconize();
  if (state.locked && state.source && state.shape !== "circle")
    $("height").value = (
      (Number($("width").value) * state.source.height) /
      state.source.width
    ).toFixed(1);
  update();
};
$("rotate").onclick = () => {
  if (!originalImage) return;
  state.rotation = (state.rotation + 1) % 4;
  const odd = state.rotation % 2,
    canvas = document.createElement("canvas");
  canvas.width = odd ? originalImage.height : originalImage.width;
  canvas.height = odd ? originalImage.width : originalImage.height;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((state.rotation * Math.PI) / 2);
  ctx.drawImage(
    originalImage,
    -originalImage.width / 2,
    -originalImage.height / 2,
  );
  state.source = canvas;
  if (state.locked && state.shape !== "circle")
    $("height").value = (
      (Number($("width").value) * canvas.height) /
      canvas.width
    ).toFixed(1);
  update();
};
for (const [id, grid] of [
  ["view-art", false],
  ["view-grid", true],
])
  $(id).onclick = () => {
    state.grid = grid;
    $("view-art").setAttribute("aria-pressed", String(!grid));
    $("view-grid").setAttribute("aria-pressed", String(grid));
    renderPreview();
  };
new ResizeObserver(renderPreview).observe($("mat"));
$("help").onclick = () => $("help-dialog").showModal();
document
  .querySelectorAll("[data-close]")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
for (const dialog of document.querySelectorAll("dialog"))
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  });

function drawPage(page, l) {
  const ppm = 150 / 25.4,
    canvas = document.createElement("canvas");
  canvas.width = Math.round(PAPER.width * ppm);
  canvas.height = Math.round(PAPER.height * ppm);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paintArtwork(ctx, canvas.width / PAPER.width, l, page);
  ctx.save();
  ctx.scale(canvas.width / PAPER.width, canvas.height / PAPER.height);
  ctx.strokeStyle = "#a39aa7";
  ctx.lineWidth = 0.15;
  ctx.setLineDash([1.4, 1.4]);
  // Cut only the incoming top/left white borders. Keep repeated art to align over the preceding sheet.
  ctx.beginPath();
  if (page.col > 0) {
    ctx.moveTo(8, 6);
    ctx.lineTo(8, 8 + page.height);
  }
  if (page.row > 0) {
    ctx.moveTo(6, 8);
    ctx.lineTo(8 + page.width, 8);
  }
  ctx.stroke();
  ctx.fillStyle = "#756a7b";
  ctx.font = "2.4px Arial";
  ctx.fillText(
    `RECORTA FESTA  ·  ${fmt(state.width)} × ${fmt(state.height)} cm`,
    8,
    290,
  );
  ctx.textAlign = "right";
  ctx.fillText(
    `Folha ${page.number}/${l.pages.length}  ·  linha ${page.row + 1}, coluna ${page.col + 1}`,
    202,
    290,
  );
  ctx.restore();
  return canvas;
}

$("prepare").onclick = async () => {
  if (!state.source || !state.layout) return;
  invalidate();
  const runId = generationId,
    l = state.layout;
  const dialog = $("output-dialog");
  $("output-title").textContent = "Preparando suas folhas";
  $("output-actions").hidden = true;
  $("output-error").hidden = true;
  $("progress").hidden = false;
  $("progress").value = 0;
  dialog.showModal();
  $("prepare").disabled = true;
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });
    pdf.setProperties({
      title: "Painel - Recorta Festa",
      subject: `${state.width} x ${state.height} cm`,
      creator: "Recorta Festa",
    });
    pdf.viewerPreferences({ PrintScaling: "None", PickTrayByPDFSize: true });
    const fragment = document.createDocumentFragment();
    for (const page of l.pages) {
      $("output-status").textContent =
        `Preparando folha ${page.number} de ${l.pages.length}...`;
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (runId !== generationId) return;
      const canvas = drawPage(page, l);
      const jpeg = canvas.toDataURL("image/jpeg", 0.94);
      if (page.number > 1) pdf.addPage("a4", "portrait");
      pdf.addImage(jpeg, "JPEG", 0, 0, 210, 297, undefined, "FAST");
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.94),
      );
      if (runId !== generationId) return;
      if (!blob)
        throw new Error(
          "Não foi possível preparar uma folha. Tente com uma imagem menor.",
        );
      const url = URL.createObjectURL(blob);
      state.printUrls.push(url);
      const section = document.createElement("div");
      section.className = "print-page";
      const img = document.createElement("img");
      img.src = url;
      img.alt = `Folha ${page.number}`;
      await img.decode();
      if (runId !== generationId) return;
      section.append(img);
      fragment.append(section);
      canvas.width = 1;
      canvas.height = 1;
      $("progress").value = (page.number / l.pages.length) * 100;
    }
    $("print-root").replaceChildren(fragment);
    state.readyFile = new File(
      [pdf.output("blob")],
      `recorta-festa-${state.width}x${state.height}cm.pdf`,
      { type: "application/pdf" },
    );
    $("output-title").textContent = "Suas folhas estão prontas!";
    $("output-status").textContent =
      `${l.pages.length} ${l.pages.length === 1 ? "folha A4" : "folhas A4"} · painel de ${fmt(state.width)} × ${fmt(state.height)} cm`;
    $("progress").hidden = true;
    $("output-actions").hidden = false;
    $("share").hidden = !(
      navigator.canShare && navigator.canShare({ files: [state.readyFile] })
    );
  } catch (e) {
    if (runId !== generationId) return;
    invalidate();
    $("output-title").textContent = "Vamos tentar de novo";
    $("output-status").textContent = "As folhas ainda não ficaram prontas.";
    $("output-error").textContent =
      e.message || "Não foi possível gerar as folhas. Tente um painel menor.";
    $("output-error").hidden = false;
    $("progress").hidden = true;
  } finally {
    $("prepare").disabled = !state.source || !state.layout;
  }
};
$("output-dialog").addEventListener("close", () => {
  if (!state.readyFile) invalidate();
});
$("print").onclick = () => {
  if (!state.readyFile) return;
  $("output-dialog").close();
  window.print();
};
$("download").onclick = () => {
  if (!state.readyFile) return;
  const url = URL.createObjectURL(state.readyFile),
    a = document.createElement("a");
  a.href = url;
  a.download = state.readyFile.name;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
$("share").onclick = async () => {
  if (!state.readyFile) return;
  try {
    await navigator.share({
      files: [state.readyFile],
      title: "Painel pronto para imprimir",
    });
  } catch (e) {
    if (e.name !== "AbortError") {
      $("output-error").textContent =
        "Não foi possível compartilhar. Use Salvar PDF pronto e abra o arquivo no aplicativo da impressora.";
      $("output-error").hidden = false;
    }
  }
};
window.addEventListener("beforeprint", () => {
  if (!state.readyFile) {
    $("print-root").textContent =
      "Escolha sua imagem e toque em Preparar impressão antes de imprimir.";
  }
});
iconize();
update();
let offlineReady = false;
let installPrompt = null;
const offlineBar = document.querySelector(".offline-bar");
function showOfflineStatus() {
  offlineBar.dataset.ready = String(offlineReady);
  $("offline-status").textContent = offlineReady
    ? navigator.onLine
      ? "Pronto para usar sem internet neste aparelho."
      : "Sem internet. Pode continuar usando normalmente."
    : navigator.onLine
      ? "Preparando o aplicativo para usar sem internet…"
      : "Conecte à internet uma vez para preparar o acesso offline.";
}
function checkOfflineReady(worker) {
  if (!worker) return;
  const channel = new MessageChannel();
  const timeout = setTimeout(() => channel.port1.close(), 4000);
  channel.port1.onmessage = (event) => {
    clearTimeout(timeout);
    channel.port1.close();
    if (event.data?.ready) {
      offlineReady = true;
      showOfflineStatus();
    }
  };
  worker.postMessage({ type: "OFFLINE_STATUS" }, [channel.port2]);
}
for (const event of ["online", "offline"])
  window.addEventListener(event, showOfflineStatus);
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  $("install-app").hidden = false;
});
$("install-app").onclick = async () => {
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null;
  $("install-app").hidden = true;
  try {
    await prompt.prompt();
    await prompt.userChoice;
  } catch {
    /* Browser menu remains available. */
  }
};
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  $("install-app").hidden = true;
});
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.addEventListener("controllerchange", () =>
    checkOfflineReady(navigator.serviceWorker.controller),
  );
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js", { updateViaCache: "none" })
    .then((reg) => {
      checkOfflineReady(reg.active);
      reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "activated") checkOfflineReady(worker);
        });
      });
      return navigator.serviceWorker.ready;
    })
    .then((reg) => checkOfflineReady(reg.active))
    .catch(() => {
      $("offline-status").textContent =
        "Não foi possível preparar o acesso offline. Reabra com internet para tentar de novo.";
    });
} else {
  $("offline-status").textContent =
    "Para usar sem internet, abra a versão publicada no navegador do celular.";
}
