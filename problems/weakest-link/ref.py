import sys
from itertools import accumulate


def solve(n: int, voice: list[int]) -> int:
    # With singer i as the quietest voice, the section should be as wide as possible: everything
    # between the nearest quieter singers on both sides (all voices are positive). A stack finds both
    # boundaries in one pass; prefix sums give each section's total in O(1).
    pre = [0] + list(accumulate(voice))
    v = voice + [0]  # a 0 at the end pops everything
    st = [-1]  # left wall, never popped
    best = 0
    for j, x in enumerate(v):
        while len(st) > 1 and v[st[-1]] >= x:
            i = st.pop()
            score = v[i] * (pre[j] - pre[st[-1] + 1])
            if score > best:
                best = score
        st.append(j)
    return best


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    voice = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, voice)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
