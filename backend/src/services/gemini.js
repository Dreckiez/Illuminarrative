import 'dotenv/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleAIFileManager } from '@google/generative-ai/server';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

// Initialize SDKs
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const fileManager = new GoogleAIFileManager(process.env.GEMINI_API_KEY);

const TEXT_MODEL = 'gemini-flash-latest';
const IMAGE_MODEL = 'nano-banana'; // The current image model from requirements

/**
 * Ensures the public assets directory exists
 */
async function ensureAssetsDir(subDir) {
  const dir = path.resolve(process.cwd(), '../frontend/public/assets', subDir);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

/**
 * Uploads the project text to Gemini File API and returns the file URI.
 */
export async function uploadBookText(projectId, text) {
  const tmpPath = path.join(process.cwd(), `${projectId}.txt`);
  await fs.writeFile(tmpPath, text);
  
  try {
    const uploadResult = await fileManager.uploadFile(tmpPath, {
      mimeType: 'text/plain',
      displayName: `Project ${projectId} Text`,
    });
    
    // Clean up local temp file
    await fs.unlink(tmpPath);
    return uploadResult.file.uri;
  } catch (error) {
    // Try to clean up on error
    await fs.unlink(tmpPath).catch(() => {});
    throw error;
  }
}

/**
 * Generate style prompt
 */
export async function generateStyle(fileUri) {
  const model = genAI.getGenerativeModel({ model: TEXT_MODEL });
  
  const result = await model.generateContent([
    {
      fileData: {
        mimeType: 'text/plain',
        fileUri: fileUri
      }
    },
    { text: 'Define a family-friendly, uplifting art style that fits this story. Return only the prompt string for the art style. Do not include markdown formatting or extra text.' }
  ]);
  
  return result.response.text().trim();
}

/**
 * Generate max 2 characters
 */
export async function generateCharacters(fileUri, stylePrompt) {
  const model = genAI.getGenerativeModel({ 
    model: TEXT_MODEL,
    generationConfig: { responseMimeType: 'application/json' }
  });
  
  const result = await model.generateContent([
    {
      fileData: {
        mimeType: 'text/plain',
        fileUri: fileUri
      }
    },
    { text: `Extract a maximum of 2 main adult characters from the story. 
             Provide highly detailed visual descriptions for portrait generation.
             Keep the style in mind: ${stylePrompt}.
             Return strictly as a JSON array of objects, where each object has 'name' and 'prompt' keys.` }
  ]);
  
  const text = result.response.text();
  return JSON.parse(text);
}

/**
 * Call Nano Banana to generate an image and save it locally
 */
async function generateImage(prompt, outputPath, publicUrlPath) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:predict?key=${process.env.GEMINI_API_KEY}`;
  
  const payload = {
    instances: [
      {
        prompt: prompt
      }
    ],
    parameters: {
      sampleCount: 1
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Nano Banana API error: ${response.statusText} - ${errorBody}`);
  }

  const data = await response.json();
  const base64Image = data.predictions?.[0]?.bytesBase64Encoded;
  
  if (!base64Image) {
    throw new Error('No image returned from Nano Banana');
  }

  const buffer = Buffer.from(base64Image, 'base64');
  await fs.writeFile(outputPath, buffer);
  
  return publicUrlPath;
}

/**
 * Generate portraits for characters
 */
export async function generatePortraits(projectId, characters, stylePrompt) {
  const dir = await ensureAssetsDir('portraits');
  
  const systemInstructions = `
    There must be no text on the image, it should not look like a cover page.
    It should be an full illustration with no borders, titles, nor description.
    Stay family-friendly with uplifting colors.
    Each produced should be a simple image, no panels.
  `;
  
  const updatedCharacters = [];
  
  // We process sequentially to avoid rate limits
  for (let i = 0; i < characters.length; i++) {
    const char = characters[i];
    const charId = i + 1;
    const combinedPrompt = `Create an illustration for ${char.name} following this description: ${char.prompt}. 
      Follow this style: ${stylePrompt} 
      Also follow these rules: ${systemInstructions}`;
      
    const filename = `${projectId}_${charId}.png`;
    const outputPath = path.join(dir, filename);
    const publicUrlPath = `/assets/portraits/${filename}`;
    
    try {
      await generateImage(combinedPrompt, outputPath, publicUrlPath);
      updatedCharacters.push({
        ...char,
        id: charId,
        portrait_ready: true,
        portrait_path: publicUrlPath
      });
    } catch (e) {
      console.error(`Failed to generate portrait for ${char.name}:`, e);
      throw e;
    }
  }
  
  return updatedCharacters;
}

/**
 * Generate max 1 chapter
 */
export async function generateChapters(fileUri, characters, stylePrompt) {
  const model = genAI.getGenerativeModel({ 
    model: TEXT_MODEL,
    generationConfig: { responseMimeType: 'application/json' }
  });
  
  const characterContext = characters.map(c => `${c.name}: ${c.prompt}`).join('\n');
  
  const result = await model.generateContent([
    {
      fileData: {
        mimeType: 'text/plain',
        fileUri: fileUri
      }
    },
    { text: `Summarize the first major chapter or scene from the story into exactly 1 illustration prompt.
             Refer to these characters to maintain consistency: ${characterContext}
             Keep the style in mind: ${stylePrompt}.
             Return strictly as a JSON array containing exactly 1 object with 'name' (chapter title) and 'prompt' keys.` }
  ]);
  
  const text = result.response.text();
  return JSON.parse(text);
}

/**
 * Generate illustration for chapter
 */
export async function generateIllustrations(projectId, chapters, characters, stylePrompt) {
  const dir = await ensureAssetsDir('illustrations');
  
  const systemInstructions = `
    There must be no text on the image, it should not look like a cover page.
    It should be an full illustration with no borders, titles, nor description.
    Stay family-friendly with uplifting colors.
    Each produced should be a simple image, no panels.
  `;
  
  const updatedChapters = [];
  
  for (let i = 0; i < chapters.length; i++) {
    const chapter = chapters[i];
    const chapterId = i + 1;
    const combinedPrompt = `Create an illustration for ${chapter.name} using the previously generated characters following this description: ${chapter.prompt}. 
      Follow this style: ${stylePrompt}
      Also follow these rules: ${systemInstructions}`;
      
    const filename = `${projectId}_${chapterId}.png`;
    const outputPath = path.join(dir, filename);
    const publicUrlPath = `/assets/illustrations/${filename}`;
    
    try {
      await generateImage(combinedPrompt, outputPath, publicUrlPath);
      updatedChapters.push({
        ...chapter,
        id: chapterId,
        illustration_ready: true,
        illustration_path: publicUrlPath
      });
    } catch (e) {
      console.error(`Failed to generate illustration for ${chapter.name}:`, e);
      throw e;
    }
  }
  
  return updatedChapters;
}
