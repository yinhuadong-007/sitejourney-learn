# 2026-06-15 Iconify 运行时图标改造

1. 收紧 `Features`/`BentoGrid` 的 `icon` 语义为 `lucide:*` 的 Iconify 名称。
2. 将静态渲染输出从裸文本切换为 `iconify-icon` 节点，并注入运行时脚本。
3. 让导出页面与编辑器预览共用同一套图标注入逻辑，兼容旧数据。
4. 更新 fallback spec、提示词约束与测试，覆盖新旧图标格式。
