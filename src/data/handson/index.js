import { HANDSON_PREP } from './handsonPrep.js';
import { HANDSON_M1_M2_M3 } from './handsonM1M2M3.js';
import { HANDSON_M4_M5 } from './handsonM4M5.js';
import { HANDSON_M6_M7 } from './handsonM6M7.js';
import { HANDSON_M8_M9 } from './handsonM8M9.js';

export const HANDSON_BLOCKS_BY_LESSON = {
  ...HANDSON_PREP,
  ...HANDSON_M1_M2_M3,
  ...HANDSON_M4_M5,
  ...HANDSON_M6_M7,
  ...HANDSON_M8_M9,
};
