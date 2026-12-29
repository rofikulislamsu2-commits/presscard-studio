export interface GoogleFontOption {
  family: string;
  label: string;
  style: string;
  weights: string;
}

export const BENGALI_GOOGLE_FONTS: GoogleFontOption[] = [
  { family: 'Hind Siliguri', label: 'হিন্ড শিলিগুড়ি', style: 'আধুনিক নিউজ হেডলাইন', weights: '400;500;600;700' },
  { family: 'Noto Sans Bengali', label: 'নোটো স্যান্স বাংলা', style: 'পরিষ্কার ও স্ট্যান্ডার্ড', weights: '400;500;600;700;800' },
  { family: 'Noto Serif Bengali', label: 'নোটো সেরিফ বাংলা', style: 'সংবাদপত্র ক্লাসিক', weights: '400;500;600;700;800' },
  { family: 'Tiro Bangla', label: 'তিরো বাংলা', style: 'এডিটোরিয়াল ও প্রিন্ট', weights: '400' },
  { family: 'Baloo Da 2', label: 'বালু দা ২', style: 'বোল্ড ও গোলগাল', weights: '400;500;600;700;800' },
  { family: 'Anek Bangla', label: 'অনেক বাংলা', style: 'ডিসপ্লে ও শিরোনাম', weights: '400;500;600;700;800' },
  { family: 'Mina', label: 'মিনা', style: 'মিনিমাল ও পরিচ্ছন্ন', weights: '400;700' },
  { family: 'Galada', label: 'গলাদা', style: 'স্টাইলিশ ক্যালিগ্রাফি', weights: '400' },
  { family: 'Atma', label: 'আত্মা', style: 'পোস্টার ও আকর্ষণীয়', weights: '400;500;600;700' },
  { family: 'Alkatra', label: 'আলকাতরা', style: 'আর্টিস্টিক ডিসপ্লে', weights: '400;500;600;700' },
  { family: 'Noto Serif', label: 'নোটো সেরিফ', style: 'মাল্টি-স্ক্রিপ্ট সেরিফ', weights: '400;600;700' },
  { family: 'Mukta', label: 'মুক্তা', style: 'ক্লিন হেডলাইন', weights: '400;600;700' },
  { family: 'Poppins', label: 'পপিনস (ইংরেজি/নম্বর)', style: 'আধুনিক জ্যামিতিক', weights: '400;600;700' },
  { family: 'Oswald', label: 'অসওয়াল্ড (ইংরেজি/নম্বর)', style: 'বোল্ড কন্ডেন্সড', weights: '400;600;700' },
];

const loadedFamilies = new Set<string>(['Hind Siliguri', 'Noto Serif Bengali']);
const customUploadedFamilies = new Set<string>();

function buildGoogleFontUrl(family: string, weights?: string): string {
  const cleanName = family.trim().replace(/\s+/g, '+');
  if (weights && weights.includes(';')) {
    return `https://fonts.googleapis.com/css2?family=${cleanName}:wght@${weights}&display=swap`;
  }
  if (weights) {
    return `https://fonts.googleapis.com/css2?family=${cleanName}:wght@${weights}&display=swap`;
  }
  return `https://fonts.googleapis.com/css2?family=${cleanName}:wght@400;600;700&display=swap`;
}

export async function loadGoogleFont(family: string, explicitWeights?: string): Promise<boolean> {
  const trimmed = family.trim();
  if (!trimmed) return false;

  if (customUploadedFamilies.has(trimmed)) {
    return true;
  }

  const known = BENGALI_GOOGLE_FONTS.find(
    (f) => f.family.toLowerCase() === trimmed.toLowerCase()
  );
  const weights = explicitWeights || known?.weights;

  const linkId = `gf-${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  if (!document.getElementById(linkId)) {
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = buildGoogleFontUrl(trimmed, weights);

    // Fallback URL without wght axis for variable/single-weight fonts that reject :wght@
    const loadedPromise = new Promise<boolean>((resolve) => {
      link.onload = () => resolve(true);
      link.onerror = () => {
        const retry = document.createElement('link');
        retry.id = `${linkId}-retry`;
        retry.rel = 'stylesheet';
        retry.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(trimmed).replace(/%20/g, '+')}&display=swap`;
        retry.onload = () => resolve(true);
        retry.onerror = () => resolve(false);
        document.head.appendChild(retry);
      };
    });

    document.head.appendChild(link);
    const ok = await loadedPromise;
    if (!ok) return false;
  }

  try {
    if (document.fonts && document.fonts.load) {
      await Promise.allSettled([
        document.fonts.load(`700 48px "${trimmed}"`, 'বাংলা সংবাদ ১২৩'),
        document.fonts.load(`400 28px "${trimmed}"`, 'বাংলা সংবাদ ১২৩'),
      ]);
      await document.fonts.ready;
    }
  } catch {
    // ignore load failures gracefully
  }

  loadedFamilies.add(trimmed);
  return true;
}

export function isFontLoaded(family: string): boolean {
  return loadedFamilies.has(family.trim()) || customUploadedFamilies.has(family.trim());
}

export async function loadCustomFontFile(file: File): Promise<string | null> {
  try {
    const buf = await file.arrayBuffer();
    const baseName = file.name.replace(/\.(ttf|otf|woff2?|eot)$/i, '').replace(/[^\w\s-]/g, '').trim();
    const family = baseName ? `Custom-${baseName.slice(0, 28)}` : `CustomFont-${Date.now()}`;
    const face = new FontFace(family, buf);
    const loaded = await face.load();
    document.fonts.add(loaded);
    await document.fonts.ready;
    customUploadedFamilies.add(family);
    loadedFamilies.add(family);
    return family;
  } catch {
    return null;
  }
}

export function getCustomUploadedFontNames(): string[] {
  return Array.from(customUploadedFamilies);
}
