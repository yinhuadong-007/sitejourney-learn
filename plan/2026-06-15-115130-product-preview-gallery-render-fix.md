# 2026-06-15 ProductPreview gallery 图片未完整显示

1. 定位 ProductPreview 在静态渲染器中的实现，确认是否实际消费 image/images/variant。
2. 修复 ProductPreview 的 gallery 渲染，让编辑器 preview 对应显示真实图片而非浏览器占位骨架。
3. 补充针对性测试，覆盖 ProductPreview gallery 图片输出。
4. 运行 typecheck 与静态渲染测试确认修复。
