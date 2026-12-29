import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, int m, int[] w, int[][] road) {
        // Always continue from the town with the earliest arrival: no later one can improve it, because
        // waiting and travelling only add time. A heap finds that town (Dijkstra): O((n + m) log m).
        int[] head = new int[n + 1], link = new int[2 * m]; // the roads of each town as a linked list
        Arrays.fill(head, -1);
        for (int e = 0; e < 2 * m; e++) {
            int from = road[e / 2][e % 2];
            link[e] = head[from];
            head[from] = e;
        }
        long[] reach = new long[n + 1];
        Arrays.fill(reach, Long.MAX_VALUE);
        PriorityQueue<long[]> next = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
        reach[1] = 0;
        next.add(new long[] {0, 1});
        while (!next.isEmpty()) {
            long[] top = next.poll();
            long time = top[0];
            int town = (int) top[1];
            if (town == n) return time;
            if (time > reach[town]) continue; // an old entry: this town was reached earlier
            long gate = w[town - 1];
            long leave = (time + gate - 1) / gate * gate;
            for (int e = head[town]; e != -1; e = link[e]) {
                int to = road[e / 2][1 - e % 2];
                long at = leave + road[e / 2][2];
                if (at < reach[to]) {
                    reach[to] = at;
                    next.add(new long[] {at, to});
                }
            }
        }
        return -1;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int m = in.nextInt();
        int[] w = new int[n];
        for (int _i = 0; _i < w.length; _i++) w[_i] = in.nextInt();
        int[][] road = new int[m][3];
        for (int[] _row : road)
            for (int _j = 0; _j < _row.length; _j++) _row[_j] = in.nextInt();
        out.println(solve(n, m, w, road));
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
