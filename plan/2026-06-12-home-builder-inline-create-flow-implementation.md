# Plan

- Extract the post-intro website creation steps into a shared client component.
- Update `home-builder` to own the intro inputs and mount the shared flow inline after Start building is clicked.
- Keep `website-create-flow` as the modal wrapper for the dashboard entry, using the same shared flow component after its own intro step.
- Verify the affected components with lint and a quick type/build check.
