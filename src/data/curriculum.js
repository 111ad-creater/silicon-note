import { module0 } from './modules/module0.js';
import { module1 } from './modules/module1.js';
import { module2 } from './modules/module2.js';
import { module3 } from './modules/module3.js';
import { module4 } from './modules/module4.js';
import { module5 } from './modules/module5.js';
import { module6 } from './modules/module6.js';
import { module7 } from './modules/module7.js';
import { module8 } from './modules/module8.js';
import { module9 } from './modules/module9.js';
import { SPIRAL_EXTRA_LESSONS_BY_MODULE } from './modules/moduleSpiral.js';
import { EXERCISES_BY_LESSON } from './exercises.js';
import { HANDSON_BLOCKS_BY_LESSON } from './handson/index.js';

function injectLessonExtras(stage) {
  const extras = SPIRAL_EXTRA_LESSONS_BY_MODULE[stage.id] || [];
  const mergedLessons = [...stage.lessons, ...extras];

  return {
    ...stage,
    lessons: mergedLessons.map((lesson) => {
      const handsonBlocks = HANDSON_BLOCKS_BY_LESSON[lesson.id] || [];
      const items = EXERCISES_BY_LESSON[lesson.id];
      const hasExercises = Array.isArray(items) && items.length > 0;
      if (handsonBlocks.length === 0 && !hasExercises) return lesson;

      const blocks = [...lesson.blocks];
      const quizIdx = blocks.findIndex((b) => b.type === 'quiz');
      const toInsert = [
        ...handsonBlocks,
        ...(hasExercises ? [{ type: 'exercises', lessonId: lesson.id, items }] : []),
      ];

      if (quizIdx >= 0) {
        blocks.splice(quizIdx, 0, ...toInsert);
      } else {
        blocks.push(...toInsert);
      }

      return { ...lesson, blocks };
    }),
  };
}

export const CURRICULUM_STAGES = [
  module0,
  module1,
  module2,
  module3,
  module4,
  module5,
  module6,
  module7,
  module8,
  module9,
].map(injectLessonExtras);
