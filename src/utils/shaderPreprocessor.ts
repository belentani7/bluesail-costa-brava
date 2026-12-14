// src/utils/shaderPreprocessor.ts — Shader preprocessor for #include directives
// BELENTANI HYPERGL: Handles #include "path" in GLSL/WGSL shaders

import * as THREE from 'three';

interface ShaderSource {
  vertex: string;
  fragment: string;
  compute?: string;
}

interface IncludeMap {
  [key: string]: string;
}

// Cache for loaded includes
const includeCache: Map<string, string> = new Map();

/**
 * Resolves #include "path" directives in shader source
 * Paths are relative to /public/assets/shaders/
 */
export async function preprocessShader(
  source: string,
  basePath: string = '/assets/shaders/'
): Promise<string> {
  const includeRegex = /#include\s+["']([^"']+)["']/g;
  let result = source;
  let match: RegExpExecArray | null;

  // Collect all includes first
  const includes: Array<{ path: string; fullMatch: string }> = [];
  while ((match = includeRegex.exec(source)) !== null) {
    const path = match[1];
    if (path) {
      includes.push({ path, fullMatch: match[0] });
    }
  }

  // Load all includes
  const includeMap: IncludeMap = {};
  for (const { path } of includes) {
    if (!includeMap[path]) {
      includeMap[path] = await loadInclude(path, basePath);
    }
  }

  // Replace all includes
  result = source.replace(includeRegex, (fullMatch, path) => {
    return includeMap[path] || `// ERROR: Include not found: ${path}`;
  });

  return result;
}

/**
 * Loads an include file from the public/assets/shaders/ directory
 */
async function loadInclude(path: string, basePath: string): Promise<string> {
  const cacheKey = basePath + path;
  if (includeCache.has(cacheKey)) {
    return includeCache.get(cacheKey)!;
  }

  const url = basePath + path;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load include: ${url} (${response.status})`);
    }
    const content = await response.text();
    includeCache.set(cacheKey, content);
    return content;
  } catch (error) {
    console.error(`[ShaderPreprocessor] Failed to load ${url}:`, error);
    return `// ERROR loading include: ${path}\n${String(error)}`;
  }
}

/**
 * Preprocesses a full shader object (vertex + fragment + optional compute)
 */
export async function preprocessShaderObject(
  shader: ShaderSource,
  basePath: string = '/assets/shaders/'
): Promise<ShaderSource> {
  return {
    vertex: await preprocessShader(shader.vertex, basePath),
    fragment: await preprocessShader(shader.fragment, basePath),
    compute: shader.compute ? await preprocessShader(shader.compute, basePath) : undefined,
  };
}

/**
 * Creates a THREE.ShaderMaterial with preprocessed shaders
 */
export async function createShaderMaterial(
  params: THREE.ShaderMaterialParameters & {
    vertexShader: string;
    fragmentShader: string;
  },
  basePath: string = '/assets/shaders/'
): Promise<THREE.ShaderMaterial> {
  const [vertex, fragment] = await Promise.all([
    preprocessShader(params.vertexShader, basePath),
    preprocessShader(params.fragmentShader, basePath),
  ]);

  const { vertexShader: _, fragmentShader: __, ...rest } = params;

  return new THREE.ShaderMaterial({
    ...rest,
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: params.uniforms,
    defines: params.defines,
  });
}

/**
 * Clears the include cache (useful for hot-reload in development)
 */
export function clearIncludeCache(): void {
  includeCache.clear();
}

/**
 * Preloads common includes for faster shader compilation
 */
export async function preloadCommonIncludes(basePath: string = '/assets/shaders/'): Promise<void> {
  const commonIncludes = [
    'common/n.glsl',
    'common/color.glsl',
    'common/lighting.glsl',
  ];

  await Promise.all(
    commonIncludes.map(path => loadInclude(path, basePath))
  );
}

export type { IncludeMap, ShaderSource };