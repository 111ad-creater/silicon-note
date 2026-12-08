/**
 * Unified Code Block Usage Guides registry across the entire SiliconNote site.
 * Provides structured { envTag, envTone, purpose, requirements, steps, verifyTip }
 * for every curriculum code block (63) and training camp / tool / cheatsheet / generator block (28).
 */

import { CURRICULUM_CODE_GUIDES_PART1 } from './codeGuidesPart1.js';
import { CURRICULUM_CODE_GUIDES_PART2 } from './codeGuidesPart2.js';
import { CAMP_CODE_GUIDES } from './codeGuidesCamp.js';

export const CURRICULUM_CODE_GUIDES = {
  ...CURRICULUM_CODE_GUIDES_PART1,
  ...CURRICULUM_CODE_GUIDES_PART2,
};

export { CAMP_CODE_GUIDES };

export function getCurriculumCodeGuide(lessonId, blockIdx = 1) {
  if (!lessonId) return null;
  return (
    CURRICULUM_CODE_GUIDES[`${lessonId}#${blockIdx}`] ||
    CURRICULUM_CODE_GUIDES[`${lessonId}#1`] ||
    null
  );
}

export function getCampCodeGuide(key) {
  if (!key) return null;
  return CAMP_CODE_GUIDES[key] || null;
}

export function formatCodeGuideSearchText(guide) {
  if (!guide) return '';
  const stepsText = Array.isArray(guide.steps) ? guide.steps.join(' ') : '';
  return `${guide.envTag || ''} ${guide.purpose || ''} ${guide.requirements || ''} ${stepsText} ${guide.verifyTip || ''}`;
}
