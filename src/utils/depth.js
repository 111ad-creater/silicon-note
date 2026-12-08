import { CURRICULUM_STAGES } from '../data/curriculum';
import {
  DEPTH_TRACKS,
  LESSON_DEPTH_MAP,
  LAB_DEPTH_MAP,
  SPIRAL_STAGES,
  SPIRAL_STAGE_MAP,
  getSpiralSequence,
  getSpiralLocation,
  getSpiralNeighbors,
  getSpiralStageProgress,
  getLessonSpiralContrast,
} from '../data/depthTracks';

export {
  SPIRAL_STAGES,
  SPIRAL_STAGE_MAP,
  getSpiralSequence,
  getSpiralLocation,
  getSpiralNeighbors,
  getSpiralStageProgress,
  getLessonSpiralContrast,
};

export const DEPTH_IDS = ['intro', 'advanced', 'principal'];
export const DEPTH_FILTERS = ['all', ...DEPTH_IDS];

const FALLBACK_META = {
  intro: { id: 'intro', label: '入门总览', duration: '1-3个月' },
  advanced: { id: 'advanced', label: '进阶实战', duration: '6个月-1年' },
  principal: { id: 'principal', label: '顶尖深水区', duration: '无上限' },
};

// DEPTH_TRACKS may be an object keyed by id OR an array of { id, ... }.
function normalizeTracks(raw) {
  const out = {};
  if (Array.isArray(raw)) raw.forEach((t) => { if (t && t.id) out[t.id] = t; });
  else if (raw && typeof raw === 'object') Object.keys(raw).forEach((k) => { out[k] = { id: k, ...raw[k] }; });
  DEPTH_IDS.forEach((id) => { out[id] = { ...FALLBACK_META[id], ...(out[id] || {}) }; });
  return out;
}
export const TRACKS = normalizeTracks(DEPTH_TRACKS);

const FLAT = CURRICULUM_STAGES.flatMap((stage, sIdx) =>
  stage.lessons.map((lesson, lIdx) => ({ lesson, stage, order: sIdx * 1000 + lIdx }))
);

const LESSON_BY_ID = FLAT.reduce((acc, entry) => {
  acc[entry.lesson.id] = entry;
  return acc;
}, {});

export function getLessonDepth(lessonOrId) {
  const id = typeof lessonOrId === 'string' ? lessonOrId : lessonOrId?.id;
  const entry = LESSON_DEPTH_MAP ? LESSON_DEPTH_MAP[id] : null;
  const d = (entry && (entry.depth || entry)) || (typeof lessonOrId === 'object' && lessonOrId?.depth);
  return DEPTH_IDS.includes(d) ? d : 'intro';
}

export function getLessonMinutes(id) {
  const entry = LESSON_DEPTH_MAP ? LESSON_DEPTH_MAP[id] : null;
  return entry && typeof entry.estMinutes === 'number' ? entry.estMinutes : null;
}

export function getLabDepth(labId) {
  const v = LAB_DEPTH_MAP ? LAB_DEPTH_MAP[labId] : null;
  const d = typeof v === 'string' ? v : v?.depth;
  return DEPTH_IDS.includes(d) ? d : 'intro';
}

/** Ordered lessons of one depth (strictly aligned with SPIRAL_STAGES order). */
export function getTrackLessons(depth) {
  const seq = typeof getSpiralSequence === 'function' ? getSpiralSequence(depth) : [];
  const fromSpiral = seq
    .map((id) => LESSON_BY_ID[id])
    .filter(Boolean)
    .map((x) => ({ ...x.lesson, stage: x.stage }));
  if (fromSpiral.length > 0) return fromSpiral;

  return FLAT
    .filter((x) => getLessonDepth(x.lesson) === depth)
    .sort((a, b) => {
      const ta = LESSON_DEPTH_MAP?.[a.lesson.id]?.trackOrder;
      const tb = LESSON_DEPTH_MAP?.[b.lesson.id]?.trackOrder;
      if (typeof ta === 'number' && typeof tb === 'number' && ta !== tb) return ta - tb;
      return a.order - b.order;
    })
    .map((x) => ({ ...x.lesson, stage: x.stage }));
}

export function getTrackEntryLesson(depth, completed = []) {
  const list = getTrackLessons(depth);
  const firstOpen = list.find((l) => !completed.includes(l.id));
  return (firstOpen || list[0] || {}).id || '1.1';
}

/** First not-completed lesson strictly walking 入门所有 (22) → 进阶所有 (27) → 顶尖所有 (14). */
export function getContinueLesson(completed = []) {
  const doneSet = new Set(completed);
  const allIds = typeof getSpiralSequence === 'function' ? getSpiralSequence('all') : [];
  for (const id of allIds) {
    if (!doneSet.has(id) && LESSON_BY_ID[id]) {
      const entry = LESSON_BY_ID[id];
      return {
        ...entry.lesson,
        stage: entry.stage,
        spiralLocation: typeof getSpiralLocation === 'function' ? getSpiralLocation(id) : null,
      };
    }
  }
  for (const d of DEPTH_IDS) {
    const l = getTrackLessons(d).find((x) => !doneSet.has(x.id));
    if (l) {
      return {
        ...l,
        spiralLocation: typeof getSpiralLocation === 'function' ? getSpiralLocation(l.id) : null,
      };
    }
  }
  return null;
}

export function getDepthStats(completed = []) {
  const stats = {};
  DEPTH_IDS.forEach((d) => {
    const lessons = getTrackLessons(d);
    const moduleIds = new Set(lessons.map((l) => l.stage.id));
    const done = lessons.filter((l) => completed.includes(l.id)).length;
    const minutes = lessons.reduce((acc, l) => acc + (getLessonMinutes(l.id) || 0), 0);
    stats[d] = {
      total: lessons.length,
      done,
      pct: lessons.length ? Math.round((done / lessons.length) * 100) : 0,
      moduleCount: moduleIds.size,
      minutes,
    };
  });
  return stats;
}

export function getStageDepthMix(stage) {
  const mix = { intro: 0, advanced: 0, principal: 0 };
  stage.lessons.forEach((l) => { mix[getLessonDepth(l)] += 1; });
  return mix;
}
