import { WALKTHROUGHS_PART1 } from './part1.js';
import { WALKTHROUGHS_PART2 } from './part2.js';
import { WALKTHROUGHS_PART3 } from './part3.js';

export const CODE_WALKTHROUGHS = {
  ...WALKTHROUGHS_PART1,
  ...WALKTHROUGHS_PART2,
  ...WALKTHROUGHS_PART3,
};

export function getCodeWalkthrough(codeKey) {
  if (!codeKey) return null;
  return CODE_WALKTHROUGHS[codeKey] || null;
}
