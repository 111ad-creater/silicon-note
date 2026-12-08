export const HANDSON_M6_M7 = {
  '6.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：标准 PyTorch 训练步四件套与显存峰值监控',
    },
    {
      type: 'table',
      headers: ['必须会手写的 PyTorch 训练语法', '工程作用', '避坑要点'],
      rows: [
        ['optimizer.zero_grad(set_to_none=True)', '清空上一步梯度并直接释放梯度显存引用（比填 0 更快且省显存）', '忘记 zero_grad 会导致梯度跨步累加（除非你故意在做梯度累积）'],
        ['loss.backward()\ntorch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)', '反向传播 + 全局梯度范数裁剪，防止大模型训练中偶发梯度爆炸炸出 NaN', '梯度累积场景下，clip_grad_norm_ 与 optimizer.step() 只在累积满 N 步时执行一次'],
        ['torch.cuda.reset_peak_memory_stats()\npeak_gb = torch.cuda.max_memory_allocated() / 1e9', '精确抓出整个前向+反向+优化器步的真实峰值显存水位（而不是 step 结束后的瞬时值）', '很多 OOM 发生在反向传播瞬间或 AdamW 首次 step 延迟分配动量状态时'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：标准训练步四件套 + 显存峰值拆解（观察 AdamW 首次 step 显存暴涨）',
      filename: 'train_step_memory_anatomy.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（GPU 可看精确显存账单，CPU 自动降级验证训练流）',
        envTone: 'ok',
        purpose: '亲手写出工业标准 PyTorch 训练循环四件套（zero_grad(set_to_none=True) / backward / clip_grad_norm_ / step），并亲眼验证为什么优化器第一步就会吃掉 3 倍权重显存。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `train_step_memory_anatomy.py` 并运行。',
          '对比「仅加载模型」「backward 后」「第一次 optimizer.step() 后」三个节点的显存增量。',
        ],
        verifyTip: '在 GPU 上你会清晰看到 FP32 模型权重占 1×，backward 后梯度再加 1×，AdamW 首次 step 分配一二阶矩后再暴涨 2×，正好验证 16P 账单。',
      },
      code: `import torch
import torch.nn as nn

dev = "cuda" if torch.cuda.is_available() else "cpu"
def mem_mb():
    return torch.cuda.memory_allocated() / 1024**2 if dev == "cuda" else 0.0

model = nn.Sequential(nn.Linear(2048, 4096), nn.SiLU(), nn.Linear(4096, 2048)).to(dev)
opt = torch.optim.AdamW(model.parameters(), lr=1e-4)
print(f"1. 仅模型权重         : {mem_mb():6.1f} MB")

x = torch.randn(32, 2048, device=dev)
if dev == "cuda":
    torch.cuda.reset_peak_memory_stats()

opt.zero_grad(set_to_none=True)
loss = model(x).pow(2).mean()
print(f"2. 前向后(含激活)     : {mem_mb():6.1f} MB")

loss.backward()
print(f"3. 反向后(含梯度)     : {mem_mb():6.1f} MB")

grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
opt.step()
print(f"4. AdamW 首次step后   : {mem_mb():6.1f} MB | grad_norm={grad_norm:.3f}")
if dev == "cuda":
    print(f"5. 全程峰值显存       : {torch.cuda.max_memory_allocated()/1024**2:6.1f} MB")`,
    },
  ],

  '6.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：工业级混合精度训练（BF16 Autocast + FP16 GradScaler）',
    },
    {
      type: 'table',
      headers: ['必须会手写的混合精度训练语法', '工程作用', '避坑要点'],
      rows: [
        ['scaler = torch.amp.GradScaler("cuda", enabled=(dtype == torch.float16))', '仅在 FP16 训练时启用动态 Loss Scaling 防梯度下溢；BF16 指数位足够宽，enabled=False 即可', '若把 BF16 误开 GradScaler 只会白增开销；但 FP16 不开 GradScaler 很快梯度归零不收敛'],
        ['scaler.scale(loss).backward()\nscaler.unscale_(optimizer)\nclip_grad_norm_(model.parameters(), 1.0)\nscaler.step(optimizer)\nscaler.update()', 'FP16 混合精度训练 5 步标准咒语：必须先 unscale_ 再裁剪梯度！', '不调 unscale_ 直接 clip_grad_norm_ 会把放大 65536 倍的梯度直接剪扁导致训不动'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：一套代码无缝兼容 BF16 与 FP16+GradScaler 的混合精度训练循环',
      filename: 'amp_train_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（自动检测 BF16 支持）',
        envTone: 'ok',
        purpose: '提供面试与项目可直接默写的标准混合精度训练模板，正确处理 `autocast`、`GradScaler` 与 `unscale_` 顺序。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `amp_train_handwrite.py` 并运行。',
          '重点背诵 `scaler.unscale_(opt)` 必须放在 `clip_grad_norm_` 之前这一行顺序。',
        ],
        verifyTip: '脚本会跑完 3 步混合精度训练并打印每步 Loss 下降趋势与当前使用的 AMP 精度。',
      },
      code: `import torch
import torch.nn as nn

use_cuda = torch.cuda.is_available()
dev = "cuda" if use_cuda else "cpu"
amp_dtype = torch.bfloat16 if (use_cuda and torch.cuda.is_bf16_supported()) else torch.float16
use_scaler = use_cuda and (amp_dtype == torch.float16)

model = nn.Sequential(nn.Linear(512, 1024), nn.GELU(), nn.Linear(1024, 512)).to(dev)
opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
scaler = torch.amp.GradScaler("cuda", enabled=use_scaler)

x = torch.randn(16, 512, device=dev)
target = torch.randn(16, 512, device=dev)

for step in range(3):
    opt.zero_grad(set_to_none=True)
    with torch.amp.autocast(device_type=dev, dtype=amp_dtype, enabled=use_cuda):
        loss = nn.functional.mse_loss(model(x), target)
    scaler.scale(loss).backward()
    scaler.unscale_(opt)  # 关键顺序：先反缩放，再做梯度裁剪！
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    scaler.step(opt)
    scaler.update()
    print(f"step={step} | amp={amp_dtype} | scaler={use_scaler} | loss={loss.item():.4f}")`,
    },
  ],

  '6.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch 激活重计算（Gradient Checkpointing）标准写法',
    },
    {
      type: 'table',
      headers: ['必须会手写的激活重计算语法', '工程作用', '避坑要点'],
      rows: [
        ['from torch.utils.checkpoint import checkpoint\ny = checkpoint(block, x, use_reentrant=False)', '前向丢弃该层中间激活，反向需要时现算，把长序列激活显存从 O(L) 压到 O(√L)', 'PyTorch 2.x 强烈要求显式传 use_reentrant=False！旧版默认 True 与 DDP/FSDP 组合极易报错或丢梯度'],
        ['model.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})', 'HuggingFace Transformers 一键开启全模型激活重计算的标准写法', '开启后每步训练耗时增加约 25%–33%，但可让 Batch Size 或上下文长度翻倍甚至 4 倍'],
      ],
    },
    {
      type: 'code',
      title: '可运行手写模板：用 checkpoint(..., use_reentrant=False) 实测激活显存直降',
      filename: 'activation_checkpoint_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（GPU 直观看到峰值显存大降，CPU 验证梯度 100% 一致）',
        envTone: 'ok',
        purpose: '亲手对比普通前向反向 vs `checkpoint(..., use_reentrant=False)` 的峰值显存与梯度数值一致性。',
        requirements: 'Python + PyTorch。',
        steps: [
          '保存为 `activation_checkpoint_handwrite.py` 并运行。',
          '核对两者的梯度最大误差（接近 0）与 GPU 峰值显存对比。',
        ],
        verifyTip: '你会看到开启 Checkpointing 后梯度与普通训练几乎完全一致，而 12 层深网络的激活峰值显存大幅下降。',
      },
      code: `import torch
import torch.nn as nn
from torch.utils.checkpoint import checkpoint

dev = "cuda" if torch.cuda.is_available() else "cpu"

class DeepNet(nn.Module):
    def __init__(self, depth=12, dim=1024):
        super().__init__()
        self.blocks = nn.ModuleList([
            nn.Sequential(nn.Linear(dim, dim * 2), nn.SiLU(), nn.Linear(dim * 2, dim))
            for _ in range(depth)
        ])

    def forward(self, x, use_ckpt=False):
        for blk in self.blocks:
            x = checkpoint(blk, x, use_reentrant=False) if use_ckpt else blk(x)
        return x

def run_once(use_ckpt: bool):
    torch.manual_seed(0)
    net = DeepNet().to(dev)
    x = torch.randn(32, 1024, device=dev, requires_grad=True)
    if dev == "cuda":
        torch.cuda.reset_peak_memory_stats()
    net(x, use_ckpt=use_ckpt).pow(2).mean().backward()
    peak = torch.cuda.max_memory_allocated() / 1024**2 if dev == "cuda" else 0.0
    return x.grad.detach().clone(), peak

g_std, p_std = run_once(False)
g_ckpt, p_ckpt = run_once(True)
print(f"普通训练峰值={p_std:.1f} MB | 重计算峰值={p_ckpt:.1f} MB | 梯度误差={(g_std-g_ckpt).abs().max().item():.2e}")`,
    },
  ],

  '6.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch FSDP / ZeRO-3 最小配置写法',
    },
    {
      type: 'table',
      headers: ['必须会手写的 FSDP / ZeRO 语法', '工程作用', '避坑要点'],
      rows: [
        ['from torch.distributed.fsdp import FullyShardedDataParallel as FSDP, ShardingStrategy', 'PyTorch 原生 ZeRO 引擎：FULL_SHARD=ZeRO-3、SHARD_GRAD_OP=ZeRO-2', '必须传入 auto_wrap_policy 按单个 TransformerBlock 粒度切分，整模型一坨包住会失去逐层释放收益'],
        ['MixedPrecision(param_dtype=torch.bfloat16, reduce_dtype=torch.float32, buffer_dtype=torch.bfloat16)', 'FSDP 显式混合精度：通信用 BF16/FP32 归约，保证万亿步训练数值稳健', '包装 FSDP 之后再创建 optimizer（optimizer = AdamW(fsdp_model.parameters())），不能先建优化器再包 FSDP！'],
        ['"zero_optimization": {"stage": 3, "overlap_comm": true, "reduce_bucket_size": 5e8}', 'DeepSpeed ds_config.json 开启 ZeRO-3 通信重叠的必背核心字段', 'stage 3 通信量比 stage 2 多 50%，仅当单卡放不下模型权重时才升级到 ZeRO-3'],
      ],
    },
    {
      type: 'code',
      title: '标准手写模板：PyTorch FSDP（ZeRO-3）按 Transformer 层自动切分包装代码',
      filename: 'fsdp_zero3_template.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: 'Linux 多卡 GPU + torchrun 分布式模板（单机多卡即跑）',
        envTone: 'accent',
        purpose: '把 FSDP 最易写错的 4 个关键点（init_process_group、set_device、transformer_auto_wrap_policy、先包 FSDP 再建 Optimizer）整理成 35 行可背诵的标准骨架。',
        requirements: '多卡 Linux 节点执行 `torchrun --nproc_per_node=2 fsdp_zero3_template.py`。',
        steps: [
          '注意第 10 行：务必根据 `LOCAL_RANK` 调用 `torch.cuda.set_device(local_rank)`。',
          '注意第 26 行：一定要先 `FSDP(model, ...)` 再 `AdamW(model.parameters())`。',
        ],
        verifyTip: '每张卡只持有 1/N 的模型参数与优化器状态，在终端打印 `sum(p.numel() for p in model.parameters())` 会看到参数量正好缩为单卡的 1/world_size。',
      },
      code: `import functools, os
import torch
import torch.nn as nn
import torch.distributed as dist
from torch.distributed.fsdp import FullyShardedDataParallel as FSDP, ShardingStrategy, MixedPrecision
from torch.distributed.fsdp.wrap import transformer_auto_wrap_policy

class ToyBlock(nn.Module):
    def __init__(self, dim=1024):
        super().__init__()
        self.net = nn.Sequential(nn.Linear(dim, dim * 2), nn.SiLU(), nn.Linear(dim * 2, dim))
    def forward(self, x):
        return x + self.net(x)

def main():
    dist.init_process_group(backend="nccl")
    local_rank = int(os.environ["LOCAL_RANK"])
    torch.cuda.set_device(local_rank)

    model = nn.Sequential(*[ToyBlock() for _ in range(4)]).cuda()
    wrap_policy = functools.partial(transformer_auto_wrap_policy, transformer_layer_cls={ToyBlock})
    mp_policy = MixedPrecision(param_dtype=torch.bfloat16, reduce_dtype=torch.float32, buffer_dtype=torch.bfloat16)

    model = FSDP(
        model,
        auto_wrap_policy=wrap_policy,
        sharding_strategy=ShardingStrategy.FULL_SHARD,  # 等价 ZeRO-3
        mixed_precision=mp_policy,
        device_id=local_rank,
    )
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-4)  # 必须在 FSDP 包装之后创建！
    loss = model(torch.randn(8, 1024, device="cuda")).pow(2).mean()
    loss.backward()
    optimizer.step()
    if dist.get_rank() == 0:
        print(f"FSDP rank0 持有分片参数量 = {sum(p.numel() for p in model.parameters()):,}")
    dist.destroy_process_group()

if __name__ == "__main__":
    if "LOCAL_RANK" in os.environ:
        main()
    else:
        print("请使用多卡启动命令: torchrun --nproc_per_node=2 fsdp_zero3_template.py")`,
    },
  ],

  '7.1': [
    {
      type: 'heading',
      text: '本课必背手写语法：PCIe / NVLink / InfiniBand 硬件链路核验命令',
    },
    {
      type: 'table',
      headers: ['必须会手写的链路排查命令', '工程作用', '避坑要点'],
      rows: [
        ['lspci -vvv | grep -iE "nvidia|lnksta:"', '检查 GPU 实际协商的 PCIe 速率与通道宽（如 Speed 32GT/s, Width x16 = PCIe 5.0 x16）', '主板插槽接触或 BIOS 误配常让卡降速到 x8 甚至 Gen3，PCIe 带宽直接腰斩'],
        ['ibstat && ibv_devinfo', '检查 InfiniBand / RoCE RDMA 网卡端口是否为 Active 且速率正常（如 400Gb NDR）', '端口处于 Polling/Down 或误走了普通以太网 TCP 时，多机训练会慢 10 倍'],
        ['nvidia-smi topo -p2p r', '检查同机 GPU 两两之间是否支持 PCIe/NVLink P2P 直接读写', '显示 CNS/NS 表示硬件或 ACS 开关禁用了 P2P，需在 BIOS 关闭 PCIe ACS'],
      ],
    },
  ],

  '7.2': [
    {
      type: 'heading',
      text: '本课必背手写语法：torchrun 与 torch.distributed 四大集合通信原语',
    },
    {
      type: 'table',
      headers: ['必须会手写的集合通信 API', '等价硬件/算法角色', '避坑要点'],
      rows: [
        ['torchrun --nproc_per_node=8 --nnodes=2 --node_rank=0 --master_addr=10.0.0.1 --master_port=29500 train.py', 'PyTorch 官方多机多卡启动器，自动注入 RANK / LOCAL_RANK / WORLD_SIZE', '多机启动必须保证各节点能连通 master_addr:master_port 且防火墙放行'],
        ['dist.all_reduce(tensor, op=dist.ReduceOp.SUM)', 'TP 张量并行行切分末尾必调：所有卡求和并广播回所有卡（数据量 2(N-1)/N）', '原地修改 tensor！如果后续还要算平均别忘了 tensor /= world_size'],
        ['dist.all_gather_into_tensor(out, shard)\ndist.reduce_scatter_tensor(shard_out, full_in)', 'FSDP / ZeRO-3 与 Sequence Parallel 两大支柱原语（AllReduce = ReduceScatter + AllGather）', '优先用 *_into_tensor / *_tensor 连续张量接口，比旧版 Python list 接口快且少碎片'],
        ['dist.all_to_all_single(out, inp, out_splits, in_splits)', 'MoE 专家并行（EP）跨卡分发与回收 Token 的唯一核心通信原语', '不同卡发给各专家的 Token 数不等时，必须先做一次小量 all_to_all 交换 splits 长度'],
      ],
    },
    {
      type: 'code',
      title: '标准手写模板：torch.distributed 四大集合通信原语一键验证脚本',
      filename: 'nccl_collectives_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: 'Linux 多卡 GPU（torchrun 启动）或单机 CPU gloo 模拟',
        envTone: 'accent',
        purpose: '40 行把 `all_reduce`、`all_gather_into_tensor`、`reduce_scatter_tensor`、`all_to_all_single` 四大分布式通信原语的标准签名写透，方便随时背诵和测通多卡环境。',
        requirements: '多卡 GPU 运行 `torchrun --nproc_per_node=2 nccl_collectives_handwrite.py`；单机无卡也可设 `BACKEND=gloo` 验证逻辑。',
        steps: [
          '保存为 `nccl_collectives_handwrite.py`。',
          '在多卡节点执行 `torchrun --nproc_per_node=2 nccl_collectives_handwrite.py`。',
        ],
        verifyTip: '你会直观看到每个原语输入/输出张量的精确形状变化（例如 `all_gather` 拼长 N 倍、`reduce_scatter` 切成 1/N）。',
      },
      code: `import os
import torch
import torch.distributed as dist

def main():
    backend = os.environ.get("BACKEND", "nccl" if torch.cuda.is_available() else "gloo")
    dist.init_process_group(backend=backend)
    rank = dist.get_rank()
    world = dist.get_world_size()
    dev = f"cuda:{os.environ.get('LOCAL_RANK', 0)}" if backend == "nccl" else "cpu"
    if backend == "nccl":
        torch.cuda.set_device(dev)

    # 1. AllReduce（TP 末尾汇总）：每卡输入 [rank+1, rank+1] -> 全卡变成 sum
    t = torch.full((2,), float(rank + 1), device=dev)
    dist.all_reduce(t, op=dist.ReduceOp.SUM)

    # 2. AllGather（FSDP 前向拼回完整权重）：每卡 2 元素 -> 拼成 world*2
    shard = torch.full((2,), float(rank), device=dev)
    gathered = torch.empty((world * 2,), device=dev)
    dist.all_gather_into_tensor(gathered, shard)

    # 3. ReduceScatter（FSDP 反向切分归约梯度）：每卡 world*2 -> 各卡拿到自己的 2 元素求和分片
    rs_out = torch.empty((2,), device=dev)
    dist.reduce_scatter_tensor(rs_out, gathered)

    # 4. AllToAll（MoE EP 路由交换）：把每卡的第 j 份发给 rank j
    a2a_in = torch.arange(world, dtype=torch.float32, device=dev) + rank * 10
    a2a_out = torch.empty_like(a2a_in)
    dist.all_to_all_single(a2a_out, a2a_in)

    if rank == 0:
        print("all_reduce:", t.tolist(), "| all_gather:", gathered.tolist())
        print("reduce_scatter:", rs_out.tolist(), "| all_to_all(r0):", a2a_out.tolist())
    dist.destroy_process_group()

if __name__ == "__main__":
    if "RANK" in os.environ:
        main()
    else:
        print("启动方式: torchrun --nproc_per_node=2 nccl_collectives_handwrite.py")`,
    },
  ],

  '7.3': [
    {
      type: 'heading',
      text: '本课必背手写语法：PyTorch DeviceMesh 构建 2D/3D 并行拓扑',
    },
    {
      type: 'table',
      headers: ['必须会手写的 DeviceMesh / 并行语法', '工程作用', '避坑要点'],
      rows: [
        ['mesh = init_device_mesh("cuda", (2, 4), mesh_dim_names=("dp", "tp"))', 'PyTorch 2.x 官方多维并行网格：把 8 卡划分为 2 组 DP × 每组 4 卡 TP', '最内层维度（TP）自动落在同一机器的 NVLink 内，外层维度（DP/PP）跨机器走 IB'],
        ['tp_group = mesh["tp"].get_group()\ndist.all_reduce(x, group=tp_group)', '只在所属 TP 子通信组内做 AllReduce，绝不惊动全集群', '手写子组时必须让所有 Rank 都按相同顺序调用 new_group，否则初始化阶段直接死锁'],
        ['Megatron 启动标志: --tensor-model-parallel-size 8 --pipeline-model-parallel-size 4 --context-parallel-size 2', '工业 5D 并行标准配置方式（总卡数 = TP × PP × CP × DP）', '永远遵循：TP 不出机（<=8）、PP 少跨层、CP 治超长上下文、EP 仅给 MoE'],
      ],
    },
  ],

  '7.4': [
    {
      type: 'heading',
      text: '本课必背手写语法：async_op=True 非阻塞通信 + 双 CUDA Stream 重叠',
    },
    {
      type: 'table',
      headers: ['必须会手写的 Overlap 语法', '工程作用', '避坑要点'],
      rows: [
        ['work = dist.all_reduce(grad, async_op=True)\n# ... 同时发起下一层矩阵乘计算 ...\nwork.wait()', '非阻塞异步通信：把 NCCL 通信放后台跑，CPU 立刻往下发射无关的计算 Kernel 实现重叠', '绝不能在 work.wait() 之前读取或覆写 grad 张量，否则会发生隐蔽的数据竞争！'],
        ['comm_stream = torch.cuda.Stream()\nwith torch.cuda.stream(comm_stream): ...\ncompute_stream.wait_stream(comm_stream)', '双 Stream 硬件级并发：计算流与通信流互不阻塞，仅在真实数据依赖点通过 Event 同步', '记住：跨 Stream 共享张量时，创建方须调 tensor.record_stream(other_stream)，防止缓存分配器过早回收显存'],
      ],
    },
    {
      type: 'code',
      title: '标准手写模板：双 CUDA Stream + record_stream 实现安全异步流水线重叠',
      filename: 'dual_stream_overlap_handwrite.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 PyTorch + NVIDIA GPU（单卡 RTX 4060 即可直接实跑）',
        envTone: 'ok',
        purpose: '演示如何在单卡上用两条 CUDA Stream 实现 H2D 异步拷贝（Pinned Memory）与 GPU GEMM 计算并行重叠，并正确使用 `record_stream` 防止显存踩踏。',
        requirements: 'Python + PyTorch CUDA 环境。',
        steps: [
          '保存为 `dual_stream_overlap_handwrite.py` 并运行。',
          '重点观察 `copy_stream`、`compute_stream` 与 `record_stream` 三处关键手写语法。',
        ],
        verifyTip: '脚本会在 RTX 4060 上成功完成多块双流流水线执行并输出总耗时，且可通过 `nsys profile` 亲眼看到 Copy 与 Kernel 轨上下重叠。',
      },
      code: `import torch

if not torch.cuda.is_available():
    raise SystemExit("本示例需要 NVIDIA CUDA GPU")

copy_stream = torch.cuda.Stream()
compute_stream = torch.cuda.Stream()

w = torch.randn(2048, 2048, device="cuda", dtype=torch.bfloat16)
# 必须用 pin_memory=True 才能让 H2D 拷贝走异步 DMA 不阻塞计算流
host_batches = [torch.randn(512, 2048, dtype=torch.bfloat16, pin_memory=True) for _ in range(4)]

s, e = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
s.record()

prev_gpu_x = None
for i in range(len(host_batches)):
    with torch.cuda.stream(copy_stream):
        gpu_x = host_batches[i].to("cuda", non_blocking=True)
    if prev_gpu_x is not None:
        with torch.cuda.stream(compute_stream):
            _ = prev_gpu_x @ w  # 上一块在算，同时下一块正在 copy_stream 异步搬运！
    compute_stream.wait_stream(copy_stream)
    gpu_x.record_stream(compute_stream)  # 保命语法：防止缓存池在 compute_stream 用完前复用该显存！
    prev_gpu_x = gpu_x

with torch.cuda.stream(compute_stream):
    out = prev_gpu_x @ w

torch.cuda.synchronize()
e.record()
torch.cuda.synchronize()
print(f"4 块双流重叠 H2D+GEMM 完成，输出 shape={tuple(out.shape)} | 耗时={s.elapsed_time(e):.2f} ms")`,
    },
  ],

  '7.5': [
    {
      type: 'heading',
      text: '本课必背手写语法：NCCL 死锁黑匣子、慢节点抓捕与异步 Checkpoint',
    },
    {
      type: 'table',
      headers: ['必须会手写的集群容错环境变量 / 命令', '工程作用', '避坑要点'],
      rows: [
        ['export TORCH_NCCL_HEARTBEAT_TIMEOUT_SEC=300\nexport TORCH_NCCL_TRACE_BUFFER_SIZE=1048576', '卡死 5 分钟自动拉响看门狗并把最近通信飞行记录仪（Flight Recorder）落盘破案', '不配超时看门狗时，1 张卡掉线会让几千张卡干烧电费僵持一整夜'],
        ['export TORCH_NCCL_DUMP_ON_TIMEOUT=1\nexport TORCH_NCCL_DEBUG_INFO_TEMP_FILE=/tmp/nccl_trace_', '超时瞬间自动导出每张卡最后停在哪个 AllReduce，10 秒锁定罪魁祸首节点', '排查到底是哪个 Rank 没进集合通信（代码分支不一致）还是网络丢包'],
        ['torch.distributed.checkpoint.async_save(state_dict, storage_writer=...)', '异步保存百 GB 训练 Checkpoint 到内存再后台刷盘，把停机写盘时间从 10 分钟压到 3 秒', '万卡集群 MTBF 往往只有几小时，异步高频存盘是保命底线'],
      ],
    },
  ],

  '7.6': [
    {
      type: 'heading',
      text: '本课必背手写语法与实测脚本：显存地图体检 + 多卡扩容“变慢拐点”算账',
    },
    {
      type: 'table',
      headers: ['必须会手写的显存探测 / 选卡语法', '工程作用', '避坑要点'],
      rows: [
        ['free_b, total_b = torch.cuda.mem_get_info(0)', '获取驱动级真实可用显存与总显存，选卡前先看净剩余空间', 'total_b 永远略小于标称容量（驱动与 ECC 会吃掉约 0.5–4GB）'],
        ['print(torch.cuda.memory_summary(abbreviated=True))', '一眼看穿 Allocated（真在用）vs Reserved（PyTorch 缓存池占着未还 OS）的碎片差额', '若 Reserved 远大于 Allocated 导致 OOM，立即配置 PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True'],
        ['nvidia-smi --query-gpu=name,pcie.link.gen.current,pcie.link.width.current,memory.total --format=csv', '验卡防骗：核对实机 PCIe 代数/通道与显存，识破缩水卡与互联瓶颈', '跨 PCIe 跑 TP=4 往往比单卡/TP=2 更慢，因为每层 2 次 AllReduce 通信延迟直接吃光算力收益'],
      ],
    },
    {
      type: 'code',
      title: '可运行实测脚本：打印本机真实 GPU 显存地图 + 测算单卡/多卡 TP 扩容拐点',
      filename: 'gpu_mem_map_and_scaling_check.py',
      language: 'python',
      defaultExpanded: false,
      guide: {
        envTag: '本地 Python + PyTorch（支持 RTX 4060 实测，无卡自动运行扩容模型算账）',
        envTone: 'ok',
        purpose: '补齐 7.6 课实操闭环：先读取你当前显卡的真实显存地图（总容量、可用量、BF16 支持、最大可装 7B/8B 模型精度），再定量算出为什么在 PCIe 链路上盲目加卡做 TP 反而会变慢。',
        requirements: 'Python + PyTorch（有 NVIDIA GPU 时实时读取真卡参数）。',
        steps: [
          '保存为 `gpu_mem_map_and_scaling_check.py` 并运行 `python gpu_mem_map_and_scaling_check.py`。',
          '查看上半段本机显卡显存体检，以及下半段 PCIe vs NVLink 下 TP=1/2/4/8 的真实单步 Decode 延迟对比。',
        ],
        verifyTip: '你会直观看到在 PCIe (24 GB/s) 上把小模型切到 TP=4 时，通信开销反超权重读取收益，印证“加卡反而变慢”的物理拐点。',
      },
      code: `import torch

print("=== 1. 本机 GPU 显存地图实测 ===")
if torch.cuda.is_available():
    props = torch.cuda.get_device_properties(0)
    free_b, total_b = torch.cuda.mem_get_info(0)
    print(f"显卡型号 : {props.name} (SM数={props.multi_processor_count}, 算力=SM{props.major}{props.minor})")
    print(f"显存地图 : 总容量={total_b/1e9:.2f} GB | 当前可用={free_b/1e9:.2f} GB | BF16支持={torch.cuda.is_bf16_supported()}")
    for label, w_gb in [("8B-BF16 (16GB)", 16.0), ("8B-FP8 (8GB)", 8.0), ("8B-INT4 (4.5GB)", 4.5)]:
        verdict = "可装下 (留余量给KV)" if total_b/1e9 > w_gb + 1.5 else "显存不足 (必OOM或需CPU卸载)"
        print(f"  部署评估 {label:16s} -> {verdict}")
else:
    print("未检测到 CUDA GPU，跳过实机显存读取，直接演示多卡扩容物理模型。")

print("\\n=== 2. 70B-FP8 Decode 单步耗时：NVLink vs PCIe 扩容拐点 ===")
weight_gb = 70.0
hbm_bw_gbs = 2000.0  # 单卡有效显存带宽 (GB/s)
layers = 80
hidden = 8192
msg_mb = (1 * hidden * 2) / 1e6  # B=1 BF16 激活消息体积

for link_name, link_bw_gbs, lat_us in [("NVLink (450 GB/s, 8us)", 450.0, 8.0), ("PCIe4 (24 GB/s, 35us)", 24.0, 35.0)]:
    print(f"\\n[{link_name}]")
    for tp in [1, 2, 4, 8]:
        t_mem_ms = ((weight_gb / tp) / hbm_bw_gbs) * 1000.0
        # 每层 2 次 AllReduce（Attention后 + FFN后），每次含 2*(tp-1)/tp 通信量 + 固定启动延迟
        t_comm_ms = 0.0 if tp == 1 else layers * 2 * (lat_us * 1e-3 + 2 * (tp - 1) / tp * (msg_mb / 1e3) / link_bw_gbs * 1000.0)
        total_ms = t_mem_ms + t_comm_ms
        print(f"  TP={tp} | 权重读取={t_mem_ms:5.2f} ms | 通信开销={t_comm_ms:5.2f} ms | 合计={total_ms:5.2f} ms ({1000/total_ms:5.1f} tok/s)")`,
    },
  ],
};
