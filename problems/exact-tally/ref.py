import sys


def solve(n: int, k: int, score: list[int]) -> int:
    # A run l..r totals k exactly when P[r] - P[l-1] = k for the prefix totals P. Walk left to right,
    # counting how often each prefix total has appeared; each step adds the count of P[r] - k.
    seen = {0: 1}
    get = seen.get
    prefix = runs = 0
    for x in score:
        prefix += x
        runs += get(prefix - k, 0)
        seen[prefix] = get(prefix, 0) + 1
    return runs


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    score = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, k, score)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
