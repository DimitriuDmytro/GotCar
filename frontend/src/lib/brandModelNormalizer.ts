/**
 * Normalizes and matches vehicle models to standard catalog series/classes.
 * Handles BMW series (328i -> 3 Series), Mercedes-Benz classes (C300 -> C-Class),
 * Audi A/Q lines, and other brand naming variations.
 */

export interface ModelRecord {
  id: string;
  name: string;
  slug: string;
  [key: string]: any;
}

/**
 * Maps submodel or badge strings (e.g. "328i", "530d", "C300", "E220")
 * to their standardized parent series/class name for a given brand.
 */
export function getStandardSeriesName(brandNameOrSlug: string, rawModel: string): string | null {
  if (!rawModel || !brandNameOrSlug) return null;

  const brand = brandNameOrSlug.toLowerCase().trim();
  const raw = rawModel.trim();
  const clean = raw.toLowerCase().replace(/[\s\-_]+/g, '');

  // 1. BMW Series Mapping
  if (brand.includes('bmw')) {
    // 3 Series GT
    if (/^(3|3-series|3series).*(gt|gran\s*turismo)/i.test(raw) || /^(328i?|330i?|335i?|340i?|320d?)\s*gt/i.test(raw)) {
      return '3 Series GT';
    }
    // 5 Series GT
    if (/^(5|5-series|5series).*(gt|gran\s*turismo)/i.test(raw) || /^(528i?|530i?|535i?|550i?|530d?)\s*gt/i.test(raw)) {
      return '5 Series GT';
    }
    // 6 Series Gran Turismo
    if (/^(6|6-series|6series).*(gt|gran\s*turismo)/i.test(raw)) {
      return '6 Series Gran Turismo';
    }
    // 2 Series Gran Coupe / Active Tourer
    if (/^(2|2-series|2series).*(gran\s*coupe|gc)/i.test(raw) || /^(228i?|230i?|m235i?|m240i?).*(gran\s*coupe|gc)/i.test(raw)) {
      return '2 Series Gran Coupe';
    }
    if (/^(2|2-series|2series).*(active\s*tourer)/i.test(raw)) {
      return '2 Series Active Tourer';
    }
    // 4 Series Gran Coupe
    if (/^(4|4-series|4series).*(gran\s*coupe|gc)/i.test(raw) || /^(428i?|430i?|435i?|440i?).*(gran\s*coupe|gc)/i.test(raw)) {
      return '4 Series Gran Coupe';
    }

    // Standard BMW Series: 1, 2, 3, 4, 5, 6, 7, 8
    // 3 Series: 316, 318, 320, 323, 325, 328, 330, 335, 340, M340, 3-series, 3 series, 3 серія
    if (
      /^3(16|18|20|23|25|28|30|35|40)(i|d|e|li|xi|xd|is)?(\s+xdrive|\s+touring|\s+sedan|\s+coupe)?$/i.test(raw) ||
      /^m340(i|d)?$/i.test(clean) ||
      /^(3|3rd)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^3-series$/i.test(clean)
    ) {
      return '3 Series';
    }

    // 5 Series: 518, 520, 523, 525, 528, 530, 535, 540, 545, 550, M550
    if (
      /^5(18|20|23|25|28|30|35|40|45|50)(i|d|e|li|xi|xd)?(\s+xdrive|\s+touring|\s+sedan)?$/i.test(raw) ||
      /^m550(i|d)?$/i.test(clean) ||
      /^(5|5th)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^5-series$/i.test(clean)
    ) {
      return '5 Series';
    }

    // 7 Series: 730, 740, 745, 750, 760, M760
    if (
      /^7(28|30|35|40|45|50|60)(i|d|e|li|ld|xi)?(\s+xdrive|\s+sedan)?$/i.test(raw) ||
      /^m760(i|li)?$/i.test(clean) ||
      /^(7|7th)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^7-series$/i.test(clean)
    ) {
      return '7 Series';
    }

    // 4 Series: 418, 420, 425, 428, 430, 435, 440, M440
    if (
      /^4(18|20|25|28|30|35|40)(i|d|xi|xd)?(\s+xdrive|\s+coupe|\s+cabrio)?$/i.test(raw) ||
      /^m440(i|d)?$/i.test(clean) ||
      /^(4|4th)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^4-series$/i.test(clean)
    ) {
      return '4 Series';
    }

    // 1 Series: 114, 116, 118, 120, 123, 125, 128, 130, 135, M135, M140
    if (
      /^1(14|16|18|20|23|25|28|30|35|40)(i|d)?(\s+xdrive)?$/i.test(raw) ||
      /^m1(35|40)(i)?$/i.test(clean) ||
      /^(1|1st)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^1-series$/i.test(clean)
    ) {
      return '1 Series';
    }

    // 2 Series: 216, 218, 220, 225, 228, 230, M235, M240
    if (
      /^2(14|16|18|20|25|28|30)(i|d)?(\s+xdrive)?$/i.test(raw) ||
      /^m2(35|40)(i)?$/i.test(clean) ||
      /^(2|2nd)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^2-series$/i.test(clean)
    ) {
      return '2 Series';
    }

    // 6 Series: 630, 635, 640, 645, 650
    if (
      /^6(30|35|40|45|50)(i|d)?(\s+xdrive)?$/i.test(raw) ||
      /^(6|6th)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^6-series$/i.test(clean)
    ) {
      return '6 Series';
    }

    // 8 Series: 840, 850, M850
    if (
      /^8(40|50)(i|d)?(\s+xdrive)?$/i.test(raw) ||
      /^m850(i)?$/i.test(clean) ||
      /^(8|8th)\s*(series|er|reihe|серія|серия)$/i.test(raw) ||
      /^8-series$/i.test(clean)
    ) {
      return '8 Series';
    }

    // X Models: X5 M, X6 M vs X5, X6
    if (/^x5\s*m$/i.test(raw) || clean === 'x5m') return 'X5 M';
    if (/^x6\s*m$/i.test(raw) || clean === 'x6m') return 'X6 M';
    if (/^x[1-7](\s+xdrive.*|\s+sdrive.*)?$/i.test(raw)) {
      const match = raw.match(/^x([1-7])/i);
      if (match) return `X${match[1]}`;
    }
    if (/^xm$/i.test(clean)) return 'XM';
    if (/^z4(\s+.*)?$/i.test(raw)) return 'Z4';
    if (/^i[347](\s+.*)?$/i.test(raw)) {
      const match = raw.match(/^i([347])/i);
      if (match) return `i${match[1]}`;
    }
    if (/^ix1(\s+.*)?$/i.test(raw)) return 'iX1';
    if (/^ix3(\s+.*)?$/i.test(raw)) return 'iX3';
    if (/^ix(\s+.*)?$/i.test(raw)) return 'iX';
  }

  // 2. Mercedes-Benz Class Mapping
  if (brand.includes('mercedes') || brand.includes('benz')) {
    // C-Class: C180, C200, C220, C250, C300, C350, C43, C63, C-Class
    if (/^c[\s\-_]?(180|200|220|250|280|300|320|350|400|43|63)(\s+amg|\s+4matic|\s+cdi|\s+d|\s+e)?$/i.test(raw) || /^c[\s\-_]?class$/i.test(raw)) {
      return 'C-Class';
    }
    // E-Class: E200, E220, E250, E300, E350, E400, E450, E500, E53, E63, E-Class
    if (/^e[\s\-_]?(200|220|250|280|300|320|350|400|450|500|550|43|53|63)(\s+amg|\s+4matic|\s+cdi|\s+d|\s+e)?$/i.test(raw) || /^e[\s\-_]?class$/i.test(raw)) {
      return 'E-Class';
    }
    // S-Class: S320, S350, S400, S450, S500, S550, S560, S580, S600, S63, S65, S-Class
    if (/^s[\s\-_]?(320|350|400|450|500|550|560|580|600|63|65)(\s+amg|\s+4matic|\s+cdi|\s+d|\s+e|\s+l)?$/i.test(raw) || /^s[\s\-_]?class$/i.test(raw)) {
      return 'S-Class';
    }
    // A-Class: A160, A180, A200, A220, A250, A35, A45, A-Class
    if (/^a[\s\-_]?(160|180|200|220|250|35|45)(\s+amg|\s+4matic|\s+cdi|\s+d)?$/i.test(raw) || /^a[\s\-_]?class$/i.test(raw)) {
      return 'A-Class';
    }
    // B-Class: B180, B200, B220, B250, B-Class
    if (/^b[\s\-_]?(160|180|200|220|250)(\s+4matic|\s+cdi|\s+d)?$/i.test(raw) || /^b[\s\-_]?class$/i.test(raw)) {
      return 'B-Class';
    }
    // CLA: CLA 180, CLA 200, CLA 220, CLA 250, CLA 35, CLA 45
    if (/^cla[\s\-_]?(180|200|220|250|35|45)?(\s+amg|\s+4matic|\s+cdi|\s+d)?$/i.test(raw) || /^cla[\s\-_]?class$/i.test(raw)) {
      return 'CLA';
    }
    // CLS: CLS 350, CLS 400, CLS 450, CLS 53, CLS 63
    if (/^cls[\s\-_]?(350|400|450|500|550|53|63)?(\s+amg|\s+4matic|\s+cdi|\s+d)?$/i.test(raw) || /^cls[\s\-_]?class$/i.test(raw)) {
      return 'CLS';
    }
    // GLC: GLC 200, GLC 220, GLC 250, GLC 300, GLC 43, GLC 63
    if (/^glc[\s\-_]?coupe/i.test(raw)) return 'GLC Coupe';
    if (/^glc[\s\-_]?(200|220|250|300|350|43|63)?(\s+amg|\s+4matic|\s+d|\s+e)?$/i.test(raw) || /^glc[\s\-_]?class$/i.test(raw)) {
      return 'GLC';
    }
    // GLE: GLE 300, GLE 350, GLE 400, GLE 450, GLE 53, GLE 63
    if (/^gle[\s\-_]?coupe/i.test(raw)) return 'GLE Coupe';
    if (/^gle[\s\-_]?(300|350|400|450|500|53|63)?(\s+amg|\s+4matic|\s+d|\s+e)?$/i.test(raw) || /^gle[\s\-_]?class$/i.test(raw)) {
      return 'GLE';
    }
    // GLS: GLS 350, GLS 400, GLS 450, GLS 580, GLS 63
    if (/^gls[\s\-_]?(350|400|450|500|580|63)?(\s+amg|\s+4matic|\s+d)?$/i.test(raw) || /^gls[\s\-_]?class$/i.test(raw)) {
      return 'GLS';
    }
    // GLA
    if (/^gla[\s\-_]?(180|200|220|250|45)?(\s+amg|\s+4matic|\s+d)?$/i.test(raw) || /^gla[\s\-_]?class$/i.test(raw)) {
      return 'GLA';
    }
    // GLB
    if (/^glb[\s\-_]?(180|200|220|250|35)?(\s+amg|\s+4matic|\s+d)?$/i.test(raw) || /^glb[\s\-_]?class$/i.test(raw)) {
      return 'GLB';
    }
    // G-Class
    if (/^g[\s\-_]?(350|400|500|550|63|65)?(\s+amg|\s+cdi|\s+d)?$/i.test(raw) || /^g[\s\-_]?class$/i.test(raw) || clean === 'gclass') {
      return 'G-Class';
    }
  }

  // 3. Audi Line Mapping
  if (brand.includes('audi')) {
    // A lines: A1..A8
    const aMatch = raw.match(/^a([1-8])(\s+.*)?$/i);
    if (aMatch) {
      if (/allroad/i.test(raw)) return `A${aMatch[1]} Allroad`;
      return `A${aMatch[1]}`;
    }
    // Q lines: Q2..Q8
    const qMatch = raw.match(/^q([2-8])(\s+.*)?$/i);
    if (qMatch) {
      if (/sportback/i.test(raw)) return `Q${qMatch[1]} Sportback`;
      return `Q${qMatch[1]}`;
    }
    // S lines: S3..S8
    const sMatch = raw.match(/^s([3-8])(\s+.*)?$/i);
    if (sMatch) return `S${sMatch[1]}`;
    // RS lines: RS3..RS7, RS Q3, RS Q8
    if (/^rs\s*q3/i.test(raw)) return 'RS Q3';
    if (/^rs\s*q8/i.test(raw)) return 'RS Q8';
    const rsMatch = raw.match(/^rs([3-7])(\s+.*)?$/i);
    if (rsMatch) return `RS${rsMatch[1]}`;
  }

  // 4. Tesla Mapping
  if (brand.includes('tesla')) {
    if (/model\s*3/i.test(raw) || clean === 'model3') return 'Model 3';
    if (/model\s*y/i.test(raw) || clean === 'modely') return 'Model Y';
    if (/model\s*s/i.test(raw) || clean === 'models') return 'Model S';
    if (/model\s*x/i.test(raw) || clean === 'modelx') return 'Model X';
    if (/cybertruck/i.test(raw)) return 'Cybertruck';
  }

  // 5. Mazda
  if (brand.includes('mazda')) {
    if (/^(mazda\s*)?3$/i.test(raw) || clean === 'mazda3' || clean === '3') return '3';
    if (/^(mazda\s*)?6$/i.test(raw) || clean === 'mazda6' || clean === '6') return '6';
    if (/cx[\s\-_]?5/i.test(raw)) return 'CX-5';
    if (/cx[\s\-_]?30/i.test(raw)) return 'CX-30';
    if (/cx[\s\-_]?9/i.test(raw)) return 'CX-9';
  }

  return null;
}

/**
 * Searches a list of available models for the best match given a raw model string and brand.
 * 1. Checks exact match (name or slug).
 * 2. Checks series/class mapping (e.g. 328i -> 3 Series).
 * 3. Checks fuzzy/substring match.
 */
export function findBestMatchingModel(
  brandNameOrSlug: string,
  rawModelInput: string,
  availableModels: ModelRecord[]
): ModelRecord | null {
  if (!rawModelInput || !availableModels || availableModels.length === 0) {
    return null;
  }

  const cleanRaw = rawModelInput.trim().toLowerCase();
  const rawNormalized = cleanRaw.replace(/[^a-z0-9а-яіїєґ]/gi, '');

  // 1. Direct exact match by ID, slug, or name
  const exact = availableModels.find(
    (m) =>
      m.id === rawModelInput ||
      m.slug.toLowerCase() === cleanRaw ||
      m.name.toLowerCase() === cleanRaw
  );
  if (exact) return exact;

  // 2. Direct normalized exact match
  const exactNorm = availableModels.find((m) => {
    const mNorm = m.name.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
    const mSlugNorm = m.slug.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
    return mNorm === rawNormalized || mSlugNorm === rawNormalized;
  });
  if (exactNorm) return exactNorm;

  // 3. Series/Class Rule Mapping (e.g. BMW 328i -> 3 Series, Mercedes C300 -> C-Class)
  const seriesName = getStandardSeriesName(brandNameOrSlug, rawModelInput);
  if (seriesName) {
    const seriesMatch = availableModels.find(
      (m) =>
        m.name.toLowerCase() === seriesName.toLowerCase() ||
        m.slug.toLowerCase() === seriesName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    );
    if (seriesMatch) return seriesMatch;
  }

  // 4. Substring / Prefix match
  const prefixMatch = availableModels.find((m) => {
    const mNorm = m.name.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
    if (!mNorm) return false;
    return rawNormalized.startsWith(mNorm) || mNorm.startsWith(rawNormalized);
  });
  if (prefixMatch) return prefixMatch;

  // 5. Broad substring match
  const subMatch = availableModels.find((m) => {
    const mNorm = m.name.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
    if (!mNorm || mNorm.length < 2) return false;
    return rawNormalized.includes(mNorm) || mNorm.includes(rawNormalized);
  });
  if (subMatch) return subMatch;

  return null;
}
