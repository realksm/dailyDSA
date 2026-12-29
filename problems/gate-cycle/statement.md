A courier has to cross a factory hall at night. The hall is a grid of $r$ rows and $c$ columns, and each square is one of:

- `.`: open floor
- `#`: a machine, which can't be entered
- `S`: open floor where the courier starts at minute $0$
- `E`: open floor with the exit
- a digit $d$ from $0$ to $p - 1$: a safety gate

The gates run on a clock that repeats every $p$ minutes. A gate with digit $d$ is open only in the minutes $t$ with $t \bmod p = d$.

Every minute, the courier either moves one square up, down, left or right, or waits. A move made in minute $t$ arrives in minute $t + 1$. Two rules apply to gates:

- The courier can move onto a gate only if it is open in the minute they **arrive**.
- The courier can't wait on a gate: the next minute they have to move on.

What is the earliest minute at which the courier can be at the exit?

## Input

The first line contains three integers $r$, $c$ and $p$: the number of rows, the number of columns and the length of the cycle.

Each of the next $r$ lines contains a string of $c$ characters as described above. There is exactly one `S` and exactly one `E`.

## Output

Print one integer: the earliest minute, or `-1` if the exit can't be reached.

## Constraints

- $1 \le r, c \le 200$ and $r \cdot c \ge 2$
- $1 \le p \le 6$

For example, with $p = 3$ and the single row `S0E`, the gate is open in the minutes $0, 3, 6, \ldots$ The courier waits for two minutes, arrives on the gate in minute $3$ and at the exit in minute $4$.
