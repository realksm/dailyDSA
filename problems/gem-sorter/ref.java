import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] weight) {
        // Sort and group equal weights. Walking the distinct weights upwards, keep the best total with the
        // previous weight taken (take) and not taken (skip). A weight next to the previous one (+1) can only
        // follow skip; after a bigger gap it can follow either. O(n log n).
        Arrays.sort(weight);
        long take = 0, skip = 0, prev = -2;
        for (int i = 0; i < n;) {
            long w = weight[i], group = 0;
            while (i < n && weight[i] == w) group += weight[i++];
            long best = Math.max(take, skip);
            take = (w == prev + 1 ? skip : best) + group;
            skip = best;
            prev = w;
        }
        return Math.max(take, skip);
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] weight = new long[n];
        for (int _i = 0; _i < weight.length; _i++) weight[_i] = in.nextLong();
        out.println(solve(n, weight));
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
