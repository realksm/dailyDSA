A city is a grid of $r$ rows and $c$ columns of blocks. Every block belongs to a fare zone, written as a lowercase letter. The same letter can appear in several separate parts of the city.

A tram goes from a block to the block directly above, below, left or right of it. Riding on inside the same letter is free. Each time the tram enters a block with a **different** letter from the one it is leaving, you pay one ticket.

You board in the top left block and want to reach the bottom right block. What is the smallest number of tickets you need? The length of the ride doesn't matter.

## Input

The first line contains two integers $r$ and $c$: the number of rows and columns.

Each of the next $r$ lines contains a string of $c$ lowercase letters: the zones.

## Output

Print one integer: the smallest number of tickets.

## Constraints

- $1 \le r, c \le 500$

If the city is a single block, the answer is $0$.
