# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the specification and plan.** Verify that the change fulfills `docs/spec.md` and the current branch’s `docs/changes/<branch-name>/plan.md` and stays within their scope.
- **Spec coverage.** Flag any code that `docs/spec.md` does not describe.
- **Adheres to AGENTS.md and TECH_STACK.md**
- **Coding standards.** Check the change against [docs/STANDARDS.md](STANDARDS.md).

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
