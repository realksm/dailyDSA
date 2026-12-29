import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] p) {
        // Three best totals after each night: off tonight, first night in a row, second night in a row.
        // Each one only needs the three totals of the night before: O(n).
        long off = 0, first = 0, second = 0;
        for (long pay : p) {
            long rest = Math.max(off, Math.max(first, second));
            second = first + pay; // uses last night's value, so it goes before `first` changes
            first = off + pay;
            off = rest;
        }
        return Math.max(off, Math.max(first, second));
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] p = new long[n];
        for (int _i = 0; _i < p.length; _i++) p[_i] = in.nextLong();
        out.println(solve(n, p));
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
