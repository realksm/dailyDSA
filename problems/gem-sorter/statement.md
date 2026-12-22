A mine brought up $n$ gems; gem $i$ weighs $w_i$ grams, and a gem is worth exactly its weight. Before they are sold, the gems go through an old sorting machine, and it has one flaw: it jams if it ever handles two gems whose weights differ by **exactly** $1$ gram.

So the mine chooses which **weights** to send through: every gem of a chosen weight goes into the machine, the other gems are left behind, and no two chosen weights may differ by exactly $1$. For example, with weights $3, 4, 4, 5, 2$, choosing $3$ and $5$ sends $8$ grams through, while choosing $2$ and $4$ sends $2 + 4 + 4 = 10$ grams, which is the best possible.

What is the largest total weight that can go through the machine?

## Input

The first line contains an integer $n$: the number of gems.

The second line contains $n$ integers $w_1, w_2, \ldots, w_n$: their weights.

## Output

Print the largest total weight of the gems sent through the machine.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le w_i \le 10^9$
- Weights may repeat.

Note that the answer can exceed $2^{31}$.
