# Plans

## 2026-06-11

- Remove the two buttons indicated in the screenshot from the SiteJourney editor UI.
- Update any affected e2e assertions so the test suite matches the new UI state.
- Run targeted validation to confirm the editor still builds and the updated tests pass.
- Make the three device preview buttons actually change the preview width and verify the interaction in e2e tests.
- Center tablet and mobile previews horizontally inside the preview pane.
- In edit mode, block all top-bar controls except Exit Edit Mode with a visible overlay mask and verify it in e2e tests.
- Extend the edit-mode overlay so the top-left SiteJourney link is also blocked while Exit Edit Mode stays clickable.
- Remove the full-width green edit-mode selection banner so the preview area stays clean.
- Remove the edit-mode Chat entry and drawer entirely so editing stays focused on selection only.
- Rebuild the top toolbar to match the reference layout with collapsed device selection, route switching, refresh, and an eye-triggered full preview overlay.
- Generate the route-switcher menu dynamically from the current preview HTML navigation instead of hardcoding route names.
