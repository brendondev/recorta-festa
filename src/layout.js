export const PAPER = { width: 210, height: 297, margin: 8, overlap: 5 };
export function calculateLayout(
  widthCm,
  heightCm,
  requestedCols = "auto",
  requestedRows = "auto",
) {
  if (
    ![widthCm, heightCm].every((n) => Number.isFinite(n) && n >= 5 && n <= 300)
  )
    throw new Error("Digite uma largura e uma altura entre 5 e 300 cm.");
  const width = widthCm * 10,
    height = heightCm * 10;
  const usableWidth = PAPER.width - PAPER.margin * 2,
    usableHeight = PAPER.height - PAPER.margin * 2;
  const minCols = Math.max(
    1,
    Math.ceil(
      (width - PAPER.overlap - 0.000001) / (usableWidth - PAPER.overlap),
    ),
  );
  const minRows = Math.max(
    1,
    Math.ceil(
      (height - PAPER.overlap - 0.000001) / (usableHeight - PAPER.overlap),
    ),
  );
  const cols = requestedCols === "auto" ? minCols : Number(requestedCols);
  const rows = requestedRows === "auto" ? minRows : Number(requestedRows);
  if (
    !Number.isInteger(cols) ||
    !Number.isInteger(rows) ||
    cols < minCols ||
    rows < minRows
  )
    throw new Error(
      `Para esse tamanho, use pelo menos ${minCols} parte(s) na horizontal e ${minRows} na vertical. Ou escolha Automático.`,
    );
  if (cols * rows > 60)
    throw new Error(
      "Esse painel passa de 60 folhas. Diminua o tamanho ou a quantidade de partes.",
    );
  const tileWidth = (width + (cols - 1) * PAPER.overlap) / cols;
  const tileHeight = (height + (rows - 1) * PAPER.overlap) / rows;
  const pages = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++)
      pages.push({
        number: pages.length + 1,
        row,
        col,
        x: col * (tileWidth - PAPER.overlap),
        y: row * (tileHeight - PAPER.overlap),
        width: tileWidth,
        height: tileHeight,
      });
  return {
    width,
    height,
    cols,
    rows,
    tileWidth,
    tileHeight,
    pages,
    minCols,
    minRows,
  };
}
export function cropRect(
  iw,
  ih,
  width,
  height,
  zoom = 1,
  positionX = 0.5,
  positionY = 0.5,
) {
  const scale = Math.max(width / iw, height / ih) * zoom;
  const sw = width / scale,
    sh = height / scale;
  return { sx: (iw - sw) * positionX, sy: (ih - sh) * positionY, sw, sh };
}
export function traceShape(ctx, width, height, shape, radius) {
  ctx.beginPath();
  if (shape === "circle")
    ctx.ellipse(
      width / 2,
      height / 2,
      width / 2,
      height / 2,
      0,
      0,
      Math.PI * 2,
    );
  else if (shape === "arch") {
    const r = Math.min(width / 2, height);
    ctx.moveTo(0, height);
    ctx.lineTo(0, r);
    ctx.bezierCurveTo(0, -r / 3, width, -r / 3, width, r);
    ctx.lineTo(width, height);
    ctx.closePath();
  } else
    ctx.roundRect(
      0,
      0,
      width,
      height,
      shape === "rounded" ? Math.min(radius, width / 2, height / 2) : 0,
    );
}
