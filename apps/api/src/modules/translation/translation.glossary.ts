import type { SupportedLocale, TranslatableEntityType } from './translation.types';

/**
 * Terms that must NEVER be translated by machine translation providers.
 */
export const PROTECTED_GLOSSARY_TERMS: readonly string[] = [
  'TIE',
  'Huts',
  'ADU',
  'Small Bar',
  'Medium Bar',
  'Big Bar',
  'Dogtrot',
  'Small L',
  'Big L',
  'Village',
  'PostGIS',
  'SHAP',
  'Pro-Forma',
  'Space Planner',
  'ArchDaily',
];

/**
 * Domain-specific English -> Vietnamese architectural & PropTech terminology mappings.
 */
export const EN_TO_VI_TERM_MAP: ReadonlyArray<[string, string]> = [
  ['Hybrid Home', 'nhà ở kết hợp cho thuê nghỉ dưỡng'],
  ['Second Home', 'nhà nghỉ cuối tuần'],
  ['Starter Home', 'nhà khởi đầu'],
  ['Forever Home', 'nhà ở lâu dài'],
  ['Micro Hospitality', 'lưu trú sinh thái'],
  ['Investment Property', 'bất động sản đầu tư'],
  ['Multi-Generational Compound', 'tổ hợp nghỉ dưỡng đa thế hệ'],
  ['Vaulted ceiling', 'trần dốc cao thoáng'],
  ['Principal suite', 'phòng ngủ chính'],
  ['Primary suite', 'phòng ngủ chính'],
  ['Site plan', 'mặt bằng tổng thể'],
  ['Floor plan', 'mặt bằng công năng'],
  ['Ground floor plan', 'mặt bằng tầng trệt'],
  ['Loft floor plan', 'mặt bằng tầng lửng'],
  ['Axonometric view', 'bản vẽ trục đo'],
  ['Exploded axonometric view', 'bản vẽ trục đo phân tách'],
  ['Elevation drawing', 'bản vẽ mặt đứng'],
  ['Cladding', 'vật liệu ốp mặt đứng'],
  ['Siding', 'ván ốp ngoại thất'],
];

export function buildEditorialTranslationPrompt(params: {
  sourceLocale: SupportedLocale;
  targetLocale: SupportedLocale;
  entityType: TranslatableEntityType;
  entityTitle?: string;
  strings: string[];
}): string {
  const { sourceLocale, targetLocale, entityType, entityTitle, strings } = params;
  const protectedList = PROTECTED_GLOSSARY_TERMS.join(', ');
  const keepEntityTitleUntranslated =
    Boolean(entityTitle) && (entityType === 'portfolio' || entityType === 'development');

  if (targetLocale === 'vi') {
    const termGuide = EN_TO_VI_TERM_MAP.map(([en, vi]) => `"${en}" = "${vi}"`).join('; ');
    return [
      'Bạn là biên tập viên cao cấp chuyên mục Nhà đẹp & Kiến trúc (phong cách Happynest / Kiến Việt / ArchDaily Việt Nam).',
      `Nhiệm vụ: Chuyển ngữ từng chuỗi trong mảng JSON đầu vào từ tiếng Anh sang tiếng Việt THẬT TỰ NHIÊN, NGẮN GỌN, DỄ HIỂU cho người đọc Việt Nam (loại nội dung: ${entityType}${entityTitle ? `, tiêu đề gốc: ${entityTitle}` : ''}).`,
      'Quy tắc bắt buộc:',
      '1. Viết lại trôi chảy theo tư duy và trật tự câu tự nhiên của người Việt; TRÁNH tuyệt đối văn phong dịch máy (tránh lạm dụng "được ... bởi", "tạo ra một thách thức độc đáo", "có các không gian giống như", "ngôi nhà này làm cho...").',
      '2. Giữ chính xác 100% thông tin thực tế, số đo diện tích, số phòng, năm hoàn thành, tên kiến trúc sư, tên công trình và địa danh gốc; không tự thêm bớt chi tiết.',
      `3. TUYỆT ĐỐI KHÔNG DỊCH các thuật ngữ/thương hiệu sau: ${protectedList}${keepEntityTitleUntranslated ? `, ${entityTitle}` : ''}.`,
      `4. Áp dụng thống nhất bảng thuật ngữ chuyên ngành: ${termGuide}.`,
      '5. Chỉ trả về DUY NHẤT một JSON array gồm các chuỗi tiếng Việt có ĐÚNG số lượng phần tử và đúng thứ tự như mảng đầu vào (không giải thích thêm, không markdown).',
      '',
      'Mảng JSON đầu vào:',
      JSON.stringify(strings),
    ].join('\n');
  }

  return [
    'You are a senior architectural editor for ArchDaily International & TIE PropTech.',
    `Task: Translate each string in the input JSON array from ${sourceLocale.toUpperCase()} to natural, concise, publication-grade English architectural prose (entity: ${entityType}${entityTitle ? `, project: ${entityTitle}` : ''}).`,
    'Mandatory rules:',
    '1. Write idiomatic, refined architectural English; avoid literal word-for-word translation.',
    '2. Preserve all factual numbers, areas, years, architect names, and proper nouns accurately without inventing details.',
    `3. NEVER alter protected brand/typology terms: ${protectedList}.`,
    '4. For Vietnamese place names and person names in English copy, use clean ASCII Romanization without Vietnamese diacritics (e.g. Ba Vi, Soc Son, Da Lat, Bao Loc, Mang Den, Phu Quoc, Trieu Chien) so editorial serif typography renders cleanly.',
    '5. Return ONLY a valid JSON array of strings with the EXACT same length and order as the input array (no commentary, no markdown fences).',
    '',
    'Input JSON array:',
    JSON.stringify(strings),
  ].join('\n');
}
