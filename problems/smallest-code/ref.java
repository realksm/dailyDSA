import java.io.*;
import java.util.*;

public class Main {
    static String solve(int n, int k, String digits) {
        // Greedy with a stack of kept digits: a digit followed by a smaller one should go, since the
        // smaller digit then moves one place left. Pop while deletions remain, then cut the rest off the end.
        char[] st = new char[n];
        int top = 0, left = k;
        for (int i = 0; i < n; i++) {
            char d = digits.charAt(i);
            while (left > 0 && top > 0 && st[top - 1] > d) {
                top--;
                left--;
            }
            st[top++] = d;
        }
        top -= left;
        int nz = 0;
        while (nz < top && st[nz] == '0') nz++;
        return nz == top ? "0" : new String(st, nz, top - nz);
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int k = in.nextInt();
        String digits = in.next();
        out.println(solve(n, k, digits));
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
