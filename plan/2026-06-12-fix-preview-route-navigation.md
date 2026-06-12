# Fix preview route navigation in site preview

1. Relax the iframe anchor interception so route links like /about, /services, /contact can navigate inside the preview.
2. Keep hash-link scrolling behavior intact and avoid breaking external-link handling.
3. Run typecheck and verify the preview nav buttons respond in the local site page.
