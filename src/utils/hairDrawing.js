// utils/hairDrawing.js — AR hair overlay renderer using Canvas 2D

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? { r: parseInt(r[1], 16), g: parseInt(r[2], 16), b: parseInt(r[3], 16) } : { r: 61, g: 35, b: 20 };
}

export function rgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

function lighten(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.min(255, Math.round(v + amount * 255));
  return `rgb(${clamp(r)},${clamp(g)},${clamp(b)})`;
}

function darken(hex, amount) {
  return lighten(hex, -amount);
}

/**
 * Main entry point — draws realistic hair overlay on a canvas
 * based on MediaPipe Face Mesh landmarks.
 */
export function drawHairOverlay(canvas, landmarks, settings) {
  if (!canvas || !landmarks || landmarks.length === 0) return;

  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const { fadeHeight, topLength, sideLength, volume, curliness, hairColor } = settings;

  // Convert normalized MediaPipe landmark → mirrored canvas pixel
  // (mirrored because webcam is selfie-view)
  const pt = (idx) => ({
    x: (1 - landmarks[idx].x) * W,
    y: landmarks[idx].y * H,
  });

  // ─── Key Face Landmarks ──────────────────────────────────────
  const topForehead = pt(10);     // top center forehead
  const leftTemple  = pt(234);    // left temple / edge
  const rightTemple = pt(454);    // right temple / edge
  const leftJaw     = pt(172);    // lower left face
  const rightJaw    = pt(397);    // lower right face
  const chin        = pt(152);    // chin tip
  const leftEar     = pt(127);    // left ear area
  const rightEar    = pt(356);    // right ear area

  // Derived measurements
  const faceW  = Math.abs(rightTemple.x - leftTemple.x);
  const faceH  = Math.abs(chin.y - topForehead.y);
  const earY   = (leftEar.y + rightEar.y) / 2;

  // ─── 1. SIDE HAIR & FADE ─────────────────────────────────────
  // Left side
  drawSide(ctx, {
    temple: leftTemple, ear: leftEar, jaw: leftJaw,
    faceW, earY, chin,
    dir: -1, // extends to the left
    fadeHeight, sideLength, hairColor,
  });
  // Right side
  drawSide(ctx, {
    temple: rightTemple, ear: rightEar, jaw: rightJaw,
    faceW, earY, chin,
    dir: 1, // extends to the right
    fadeHeight, sideLength, hairColor,
  });

  // ─── 2. TOP HAIR ─────────────────────────────────────────────
  drawTopHair(ctx, {
    topForehead, leftTemple, rightTemple, chin, earY,
    faceW, faceH,
    topLength, volume, curliness, hairColor,
  });

  // ─── 3. HAIRLINE BLEND ───────────────────────────────────────
  // Soft gradient at the bottom edge of top hair blending into skin
  const blendH = faceH * 0.06;
  const blendGrad = ctx.createLinearGradient(0, topForehead.y - blendH, 0, topForehead.y + blendH);
  blendGrad.addColorStop(0, rgba(hairColor, 0.6));
  blendGrad.addColorStop(1, rgba(hairColor, 0));
  ctx.fillStyle = blendGrad;
  ctx.fillRect(leftTemple.x - faceW * 0.3, topForehead.y - blendH, faceW * 1.6, blendH * 2);
}

// ── SIDE HAIR DRAWING ──────────────────────────────────────────
function drawSide(ctx, { temple, ear, jaw, faceW, earY, chin, dir, fadeHeight, sideLength, hairColor }) {
  ctx.save();

  const thickness = faceW * 0.12 * (0.3 + sideLength * 0.7);
  const hairBottom = ear.y + sideLength * (jaw.y - ear.y);

  // Full fade = hair goes all the way to bottom, skin fade = hair stops high
  // fadeHeight: 0 = low fade (hair starts low), 1 = high/skin fade (hair barely visible on sides)
  const fadeStartY = earY - (fadeHeight * (earY - temple.y) * 0.6);
  const fadeEndY = Math.min(hairBottom, earY + (1 - fadeHeight) * (jaw.y - earY));

  // Upper solid section (above fade start)
  if (fadeStartY > temple.y) {
    ctx.beginPath();
    ctx.moveTo(temple.x, temple.y);
    ctx.lineTo(temple.x + dir * thickness, temple.y + faceW * 0.04);
    ctx.lineTo(ear.x + dir * thickness * 0.8, fadeStartY);
    ctx.lineTo(ear.x, fadeStartY);
    ctx.closePath();
    ctx.fillStyle = hairColor;
    ctx.fill();
  }

  // Fade gradient section
  if (fadeEndY > fadeStartY) {
    const grad = ctx.createLinearGradient(0, fadeStartY, 0, fadeEndY);
    grad.addColorStop(0.0, rgba(hairColor, 1.0));
    grad.addColorStop(0.3, rgba(hairColor, 0.75));
    grad.addColorStop(0.65, rgba(hairColor, 0.35));
    grad.addColorStop(1.0, rgba(hairColor, 0.0));

    ctx.beginPath();
    ctx.moveTo(ear.x, fadeStartY);
    ctx.lineTo(ear.x + dir * thickness * 0.8, fadeStartY);
    ctx.lineTo(ear.x + dir * thickness * 0.5, fadeEndY);
    ctx.lineTo(ear.x, fadeEndY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Add hair strand lines for texture on the side
  const strandCount = Math.floor(8 + sideLength * 14);
  ctx.lineWidth = 1;
  for (let i = 0; i < strandCount; i++) {
    const t = i / strandCount;
    const strandY1 = temple.y + t * (fadeStartY - temple.y);
    const strandY2 = strandY1 + faceW * 0.02;
    const strandX = ear.x + dir * thickness * (0.3 + t * 0.4);
    ctx.beginPath();
    ctx.moveTo(ear.x + dir * 3, strandY1);
    ctx.lineTo(strandX, strandY2);
    ctx.strokeStyle = rgba(darken(hairColor, 0.15), 0.4);
    ctx.stroke();
  }

  ctx.restore();
}

// ── TOP HAIR DRAWING ───────────────────────────────────────────
function drawTopHair(ctx, {
  topForehead, leftTemple, rightTemple, faceW, faceH,
  topLength, volume, curliness, hairColor,
}) {
  ctx.save();

  const hairLift    = topLength * faceH * 0.38;   // height above forehead
  const sideExpand  = volume * faceW * 0.18;       // width expansion
  const topY        = topForehead.y - hairLift;

  // ── Outer shadow / depth layer
  ctx.beginPath();
  buildTopHairPath(ctx, topForehead, leftTemple, rightTemple, hairLift * 1.08, sideExpand * 1.1, topY * 1.005, curliness);
  ctx.fillStyle = rgba(darken(hairColor, 0.25), 0.6);
  ctx.fill();

  // ── Main hair fill
  ctx.beginPath();
  buildTopHairPath(ctx, topForehead, leftTemple, rightTemple, hairLift, sideExpand, topY, curliness);

  const mainGrad = ctx.createLinearGradient(topForehead.x, topY, topForehead.x, topForehead.y);
  mainGrad.addColorStop(0.0, lighten(hairColor, 0.08));
  mainGrad.addColorStop(0.35, hairColor);
  mainGrad.addColorStop(0.75, darken(hairColor, 0.1));
  mainGrad.addColorStop(1.0, darken(hairColor, 0.2));
  ctx.fillStyle = mainGrad;
  ctx.fill();

  // ── Shine highlight (light reflection at crown)
  ctx.beginPath();
  const shineX = topForehead.x;
  const shineY = topY + hairLift * 0.2;
  const shineW = faceW * (0.25 + volume * 0.1);
  const shineH = hairLift * 0.25;
  ctx.ellipse(shineX, shineY, shineW, shineH, 0, 0, Math.PI * 2);
  const shineGrad = ctx.createRadialGradient(shineX, shineY, 0, shineX, shineY, shineW);
  shineGrad.addColorStop(0, rgba('#ffffff', 0.18));
  shineGrad.addColorStop(1, rgba('#ffffff', 0));
  ctx.fillStyle = shineGrad;
  ctx.fill();

  // ── Hair strands for texture
  const strandCount = Math.floor(20 + volume * 50);
  for (let i = 0; i <= strandCount; i++) {
    const t = i / strandCount;
    // Each strand goes from hairline up to crown
    const baseX  = leftTemple.x - sideExpand * 0.2 + (rightTemple.x - leftTemple.x + sideExpand * 0.4) * t;
    const startY = topForehead.y - Math.sin(t * Math.PI) * hairLift * 0.1;

    // Curl effect: strands curve based on curliness
    const curlAmt   = curliness * 18;
    const midOffX   = Math.sin(t * Math.PI * 2 + 0.5) * curlAmt * (t < 0.5 ? -1 : 1);
    const endOffX   = Math.sin(t * Math.PI + 1.0) * curlAmt * 0.5;

    const endY = topY + Math.abs(t - 0.5) * hairLift * 0.6;
    const midY = (startY + endY) / 2;

    ctx.beginPath();
    ctx.moveTo(baseX, startY);
    ctx.bezierCurveTo(
      baseX + midOffX, midY - hairLift * 0.05,
      baseX + endOffX, midY,
      baseX + endOffX * 0.5, endY
    );
    // Strands lighter near crown (light source from above)
    const strandAlpha = 0.12 + (1 - Math.abs(t - 0.5) * 1.8) * 0.2;
    ctx.strokeStyle = rgba(lighten(hairColor, 0.2), Math.max(0, strandAlpha));
    ctx.lineWidth = 1.2 + volume * 0.8;
    ctx.stroke();
  }

  ctx.restore();
}

// ── Build bezier hair cap path ─────────────────────────────────
function buildTopHairPath(ctx, top, leftT, rightT, hairLift, sideExpand, topY, curliness) {
  const cpPull = hairLift * (0.4 + curliness * 0.2); // bezier control pull

  ctx.moveTo(leftT.x - sideExpand * 0.15, top.y + 4);

  // Left arch
  ctx.bezierCurveTo(
    leftT.x - sideExpand * 0.6, top.y - cpPull * 0.5,
    top.x - (rightT.x - leftT.x) * 0.4, topY + hairLift * 0.1,
    top.x, topY
  );

  // Right arch
  ctx.bezierCurveTo(
    top.x + (rightT.x - leftT.x) * 0.4, topY + hairLift * 0.1,
    rightT.x + sideExpand * 0.6, top.y - cpPull * 0.5,
    rightT.x + sideExpand * 0.15, top.y + 4
  );

  ctx.closePath();
}
