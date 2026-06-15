# Apply Style Choice And Colors

## Goal

让 `styleChoice` 和 `customColors` 从输入层进入生成 spec，再由静态渲染器转换成 CSS 变量和组件变体，最终真实作用到预览网站。

## Steps

- [x] 盘点 `styleChoice/customColors` 当前落点，确认需要补齐的 spec props 和渲染变量。
- [x] 先补测试，覆盖主题令牌映射、默认模板输出、静态渲染 CSS 变量注入。
- [x] 实现风格令牌归一化逻辑，并接入 `buildSiteJourneySpec`。
- [x] 让静态渲染器基于 `SiteShell.props` 输出动态 CSS 变量与风格 class。
- [x] 跑测试、typecheck、lint、build，确认没有回归。
