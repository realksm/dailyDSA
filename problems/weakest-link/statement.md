A choir of $n$ singers stands in one long row, and singer $i$ has a voice of strength $v_i$. For a short piece, the conductor picks a **section**: a group of singers standing next to each other.

The conductor rates a section by how it blends: its total strength (the sum of its voices), multiplied by the strength of its **quietest** voice, since the others have to hold back to match it. For example, with strengths $3, 1, 6, 4, 5, 2$, the section $6, 4, 5$ scores $(6 + 4 + 5) \cdot 4 = 60$. Adding the $2$ would raise the total to $17$ but drop the quietest voice to $2$, for only $34$.

What is the highest score a section can get?

## Input

The first line contains an integer $n$: the number of singers.

The second line contains $n$ integers $v_1, v_2, \ldots, v_n$: their strengths, in order along the row.

## Output

Print the highest score of any non-empty section.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le v_i \le 10^6$

Note that the answer can exceed $2^{31}$.
