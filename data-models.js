window.FAMILIES = [
  { id: 1, name: "Linear & Range", desc: "Hash keys, prefix subtraction, pointer elimination, window invariants" },
  { id: 2, name: "Order & Search", desc: "Monotone predicates, stack pop-timing, sweep lines, exchange proofs" },
  { id: 3, name: "Structures & Design", desc: "Pointer surgery, priority queues, tries, stateful senior API design" },
  { id: 4, name: "Recursion & Trees", desc: "The Five Shapes: linear reduce, combine children, carry down, backtrack" },
  { id: 5, name: "Graphs", desc: "Implicit grids, multi-source BFS, Kahn's topo sort, DSU, Dijkstra/Bellman-Ford" },
  { id: 6, name: "DP & Math", desc: "Memoised recursion → bottom-up tables, knapsack, bits & matrix arithmetic" }
];

window.SENIOR_HABITS = [
  { id: "clarify", label: "Clarified constraints, negatives, duplicates & mutation", sec: "30s" },
  { id: "tradeoff", label: "Stated brute force → bottleneck → optimal Big-O out loud", sec: "60s" },
  { id: "contract", label: "Wrote signature / base case or loop invariant before coding", sec: "60s" },
  { id: "dryrun", label: "Dry-ran 1 normal + 1 edge case by hand before running", sec: "90s" },
  { id: "takeaway", label: "Logged a 1-line personal takeaway below", sec: "30s" }
];

window.ROSETTA = {
  mappings: [
    ["Dictionary<K, V>", "dict / defaultdict(int)", "counts = defaultdict(int); counts[x] += 1  (no ContainsKey boilerplate)"],
    ["Dictionary frequency count", "collections.Counter(nums)", "Counter(s) == Counter(t) compares frequencies in one line"],
    ["HashSet<T>", "set()", "seen = set(); x in seen; seen.add(x); seen.discard(x)"],
    ["Queue<T>", "collections.deque()", "q = deque([root]); q.append(x); q.popleft()  (O(1), never list.pop(0))"],
    ["Stack<T>", "list []", "st = []; st.append(x); st.pop(); st[-1] peeks top"],
    ["PriorityQueue<T, P>", "heapq (min-heap only)", "heapq.heappush(h, (pri, x)); heapq.heappop(h); negate for max-heap"],
    ["Array.Sort / OrderBy", "arr.sort() / sorted(arr, key=...)", "intervals.sort(key=lambda x: x[1])"],
    ["new List<int>(cur)", "cur[:] or cur.copy()", "Shallow copy — mandatory before res.append(cur[:])"],
    ["int.MaxValue / MinValue", "float('inf') / float('-inf')", "Python ints have unlimited precision — no integer overflow"],
    ["Local function closure", "def helper(): + nonlocal x", "Reading outer vars works; reassigning outer primitives needs nonlocal"],
    ["Tuple keys (int, int)", "(i, j)", "Tuples are immutable & hashable — use as dict/@cache keys directly"],
    ["StringBuilder", "''.join(parts)", "Append chars to list parts, join once at the end for O(n)"]
  ],
  gotchas: [
    ["// vs / division", "In Python 3, 5 / 2 is 2.5 (float). Use 5 // 2 for integer division. Careful with negatives: -3 // 2 is -2 (floors toward -∞), while C# -3 / 2 is -1 (truncates toward 0). For RPN/truncation use int(a / b)."],
    ["Negative modulo %", "In C#, -1 % 5 is -1. In Python, -1 % 5 is 4 (always matches divisor sign). That's actually a gift for Subarray Sums Divisible by K!"],
    ["heapq has no max-heap", "Negate priorities going in and coming out: heappush(h, -x); -heappop(h). For custom objects that tie on priority, insert a tie-breaker counter: (cost, idx, node)."],
    ["defaultdict leaves zero keys behind", "If count[ch] decrements to 0, ch is still in count, so len(count) lies. Explicitly del count[ch] when count[ch] == 0."],
    ["Shallow copy vs reference", "res.append(cur) stores a live reference! Always res.append(cur[:]) in backtracking."],
    ["nonlocal for scalar closure reassignment", "Mutating a list (res.append) inside a nested def works without nonlocal, but reassigning best = max(best, x) requires nonlocal best at top of the helper."]
  ]
};

window.MODELS = [
  {
    id: "m1", num: 1, name: "Linear Invariants",
    tag: "Collapse O(n²) scans into O(n) by remembering facts or maintaining a monotone range.",
    summary: "Applies to: Arrays & Hashing, Prefix Sums, Two Pointers, Sliding Window.",
    rules: [
      "Hash Map Key: ask 'what fact would eliminate the inner loop if looked up in O(1)?' Store that fact as the key.",
      "Prefix Subtraction: rewrite a subarray condition on (i, j] as P[j] - P[i] = k, then count earlier P[i] = P[j] - k (always seed {0: 1}).",
      "Two Pointers: when sorted, comparing a[l] and a[r] proves an entire row/column of pairs can be discarded safely.",
      "Sliding Window: right always expands by 1; left shrinks only while violated (longest: record AFTER while) or while valid (shortest: record INSIDE while)."
    ],
    py: `# Longest valid window: record AFTER shrink loop
l = best = 0
for r in range(len(s)):
    add(s[r])
    while not valid():
        remove(s[l]); l += 1
    best = max(best, r - l + 1)

# Shortest valid window: record INSIDE shrink loop
l, best = 0, float("inf")
for r in range(len(nums)):
    add(nums[r])
    while valid():
        best = min(best, r - l + 1)
        remove(nums[l]); l += 1`,
    cs: `// Longest valid window: record AFTER shrink loop
int l = 0, best = 0;
for (int r = 0; r < s.Length; r++) {
    Add(s[r]);
    while (!Valid()) { Remove(s[l]); l++; }
    best = Math.Max(best, r - l + 1);
}

// Shortest valid window: record INSIDE shrink loop
int l2 = 0, minLen = int.MaxValue;
for (int r = 0; r < nums.Length; r++) {
    Add(nums[r]);
    while (Valid()) {
        minLen = Math.Min(minLen, r - l2 + 1);
        Remove(nums[l2]); l2++;
    }
}`
  },
  {
    id: "m2", num: 2, name: "Order & Monotonicity",
    tag: "Exploit sorted order, monotone predicates, and pop-timing to avoid re-scanning.",
    summary: "Applies to: Binary Search, Monotonic Stack, Intervals, Greedy.",
    rules: [
      "Binary Search on the Answer: the array doesn't have to be sorted — only feasible(x) must go F F F T T T. Use ONE leftmost-true template forever.",
      "Monotonic Stack: keep indices in sorted value order. The exact moment an incoming element pops an index is when that popped index learns its answer.",
      "Intervals: sort by START to merge; sort by END to maximize non-overlapping count; split into (time, +1/-1) events for max concurrency.",
      "Greedy Proof: spend 30 seconds trying to break it with a counterexample. If you can prove an exchange argument, greedy is safe; otherwise it's DP."
    ],
    py: `# Leftmost-true binary search (F F F T T T)
lo, hi = min_ans, max_ans
while lo < hi:
    mid = (lo + hi) // 2
    if feasible(mid): hi = mid      # mid might be answer: keep it
    else: lo = mid + 1              # mid is false: discard it
return lo`,
    cs: `// Leftmost-true binary search (F F F T T T)
int lo = minAns, hi = maxAns;
while (lo < hi) {
    int mid = lo + (hi - lo) / 2;   // overflow-safe in C#
    if (Feasible(mid)) hi = mid;    // mid might be answer: keep it
    else lo = mid + 1;              // mid is false: discard it
}
return lo;`
  },
  {
    id: "m3", num: 3, name: "The Five Recursive Shapes",
    tag: "Stop rebuilding recursion from scratch. Decide the shape + signature before line 1.",
    summary: "Applies to: Recursion Warm-Up, Trees & BSTs, Backtracking, Graph DFS, Top-Down DP.",
    rules: [
      "Shape 1 — Linear Reduce: solve(n) trusts solve(n-1) and does 1 step of work (Linked List Reverse/Merge).",
      "Shape 2 — Combine Children: solve(node) merges solve(left) and solve(right). Pick solve(None) identity first (0, True, False, -inf).",
      "Shape 3 — Carry State Down: node needs ancestor info → add a parameter (Validate BST range, Path Sum, Graph visited).",
      "Shape 4 — Choose / Recurse / Un-choose: loop over options, copy cur[:], pop on exit, dedupe with i > start.",
      "Shape 5 — Recurse & Remember: add @cache / Dictionary memo to any shape whose tree repeats arguments. That IS Dynamic Programming."
    ],
    py: `# Return-vs-Record (Shapes 2 + 3: Diameter / Max Path Sum)
best = float("-inf")
def gain(node):
    nonlocal best
    if not node: return 0
    L = max(0, gain(node.left))
    R = max(0, gain(node.right))
    best = max(best, node.val + L + R)  # RECORD through-node
    return node.val + max(L, R)         # RETURN downward branch`,
    cs: `// Return-vs-Record (Shapes 2 + 3: Diameter / Max Path Sum)
int best = int.MinValue;
int Gain(TreeNode node) {
    if (node == null) return 0;
    int L = Math.Max(0, Gain(node.left));
    int R = Math.Max(0, Gain(node.right));
    best = Math.Max(best, node.val + L + R); // RECORD through-node
    return node.val + Math.Max(L, R);        // RETURN downward branch
}`
  },
  {
    id: "m4", num: 4, name: "Graph & DP State Design",
    tag: "Model problems as nodes/edges or minimal state tuples before picking an algorithm.",
    summary: "Applies to: Grids/Graphs, BFS/Topo Sort, Union-Find, Weighted Graphs, 1-D & 2-D DP.",
    rules: [
      "Grids ARE graphs: 4 neighbours, mark visited on ENQUEUE in BFS, snapshot queue size before each level.",
      "Border-Inward Inversion: if every cell asks 'can I reach the edge?', search inward from the edge once instead of per-cell.",
      "Shortest Path Picker: unweighted → BFS; positive weights → Dijkstra (min-heap + stale check); negative weights or K-hop cap → Bellman-Ford (snapshot).",
      "DP State Test: (1) Sufficiency — can I compute the answer from only these args? (2) Minimality — dropping any arg merges distinct subproblems?"
    ],
    py: `# Top-down DP: write recursion first, add @cache, convert to table if asked
from functools import cache
@cache
def dp(i, j):
    if i == len(a) or j == len(b): return 0
    if a[i] == b[j]: return 1 + dp(i + 1, j + 1)
    return max(dp(i + 1, j), dp(i, j + 1))`,
    cs: `// Top-down DP: write recursion first, add Dictionary memo
var memo = new Dictionary<(int, int), int>();
int Dp(int i, int j) {
    if (i == a.Length || j == b.Length) return 0;
    if (memo.TryGetValue((i, j), out int v)) return v;
    int ans = a[i] == b[j] ? 1 + Dp(i + 1, j + 1)
                           : Math.Max(Dp(i + 1, j), Dp(i, j + 1));
    return memo[(i, j)] = ans;
}`
  }
];

window.SIGNALS = [
  ["Find a pair / triple summing to a target", "Hash map (unsorted) · sort + two pointers (need all pairs)", "arrays"],
  ["\"Contiguous subarray\" + longest / shortest / at most K", "Sliding window", "window"],
  ["\"Subarray sums to exactly K\" (negatives allowed)", "Prefix sum + hash map of counts (seed 0:1)", "prefix"],
  ["Array is sorted, or sorting costs nothing", "Two pointers, or binary search", "twoptr"],
  ["Answer is a number in a range & you can test \"is X feasible?\"", "Binary search on the answer", "bsearch"],
  ["\"Next greater / next smaller element\" or histogram span", "Monotonic stack", "stack"],
  ["Nested / matching structure: brackets, expressions, undo", "Stack", "stack"],
  ["Top K, or Kth largest / smallest", "Bounded min-heap of size K · quickselect one-shot", "heap"],
  ["Running median, or two halves of a stream", "Two heaps (max-heap low, min-heap high)", "heap"],
  ["O(1) get/put/random/eviction API design", "Hash map + doubly linked list or array swap-remove", "design"],
  ["Shortest path, unweighted grid or graph", "BFS from source (or multi-source BFS)", "graphs"],
  ["Shortest path with positive weights", "Dijkstra (min-heap + stale check)", "advgraph"],
  ["Shortest path with at most K edges, or negative weights", "Bellman-Ford (snapshot per round)", "advgraph"],
  ["Count connected components / islands / regions", "DFS flood fill · union-find if edges stream in", "graphs"],
  ["\"Is there a cycle?\" in an undirected graph", "Union-find, or DFS with parent tracking", "unionfind"],
  ["Dependencies, prerequisites, build order", "Topological sort (Kahn's BFS)", "graphs"],
  ["Minimum cost to connect everything", "Minimum spanning tree (Prim's or Kruskal's)", "advgraph"],
  ["Generate all subsets / permutations / combinations", "Backtracking (Shape 4)", "backtrack"],
  ["Count ways or min/max over choices with overlapping subproblems", "1-D or 2-D DP (Shape 5)", "dp1"],
  ["Two strings compared position by position", "2-D DP over (i, j)", "dp2"],
  ["Knapsack: pick items under a capacity", "2-D DP (0/1 backward vs unbounded forward)", "dp2"],
  ["Prefix / wildcard lookup, autocomplete, many words at once", "Trie (+ backtracking for grids)", "trie"],
  ["Overlapping ranges, meeting rooms, calendars", "Sort by start/end · sweep line or min-heap", "intervals"],
  ["A locally best choice that provably stays best", "Greedy (verify with exchange argument)", "greedy"],
  ["Find duplicate / cycle in pointers or indices in O(1) space", "Floyd's tortoise and hare", "linked"],
  ["Reverse, reorder, or merge linked nodes in place", "Dummy head + prev/cur/nxt pointer surgery", "linked"],
  ["Recurse over a tree and combine children's answers", "Shape 2 — bottom-up DFS", "trees"],
  ["Tree node needs ancestor context (range, path sum, max above)", "Shape 3 — carry state down", "trees"],
  ["Tree path can turn through a node (Diameter / Max Path Sum)", "Return downward branch + record through-node", "trees"],
  ["Level by level, or right-side view of a tree", "BFS with level-size snapshot", "graphs"],
  ["XOR cancellation, counting bits, subset bitmask", "Bit manipulation", "dp2"],
  ["Rotate / spiral / zero a matrix in place", "Index arithmetic + boundary guards", "dp2"]
];
