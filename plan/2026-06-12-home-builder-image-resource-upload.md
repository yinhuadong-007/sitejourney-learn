# Home Builder Image Resource Upload

- 将 `src/components/home-builder.tsx` 的 logo / business photos 上传改为先发到后端资源接口，再拿 URL 继续传递。
- 新增后端资源落盘逻辑，把上传图片写入静态资源目录并返回可直接访问的 URL。
- 把站点创建接口与媒体库改为使用 URL 字段，统一前后端图片引用方式。
- 补充/更新测试，验证创建流程仍可完成，并且上传后的图片不再依赖 `dataUrl` 直传。
