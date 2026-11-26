# Secret scan reporting plan

1. Use a shared Gitleaks report format that prints file paths, line numbers, rule IDs, and commit hashes when available.
2. Verify the output and failing exit status with the fake-key branch and a staged test fixture.
3. Run the full check in a clean checkout with the reporting changes applied.
