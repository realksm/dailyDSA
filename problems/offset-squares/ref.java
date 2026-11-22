import java.io.*;
import java.util.*;

public class Main {
    static long[] solve(int n, long[] offset) {
        // The largest square sits at one of the two ends (most negative or most positive offset).
        // Compare the two ends, put the bigger square at the back of the answer and move that pointer in.
        long[] sq = new long[n];
        int l = 0, r = n - 1;
        for (int w = n - 1; w >= 0; w--) {
            long a = offset[l] * offset[l], b = offset[r] * offset[r];
            if (a > b) { sq[w] = a; l++; }
            else { sq[w] = b; r--; }
        }
        return sq;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] offset = new long[n];
        for (int _i = 0; _i < offset.length; _i++) offset[_i] = in.nextLong();
        long[] _res = solve(n, offset);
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
