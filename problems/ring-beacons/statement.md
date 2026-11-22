On a small round island, $n$ signal beacons stand along the coast, numbered $1$ to $n$ clockwise; after beacon $n$ comes beacon $1$ again. Beacon $i$ is $h_i$ metres tall.

A message from beacon $i$ is passed clockwise until it reaches a beacon **strictly taller** than beacon $i$, which relays it inland. For every beacon, the harbour master wants to know how many steps clockwise that takes: one step goes from a beacon to its clockwise neighbour.

For example, with heights $3, 1, 4, 2$, the message from beacon $1$ (height $3$) needs $2$ steps to reach beacon $3$ (height $4$); from beacon $4$ (height $2$) it goes around to beacon $1$ in $1$ step. Beacon $3$ is the tallest, so its message is never relayed.

## Input

The first line contains an integer $n$: the number of beacons.

The second line contains $n$ integers $h_1, h_2, \ldots, h_n$: the heights in clockwise order.

## Output

Print $n$ integers on one line, separated by spaces: for each beacon, the number of clockwise steps to the first strictly taller beacon, or `-1` if no beacon is taller.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le h_i \le 10^9$
- Heights may repeat.
