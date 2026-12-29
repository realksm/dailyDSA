A workshop needs **exactly** $n$ bolts: leftover bolts always end up in the wrong machine. The shop sells them in $m$ kinds of packs. A pack of kind $j$ holds $s_j$ bolts and costs $t_j$ coins, and you can buy as many packs of each kind as you like. Packs can't be opened or split.

You also have one voucher. It makes **one** pack of your choice free, whatever its price.

What is the least you can pay for exactly $n$ bolts?

## Input

The first line contains two integers $n$ and $m$: the number of bolts needed and the number of kinds of packs.

The second line contains $m$ integers $s_1, s_2, \ldots, s_m$: how many bolts a pack of each kind holds.

The third line contains $m$ integers $t_1, t_2, \ldots, t_m$: the prices of the packs.

## Output

Print the smallest total price, or `-1` if no choice of packs gives exactly $n$ bolts.

## Constraints

- $1 \le n \le 10^5$
- $1 \le m \le 20$
- $1 \le s_j \le 10^5$
- $1 \le t_j \le 10^9$
- Two kinds may hold the same number of bolts.

Note that the answer can exceed $2^{31}$.
