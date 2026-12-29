A building has one floor of $r$ rows and $c$ columns of equal squares. Each square is one of:

- `#`: a solid wall
- `.`: a dry room
- `L`: a room where a pipe has just burst

Every minute, the water spreads from each wet room to the rooms directly above, below, left and right of it. Walls stop it. The rooms marked `L` are wet from minute $0$, all at once.

After how many minutes is every room wet?

## Input

The first line contains two integers $r$ and $c$: the number of rows and columns.

Each of the next $r$ lines contains a string of $c$ characters, each `#`, `.` or `L`.

## Output

Print one integer: the first minute at which every room is wet, or `-1` if some room stays dry forever.

## Constraints

- $1 \le r, c \le 500$

If there are no dry rooms at the start, the answer is $0$. There may be no leak at all.
