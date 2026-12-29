A rescue robot stands in the top left square of a collapsed building with $r$ rows and $c$ columns, and has to reach the bottom right square. A square is either open floor (`.`) or a wall (`#`).

The robot moves one square up, down, left or right per step. It also carries $k$ small charges. With one charge it can blow up a wall next to it, and then step onto that square as if it were floor. Using a charge takes no extra step.

What is the smallest number of steps the robot needs?

## Input

The first line contains three integers $r$, $c$ and $k$: the number of rows, the number of columns and the number of charges.

Each of the next $r$ lines contains a string of $c$ characters, each `.` or `#`. The top left and the bottom right squares are open floor.

## Output

Print one integer: the smallest number of steps, or `-1` if the robot can't get there.

## Constraints

- $1 \le r, c \le 200$
- $0 \le k \le 8$

The robot doesn't have to use all its charges. If the building is a single square, the answer is $0$.
