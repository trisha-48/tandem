<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Tandem prototype state lives in a single React context (src/lib/tandem/store.tsx) persisted to localStorage; seed data in src/lib/tandem/data.ts. Why: shared library across both demo profiles without a backend, easy to swap for real persistence later.
