import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] c) {
        // Every house is served exactly when a well is never more than 3 houses after the one before it.
        // House 2 needs a well at house 1, 2 or 3. Fix which one, and the circle becomes a line that starts
        // and ends at that well: three linear runs, O(n).
        final long INF = Long.MAX_VALUE / 4;
        long best = INF;
        for (int first = 0; first < 3; first++) {
            long a = INF, b = INF, last = 0; // cheapest with the newest well 3, 2, 1 houses back
            for (int j = 1; j <= n; j++) {
                long cost = Math.min(a, Math.min(b, last)) + c[(first + j) % n];
                a = b;
                b = last;
                last = cost;
            }
            best = Math.min(best, last); // j = n is the first well again, paid once
        }
        return best;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] c = new long[n];
        for (int _i = 0; _i < c.length; _i++) c[_i] = in.nextLong();
        out.println(solve(n, c));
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
