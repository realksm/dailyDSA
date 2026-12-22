import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long k, long[] score) {
        // A run l..r totals k exactly when P[r] - P[l-1] = k for the prefix totals P. Walk left to right,
        // counting how often each prefix total has appeared; each step adds the count of P[r] - k.
        HashMap<Long, Integer> seen = new HashMap<>(4 * n + 4);
        seen.put(0L, 1);
        long prefix = 0, runs = 0;
        for (long x : score) {
            prefix += x;
            Integer c = seen.get(prefix - k);
            if (c != null) runs += c;
            seen.merge(prefix, 1, Integer::sum);
        }
        return runs;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long k = in.nextLong();
        long[] score = new long[n];
        for (int _i = 0; _i < score.length; _i++) score[_i] = in.nextLong();
        out.println(solve(n, k, score));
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
