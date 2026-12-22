import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] rating) {
        // Segment i is the minimum of L * R stretches: L left ends back to the previous strictly smaller
        // rating, R right ends up to the next smaller-or-equal one (ties counted on one side only).
        // Both come from one stack pass: popping i at j means j is i's next smaller-or-equal.
        final long MOD = 1_000_000_007L;
        int[] st = new int[n + 1];
        int top = 0;
        long total = 0;
        for (int j = 0; j <= n; j++) {
            while (top > 0 && (j == n || rating[st[top - 1]] >= rating[j])) {
                int i = st[--top];
                long L = i - (top == 0 ? -1 : st[top - 1]), R = j - i;
                total = (total + rating[i] % MOD * (L * R % MOD)) % MOD;
            }
            st[top++] = j;
        }
        return total;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] rating = new long[n];
        for (int _i = 0; _i < rating.length; _i++) rating[_i] = in.nextLong();
        out.println(solve(n, rating));
        out.flush();
    }

    static final PrintWriter out = new PrintWriter(new BufferedWriter(new OutputStreamWriter(System.out), 1 << 16));

    /** Fast whitespace-separated token reader. */
    static final class FastReader {
        private final InputStream in;
        private final byte[] buf = new byte[1 << 16];
        private int len = 0, ptr = 0;

        FastReader(InputStream in) { this.in = in; }

        private int read() throws IOException {
            if (ptr == len) { len = in.read(buf, 0, buf.length); ptr = 0; if (len <= 0) return -1; }
            return buf[ptr++] & 0xff;
        }

        private int skip() throws IOException {
            int c = read();
            while (c != -1 && c <= ' ') c = read();
            return c;
        }

        String next() throws IOException {
            StringBuilder sb = new StringBuilder();
            for (int c = skip(); c > ' '; c = read()) sb.append((char) c);
            return sb.toString();
        }

        long nextLong() throws IOException {
            int c = skip();
            boolean neg = c == '-';
            if (neg) c = read();
            long r = 0;
            while (c >= '0' && c <= '9') { r = r * 10 + (c - '0'); c = read(); }
            return neg ? -r : r;
        }

        int nextInt() throws IOException { return (int) nextLong(); }
    }
}
