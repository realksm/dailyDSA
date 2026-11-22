import java.io.*;
import java.util.*;

public class Main {
    static int[] solve(int t, int[] lengths) {
        // The first metre is either one slab across (n - 1 metres left) or the start of two slabs along
        // (n - 2 left), so ways[n] = ways[n - 1] + ways[n - 2]. Fill the table once up to the longest path.
        final int MOD = 1_000_000_007;
        int top = 1;
        for (int x : lengths) top = Math.max(top, x);
        int[] ways = new int[top + 1];
        ways[0] = 1;
        ways[1] = 1;
        for (int k = 2; k <= top; k++) ways[k] = (ways[k - 1] + ways[k - 2]) % MOD;
        int[] pavings = new int[t];
        for (int k = 0; k < t; k++) pavings[k] = ways[lengths[k]];
        return pavings;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int t = in.nextInt();
        int[] lengths = new int[t];
        for (int _i = 0; _i < lengths.length; _i++) lengths[_i] = in.nextInt();
        int[] _res = solve(t, lengths);
        for (int _i = 0; _i < _res.length; _i++) {
            if (_i > 0) out.print(' ');
            out.print(_res[_i]);
        }
        out.println();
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
