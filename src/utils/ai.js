// src/utils/ai.js — AI generation (HuggingFace free + Replicate paid)

const HF_BASE = '/models';

// ── Build prompt from style + sliders ──────────────────────────
export function buildPrompt(style, settings) {
  const { fadeHeight, topLength, volume, curliness, hairColorName } = settings;

  const fadeWord =
    fadeHeight < 0.25 ? 'low skin fade'
    : fadeHeight < 0.5  ? 'mid fade'
    : fadeHeight < 0.75 ? 'high fade'
    : 'bald skin fade';

  const lengthWord =
    topLength < 0.6  ? 'very short buzz cut'
    : topLength < 1.2 ? 'short'
    : topLength < 1.8 ? 'medium length'
    : topLength < 2.4 ? 'long'
    : 'very long flowing';

  const textureWord = curliness < 0.3 ? 'straight' : curliness < 0.6 ? 'wavy' : 'curly';
  const volumeWord = volume < 0.3 ? 'flat' : volume < 0.6 ? 'natural volume' : 'high volume voluminous';
  const colorWord = hairColorName || 'dark brown';

  return `${style.prompt}, ${fadeWord} sides, ${lengthWord} ${textureWord} hair on top, ${volumeWord}, ${colorWord} hair color, realistic Korean male facial features seamlessly preserved, beautiful cinematic 3d depth, hyperrealistic lighting, 8k resolution`;
}

// ── Negative prompt (improves quality) ──────────────────────────
const NEGATIVE_PROMPT =
  'deformed, distorted, disfigured, blurry, bad anatomy, extra fingers, mutated, cartoon, anime, drawing, painting, 3d render, ugly, weird hair, unnatural';

// ─────────────────────────────────────────────────────────────────
// HUGGING FACE — Free tier (needs HF token from huggingface.co)
// Model: timbrooks/instruct-pix2pix
// ─────────────────────────────────────────────────────────────────
export async function generateHuggingFace({ imageBase64, prompt, hfToken, onProgress, retryCount = 0 }) {
  if (!hfToken) throw new Error('HuggingFace token required. Get it free at huggingface.co/settings/tokens');

  // Hard limit on retries to prevent infinite loops
  if (retryCount >= 3) {
    throw new Error('AI server is currently under high load and keeps failing. Please try again in a few minutes.');
  }

  onProgress?.('Waking up AI model... (Free tier wait)');

  const model = 'timbrooks/instruct-pix2pix';
  const url = `${HF_BASE}/${model}`;

  // Resizing is KEY for the free tier to avoid payload limits
  const resizedBase64 = await downscaleImage(imageBase64, 512);

  const instruction = `Change this person's hairstyle to: ${prompt}. Keep the face unchanged. Only modify the hair. Realistic photo.`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${hfToken}`,
      'Content-Type': 'application/json',
      'x-wait-for-model': 'true',
    },
    body: JSON.stringify({
      inputs: instruction,
      parameters: {
        image: resizedBase64.split(',')[1],
      }
    }),
  });

  if (!response.ok) {
    if (response.status === 503 || response.status === 404) {
      onProgress?.(`AI is warming up (Attempt ${retryCount + 1}), waiting 20s...`);
      await delay(20000);
      return generateHuggingFace({ imageBase64, prompt, hfToken, onProgress, retryCount: retryCount + 1 });
    }
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `AI Offline (${response.status})`);
  }

  onProgress?.('Generating result...');
  const resultBlob = await response.blob();
  return URL.createObjectURL(resultBlob);
}

// Helper to convert base64 to binary for direct AI streaming
function base64ToBlob(base64) {
  const [header, data] = base64.split(',');
  const mime = header.match(/:(.*?);/)[1];
  const bytes = atob(data);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

// ─────────────────────────────────────────────────────────────────
// REPLICATE — Paid (~$0.01/image) — better quality, faster
// Model: yuval-alaluf/one-shot-hair-transfer
// ─────────────────────────────────────────────────────────────────
export async function generateReplicate({ imageBase64, styleImageBase64, prompt, apiKey, onProgress }) {
  if (!apiKey) throw new Error('Replicate API key required. Get it at replicate.com');

  onProgress?.('Starting Replicate generation…');

  // Use SDXL img2img for photorealistic results
  const response = await fetch('https://api.replicate.com/v1/predictions', {
    method: 'POST',
    headers: {
      'Authorization': `Token ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      version: 'da77bc59ee60423279fd632efb4795ab731d9e3ca9705ef3341091fb989b7eaf', // SDXL img2img
      input: {
        image: imageBase64,
        prompt: `RAW photo, a portrait of a man with ${prompt}, DSLR, professional photography, 8k, realistic`,
        negative_prompt: NEGATIVE_PROMPT,
        prompt_strength: 0.6,
        num_inference_steps: 30,
        guidance_scale: 7.5,
      },
    }),
  });

  const prediction = await response.json();
  if (!prediction.id) throw new Error(prediction.detail || 'Replicate start failed');

  // Poll for result
  return await pollReplicate(prediction.id, apiKey, onProgress);
}

async function pollReplicate(id, apiKey, onProgress) {
  for (let i = 0; i < 60; i++) {
    await delay(2000);
    const res = await fetch(`https://api.replicate.com/v1/predictions/${id}`, {
      headers: { 'Authorization': `Token ${apiKey}` },
    });
    const data = await res.json();
    onProgress?.(`Generating… ${data.status} (${Math.round(i * 3)}s)`);
    if (data.status === 'succeeded') return data.output?.[0] || data.output;
    if (data.status === 'failed') throw new Error(data.error || 'Generation failed');
  }
  throw new Error('Timeout: generation took too long');
}

// ─────────────────────────────────────────────────────────────────
// SEGMIND — Free tier (100 images/month)
// ─────────────────────────────────────────────────────────────────
export async function generateSegmind({ imageBase64, prompt, apiKey, onProgress }) {
  if (!apiKey) throw new Error('Segmind API key required. Get free key at segmind.com');

  onProgress?.('Sending to Segmind AI…');

  const response = await fetch('https://api.segmind.com/v1/sdxl-img2img', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      image: imageBase64.split(',')[1] || imageBase64,
      prompt: `photorealistic portrait of a man, ${prompt}, realistic hairstyle, highly detailed, 4k`,
      negative_prompt: NEGATIVE_PROMPT,
      strength: 0.5,
      samples: 1,
      num_inference_steps: 25,
      guidance_scale: 7.5,
      base64: true,
      seed: Math.floor(Math.random() * 1000000),
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Segmind error: ${response.status}`);
  }
  
  onProgress?.('Processing result…');
  const data = await response.json();
  const b64 = data.image || data.images?.[0] || data.data?.[0];
  
  if (!b64) throw new Error('No image returned from AI');

  return `data:image/jpeg;base64,${b64}`;
}

// ─────────────────────────────────────────────────────────────────
// CLOUDFLARE WORKERS AI — Free tier (10k neurons/day)
// ─────────────────────────────────────────────────────────────────
export async function generateCloudflare({ imageBase64, prompt, workerUrl, onProgress, angle = 'front' }) {
  if (!workerUrl) throw new Error('Cloudflare Worker URL required. Configure in Admin -> Settings.');

  onProgress?.('Sending to Cloudflare AI...');

  // Use 512 for optimal CF free tier limits
  const targetSize = 512;
  const resizedImage = await downscaleImage(imageBase64, targetSize);
  
  // Create payload
  const payload = {
      imageBase64: resizedImage,
      prompt: `realistic portrait of a man, ${prompt}, highly detailed, 4k`,
      strength: 0.45,
      guidance_scale: 8.0,
      num_inference_steps: 20
  };

  const fullUrl = workerUrl.replace(/\/$/, '') + '/generate';

  const response = await fetch(fullUrl, {
      method: 'POST',
      headers: {
          'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
  });

  if (!response.ok) {
     const errorData = await response.json().catch(() => ({}));
     throw new Error(errorData.error || `Cloudflare Error: ${response.status}`);
  }

  onProgress?.('Processing result...');
  const blob = await response.blob();
  if (blob.size === 0) throw new Error('No image returned from Cloudflare AI');

  return URL.createObjectURL(blob);
}


// ─────────────────────────────────────────────────────────────────
// GOOGLE GEMINI — Native Multi-modal Editing
// ─────────────────────────────────────────────────────────────────
export async function generateGemini({ imageBase64, prompt, apiKey, onProgress }) {
  if (!apiKey) throw new Error('Google Gemini API key required. Get it free at aistudio.google.com');

  onProgress?.('Preparing Gemini Vision payload...');

  const MODEL_ID = 'gemini-2.0-flash'; // High-speed flash model with vision/editing support
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:generateContent?key=${apiKey}`;

  // Clean the base64 string
  const base64Data = imageBase64.split(',')[1] || imageBase64;

  const requestBody = {
    contents: [{
      parts: [
        { text: `INSTRUCTION: You are a professional hair stylist AI. 
          Modify the hairstyle in this photo to match this description: ${prompt}. 
          CRITICAL: You MUST keep the person's face, features, and identity 100% IDENTICAL to the source. 
          Only change the hair. The result must be a photorealistic high-resolution image.` },
        {
          inline_data: {
            mime_type: "image/jpeg",
            data: base64Data
          }
        }
      ]
    }],
    generationConfig: {
      temperature: 0.4,
      topP: 0.95,
      maxOutputTokens: 2048,
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Gemini API Error: ${response.status}`);
  }

  const data = await response.json();
  
  // NOTE: Gemini returns text or image parts. For image-to-image, 
  // some experimental endpoints return image/png parts. 
  // If the model returns text only, it didn't generate an image.
  const imagePart = data.candidates?.[0]?.content?.parts?.find(p => p.inline_data);
  
  if (!imagePart) {
     // If no image part is returned (some tiers/regions only output text), 
     // we fallback to informing the user.
     throw new Error("Gemini returned a text response but no edited image. Ensure your region supports Imagen/Image outputs in Gemini API.");
  }

  return `data:image/png;base64,${imagePart.inline_data.data}`;
}

// ─────────────────────────────────────────────────────────────────
// MAIN GENERATE — tries configured service
// ─────────────────────────────────────────────────────────────────
export async function generatePreview({ imageBase64, style, settings, config, onProgress, angle = 'front' }) {
  const basePrompt = buildPrompt(style, settings);
  const anglePrompt =
    angle === 'left'  ? `${basePrompt}, left side profile view, looking left, sharp jawline`
    : angle === 'right' ? `${basePrompt}, right side profile view, looking right, sharp jawline`
    : angle === 'back' ? `${basePrompt}, back of head view, showcasing nape fade and volume`
    : basePrompt;

  const service = config.service || 'gemini'; // Default to gemini now

  if (service === 'gemini' && config.geminiKey) {
    try {
      return await generateGemini({ imageBase64, prompt: anglePrompt, apiKey: config.geminiKey, onProgress });
    } catch (e) {
      console.error("Gemini failed, falling back...", e);
      // If Gemini fails (key, region, etc), we might want to let the user know specifically
      throw e; 
    }
  }
  
  if (service === 'cloudflare' && config.cloudflareUrl) {
    return generateCloudflare({ imageBase64, prompt: anglePrompt, workerUrl: config.cloudflareUrl, onProgress, angle });
  }
  if (service === 'replicate' && config.replicateKey) {
    return generateReplicate({ imageBase64, prompt: anglePrompt, apiKey: config.replicateKey, onProgress });
  }
  if (service === 'segmind' && config.segmindKey) {
    return generateSegmind({ imageBase64, prompt: anglePrompt, apiKey: config.segmindKey, onProgress });
  }
  // Fallback: HuggingFace free
  return generateHuggingFace({ imageBase64, prompt: anglePrompt, hfToken: config.hfToken, onProgress });
}

// ── Helpers ──────────────────────────────────────────────────────
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

// Downscales image to prevent 413 Payload Too Large (which triggers CORS error on HF)
function downscaleImage(base64Str, maxSize = 768) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = Math.floor((height * maxSize) / width);
          width = maxSize;
        } else {
          width = Math.floor((width * maxSize) / height);
          height = maxSize;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.85)); // JPEG is much smaller
    };
    img.src = base64Str;
  });
}

export function getAIConfig() {
  try {
    return JSON.parse(localStorage.getItem('hirestyle_ai_config') || '{}');
  } catch { return {}; }
}

export function saveAIConfig(config) {
  localStorage.setItem('hirestyle_ai_config', JSON.stringify(config));
}
