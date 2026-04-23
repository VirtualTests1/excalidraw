import {
  LOCAL_FONT_ID_START,
  registerLocalFontFamily,
  type FontMetadata,
} from "@excalidraw/common";

export interface LocalFontData {
  family: string;
  fullName: string;
  postscriptName: string;
  style: string;
}

let localFontsCache: LocalFontData[] | null = null;
let localFontsMap: Map<string, number> = new Map();
let localFontIdCounter = LOCAL_FONT_ID_START;

const isValidFontName = (name: string): boolean => {
  if (!name || name.trim().length === 0) {
    return false;
  }

  if (/[\x00-\x1F\x7F]/.test(name)) {
    return false;
  }

  if (/^[.\-@#$%^&*()_+=\[\]{}|\\:;'"<>,.?/`~!]+$/.test(name)) {
    return false;
  }

  let validCharCount = 0;
  for (let i = 0; i < name.length; i++) {
    const code = name.charCodeAt(i);
    if (code >= 32 && code <= 126) {
      validCharCount++;
    } else if (code >= 0x4E00 && code <= 0x9FFF) {
      validCharCount++;
    } else if (code >= 0x3040 && code <= 0x30FF) {
      validCharCount++;
    } else if (code >= 0x1100 && code <= 0x11FF) {
      validCharCount++;
    } else if (code >= 0xAC00 && code <= 0xD7AF) {
      validCharCount++;
    }
  }

  return validCharCount >= name.length * 0.5;
};

export const isLocalFontSupported = (): boolean => {
  return typeof window !== "undefined" && "queryLocalFonts" in window;
};

export const queryLocalFonts = async (): Promise<LocalFontData[]> => {
  if (!isLocalFontSupported()) {
    return [];
  }

  if (localFontsCache !== null) {
    return localFontsCache;
  }

  try {
    const fonts = await (window as any).queryLocalFonts();
    const fontMap = new Map<string, LocalFontData>();
    const fontNames = new Set<string>();

    for (const font of fonts) {
      const family = font.family;

      if (!isValidFontName(family)) {
        console.debug(`Skipping invalid font name: "${family}"`);
        continue;
      }

      const normalizedFamily = family.trim();
      const familyKey = normalizedFamily.toLowerCase();

      if (fontNames.has(familyKey)) {
        continue;
      }

      if (!fontMap.has(normalizedFamily)) {
        fontMap.set(normalizedFamily, {
          family: normalizedFamily,
          fullName: font.fullName,
          postscriptName: font.postscriptName,
          style: font.style,
        });
        fontNames.add(familyKey);
      }
    }

    localFontsCache = Array.from(fontMap.values()).sort((a, b) =>
      a.family.localeCompare(b.family, undefined, { sensitivity: "base" }),
    );

    for (const font of localFontsCache) {
      if (!localFontsMap.has(font.family)) {
        const fontId = localFontIdCounter++;
        localFontsMap.set(font.family, fontId);
        registerLocalFontFamily(fontId, font.family);
      }
    }

    console.debug(`Loaded ${localFontsCache.length} valid local fonts`);
    return localFontsCache;
  } catch (error) {
    console.warn("Failed to query local fonts:", error);
    return [];
  }
};

export const getLocalFontId = (family: string): number | undefined => {
  return localFontsMap.get(family);
};

export const getLocalFontMetadata = (family: string): FontMetadata => {
  return {
    metrics: {
      unitsPerEm: 1000,
      ascender: 886,
      descender: -374,
      lineHeight: 1.25,
    },
    local: true,
  };
};

export const loadLocalFontFace = async (family: string): Promise<FontFace | null> => {
  if (!isLocalFontSupported()) {
    return null;
  }

  try {
    const fonts = await (window as any).queryLocalFonts({ family });
    if (fonts && fonts.length > 0) {
      const fontFace = new FontFace(family, `local("${family}")`);
      await fontFace.load();
      if (!document.fonts.has(fontFace)) {
        document.fonts.add(fontFace);
      }
      return fontFace;
    }
  } catch (error) {
    console.warn(`Failed to load local font "${family}":`, error);
  }

  return null;
};
