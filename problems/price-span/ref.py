import sys


def solve(n: int, price: list[int]) -> list[int]:
    # Keep a stack of earlier days with strictly falling prices. Today pops every day priced at most
    # today's (their spans are covered by today's); the day left on top is the last higher price.
    span = [0] * n
    st = []
    for i, p in enumerate(price):
        while st and price[st[-1]] <= p:
            st.pop()
        span[i] = i - st[-1] if st else i + 1
        st.append(i)
    return span


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    price = [int(next(_it)) for _ in range(n)]
    _out.append(" ".join(map(str, solve(n, price))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
