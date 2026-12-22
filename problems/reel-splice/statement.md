An archive is restoring an old film that survived as $n$ separate reels; reel $i$ holds $\ell_i$ metres of film. The reels must be spliced into one.

The splicing machine joins **two** reels at a time into a single reel, and it has to wind through both of them completely: joining reels of $a$ and $b$ metres costs $a + b$ seconds and produces a reel of $a + b$ metres. The reels can be joined in any order, and the film's scenes can be put back in order later.

For example, reels of $4$, $3$ and $6$ metres can be joined as $3 + 4$ (cost $7$), then $7 + 6$ (cost $13$): $20$ seconds in total. Starting with $4 + 6$ would cost $10 + 13 = 23$ seconds.

What is the least total time to join all the reels into one?

## Input

The first line contains an integer $n$: the number of reels.

The second line contains $n$ integers $\ell_1, \ell_2, \ldots, \ell_n$: the reel lengths.

## Output

Print the least total cost, in seconds, of joining all reels into one. With a single reel, nothing needs joining and the cost is $0$.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le \ell_i \le 10^9$

Note that the answer can exceed $2^{31}$.
