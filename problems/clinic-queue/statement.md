A walk-in clinic has $k$ doctors and expects $n$ patients today, numbered in the order in which they arrive. Patient $i$ arrives at minute $a_i$, has urgency $u_i$, and needs a doctor for $d_i$ minutes.

As soon as a doctor is free and somebody is waiting, the **most urgent** waiting patient goes in. If several are equally urgent, the one with the smallest number goes first. A treatment is never interrupted.

Within one minute, things happen in this order: doctors who are done become free, then new patients arrive, and only then are patients called in. So a patient who arrives in the very minute a doctor becomes free can be chosen at once.

At which minute does each patient go in?

## Input

The first line contains two integers $n$ and $k$: the number of patients and the number of doctors.

The second line contains $n$ integers $a_1 \le a_2 \le \ldots \le a_n$: the minutes of arrival.

The third line contains $n$ integers $u_1, u_2, \ldots, u_n$: how urgent each patient is. Bigger is more urgent.

The fourth line contains $n$ integers $d_1, d_2, \ldots, d_n$: how many minutes each patient needs.

## Output

Print $n$ integers on one line, separated by spaces: the minute at which patient $1$ goes in, then patient $2$, and so on.

## Constraints

- $1 \le n, k \le 2 \cdot 10^5$
- $0 \le a_i \le 10^9$
- $1 \le u_i, d_i \le 10^9$

Note that the answers can exceed $2^{31}$.
