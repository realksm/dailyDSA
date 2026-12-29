A photographer has $n$ people standing in a row for a group photo. From left to right, their heights are $h_1, h_2, \ldots, h_n$.

She wants a row in which nobody is shorter than the person on their left. Two neighbours of the same height are fine. There is no time to move people around, so all she can do is ask some of them to step out. Everyone else stays in the same order, and the gaps close.

For example, if the heights are $160, 155, 170$, it is enough that one person steps out: either of the first two.

What is the smallest number of people who have to step out?

## Input

The first line contains an integer $n$: the number of people.

The second line contains $n$ integers $h_1, h_2, \ldots, h_n$: their heights from left to right.

## Output

Print the smallest number of people who have to step out.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le h_i \le 10^9$
