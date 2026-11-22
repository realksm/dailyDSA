Juno's language app logs her practice for $n$ days as a string: `G` for a good day (she practised) and `B` for a bad day (she skipped). The app shows her longest *streak*, a run of consecutive good days.

This month the app gave her $k$ streak passes. A pass turns one bad day into a good one. Passes don't have to go on neighbouring days, and she doesn't have to use them all. For example, with `GGBGBBGG` and $k = 2$, passing days $3$ and $5$ gives a streak of $5$ days ($1$ to $5$), and no choice gives a longer one.

What is the longest streak she can show?

## Input

The first line contains two integers $n$ and $k$: the number of days and the number of passes.

The second line contains a string of $n$ characters, each `G` or `B`: the log.

## Output

Print the length of the longest streak after using at most $k$ passes.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $0 \le k \le n$
- The log consists of the characters `G` and `B`.
