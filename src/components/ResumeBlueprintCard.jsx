import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Pencil,
  Eye,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { copyTextToClipboard } from './CodeBlock';
import { useOwnerMode } from '../context/OwnerModeContext';
import { CLOUD_HYDRATED_EVENT, notifySyncedStorageChanged } from '../utils/ownerSync';

const STORAGE_KEY = 'sn_resume_blueprint_v1';

export const DEFAULT_RESUME_BLUEPRINT = `[你的姓名]
求职意向：AI 推理性能优化实习生 / AI Infra 实习生（异构算力与底层性能分析方向）
手机：[138-xxxx-xxxx]   |   邮箱：[your_email@example.com]   |   GitHub：[github.com/yourid]   |   技术站：[SiliconNote 链接]

## 教育背景
| 华中师范大学  |  物理学院 · 集成电路设计与集成系统（本科） | 2024.09 – 2028.06 |
核心课程与自修体系：半导体物理、数字电路与 FPGA 硬件实验、模拟 CMOS 集成电路设计、信息论；系统自修 GPU/TPU/昇腾 NPU 微架构、HBM 存储层次及大模型推理系统优化。

## 专业技能
•  推理框架与性能剖析：熟悉 vLLM、SGLang 推理调度架构（PagedAttention、Continuous Batching、Prefix Caching）；熟练使用 NVIDIA Nsight Systems (\`nsys\`)、Nsight Compute (\`ncu\`) [及昇腾 msProf] 进行算子级与全链路瓶颈定位。
•  编程语言与算子开发：熟练使用 Python 与 PyTorch；具备 Triton 融合算子编写与调优经验；熟悉现代 C++（内存管理、多线程并发基础）与 Linux 开发环境；了解 CUDA / [Ascend C] 编程模型。
•  硬件直觉与体系结构：理解 GPU/NPU 计算单元与 HBM/SRAM 存储墙约束，具备 Roofline 算力/带宽建模、实测波形与底层异常隔离排障能力。
•  工程协作与英语能力：熟练使用 Git / Docker；具备无障碍阅读英文技术文档、架构白皮书及开源社区英文 Issue/PR 协作能力。

## 开源社区贡献（Open Source）
| [vLLM / SGLang / vLLM-Ascend]  |  Contributor  [github.com/org/repo/pull/xxxx] | [2027.01 – 至今] |
•  核心 PR 1（[性能优化 / Bug 修复 / 算子适配]）：定位并修复了 [具体场景，如：某量化模型在特定 Batch Size 下显存异常或调度开销过高] 的问题，提交 [PR #xxxx] 已合入主干，使 [具体指标或测试覆盖率提升 xx%]。
•  破冰 PR 2（[测试补全 / Profiling 脚本修复]）：完善了 [具体模块或 Benchmark 脚本] 的单元测试与边界条件校验（[PR #xxxx] 已合入），确保在 [单卡/国产 NPU] 环境下稳定复现。

## 核心项目经历（按“问题 → 工具 → 实测指标”填写）
| 项目一：主流开源大模型单卡推理全链路硬件瓶颈剖析（Profiling 深度报告） | [2027.01 – 2027.02] |
•  实验设计：在 [云端 L20 / A100 / 4090] 单卡上基于 vLLM 部署 [Qwen2.5-7B / Llama-3-8B]，系统性构造不同输入/输出长度与并发度组合，结合 \`nsys\` 与 \`ncu\` 抓取端到端时间线与算子 Roofline 数据。
•  瓶颈定位：量化对比 Prefill 与 Decode 阶段的硬件表现，实测发现 Decode 阶段 HBM 带宽利用率在 [Batch=x] 时仅达理论峰值的 [xx%]，定位出 [Python CPU 调度开销 / 特定小算子 Launch 延迟 / 显存碎片] 为核心瓶颈。
•  优化验证与跨芯片对比：对比开启 Prefix Caching 与 FP8/AWQ 量化前后的 TTFT/TPOT 拐点变化，吞吐提升 [xx%]；[可选加分项：补充昇腾 NPU \`msProf\` 火焰图对比，定位出 x 处 Host-Device 同步等待问题，完整复现仓库与报告已公开发布]。

| 项目二：基于 Triton 的大模型高频推理融合算子库与数值/性能基准测试 | [2027.03 – 2027.04] |
•  算子实现：针对大模型推理中的 Memory-bound 热点，使用 Triton 从零实现 Fused RMSNorm + Residual Add、Fused SwiGLU [及简化版 PagedAttention Kernel]，消除中间结果反复读写 HBM 的访存开销。
•  精度与调优：构建自动化数值对齐测试套件（FP16/BF16 最大绝对误差控制在 [1e-3] 以内）；结合 \`ncu\` 分析 Warp Occupancy 与 Shared Memory Bank Conflict，调优 Block Size 与向量化访存策略。
•  实测收益：在 [Batch=x, SeqLen=x] 典型推理尺寸下，融合算子较 PyTorch 原生实现提速 [x.xx] 倍，较 \`torch.compile\` 降低访存延迟 [xx%]，有效带宽利用率提升至 [xx%]。

| 项目三：轻量级跨芯片大模型推理压测与硬件遥测套件（CLI 工具） | [2027.04 – 2027.05] |
•  系统架构：与搭档协作开发无冗余依赖的推理评测工具，统一抽象后端接口，支持一键对接 vLLM、SGLang [及昇腾 MindIE]，回放 ShareGPT 真实长短混合流量。
•  硬件遥测：负责底层硬件监控模块，实时同步采集端到端指标（TTFT、TPOT、吞吐量）与硬件状态（显存水位、GPU/NPU 利用率、功耗、温度），并自动生成对比图表，辅助快速评估不同推理引擎与硬件平台的性价比拐点。

## 个人技术沉淀与硬件实践
•  个人技术知识库（SiliconNote）：长期维护开源硬件与 AI 推理学习站，系统沉淀 GPU/NPU 架构笔记、论文拆解与真机 Profiling 排障日志（附线上访问链接）。
•  硬件底层调试实践：独立完成多组 FPGA 硬件系统实验（100kHz 片上存储波形采集、ADC/DAC 闭环信号处理、I2C EEPROM 控制器），具备扎实的示波器波形验证、时序分析与底层故障隔离直觉。`;

function renderRichInline(text) {
  if (!text) return null;
  const parts = text.split(/(\[[^\]]+\]|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[') && part.endsWith(']') && part.length >= 2) {
      return (
        <span
          key={idx}
          className="inline-block px-1.5 py-0.5 mx-0.5 rounded-md bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[12px] font-medium"
        >
          {part}
        </span>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-surface-2 text-fg font-mono text-[11.5px] border border-line/80"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function ResumePreview({ content }) {
  const lines = content.split('\n');
  const elements = [];
  let key = 0;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) continue;

    // First non-empty line = Name header
    if (i === 0 && !line.startsWith('#') && !line.startsWith('•') && !line.startsWith('|')) {
      elements.push(
        <div key={key++} className="text-lg sm:text-xl font-bold text-fg tracking-[-0.02em]">
          {renderRichInline(line)}
        </div>
      );
      continue;
    }

    if (line.startsWith('## ')) {
      elements.push(
        <h3
          key={key++}
          className="pt-4 mt-3 first:mt-0 border-t border-line-soft text-[13px] font-bold uppercase tracking-[0.06em] text-accent-fg"
        >
          {line.slice(3)}
        </h3>
      );
      continue;
    }

    if (line.startsWith('|') && line.endsWith('|')) {
      const inner = line.slice(1, -1).trim();
      const lastPipe = inner.lastIndexOf('|');
      const left = lastPipe >= 0 ? inner.slice(0, lastPipe).trim() : inner;
      const right = lastPipe >= 0 ? inner.slice(lastPipe + 1).trim() : '';
      elements.push(
        <div
          key={key++}
          className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-well/80 border border-line-soft px-3.5 py-2"
        >
          <div className="text-[13.5px] font-semibold text-fg leading-snug">
            {renderRichInline(left)}
          </div>
          {right && (
            <div className="text-[12px] font-mono text-fg-subtle shrink-0">
              {renderRichInline(right)}
            </div>
          )}
        </div>
      );
      continue;
    }

    if (line.startsWith('•') || line.startsWith('- ')) {
      const body = line.replace(/^[•-]\s*/, '');
      const colonIdx = body.indexOf('：');
      const hasLead = colonIdx > 0 && colonIdx <= 28;
      elements.push(
        <div key={key++} className="flex items-start gap-2 text-[13px] text-fg-muted leading-relaxed pl-1">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-accent/70 shrink-0" />
          <div className="flex-1 min-w-0">
            {hasLead ? (
              <>
                <strong className="text-fg font-semibold">
                  {renderRichInline(body.slice(0, colonIdx + 1))}
                </strong>
                {renderRichInline(body.slice(colonIdx + 1))}
              </>
            ) : (
              renderRichInline(body)
            )}
          </div>
        </div>
      );
      continue;
    }

    elements.push(
      <p key={key++} className="text-[13px] text-fg-muted leading-relaxed">
        {renderRichInline(line)}
      </p>
    );
  }

  return <div className="space-y-1.5">{elements}</div>;
}

export default function ResumeBlueprintCard({ defaultExpanded = false }) {
  const { isOwner, requireOwnerAction } = useOwnerMode();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [content, setContent] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved && saved.trim().length > 0 ? saved : DEFAULT_RESUME_BLUEPRINT;
    } catch {
      return DEFAULT_RESUME_BLUEPRINT;
    }
  });

  useEffect(() => {
    if (!isOwner && editing) setEditing(false);
  }, [isOwner, editing]);

  useEffect(() => {
    const onHydrated = () => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        setContent(saved && saved.trim().length > 0 ? saved : DEFAULT_RESUME_BLUEPRINT);
      } catch {
        // ignore
      }
    };
    window.addEventListener(CLOUD_HYDRATED_EVENT, onHydrated);
    return () => window.removeEventListener(CLOUD_HYDRATED_EVENT, onHydrated);
  }, []);

  const handleContentChange = (nextVal) => {
    if (!requireOwnerAction('编辑简历蓝图')) return;
    setContent(nextVal);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextVal);
    } catch {
      // ignore storage quota errors
    }
    notifySyncedStorageChanged();
  };

  const placeholderCount = useMemo(() => {
    const matches = content.match(/\[[^\]]+\]/g);
    return matches ? matches.length : 0;
  }, [content]);

  const isModified = content !== DEFAULT_RESUME_BLUEPRINT;

  const handleCopy = async (e) => {
    e?.stopPropagation();
    const ok = await copyTextToClipboard(content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleReset = (e) => {
    e?.stopPropagation();
    if (!requireOwnerAction('重置简历蓝图')) return;
    setContent(DEFAULT_RESUME_BLUEPRINT);
    try {
      window.localStorage.setItem(STORAGE_KEY, DEFAULT_RESUME_BLUEPRINT);
    } catch {
      // ignore
    }
    notifySyncedStorageChanged();
  };

  return (
    <section
      aria-label="实习简历目标蓝图"
      className="sn-card overflow-hidden transition-colors"
    >
      {/* Compact Header Bar */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-2/50 transition-colors cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-accent-soft border border-accent-line grid place-items-center text-accent-fg shrink-0">
            <FileText className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13.5px] font-semibold text-fg">
                实习简历目标蓝图 · AI 推理性能优化 / AI Infra
              </span>
              <span
                className={`text-[10.5px] font-mono px-2 py-0.5 rounded-full border ${
                  placeholderCount > 0
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                }`}
              >
                {placeholderCount > 0 ? `待填项 ${placeholderCount} 处` : '已全部填完'}
              </span>
            </div>
            <p className="text-[11.5px] text-fg-subtle truncate">
              华中师范大学集成电路本科 · 以简历倒推开源 PR、Profiling 报告、Triton 算子与压测 CLI 进度
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {expanded && (
            <>
              {isOwner ? (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditing((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11.5px] font-medium border border-line bg-well text-fg hover:bg-surface-2 transition-colors"
                  >
                    {editing ? <Eye className="w-3 h-3" /> : <Pencil className="w-3 h-3" />}
                    <span>{editing ? '预览' : '在线填空'}</span>
                  </button>
                  {isModified && (
                    <button
                      type="button"
                      onClick={handleReset}
                      title="恢复初始模板"
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11.5px] font-medium border border-line bg-well text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>重置</span>
                    </button>
                  )}
                </>
              ) : (
                <span className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11px] font-mono border border-line bg-well text-fg-subtle">
                  <Lock className="w-3 h-3" />
                  <span>只读</span>
                </span>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11.5px] font-medium border border-accent-line bg-accent-soft text-accent-fg hover:opacity-90 transition-opacity"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? '已复制' : '复制全文'}</span>
              </button>
            </>
          )}
          <span className="inline-flex items-center gap-1 text-[11.5px] text-fg-subtle pl-1">
            <span>{expanded ? '收起' : '展开'}</span>
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </span>
        </div>
      </div>

      {/* Expandable Body */}
      {expanded && (
        <div className="px-5 pb-5 pt-3 border-t border-line-soft">
          {editing && isOwner ? (
            <div className="space-y-2">
              <p className="text-[11.5px] text-fg-subtle">
                直接把方括号 <code className="font-mono text-fg">[...]</code> 替换成你的真实实测数据与 PR 链接，修改会自动保存在本地浏览器（localStorage）。
              </p>
              <textarea
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                rows={22}
                spellCheck={false}
                className="w-full rounded-xl border border-line bg-well p-3.5 font-mono text-[12.5px] leading-relaxed text-fg focus:outline-none focus:ring-2 focus:ring-accent/40 resize-y"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-line-soft bg-surface p-4 sm:p-6">
              <ResumePreview content={content} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
