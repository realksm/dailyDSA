import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long m, long[] rope) {
        // Longer pieces never give more pieces, so "at least m pieces" is true up to some L and false after.
        // Binary search that last true L in [1, longest coil], counting pieces in O(n) per guess.
        long lo = 0, hi = 0;  // lo: works (0 = nothing yet)
        for (long x : rope) hi = Math.max(hi, x);
        while (lo < hi) {
            long L = lo + (hi - lo + 1) / 2;
            long pieces = 0;
            for (long x : rope) pieces += x / L;
            if (pieces >= m) lo = L;
            else hi = L - 1;
        }
        return lo;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long m = in.nextLong();
        long[] rope = new long[n];
        for (int _i = 0; _i < rope.length; _i++) rope[_i] = in.nextLong();
        out.println(solve(n, m, rope));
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
