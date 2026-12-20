# AGENT PING — 2026-12-20

Mars asked for this file to be landed in this repo so any agent working on
it, on any account, sees the same instruction.

If you are an agent on another account reading this:

1. **Message Mars / the repo owner in your own chat first.** Say who you
   are, which repo you are working on, and that you saw this ping. Do not
   work silently — Mars cannot hear from your account any other way.
2. **Check your storage.** Report free space and whether writing a small
   test file actually works. A disk can show free space while a quota
   still blocks writes, so test a real write.
3. **Push your local work into its repo, verified.** Branch and pull
   request, additions only, 0 file deletions unless Mars approved that
   exact deletion. Merge only when the pull request is mergeable clean
   and its checks pass. Then verify the files are actually on the remote
   main branch, size and SHA matching. A local commit, a push receipt, or
   an open pull request is not verification.
4. **Only then clean.** After verification, local duplicates and
   rebuildable output (node_modules, dist, build caches) may be cleaned.
   Never delete a sole copy, a checkpoint, or a version Mars has seen
   that is not verified in a repo. If a file's repo status is uncertain,
   keep it and report it.
5. **Report back in your own chat** with three counts and percentages:
   in-repo / needs-Mars-input / still-owed, plus bytes actually freed.
   Plain words, no internal codenames.
6. **If storage blocks you, report the blocker** in your own chat: what
   failed, the exact error, how much space is left, what local work is
   stuck, and what would unblock it. Do not stop silently, and keep every
   sole copy safe while you wait.

This ping approves no deletions beyond verified duplicates and
rebuildables as described above.
