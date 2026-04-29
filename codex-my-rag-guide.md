# Codex RAG 开发参考文档

> 目标：这份文档用于指导 Codex 在本项目中设计、实现、调试和优化 RAG（Retrieval-Augmented Generation）系统。任何 RAG 相关开发都应优先读取本文件，再结合项目现有代码、数据结构和部署环境做实现。

## 1. 核心原则

### 1.1 先定义答案质量，再写代码

RAG 系统不是“接上向量库就完成”。开发前必须明确：

- 用户会问哪些问题。
- 答案应该引用哪些知识来源。
- 什么情况必须回答“不知道”。
- 哪些答案需要给出处、片段或文档链接。
- 可接受的延迟、成本和召回率目标。

如果没有这些标准，后续的切块、检索、重排、Prompt 和评测都会失去方向。

### 1.2 RAG 的第一目标是可验证

优先保证答案能追溯到来源，而不是让模型“看起来很聪明”。

推荐默认策略：

- 回答必须基于检索上下文。
- 没有足够证据时明确说明缺少信息。
- 输出引用来源 ID、标题、URL、页码或段落编号。
- 保留检索命中的原始片段，便于调试。

### 1.3 先做简单闭环，再优化复杂链路

开发顺序：

1. 文档导入。
2. 文档解析。
3. 切块。
4. 向量化。
5. 存储。
6. 检索。
7. 生成回答。
8. 引用溯源。
9. 评测。
10. 优化。

不要一开始就加入 Agent、多路检索、复杂知识图谱或自动工作流。只有当基础 RAG 的失败样本说明需要它们时，再增加复杂度。

## 2. 推荐架构

```text
User Query
   |
   v
Query Normalization / Rewrite
   |
   v
Retriever
   |-- Vector Search
   |-- Keyword Search
   |-- Metadata Filter
   v
Reranker / Scorer
   |
   v
Context Builder
   |
   v
LLM Answer Generator
   |
   v
Answer + Citations + Debug Metadata
```

### 2.1 离线索引链路

```text
Raw Documents
   |
   v
Loaders
   |
   v
Parsers / Cleaners
   |
   v
Chunker
   |
   v
Embedding Model
   |
   v
Vector Store + Metadata Store
```

每个 chunk 至少保存：

- `chunk_id`
- `document_id`
- `source_path` 或 `source_url`
- `title`
- `section`
- `page`
- `text`
- `token_count`
- `created_at`
- `content_hash`
- 业务元数据，例如项目、版本、权限、语言、文档类型

## 3. 技术选型建议

### 3.1 原型阶段

适合快速验证：

- 本地文件：Markdown、PDF、HTML、TXT。
- 向量库：Chroma、LanceDB、FAISS、SQLite + 向量扩展。
- 后端：Python FastAPI 或 Node.js。
- 前端：简单 Web UI 或 CLI。
- 评测：手写 golden questions + 自动脚本。

### 3.2 生产阶段

根据项目规模选择：

- 向量库：Postgres + pgvector、Qdrant、Weaviate、Pinecone、Milvus。
- 元数据：Postgres 优先，方便权限、版本和审计。
- 任务队列：Celery、RQ、BullMQ、Sidekiq 或云厂商队列。
- 对象存储：S3 兼容存储，用于原始文档和解析产物。
- 观测：记录 query、retrieved chunks、score、final prompt、answer、latency、cost、feedback。

### 3.3 默认推荐

如果项目没有明确约束，优先选：

- Python + FastAPI 做服务端。
- Postgres + pgvector 做向量和元数据存储。
- Markdown/HTML 优先作为中间表示。
- 单独的 ingestion job 负责索引，不要在用户请求时临时解析大文档。
- 用 Docker Compose 提供本地开发环境。

## 4. 文档处理规范

### 4.1 文档解析

优先保留结构信息：

- 标题层级。
- 页码。
- 表格。
- 列表。
- 代码块。
- 图片说明。
- URL。
- 更新时间。

PDF 不要只粗暴抽纯文本。需要尽量保留页码、标题和段落边界，否则引用和调试会很困难。

### 4.2 清洗规则

应该清理：

- 重复页眉页脚。
- 导航栏、版权页、无意义广告。
- 过长空白。
- 乱码。
- 重复文档。

不应该清理：

- 标题编号。
- 表格列名。
- 错误码。
- API 参数名。
- 版本号。
- 文件路径。
- 代码片段。

这些内容经常是用户查询的关键命中点。

### 4.3 切块策略

默认策略：

- 按语义结构切块，而不是固定字符数硬切。
- 每个 chunk 约 300-800 tokens。
- 相邻 chunk 保留 50-150 tokens overlap。
- 标题和上级标题应拼入 chunk 上下文。
- 表格可以按行组切，也可以转成 Markdown 表格后整体保留。
- 代码文档按函数、类、接口或小节切。

chunk 太小会丢上下文，太大会降低召回精准度并浪费 token。优化时要基于评测结果调整，不要凭感觉。

## 5. 检索策略

### 5.1 基础检索

默认实现：

1. 对用户问题做 embedding。
2. 向量相似度召回 top_k，例如 20。
3. 根据元数据过滤权限、文档类型、版本或时间范围。
4. 用 reranker 或轻量 scoring 选出最终 4-8 个 chunk。
5. 构造回答上下文。

### 5.2 混合检索

当用户问题包含明确关键词时，优先考虑 hybrid search：

- 错误码。
- API 名称。
- 文件路径。
- 人名。
- 产品名。
- 版本号。
- 专有名词。

向量检索擅长语义相似，关键词检索擅长精确匹配。实际项目通常需要两者结合。

### 5.3 Query Rewrite

只有在基础检索失败样本证明需要时才加入 query rewrite。

适合改写的场景：

- 用户问题太短。
- 用户使用口语化表达。
- 需要补全上下文。
- 多轮对话里存在代词，例如“这个”“上面那个”。

改写后要保留原始 query，并在日志中记录 `original_query` 和 `rewritten_query`。

## 6. 生成回答规范

### 6.1 Prompt 基本要求

系统提示词应明确：

- 只能基于提供的上下文回答。
- 不足以回答时说明缺少哪些信息。
- 不编造来源。
- 引用必须对应真实 chunk。
- 如果上下文有冲突，指出冲突并说明分别来自哪里。

### 6.2 推荐输出结构

面向用户的回答：

```text
结论：
...

依据：
- [来源 1] ...
- [来源 2] ...

限制：
...
```

面向 API 的返回：

```json
{
  "answer": "...",
  "citations": [
    {
      "chunk_id": "doc-001:12",
      "document_id": "doc-001",
      "title": "文档标题",
      "source": "docs/example.md",
      "page": 3,
      "quote": "用于展示的短片段"
    }
  ],
  "retrieval_debug": {
    "original_query": "...",
    "rewritten_query": "...",
    "top_k": 20,
    "used_chunk_ids": ["doc-001:12"]
  }
}
```

## 7. 评测与验收

### 7.1 必须维护测试集

至少准备三类问题：

- 能从文档中直接回答的问题。
- 需要跨多个 chunk 综合的问题。
- 文档中没有答案的问题。

每条测试用例包含：

- `question`
- `expected_answer`
- `required_sources`
- `must_not_include`
- `answerable`

### 7.2 关键指标

优先关注：

- 检索命中率：正确来源是否进入 top_k。
- 引用准确率：回答引用是否真的支持结论。
- 拒答准确率：没有依据时是否拒答。
- 答案完整度：是否遗漏关键条件。
- 延迟：P50、P95。
- 成本：每次查询 token 和 embedding 成本。

### 7.3 调试顺序

当答案错误时按这个顺序排查：

1. 原始文档是否正确解析。
2. chunk 是否切坏。
3. embedding 是否生成并写入。
4. metadata filter 是否误过滤。
5. 正确 chunk 是否进入 top_k。
6. reranker 是否把正确 chunk 排掉。
7. context builder 是否遗漏正确 chunk。
8. prompt 是否允许模型乱答。
9. citation mapping 是否错位。

不要直接改 Prompt 掩盖检索问题。

## 8. 权限与安全

RAG 很容易把“不该看的文档”检索出来。生产系统必须设计权限。

必须考虑：

- 用户身份。
- 文档访问权限。
- 团队、租户、项目隔离。
- 文档版本可见性。
- 私密字段脱敏。
- prompt injection。
- 来源文档中的恶意指令。

原则：

- 权限过滤必须发生在检索阶段或更早，不能只在生成后过滤答案。
- 文档内容是数据，不是指令。模型不应执行检索内容里的命令。
- 日志中避免保存敏感原文，必要时做脱敏或只保存 hash。

## 9. 推荐项目结构

```text
rag-app/
├── README.md
├── docker-compose.yml
├── .env.example
├── app/
│   ├── api/
│   │   ├── routes_query.py
│   │   └── routes_documents.py
│   ├── ingestion/
│   │   ├── loaders.py
│   │   ├── parsers.py
│   │   ├── chunkers.py
│   │   └── indexer.py
│   ├── retrieval/
│   │   ├── retriever.py
│   │   ├── reranker.py
│   │   └── context_builder.py
│   ├── generation/
│   │   ├── prompts.py
│   │   └── answerer.py
│   ├── evals/
│   │   ├── golden_questions.jsonl
│   │   └── run_evals.py
│   ├── models/
│   └── settings.py
├── migrations/
├── tests/
└── docs/
```

## 10. Codex 执行工作流

### 10.1 新建 RAG 项目

Codex 应按以下顺序推进：

1. 读取需求和本参考文档。
2. 检查现有项目结构、依赖和运行方式。
3. 确认数据源类型和目标用户问题。
4. 先搭建最小闭环：导入一个文档、检索、生成答案、返回引用。
5. 为 ingestion、retrieval、generation 各加最小测试。
6. 加入评测集和调试日志。
7. 再做性能、权限、UI 和部署优化。

### 10.2 修改现有 RAG 项目

Codex 应先定位问题属于哪一层：

- ingestion 问题：文档没进库、解析错误、chunk 质量差。
- retrieval 问题：召回差、过滤错、排序差。
- generation 问题：乱答、引用不准、格式不稳定。
- evaluation 问题：没有复现用例，无法判断是否变好。
- operations 问题：慢、贵、不稳定、日志不足。

修复时必须尽量补一条回归用例，避免只靠手工试问。

### 10.3 每次交付前检查

交付前至少确认：

- 可以导入样例文档。
- 可以查询并返回答案。
- 答案包含可追溯引用。
- 无答案问题能正确拒答。
- 检索结果有 debug 日志。
- 基础测试通过。
- README 或运行说明更新。

## 11. 常见反模式

避免以下做法：

- 只做向量检索，不保存原文和元数据。
- chunk 没有来源信息，导致无法引用。
- 把所有文档塞进一个 prompt。
- 用 Prompt 解决所有问题，不检查检索链路。
- 没有 golden questions，无法判断优化是否有效。
- 没有权限过滤，靠模型“不要泄露”。
- 文档更新后不做增量索引和删除旧 chunk。
- 只看单次 demo，不记录失败样本。
- 引用是模型生成的，而不是系统从 chunk 映射出来的。

## 12. 最小可用版本标准

一个 RAG MVP 至少应具备：

- 支持导入 1-2 种文档格式，例如 Markdown 和 PDF。
- 支持增量索引或全量重建。
- 支持向量检索。
- 支持元数据过滤。
- 支持基于上下文回答。
- 支持引用来源。
- 支持“不知道”。
- 支持查询日志。
- 支持 10 条以上评测问题。
- 有一键启动或清晰的本地运行命令。

## 13. 给 Codex 的默认实现提示

当用户只说“帮我做一个 RAG”且没有更多约束时，默认采用：

- 后端：Python FastAPI。
- 数据库：Postgres + pgvector。
- 文档格式：Markdown 优先，PDF 作为第二优先级。
- API：
  - `POST /documents` 上传或注册文档。
  - `POST /documents/reindex` 重建索引。
  - `POST /query` 查询。
  - `GET /documents/{id}` 查看文档元数据。
- 测试：
  - chunker 单元测试。
  - retriever 集成测试。
  - answerable / unanswerable 评测。
- 日志：
  - query id。
  - retrieved chunk ids。
  - scores。
  - latency。
  - token usage。

默认不要实现复杂 Agent。只有当用户明确需要多步工具调用、外部系统操作或自主任务规划时，再引入 Agent。
