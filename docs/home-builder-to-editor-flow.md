# 从创建到编辑的完整流程图

下面这张图描述了用户从首页开始创建网站，到站点生成、页面展示，再进入编辑界面的完整链路。

```mermaid
flowchart TB
  %% Entry
  U[用户进入首页 /] --> H[HomeBuilder 首屏\n输入网站名和业务描述]
  H --> S1[点击 Start building]

  %% Question flow
  S1 --> Q1[Step 1\n选择 websiteType]
  Q1 --> Q2[Step 2\n选择 styleChoice]
  Q2 --> Q3[Step 3\n选择 colorChoice\n可填写 customColors]
  Q3 --> Q4[Step 4\n选择 logoChoice]
  Q4 -->|AI generated| Q5[Step 5\n是否上传 business photos]
  Q4 -->|Upload| L1[上传 Logo 到 /api/media]
  L1 --> L2[后端保存到资源文件夹\npublic/resources/...]
  L2 --> L3[返回可访问 URL\n/api/resources/...]
  L3 --> Q5

  Q5 -->|Skip| Q6[Step 6\n填写 contactInfo]
  Q5 -->|Upload| P1[上传多张图片到 /api/media]
  P1 --> P2[后端保存到资源文件夹\npublic/resources/...]
  P2 --> P3[返回每张图片的 URL\n/api/resources/...]
  P3 --> Q6

  %% Submit
  Q6 --> F[点击 Finish building]
  F --> P4[HomeBuilder 组装请求体\n包含 title, description,\nwebsiteType, styleChoice,\ncolorChoice, customColors,\nlogoChoice, logoAsset.url,\nphotoChoice, photoAssets.url,\ncontactChoice, contactInfo]
  P4 --> A1[POST /api/sites]

  %% Backend generation
  A1 --> A2[服务端读取统一 userPrompt\nbuildSiteUserPrompt()]
  A2 --> A3[服务端读取 system prompt\nprompt_system.md]
  A3 --> A4[buildFirstSiteTemplate()]
  A4 --> A5[generateAiSiteSpec()]
  A5 --> A6[DeepSeek / OpenAI 调用\n返回 NextAppSpec]
  A6 --> A7[校验 spec\n无效则 fallback]

  %% Persist
  A7 --> D1[创建 site 记录]
  D1 --> D2[写入 files / history / integrations / tables]
  D1 --> D3[写入 mediaAssets\n保存 url 而不是 dataUrl]
  D3 --> D4[返回 { site }]

  %% Navigation
  D4 --> R1[router.push(/site/{siteId})]
  R1 --> E1[App Router\nsrc/app/site/[siteId]/page.tsx]
  E1 --> E2[requireUser / 权限校验]
  E2 --> E3[prisma.site.findUnique\ninclude files, editorMessages,\nmediaAssets, history, integrations, tables]
  E3 --> E4[把时间字段序列化为 ISO 字符串]
  E4 --> C1[渲染 <EditorClient />]

  %% Editor display
  C1 --> C2[EditorClient 组装当前站点状态]
  C2 --> C3[getIndexHtml(files)\nrenderPreviewDocument(files)]
  C3 --> C4[iframe 预览显示网页]
  C4 --> C5[工具栏 / 设备预览 / 路由预览]
  C5 --> C6[Media Modal\n显示 /api/resources/... 图片]
  C5 --> C7[Code Modal\n编辑 site files]
  C5 --> C8[History / SEO / Integrations / Settings]

  %% Editing loop
  C7 --> U1[保存文件]
  U1 --> U2[PATCH /api/sites/{siteId}\naction=file]
  U2 --> U3[更新数据库中的 siteFile]
  U3 --> C3

  C8 --> U4[保存站点设置 / 回滚 / 消息编辑]
  U4 --> U5[PATCH /api/sites/{siteId}\naction=settings | revert]
  U5 --> U6[更新数据库并刷新预览]
  U6 --> C3

  C6 --> U7[新增媒体]
  U7 --> U8[POST /api/media?siteId=...]
  U8 --> U9[返回 asset.url]
  U9 --> C6

  %% Notes
  N1[[关键约束\n1. 图片上传后只传 URL\n2. AI 生成使用统一 system prompt + user prompt\n3. 站点生成后立即跳到 /site/{siteId}\n4. 编辑器预览由服务器渲染的 files 驱动]]

  C1 --- N1
```

## 关键接口

- `[src/components/home-builder.tsx](../../src/components/home-builder.tsx)` 负责创建表单、图片上传、提交站点。
- `[src/app/api/media/route.ts](../../src/app/api/media/route.ts)` 负责把图片写入资源目录并返回可访问 URL。
- `[src/app/api/sites/route.ts](../../src/app/api/sites/route.ts)` 负责创建站点、调用 AI 生成、保存媒体资源和文件。
- `[src/app/site/[siteId]/page.tsx](../../src/app/site/[siteId]/page.tsx)` 负责加载站点并进入编辑器。
- `[src/components/editor-client.tsx](../../src/components/editor-client.tsx)` 负责网页预览、编辑器、媒体管理和站点保存。
- `[src/lib/website-builder/prompts.ts](../../src/lib/website-builder/prompts.ts)` 负责统一的 system prompt / user prompt 入口。

## 简化时序图

```mermaid
sequenceDiagram
  participant User
  participant HomeBuilder
  participant MediaAPI as /api/media
  participant SitesAPI as /api/sites
  participant AI as LLM
  participant DB as Prisma/DB
  participant SitePage as /site/{siteId}
  participant EditorClient

  User->>HomeBuilder: 输入名称、描述并完成提问
  HomeBuilder->>MediaAPI: 上传 Logo / 图片
  MediaAPI-->>HomeBuilder: 返回 asset.url
  HomeBuilder->>SitesAPI: POST 创建站点
  SitesAPI->>AI: system prompt + user prompt
  AI-->>SitesAPI: 返回 NextAppSpec
  SitesAPI->>DB: 保存 site / files / mediaAssets
  SitesAPI-->>HomeBuilder: 返回 site.id
  HomeBuilder->>SitePage: 跳转 /site/{siteId}
  SitePage->>DB: 拉取 files / mediaAssets / history
  DB-->>SitePage: 站点数据
  SitePage->>EditorClient: 传入站点数据
  EditorClient->>EditorClient: 渲染 iframe 预览和编辑 UI
```
