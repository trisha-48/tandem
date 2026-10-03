# Add Junior Share Screen

## Scope
Modify only Arjun’s task workspace. Leave Maya’s Observe experience, the floating companion, navigation, shared data, and all other pages unchanged.

## Implementation
- Add a `Share Screen` tab beside Arjun’s existing analysis workspace in the task page.
- Reuse the existing shared session actions and source list for simulated source selection, preview, status, microphone, pause/resume, and stop controls.
- Keep the simulation disclosure visible and present screen sharing as task support rather than experience capture.
- During a Junior sharing session, show one restrained, pre-authored reasoning prompt tied to the current task.
- Require Arjun to submit his reasoning before revealing the task’s existing Maya precedent.
- After submission, show Maya’s decision, reasoning, context, alternatives, and the task’s existing similarities/differences, plus a link to record a fuller reflection.

## Technical details
- Change only `src/routes/tasks.$taskId.tsx`.
- Keep Junior prompt and reveal state local to the task workspace; use existing mock task/experience records and existing session actions.
- Do not alter `Companion.tsx`, `observe.tsx`, shared state, seed data, or server behavior.

## Verification
- Exercise source selection, start, microphone toggle, pause/resume, stop, prompt response, precedent reveal, and reflection link as Arjun.
- Confirm Maya’s Observe page and the floating companion remain unchanged by source diff.
- Check the task page at desktop and narrow widths, then confirm the latest preview build has no errors.
