A chemical plant has $n$ tanks. Tank $i$ holds $a_i$ litres of cooling water, and all of them are too full.

A safety valve opens once a minute. Every time, it finds the tank that holds the **most** water at that moment and lets half of it out. If the number of litres is odd, the extra litre goes out too: a tank with $9$ litres keeps $4$. The valve works for $m$ minutes.

For example, with tanks of $8$ and $5$ litres and $2$ minutes, the first tank goes down to $4$ litres, and then the second one, now the fullest, goes down to $2$. That leaves $6$ litres.

How many litres are left in all the tanks together after $m$ minutes?

## Input

The first line contains two integers $n$ and $m$: the number of tanks and the number of minutes.

The second line contains $n$ integers $a_1, a_2, \ldots, a_n$: the litres in each tank at the start.

## Output

Print the total number of litres left.

## Constraints

- $1 \le n, m \le 2 \cdot 10^5$
- $1 \le a_i \le 10^9$

If all tanks are empty, nothing more happens. Note that the answer can exceed $2^{31}$.
