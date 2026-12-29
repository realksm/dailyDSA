A mountain road is split into $n$ toll sections, and you drive through all of them in order. Section $i$ costs $p_i$ coins when you pay for it on its own.

At any toll booth you can also buy a **joint ticket** for the next two sections. It costs as much as the dearer of the two, plus a fee of $k$ coins. Each section must be paid for exactly once, either on its own or as part of one joint ticket.

For example, with prices $3, 8, 7$ and a fee of $1$, you can pay $3$ for the first section and buy a joint ticket for the other two at $8 + 1 = 9$ coins. That makes $12$, which is the best possible.

What is the least you can pay for the whole road?

## Input

The first line contains two integers $n$ and $k$: the number of sections and the fee for a joint ticket.

The second line contains $n$ integers $p_1, p_2, \ldots, p_n$: the prices of the sections, in the order you reach them.

## Output

Print the smallest total price.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $0 \le k \le 10^9$
- $1 \le p_i \le 10^9$

Note that the answer can exceed $2^{31}$.
