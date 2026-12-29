There are $n$ houses on the shore of a round lake, numbered $1$ to $n$ along the shore. The shore path is a full circle, so house $n$ is also next to house $1$.

The village wants to dig wells. A well can be dug at any house, and at house $i$ it costs $c_i$ coins. A family is happy to fetch water from a well at their own house or at one of the two houses next to theirs, but no farther.

For example, a well at house $1$ serves houses $n$, $1$ and $2$.

What is the least the village can pay so that every house is served?

## Input

The first line contains an integer $n$: the number of houses.

The second line contains $n$ integers $c_1, c_2, \ldots, c_n$: the cost of a well at each house.

## Output

Print the smallest total cost.

## Constraints

- $3 \le n \le 2 \cdot 10^5$
- $1 \le c_i \le 10^9$

Note that the answer can exceed $2^{31}$.
