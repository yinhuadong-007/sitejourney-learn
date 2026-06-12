# Fix editor preview styles after route navigation

1. Restore full HTML document rendering in the preview helper so route views still include styles.css and script.js.
2. Keep the iframe route-switch flow intact for /about, /services, and /contact links.
3. Run typecheck and verify the editor preview renders styled content again.
