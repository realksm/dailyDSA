A garden path is $2$ metres wide and $n$ metres long. It is paved with identical stone slabs of $1 \times 2$ metres, each laid either **across** the path (filling a $2 \times 1$ strip of it) or **along** it (two slabs side by side fill a $2 \times 2$ square). Slabs can't overlap, stick out or be cut, and the whole path must be covered.

For example, a path of length $3$ can be paved in $3$ ways: three slabs across; one across and then two along; or two along and then one across.

The landscaper is quoting $t$ paths of different lengths and, for each one, wants to know the number of different pavings. The numbers get huge, so give each one modulo $10^9 + 7$.

## Input

The first line contains an integer $t$: the number of paths.

The second line contains $t$ integers $n_1, n_2, \ldots, n_t$: the lengths of the paths.

## Output

Print $t$ integers on one line, separated by spaces: for each path, the number of pavings modulo $10^9 + 7$.

## Constraints

- $1 \le t \le 10^5$
- $1 \le n_k \le 10^6$
