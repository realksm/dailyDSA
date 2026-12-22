An old bridge is made of $n$ segments in a row, and segment $i$ has a load rating of $r_i$ tonnes. A truck that drives over a stretch of consecutive segments can weigh no more than the **weakest** segment of that stretch.

The inspectors produce a single "bridge health" number: the sum, over **every** non-empty stretch of consecutive segments, of the rating of its weakest segment. For example, with ratings $3, 1, 2$, the stretches are $[3]$, $[1]$, $[2]$, $[3, 1]$, $[1, 2]$ and $[3, 1, 2]$, with weakest ratings $3, 1, 2, 1, 1, 1$, for a health number of $9$.

Compute the health number. It can be very large, so print it modulo $10^9 + 7$.

## Input

The first line contains an integer $n$: the number of segments.

The second line contains $n$ integers $r_1, r_2, \ldots, r_n$: the load ratings, in order along the bridge.

## Output

Print the sum of the minimum rating over all $\frac{n(n+1)}{2}$ stretches, modulo $10^9 + 7$.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le r_i \le 10^9$
- Ratings may repeat.
