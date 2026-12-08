export const DEPTH_ORDER = ['intro', 'advanced', 'principal'];

export const DEPTH_STYLES = {
  intro: {
    id: 'intro', level: 1, label: '入门总览', short: '入门', lens: '入门直觉', stratum: '浅层 · 物理直觉与算账',
    duration: '1-3 个月', durationShort: '1-3月',
    text: 'text-depth-1-fg', soft: 'bg-depth-1/10', tint: 'bg-depth-1/[0.05]', tintHover: 'hover:bg-depth-1/[0.10]',
    border: 'border-depth-1/25', borderHover: 'hover:border-depth-1/45', ring: 'ring-depth-1/40',
    solid: 'bg-depth-1', bar: 'bg-depth-1', ink: 'bg-depth-1', dotTodo: 'ring-1 ring-inset ring-depth-1/45',
    node: 'bg-depth-1/15 text-depth-1-fg ring-1 ring-depth-1/40',
    activeCard: 'ring-2 ring-depth-1/55 shadow-glow-d1',
    accentTop: 'border-t-2 border-t-depth-1',
    rail: 'before:bg-depth-1/55',
    cta: 'bg-depth-1-fg hover:bg-depth-1-fg/90 text-white dark:text-slate-950',
  },
  advanced: {
    id: 'advanced', level: 2, label: '进阶实战', short: '进阶', lens: '进阶实战', stratum: '中层 · 系统实现与生产调优',
    duration: '6 个月-1 年', durationShort: '6-12月',
    text: 'text-depth-2-fg', soft: 'bg-depth-2/10', tint: 'bg-depth-2/[0.06]', tintHover: 'hover:bg-depth-2/[0.12]',
    border: 'border-depth-2/25', borderHover: 'hover:border-depth-2/45', ring: 'ring-depth-2/40',
    solid: 'bg-depth-2', bar: 'bg-depth-2', ink: 'bg-depth-2', dotTodo: 'ring-1 ring-inset ring-depth-2/45',
    node: 'bg-depth-2/15 text-depth-2-fg ring-1 ring-depth-2/40',
    activeCard: 'ring-2 ring-depth-2/55 shadow-glow-d2',
    accentTop: 'border-t-2 border-t-depth-2',
    rail: 'before:bg-depth-2/55',
    cta: 'bg-depth-2-fg hover:bg-depth-2-fg/90 text-white dark:text-slate-950',
  },
  principal: {
    id: 'principal', level: 3, label: '顶尖深水区', short: '顶尖', lens: '顶尖深潜', stratum: '深层 · 微架构极限与软硬协同',
    duration: '无上限', durationShort: '∞',
    text: 'text-depth-3-fg', soft: 'bg-depth-3/10', tint: 'bg-depth-3/[0.08]', tintHover: 'hover:bg-depth-3/[0.14]',
    border: 'border-depth-3/25', borderHover: 'hover:border-depth-3/45', ring: 'ring-depth-3/40',
    solid: 'bg-depth-3', bar: 'bg-depth-3', ink: 'bg-depth-3', dotTodo: 'ring-1 ring-inset ring-depth-3/45',
    node: 'bg-depth-3/15 text-depth-3-fg ring-1 ring-depth-3/40',
    activeCard: 'ring-2 ring-depth-3/55 shadow-glow-d3',
    accentTop: 'border-t-2 border-t-depth-3',
    rail: 'before:bg-depth-3/55',
    cta: 'bg-depth-3-fg hover:bg-depth-3-fg/90 text-white dark:text-slate-950',
  },
};

export const getDepthStyle = (d) => DEPTH_STYLES[d] || DEPTH_STYLES.intro;
