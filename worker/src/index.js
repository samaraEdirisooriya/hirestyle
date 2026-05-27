// worker/src/index.js

export default {
    async fetch(request, env) {
        // Handle CORS preflight requests
        if (request.method === "OPTIONS") {
            return new Response(null, {
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "POST, OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type",
                },
            });
        }

        const url = new URL(request.url);

        // Health check endpoint
        if (url.pathname === "/") {
            return new Response("HireStyle AI Worker is running!", {
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Content-Type": "text/plain",
                },
            });
        }

        if (request.method !== "POST") {
            return new Response("Method not allowed", { status: 405 });
        }

        try {
            const body = await request.json();
            const { imageBase64, maskBase64, prompt, strength, guidance_scale, num_inference_steps } = body;

            // Simple validation
            if (!imageBase64 || !prompt) {
                 return new Response(JSON.stringify({ error: "Missing required fields: imageBase64, prompt" }), {
                    status: 400,
                    headers: { 'Content-Type': 'application/json', "Access-Control-Allow-Origin": "*" }
                 });
            }

            // Convert base64 to byte arrays (Cloudflare AI binding expects arrays for images in these models)
            const cleanImageBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
            const imageBuffer = [...Uint8Array.from(atob(cleanImageBase64), c => c.charCodeAt(0))];

            let modelInput = {
                image: imageBuffer,
                prompt: prompt,
                negative_prompt: "deformed, distorted, disfigured, blurry, bad anatomy, ugly, weird hair, unnatural, multiple faces, bad proportions, bad lighting",
                strength: strength || 0.45, 
                guidance: guidance_scale || 8.0,
                num_steps: num_inference_steps || 20
            };

            let aiResponse;

            if (url.pathname === "/image-pack" || url.pathname === "/generate") {
                 aiResponse = await env.AI.run(
                    '@cf/runwayml/stable-diffusion-v1-5-img2img', 
                    modelInput
                );
            } else {
                return new Response("Not Found", { status: 404 });
            }

            // Return the raw byte stream directly to the client
            return new Response(aiResponse, {
                headers: {
                    "Content-Type": "image/jpeg",
                    "Access-Control-Allow-Origin": "*",
                },
            });

        } catch (error) {
            console.error("AI Generation Error:", error.message, error.stack);
            return new Response(JSON.stringify({ error: error.message }), {
                status: 500,
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*",
                },
            });
        }
    },
};
