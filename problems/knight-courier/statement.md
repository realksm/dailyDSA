The kingdom is a square of $n \times n$ fields, with rows and columns numbered $1$ to $n$. Its royal courier rides a horse that was trained on a chessboard and still only moves like a chess knight: from field $(x, y)$, one ride goes to $(x \pm 1, y \pm 2)$ or $(x \pm 2, y \pm 1)$, as long as that field is inside the kingdom.

The courier lives at field $(s_r, s_c)$. Over the next weeks, $q$ letters arrive, the $k$-th one for field $(t_r, t_c)$. For each letter, the post office wants the fewest rides needed to get from the courier's home to that field. Some fields may be unreachable on a tiny board; for example, on a $3 \times 3$ board no ride ever reaches the centre.

## Input

The first line contains four integers $n$, $s_r$, $s_c$ and $q$: the size of the kingdom, the courier's home and the number of letters.

Each of the next $q$ lines contains two integers $t_r$ and $t_c$: the field of one letter.

## Output

Print $q$ integers on one line, separated by spaces: for each letter, the fewest rides from $(s_r, s_c)$ to its field, or `-1` if the field can't be reached. A letter for the home field needs $0$ rides.

## Constraints

- $1 \le n \le 500$
- $1 \le q \le 2 \cdot 10^5$
- $1 \le s_r, s_c, t_r, t_c \le n$
