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

    for (const font of fonts) {
      const family = font.family;
      if (!fontMap.has(family)) {
        fontMap.set(family, {
          family: font.family,
          fullName: font.fullName,
          postscriptName: font.postscriptName,
          style: font.style,
        });
      }
    }

    localFontsCache = Array.from(fontMap.values()).sort((a, b) =>
      a.family.localeCompare(b.family),
    );

    for (const font of localFontsCache) {
      if (!localFontsMap.has(font.family)) {
        const fontId = localFontIdCounter++;
        localFontsMap.set(font.family, fontId);
        registerLocalFontFamily(fontId, font.family);
      }
    }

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
