window.TOPICS.push(
  {
    id: "trie", n: 11, fam: 3, weakOrder: 19,
    name: "Tries",
    gloss: "A character tree that makes prefix lookup O(L) and prunes dead branches in word-grid search.",
    bfToOpt: "Checking every word in a dictionary of W words against a prefix costs O(W·L). A Trie shares prefixes and answers lookup/startsWith in O(L), independent of dictionary size W.",
    model: "Each node is just children (char → TrieNode) + isWord flag. In Word Search II, the Trie is the pruning engine bolted onto backtracking.",
    seniorSay: "Before coding: \"A Trie gives O(L) insert and prefix lookup independent of word count W. On Word Search II, pruning DFS branches that aren't in the Trie turns an intractable search into a fast one.\"",
    followUp: "How would you support autocomplete returning the top-3 most frequent queries per prefix in production? (Cache top-3 at each Trie node on insert, or use a min-heap.)",
    cues: ["Prefix lookup, autocomplete, dictionary matching", "Wildcard '.' search over many words", "Grid search matching a large word list"],
    no: ["Exact lookup only with no prefixes → Hash Set"],
    templates: [
      {
        label: "TrieNode, Insert & Wildcard Search",
        py: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.word = False

def insert(root, word):
    cur = root
    for ch in word:
        cur = cur.children.setdefault(ch, TrieNode())
    cur.word = True

def search(node, word, i=0):
    if i == len(word): return node.word
    ch = word[i]
    if ch == ".":
        return any(search(c, word, i + 1) for c in node.children.values())
    return ch in node.children and search(node.children[ch], word, i + 1)`,
        cs: `class TrieNode {
    public Dictionary<char, TrieNode> Children = new();
    public bool IsWord;
}

void Insert(TrieNode root, string word) {
    var cur = root;
    foreach (char ch in word) {
        if (!cur.Children.TryGetValue(ch, out var nxt))
            cur.Children[ch] = nxt = new TrieNode();
        cur = nxt;
    }
    cur.IsWord = true;
}

bool Search(TrieNode node, string word, int i = 0) {
    if (i == word.Length) return node.IsWord;
    char ch = word[i];
    if (ch == '.')
        return node.Children.Values.Any(c => Search(c, word, i + 1));
    return node.Children.TryGetValue(ch, out var nxt) && Search(nxt, word, i + 1);
}`
      }
    ],
    bigo: ["Insert / Search O(L)", "Space O(total chars)"],
    pitfalls: [
      ["startsWith vs search", "startsWith only checks that the walk succeeds; search requires cur.word == True."],
      ["Duplicate hits in Word Search II", "Set nxt.word = False (or remove leaf) once found so the same word isn't added twice."]
    ],
    probs: [
      { id: 208, t: "Implement Trie (Prefix Tree)", s: "implement-trie-prefix-tree", d: "m", tgt: 7, core: true, why: "Write from memory — foundation for everything else." },
      { id: 211, t: "Design Add and Search Words", s: "design-add-and-search-words-data-structure", d: "m", tgt: 10, core: true, why: "Wildcard '.' adds DFS branching." },
      { id: 1268, t: "Search Suggestions System", s: "search-suggestions-system", d: "m", tgt: 11, core: false, why: "Product-flavoured autocomplete." },
      { id: 212, t: "Word Search II", s: "word-search-ii", d: "h", tgt: 20, core: true, why: "Trie + grid backtracking + pruning." }
    ],
    gate: [
      "I implemented Trie (insert, search, startsWith) cold in under 7 minutes",
      "I explained how Trie pruning fixes Word Search II's exponential blowup"
    ]
  },
  {
    id: "design", n: 12, fam: 3, weakOrder: 8,
    name: "Senior Data Structure Design",
    gloss: "High-frequency senior round favourite: compose 2 simple structures to hit O(1) / O(log n) API contracts.",
    bfToOpt: "A single structure rarely satisfies conflicting constraints (e.g. O(1) lookup + O(1) eviction order, or O(1) delete + O(1) random). Composing a HashMap + Doubly Linked List / Array / Binary Search gives clean O(1) APIs.",
    model: "Identify the 2 operations that conflict: lookup by key → HashMap; recency/eviction order → Doubly Linked List with dummy head/tail sentinels; O(1) random + delete → Array with swap-with-last.",
    seniorSay: "Before coding: \"To get O(1) for both get and put, I'll pair a HashMap (key → node) with a doubly linked list using left/right sentinels so insert and remove have zero null checks.\"",
    followUp: "How would you make LRU Cache thread-safe under high concurrency? (Reader-writer lock or sharded/striped locks by key hash — great senior bridge to system design.)",
    cues: ["Design a class with strict O(1) or O(log n) methods", "LRU/LFU eviction, versioned key-value store, O(1) getRandom", "Clean modular helpers (removeNode, insertFront)"],
    no: ["Single static algorithmic pass with no stateful API"],
    templates: [
      {
        label: "LRU Cache (Sentinels) & O(1) Swap-Remove",
        py: `# LRU Cache core helpers (left=LRU sentinel, right=MRU sentinel)
def _remove(self, node):
    p, n = node.prev, node.next
    p.next, n.prev = n, p

def _insert(self, node):
    p, n = self.right.prev, self.right
    p.next = n.prev = node
    node.prev, node.next = p, n

# O(1) delete from array (Insert Delete GetRandom O(1))
idx = pos[val]
last = arr[-1]
arr[idx] = last; pos[last] = idx    # overwrite with last BEFORE popping
arr.pop(); del pos[val]`,
        cs: `// LRU Cache core helpers (left=LRU sentinel, right=MRU sentinel)
void Remove(Node node) {
    node.Prev.Next = node.Next;
    node.Next.Prev = node.Prev;
}
void Insert(Node node) {
    var p = right.Prev;
    p.Next = node; node.Prev = p;
    node.Next = right; right.Prev = node;
}

// O(1) delete from List<int> (Insert Delete GetRandom O(1))
int idx = pos[val], last = arr[^1];
arr[idx] = last; pos[last] = idx;   // overwrite with last BEFORE removing
arr.RemoveAt(arr.Count - 1); pos.Remove(val);`
      }
    ],
    bigo: ["LRU get/put O(1)", "RandomizedSet O(1)", "TimeMap set O(1), get O(log n)"],
    pitfalls: [
      ["Forgetting to update pos[last] before deleting val", "In RandomizedSet, if val IS the last element, deleting pos[val] after setting pos[last] = idx keeps the map clean."],
      ["Missing capacity eviction key delete in LRU", "When evicting left.next, delete it from BOTH the linked list AND the hash map (so nodes must store their key!)."]
    ],
    probs: [
      { id: 146, t: "LRU Cache", s: "lru-cache", d: "m", tgt: 12, core: true, why: "Arguably the #1 senior coding round question." },
      { id: 380, t: "Insert Delete GetRandom O(1)", s: "insert-delete-getrandom-o1", d: "m", tgt: 9, core: true, why: "HashMap + array swap-with-last." },
      { id: 981, t: "Time Based Key-Value Store", s: "time-based-key-value-store", d: "m", tgt: 9, core: true, why: "Map of timestamp lists + binary search." },
      { id: 355, t: "Design Twitter", s: "design-twitter", d: "m", tgt: 14, core: false, why: "Merge k feeds with a heap + clean OOP." },
      { id: 460, t: "LFU Cache", s: "lfu-cache", d: "h", tgt: 24, core: false, why: "LRU + frequency bucket doubly-linked lists." }
    ],
    gate: [
      "I wrote LRU Cache cold with sentinel nodes and zero null-pointer checks in under 12 min",
      "I solved Insert Delete GetRandom O(1) handling the val == last edge case cleanly",
      "I can discuss thread-safety / sharding follow-ups for stateful cache designs"
    ]
  },

  /* ===================== FAMILY 4: RECURSION & TREES ===================== */
  {
    id: "recursion", n: 13, fam: 4, weakOrder: 1,
    name: "Recursion Warm-Up (Linear Reduce)",
    gloss: "Build the core habit: write Base Case → Trust Smaller → One Step, and stop mentally tracing 4 levels deep.",
    bfToOpt: "Recursion isn't about speed here — it's about removing the cognitive tax of rebuilding recursive structure from scratch so Trees, Backtracking, and DP become effortless.",
    model: "Shape 1 (Linear Reduce): write 3 comment lines before any code — # base case, # smaller = solve(smaller), # one step. Trust the contract of solve(smaller) without tracing.",
    seniorSay: "Before coding: \"I'll define solve(head) as returning the processed rest of the list, handle the 0/1-node base case, and wire one node on top. Time O(n), call stack O(n) — or iterative for O(1) space.\"",
    followUp: "When would you choose iterative over recursive in production C# or Python? (When depth can exceed ~1,000 in Python or stack size in C#, risking StackOverflowException.)",
    cues: ["Peeling one element off a list, string, or linked list", "Rebuilding recursive confidence before Trees & DP"],
    no: ["Very deep linear chains (n = 10⁵) in Python → iterative"],
    templates: [
      {
        label: "Recursive Reverse & Merge Linked Lists",
        py: `def reverse(head):
    if not head or not head.next: return head
    new_head = reverse(head.next)   # trust: rest is reversed
    head.next.next = head           # one step: point back
    head.next = None
    return new_head

def merge(a, b):
    if not a or not b: return a or b
    if a.val <= b.val:
        a.next = merge(a.next, b); return a
    b.next = merge(a, b.next); return b`,
        cs: `ListNode Reverse(ListNode head) {
    if (head == null || head.next == null) return head;
    var newHead = Reverse(head.next);
    head.next.next = head;
    head.next = null;
    return newHead;
}

ListNode Merge(ListNode a, ListNode b) {
    if (a == null || b == null) return a ?? b;
    if (a.val <= b.val) { a.next = Merge(a.next, b); return a; }
    b.next = Merge(a, b.next); return b;
}`
      }
    ],
    bigo: ["Time O(n)", "Stack Space O(n)"],
    pitfalls: [
      ["Forgetting head.next = None", "Leaves a 2-node cycle at the new tail in recursive Reverse Linked List."],
      ["Missing !head.next in base case", "Touching head.next.next crashes on a 1-node list if you only check !head."]
    ],
    probs: [
      { id: 344, t: "Reverse String", s: "reverse-string", d: "e", tgt: 4, core: false, why: "Gentle recursive swap(l, r)." },
      { id: 509, t: "Fibonacci Number", s: "fibonacci-number", d: "e", tgt: 4, core: true, why: "Two calls — you'll memoise this in 1-D DP." },
      { id: 206, t: "Reverse Linked List", s: "reverse-linked-list", d: "e", tgt: 5, core: true, why: "Do both recursive and iterative." },
      { id: 21, t: "Merge Two Sorted Lists", s: "merge-two-sorted-lists", d: "e", tgt: 5, core: true, why: "Four lines recursively." },
      { id: 203, t: "Remove Linked List Elements", s: "remove-linked-list-elements", d: "e", tgt: 6, core: false, why: "Recursion removes the dummy-head need." },
      { id: 24, t: "Swap Nodes in Pairs", s: "swap-nodes-in-pairs", d: "m", tgt: 9, core: true, why: "First recursive medium — much cleaner than iterative." }
    ],
    gate: [
      "I wrote the 3 contract comments (base / smaller / one step) before coding every problem",
      "I wrote recursive Reverse Linked List and Merge Two Lists from memory without tracing"
    ]
  },
  {
    id: "trees", n: 14, fam: 4, weakOrder: 2,
    name: "Trees & Binary Search Trees",
    gloss: "Three recursive shapes cover all of trees: Bottom-Up (Shape 2), Top-Down (Shape 3), and Return-vs-Record (Both).",
    bfToOpt: "Recomputing subtree heights at every node costs O(n²). Returning height/status bottom-up or passing ancestor constraints top-down visits every node once → O(n).",
    model: "Ask 2 questions before coding: (1) Does a node need ancestor context? → Carry state down (Shape 3). (2) Can the optimal path bend through a node without hitting root? → Return downward branch, record bent path in outer `best`.",
    seniorSay: "Before coding: \"I'll use a postorder DFS returning [downward metric] to the parent while updating a global best for paths turning through each node — O(n) time, O(h) stack space.\"",
    followUp: "What if the tree is heavily skewed (n = 10⁵)? (Use an explicit stack for iterative DFS or Morris traversal to avoid stack overflow.)",
    cues: ["Height, depth, balanced, subtree, LCA", "Validate BST, root-to-leaf path sums, Good Nodes", "Diameter, Max Path Sum, Serialize/Deserialize"],
    no: ["Level-by-level or shortest depth in wide tree → BFS (Graphs topic)"],
    templates: [
      {
        label: "Validate BST (Top-Down) & Max Path Sum (Return vs Record)",
        py: `# Top-Down: Validate BST
def is_valid_bst(root):
    def ok(node, lo, hi):
        if not node: return True
        if not (lo < node.val < hi): return False
        return ok(node.left, lo, node.val) and ok(node.right, node.val, hi)
    return ok(root, float("-inf"), float("inf"))

# Both Directions: Max Path Sum
def max_path_sum(root):
    best = float("-inf")
    def gain(node):
        nonlocal best
        if not node: return 0
        L, R = max(0, gain(node.left)), max(0, gain(node.right))
        best = max(best, node.val + L + R)   # RECORD through node
        return node.val + max(L, R)          # RETURN downward branch
    gain(root)
    return best`,
        cs: `// Top-Down: Validate BST (use long to avoid int.MinValue bug!)
bool IsValidBST(TreeNode root) {
    bool Ok(TreeNode node, long lo, long hi) {
        if (node == null) return true;
        if (node.val <= lo || node.val >= hi) return false;
        return Ok(node.left, lo, node.val) && Ok(node.right, node.val, hi);
    }
    return Ok(root, long.MinValue, long.MaxValue);
}

// Both Directions: Max Path Sum
int MaxPathSum(TreeNode root) {
    int best = int.MinValue;
    int Gain(TreeNode node) {
        if (node == null) return 0;
        int L = Math.Max(0, Gain(node.left)), R = Math.Max(0, Gain(node.right));
        best = Math.Max(best, node.val + L + R); // RECORD through node
        return node.val + Math.Max(L, R);        // RETURN downward branch
    }
    Gain(root);
    return best;
}`
      }
    ],
    bigo: ["DFS O(n)", "BST search O(h)", "Space O(h) recursion stack"],
    pitfalls: [
      ["Local-only BST validation", "left.val < node.val < right.val misses deep ancestor violations. Always pass (lo, hi)."],
      ["Max Path Sum best = 0", "Fails on all-negative trees. Always init best = -inf / int.MinValue and clamp children with max(0, child)."]
    ],
    probs: [
      { id: 104, t: "Maximum Depth of Binary Tree", s: "maximum-depth-of-binary-tree", d: "e", tgt: 3, core: true, why: "Shape 2 baseline." },
      { id: 226, t: "Invert Binary Tree", s: "invert-binary-tree", d: "e", tgt: 3, core: false, why: "Returning transformed node." },
      { id: 100, t: "Same Tree", s: "same-tree", d: "e", tgt: 4, core: true, why: "Paired-node recursion + null check order." },
      { id: 110, t: "Balanced Binary Tree", s: "balanced-binary-tree", d: "e", tgt: 6, core: true, why: "O(n) via -1 failure encoding." },
      { id: 543, t: "Diameter of Binary Tree", s: "diameter-of-binary-tree", d: "e", tgt: 6, core: true, why: "First Return-vs-Record split." },
      { id: 112, t: "Path Sum", s: "path-sum", d: "e", tgt: 5, core: false, why: "Shape 3: carry remaining sum to leaf." },
      { id: 98, t: "Validate Binary Search Tree", s: "validate-binary-search-tree", d: "m", tgt: 7, core: true, why: "Shape 3 anchor. Range carried down." },
      { id: 235, t: "Lowest Common Ancestor of a BST", s: "lowest-common-ancestor-of-a-binary-search-tree", d: "m", tgt: 6, core: true, why: "O(h) BST split point." },
      { id: 236, t: "Lowest Common Ancestor of a Binary Tree", s: "lowest-common-ancestor-of-a-binary-tree", d: "m", tgt: 9, core: true, why: "Top senior tree question." },
      { id: 1448, t: "Count Good Nodes in Binary Tree", s: "count-good-nodes-in-binary-tree", d: "m", tgt: 6, core: false, why: "Carry maxSoFar down + sum upward." },
      { id: 230, t: "Kth Smallest Element in a BST", s: "kth-smallest-element-in-a-bst", d: "m", tgt: 7, core: true, why: "Iterative in-order with early exit." },
      { id: 105, t: "Construct Binary Tree from Preorder and Inorder", s: "construct-binary-tree-from-preorder-and-inorder-traversal", d: "m", tgt: 11, core: true, why: "Inorder index map for O(n) build." },
      { id: 124, t: "Binary Tree Maximum Path Sum", s: "binary-tree-maximum-path-sum", d: "h", tgt: 14, core: true, why: "Diameter + negative clamp." },
      { id: 297, t: "Serialize and Deserialize Binary Tree", s: "serialize-and-deserialize-binary-tree", d: "h", tgt: 16, core: true, why: "Preorder stream + cursor design." }
    ],
    gate: [
      "I state solve(None) identity before coding every bottom-up tree problem",
      "I solved Validate BST, LCA (236), and Max Path Sum cold without notes",
      "I wrote Serialize & Deserialize using preorder + null markers"
    ]
  },
  {
    id: "backtrack", n: 15, fam: 4, weakOrder: 3,
    name: "Backtracking",
    gloss: "Shape 4 (Choose, Recurse, Un-choose). Short template; master the copy, undo, and i > start dedupe rules.",
    bfToOpt: "When you must enumerate ALL valid subsets/permutations/combinations, exponential work is unavoidable. Sorting + pruning dead branches early + O(1) constraint sets keep the search fast.",
    model: "Identify the family in 30s: Subsets (include/exclude or start loop), Permutations (any unused), Combinations (start onward; i for reuse, i+1 for once). Pair plain & duplicate siblings same day.",
    seniorSay: "Before coding: \"With n ≤ 15 and all arrangements required, backtracking is intended. I'll sort first so we can prune when remain < 0 and skip same-level duplicates with i > start.\"",
    followUp: "When does backtracking turn into DP? (When you only need a COUNT or OPTIMUM and the recursion tree visits the same arguments repeatedly.)",
    cues: ["Generate all / find all arrangements", "Subsets, permutations, combinations, partitions", "n ≤ 20 (subsets) or n ≤ 10 (permutations)"],
    no: ["Only need count or min/max with overlapping subproblems → DP"],
    templates: [
      {
        label: "Combinations + Dedupe + Pruning",
        py: `nums.sort()
res, cur = [], []
def bt(start, remain):
    if remain == 0:
        res.append(cur[:]); return      # COPY!
    for i in range(start, len(nums)):
        if nums[i] > remain: break      # sorted prune
        if i > start and nums[i] == nums[i - 1]: continue
        cur.append(nums[i])             # choose
        bt(i + 1, remain - nums[i])     # use i for reuse
        cur.pop()                       # un-choose
bt(0, target)`,
        cs: `Array.Sort(nums);
var res = new List<IList<int>>();
var cur = new List<int>();
void Bt(int start, int remain) {
    if (remain == 0) { res.Add(new List<int>(cur)); return; } // COPY!
    for (int i = start; i < nums.Length; i++) {
        if (nums[i] > remain) break;    // sorted prune
        if (i > start && nums[i] == nums[i - 1]) continue;
        cur.Add(nums[i]);               // choose
        Bt(i + 1, remain - nums[i]);    // use i for reuse
        cur.RemoveAt(cur.Count - 1);    // un-choose
    }
}
Bt(0, target);`
      }
    ],
    bigo: ["Subsets O(n · 2ⁿ)", "Permutations O(n · n!)", "Space O(n) depth"],
    pitfalls: [
      ["Appending live cur instead of copy", "res.append(cur) produces empty lists after backtracking pops everything. Always cur[:] / new List<int>(cur)."],
      ["i > 0 instead of i > start", "Skips legitimate duplicate uses at deeper recursion levels."]
    ],
    probs: [
      { id: 78, t: "Subsets", s: "subsets", d: "m", tgt: 5, core: true, why: "Base template. Under 5 min cold." },
      { id: 90, t: "Subsets II", s: "subsets-ii", d: "m", tgt: 8, core: true, why: "Pair with 78. First i > start dedupe." },
      { id: 46, t: "Permutations", s: "permutations", d: "m", tgt: 6, core: true, why: "Pick any unused element." },
      { id: 47, t: "Permutations II", s: "permutations-ii", d: "m", tgt: 10, core: false, why: "Pair with 46. Dedupe with counts/used[]." },
      { id: 39, t: "Combination Sum", s: "combination-sum", d: "m", tgt: 7, core: true, why: "Reuse allowed: bt(i)." },
      { id: 40, t: "Combination Sum II", s: "combination-sum-ii", d: "m", tgt: 9, core: true, why: "Pair with 39. Dedupe + no reuse." },
      { id: 22, t: "Generate Parentheses", s: "generate-parentheses", d: "m", tgt: 8, core: true, why: "Branching constrained by open/close balance." },
      { id: 17, t: "Letter Combinations of a Phone Number", s: "letter-combinations-of-a-phone-number", d: "m", tgt: 6, core: false, why: "Fixed choices per digit." },
      { id: 79, t: "Word Search", s: "word-search", d: "m", tgt: 10, core: true, why: "Grid backtracking: mark, explore, restore." },
      { id: 131, t: "Palindrome Partitioning", s: "palindrome-partitioning", d: "m", tgt: 11, core: false, why: "Choice = cut index." },
      { id: 51, t: "N-Queens", s: "n-queens", d: "h", tgt: 16, core: false, why: "O(1) conflict sets: cols, r-c, r+c." }
    ],
    gate: [
      "I wrote Subsets and Permutations from memory in under 5 minutes",
      "I did plain/duplicate pairs back-to-back and never confused i > start with i > 0",
      "I never forgot to copy cur[:] or undo state on exit"
    ]
  },

  /* ===================== FAMILY 5: GRAPHS ===================== */
  {
    id: "graphs", n: 16, fam: 5, weakOrder: 4,
    name: "Graphs: DFS, BFS & Topological Sort",
    gloss: "Grids are graphs. DFS for reachability & flood fill; BFS for shortest unweighted paths; Kahn's for dependencies.",
    bfToOpt: "Running BFS from every cell to find the nearest target takes O((RC)²). Multi-source BFS (seed all targets at step 0) or border-inward DFS solves the entire grid in one O(R·C) pass.",
    model: "Always mark visited on ENQUEUE in BFS (never on dequeue) and snapshot queue length before each level. For DAG dependencies, Kahn's BFS returns len(order) < n iff a cycle exists.",
    seniorSay: "Before coding: \"Edges are unweighted, so BFS guarantees the shortest path on first visit. I'll seed all sources simultaneously (multi-source BFS) and mark visited on enqueue for O(R·C) time.\"",
    followUp: "In Course Schedule, what if we also need the lexicographically smallest valid build order? (Swap the Kahn's Queue for a Min-Heap — O((V+E) log V).)",
    cues: ["Grid islands, flood fill, rotting oranges, walls & gates", "Shortest path with unit weights", "Prerequisites, build order, directed cycle detection"],
    no: ["Weighted edges → Dijkstra / Bellman-Ford", "Streaming edge connectivity → Union-Find"],
    templates: [
      {
        label: "Multi-Source BFS & Kahn's Topological Sort",
        py: `from collections import deque, defaultdict

# Multi-source BFS
q, seen, steps = deque(starts), set(starts), 0
while q:
    for _ in range(len(q)):             # snapshot level size FIRST
        r, c = q.popleft()
        for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen and ok(nr, nc):
                seen.add((nr, nc)); q.append((nr, nc))
    steps += 1

# Kahn's Topological Sort
adj, indeg = defaultdict(list), [0] * n
for a, b in prereqs: adj[b].append(a); indeg[a] += 1
q = deque(i for i in range(n) if indeg[i] == 0)
order = []
while q:
    u = q.popleft(); order.append(u)
    for v in adj[u]:
        indeg[v] -= 1
        if indeg[v] == 0: q.append(v)
return order if len(order) == n else []`,
        cs: `// Multi-source BFS
var q = new Queue<(int r, int c)>(starts);
var seen = new HashSet<(int, int)>(starts);
int steps = 0;
while (q.Count > 0) {
    int sz = q.Count;                   // snapshot level size FIRST
    for (int i = 0; i < sz; i++) {
        var (r, c) = q.Dequeue();
        foreach (var d in dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && seen.Add((nr, nc)) && Ok(nr, nc))
                q.Enqueue((nr, nc));
        }
    }
    steps++;
}

// Kahn's Topological Sort
var adj = Enumerable.Range(0, n).Select(_ => new List<int>()).ToArray();
var indeg = new int[n];
foreach (var p in prereqs) { adj[p[1]].Add(p[0]); indeg[p[0]]++; }
var kq = new Queue<int>(Enumerable.Range(0, n).Where(i => indeg[i] == 0));
var order = new List<int>();
while (kq.Count > 0) {
    int u = kq.Dequeue(); order.Add(u);
    foreach (int v in adj[u]) if (--indeg[v] == 0) kq.Enqueue(v);
}
return order.Count == n ? order.ToArray() : Array.Empty<int>();`
      }
    ],
    bigo: ["DFS / BFS O(V + E)", "Grid O(R × C)", "Topo Sort O(V + E)"],
    pitfalls: [
      ["Marking visited on dequeue", "Queues duplicate cells up to 4× per wave, causing TLE on large grids."],
      ["Two-colour DFS on directed graphs", "Reports false cycles on diamond DAGs. Use 3 states (0/1/2) or Kahn's in-degree BFS."]
    ],
    probs: [
      { id: 102, t: "Binary Tree Level Order Traversal", s: "binary-tree-level-order-traversal", d: "m", tgt: 5, core: true, why: "Pure BFS level-snapshot template." },
      { id: 199, t: "Binary Tree Right Side View", s: "binary-tree-right-side-view", d: "m", tgt: 6, core: false, why: "Last node of each BFS level." },
      { id: 200, t: "Number of Islands", s: "number-of-islands", d: "m", tgt: 6, core: true, why: "Canonical grid flood fill." },
      { id: 695, t: "Max Area of Island", s: "max-area-of-island", d: "m", tgt: 6, core: false, why: "Grid DFS returning component size." },
      { id: 133, t: "Clone Graph", s: "clone-graph", d: "m", tgt: 8, core: true, why: "old→new map handles cycles." },
      { id: 994, t: "Rotting Oranges", s: "rotting-oranges", d: "m", tgt: 8, core: true, why: "Multi-source BFS anchor." },
      { id: 542, t: "01 Matrix", s: "01-matrix", d: "m", tgt: 9, core: false, why: "Multi-source BFS distance grid." },
      { id: 130, t: "Surrounded Regions", s: "surrounded-regions", d: "m", tgt: 9, core: false, why: "Reverse thinking from border." },
      { id: 417, t: "Pacific Atlantic Water Flow", s: "pacific-atlantic-water-flow", d: "m", tgt: 11, core: true, why: "Two inward searches + intersection." },
      { id: 207, t: "Course Schedule", s: "course-schedule", d: "m", tgt: 9, core: true, why: "Directed cycle check via Kahn's." },
      { id: 210, t: "Course Schedule II", s: "course-schedule-ii", d: "m", tgt: 9, core: true, why: "Topological order output." },
      { id: 127, t: "Word Ladder", s: "word-ladder", d: "h", tgt: 16, core: true, why: "Implicit-graph BFS via wildcard buckets." }
    ],
    gate: [
      "I mark visited on enqueue and snapshot queue size automatically",
      "I wrote Kahn's Topological Sort + cycle detection cold",
      "I recognize border-inward inversion on Surrounded Regions & Pacific Atlantic"
    ]
  },
  {
    id: "unionfind", n: 17, fam: 5, weakOrder: 5,
    name: "Union-Find (Disjoint Set Union)",
    gloss: "Merge equivalence classes and detect undirected cycles in near-O(1) as edges stream in.",
    bfToOpt: "Running DFS after each incoming edge costs O(E·(V+E)). DSU with path compression + union by size/rank absorbs each edge in amortised O(α(n)) ≈ O(1).",
    model: "Keep parent[], size[], and component count. Always compare roots find(a) == find(b), never raw parent[a] == parent[b]. union() returning False immediately flags a redundant edge / cycle.",
    seniorSay: "Before coding: \"Because edges arrive incrementally (or we're merging equivalence groups like accounts), Disjoint Set Union with path compression and union-by-size gives near-O(1) per merge.\"",
    followUp: "In Accounts Merge, why is Union-Find cleaner than building an explicit email graph? (You avoid O(k²) edges per account with k emails — just union each email with the account's first email.)",
    cues: ["Edges stream in one at a time", "Which edge creates a cycle / is redundant?", "Grouping by equivalence (Accounts Merge)", "Kruskal's MST"],
    no: ["Need shortest path length → BFS/Dijkstra", "Directed graph → DFS/Kahn's"],
    templates: [
      {
        label: "DSU with Path Compression & Union by Size",
        py: `class DSU:
    def __init__(self, n):
        self.p = list(range(n))
        self.sz = [1] * n
        self.count = n

    def find(self, x):
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]   # path halving
            x = self.p[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb: return False           # already joined => cycle
        if self.sz[ra] < self.sz[rb]: ra, rb = rb, ra
        self.p[rb] = ra; self.sz[ra] += self.sz[rb]
        self.count -= 1
        return True`,
        cs: `class DSU {
    int[] p, sz;
    public int Count;
    public DSU(int n) {
        p = Enumerable.Range(0, n).ToArray();
        sz = Enumerable.Repeat(1, n).ToArray();
        Count = n;
    }
    public int Find(int x) {
        while (p[x] != x) { p[x] = p[p[x]]; x = p[x]; }
        return x;
    }
    public bool Union(int a, int b) {
        int ra = Find(a), rb = Find(b);
        if (ra == rb) return false;         // already joined => cycle
        if (sz[ra] < sz[rb]) (ra, rb) = (rb, ra);
        p[rb] = ra; sz[ra] += sz[rb];
        Count--;
        return true;
    }
}`
      }
    ],
    bigo: ["find / union O(α(n)) ≈ O(1)", "Space O(n)"],
    pitfalls: [
      ["Comparing parent[a] == parent[b]", "Always compare find(a) == find(b) — raw parent pointers may not be fully compressed yet."],
      ["Ignoring union()'s boolean return", "That return value IS the cycle detector in Redundant Connection & Graph Valid Tree."]
    ],
    probs: [
      { id: 323, t: "Number of Connected Components", s: "number-of-connected-components-in-an-undirected-graph", d: "m", tgt: 7, core: true, why: "DSU component count reflex." },
      { id: 261, t: "Graph Valid Tree", s: "graph-valid-tree", d: "m", tgt: 8, core: true, why: "Connected (count==1) + no cycle (n-1 edges)." },
      { id: 684, t: "Redundant Connection", s: "redundant-connection", d: "m", tgt: 8, core: true, why: "First edge where union() returns False." },
      { id: 721, t: "Accounts Merge", s: "accounts-merge", d: "m", tgt: 14, core: true, why: "Realistic senior string-equivalence problem." },
      { id: 947, t: "Most Stones Removed", s: "most-stones-removed-with-same-row-or-column", d: "m", tgt: 13, core: false, why: "Answer = stones - connected components." }
    ],
    gate: [
      "I wrote DSU with path compression and union-by-size from memory in under 3 minutes",
      "I solved Accounts Merge cleanly without O(k²) edge blowup"
    ]
  },
  {
    id: "advgraph", n: 18, fam: 5, weakOrder: 6,
    name: "Weighted Graphs (Dijkstra, Bellman-Ford, MST)",
    gloss: "Weighted edges break BFS. Pick by trigger: non-negative → Dijkstra, hop-cap/negative → Bellman-Ford, connect-all → MST.",
    bfToOpt: "Plain BFS explores by hop count, not cost. A min-heap frontier (Dijkstra) always finalises the globally cheapest unvisited node next in O(E log V).",
    model: "3-question decision tree: (1) Positive weights, unlimited hops? → Dijkstra (+ stale check). (2) Negative weights OR at most K stops? → Bellman-Ford (+ array snapshot per round). (3) Connect all nodes cheaply? → Prim's/Kruskal's MST.",
    seniorSay: "Before coding: \"Since all edge weights are non-negative, Dijkstra with a min-heap gives O(E log V). I'll skip stale heap entries using `if u in dist: continue`.\"",
    followUp: "Why does Dijkstra silently fail with negative edges? (Once a node is popped, Dijkstra assumes no future path can be cheaper — a negative edge violates that assumption.)",
    cues: ["Positive edge costs / times / probabilities", "Cheapest path with at most K stops", "Minimum cost to connect all points (MST)"],
    no: ["Uniform weights → plain BFS is faster & simpler"],
    templates: [
      {
        label: "Dijkstra & Bellman-Ford (K-Stop Snapshot)",
        py: `import heapq

# Dijkstra
dist = {}
h = [(0, src)]
while h:
    d, u = heapq.heappop(h)
    if u in dist: continue              # skip stale heap entry!
    dist[u] = d
    for v, w in adj[u]:
        if v not in dist:
            heapq.heappush(h, (d + w, v))

# Bellman-Ford with at most k stops (k+1 edges)
cost = [float("inf")] * n; cost[src] = 0
for _ in range(k + 1):
    nxt = cost[:]                       # snapshot: exactly 1 hop per round
    for u, v, w in flights:
        if cost[u] + w < nxt[v]: nxt[v] = cost[u] + w
    cost = nxt`,
        cs: `// Dijkstra
var dist = new Dictionary<int, int>();
var pq = new PriorityQueue<int, int>();
pq.Enqueue(src, 0);
while (pq.TryDequeue(out int u, out int d)) {
    if (dist.ContainsKey(u)) continue;  // skip stale entry!
    dist[u] = d;
    foreach (var (v, w) in adj[u])
        if (!dist.ContainsKey(v)) pq.Enqueue(v, d + w);
}

// Bellman-Ford with at most k stops
var cost = Enumerable.Repeat(int.MaxValue / 2, n).ToArray();
cost[src] = 0;
for (int i = 0; i <= k; i++) {
    var nxt = (int[])cost.Clone();      // snapshot per hop
    foreach (var f in flights)
        if (cost[f[0]] + f[2] < nxt[f[1]]) nxt[f[1]] = cost[f[0]] + f[2];
    cost = nxt;
}`
      }
    ],
    bigo: ["Dijkstra O(E log V)", "Bellman-Ford O(K·E)", "Kruskal O(E log E)"],
    pitfalls: [
      ["Forgetting stale-entry skip in Dijkstra", "Reprocesses finalized nodes and can overwrite with worse distances."],
      ["Bellman-Ford relaxing in place", "Without cloning `nxt = cost[:]`, one round chains multiple hops and violates the K-stop limit."]
    ],
    probs: [
      { id: 743, t: "Network Delay Time", s: "network-delay-time", d: "m", tgt: 10, core: true, why: "Canonical Dijkstra template." },
      { id: 1631, t: "Path With Minimum Effort", s: "path-with-minimum-effort", d: "m", tgt: 11, core: true, why: "Dijkstra where path cost = max edge, not sum." },
      { id: 787, t: "Cheapest Flights Within K Stops", s: "cheapest-flights-within-k-stops", d: "m", tgt: 12, core: true, why: "Bellman-Ford snapshot unlock." },
      { id: 1584, t: "Min Cost to Connect All Points", s: "min-cost-to-connect-all-points", d: "m", tgt: 13, core: true, why: "Prim's or Kruskal's MST." },
      { id: 778, t: "Swim in Rising Water", s: "swim-in-rising-water", d: "h", tgt: 15, core: false, why: "Minimax Dijkstra on grid." },
      { id: 269, t: "Alien Dictionary", s: "alien-dictionary", d: "h", tgt: 20, core: false, why: "Derive directed edges from adjacent words + topo sort." }
    ],
    gate: [
      "I wrote Dijkstra with the stale-entry check cold under 10 minutes",
      "I can explain why Bellman-Ford needs the snapshot copy on K-stop flights"
    ]
  },

  /* ===================== FAMILY 6: DP & MATH ===================== */
  {
    id: "dp1", n: 19, fam: 6, weakOrder: 7,
    name: "1-D Dynamic Programming",
    gloss: "Shape 5: write brute-force recursion first, add @cache / Dictionary memo, then roll to O(1) space if asked.",
    bfToOpt: "Recursive branching over n steps takes O(2ⁿ) because identical subproblems repeat. Caching each state drops work to O(states × transitions) — usually O(n) or O(n·k).",
    model: "4 lines before coding: (1) State in plain English, (2) Recurrence choices, (3) Base case, (4) Where the answer lives (dp[n] vs max(dp)). Always write top-down memo first in an interview.",
    seniorSay: "Before coding: \"I'll define dp(i) as [exact English sentence], write top-down memoised recursion first for correctness, and then collapse it to O(1) bottom-up space as an optimization.\"",
    followUp: "How does Longest Increasing Subsequence drop from O(n²) DP to O(n log n)? (Maintain smallest possible tails array + binary search / patience sorting.)",
    cues: ["Count ways, min/max over a sequence of choices", "Overlapping subproblems", "Greedy has a counterexample"],
    no: ["Need all actual arrangements → Backtracking", "Greedy exchange argument holds → Greedy"],
    templates: [
      {
        label: "Top-Down Memo → O(1) Space & Coin Change",
        py: `from functools import cache

# House Robber: Top-down first
@cache
def rob(i):
    if i < 0: return 0
    return max(rob(i - 1), rob(i - 2) + nums[i])

# Rolled to O(1) space
p2 = p1 = 0
for x in nums: p2, p1 = p1, max(p1, p2 + x)

# Coin Change (unbounded min coins)
dp = [float("inf")] * (amount + 1); dp[0] = 0
for a in range(1, amount + 1):
    for c in coins:
        if c <= a: dp[a] = min(dp[a], dp[a - c] + 1)`,
        cs: `// House Robber: Top-down memo
var memo = new Dictionary<int, int>();
int Rob(int i) {
    if (i < 0) return 0;
    if (memo.TryGetValue(i, out int v)) return v;
    return memo[i] = Math.Max(Rob(i - 1), Rob(i - 2) + nums[i]);
}

// Rolled to O(1) space
int p2 = 0, p1 = 0;
foreach (int x in nums) (p2, p1) = (p1, Math.Max(p1, p2 + x));

// Coin Change
var dp = Enumerable.Repeat(amount + 1, amount + 1).ToArray();
dp[0] = 0;
for (int a = 1; a <= amount; a++)
    foreach (int c in coins)
        if (c <= a) dp[a] = Math.Min(dp[a], dp[a - c] + 1);`
      }
    ],
    bigo: ["1-D O(n)", "With k choices O(n·k)", "LIS O(n²) or O(n log n)"],
    pitfalls: [
      ["Answer location", "Coin Change returns dp[amount], while LIS & Max Product Subarray return max(dp)."],
      ["Negatives in Max Product Subarray", "Track BOTH curMax and curMin at each step because multiplying by a negative flips them."]
    ],
    probs: [
      { id: 70, t: "Climbing Stairs", s: "climbing-stairs", d: "e", tgt: 4, core: true, why: "Memo → 2-variable O(1) warm-up." },
      { id: 746, t: "Min Cost Climbing Stairs", s: "min-cost-climbing-stairs", d: "e", tgt: 5, core: false, why: "Minimising recurrence." },
      { id: 198, t: "House Robber", s: "house-robber", d: "m", tgt: 6, core: true, why: "Canonical take-or-skip." },
      { id: 213, t: "House Robber II", s: "house-robber-ii", d: "m", tgt: 7, core: false, why: "Max of two linear runs." },
      { id: 322, t: "Coin Change", s: "coin-change", d: "m", tgt: 8, core: true, why: "Unbounded min-coins DP." },
      { id: 139, t: "Word Break", s: "word-break", d: "m", tgt: 8, core: true, why: "Boolean DP over split indices." },
      { id: 91, t: "Decode Ways", s: "decode-ways", d: "m", tgt: 9, core: false, why: "Counting DP with '0' rules." },
      { id: 152, t: "Maximum Product Subarray", s: "maximum-product-subarray", d: "m", tgt: 9, core: true, why: "Track curMin and curMax together." },
      { id: 5, t: "Longest Palindromic Substring", s: "longest-palindromic-substring", d: "m", tgt: 9, core: true, why: "Expand around odd/even centres (O(1) space)." },
      { id: 300, t: "Longest Increasing Subsequence", s: "longest-increasing-subsequence", d: "m", tgt: 9, core: true, why: "O(n²) DP + patience-sort intuition." },
      { id: 416, t: "Partition Equal Subset Sum", s: "partition-equal-subset-sum", d: "m", tgt: 10, core: true, why: "0/1 subset-sum knapsack." }
    ],
    gate: [
      "I always write the state as a full English sentence before coding",
      "I wrote House Robber, Coin Change, Word Break, and LIS solo without notes",
      "I can convert any 1-D top-down memo into bottom-up O(1) space cleanly"
    ]
  },
  {
    id: "dp2", n: 20, fam: 6, weakOrder: 8,
    name: "2-D DP, Knapsack & Bits/Matrix",
    gloss: "Two sequences (i, j), sequence + budget (knapsack), plus lean senior Bit & Matrix essentials.",
    bfToOpt: "Aligning two strings or choosing items under a capacity branches exponentially. Indexing by (i, j) or (i, remain) bounds states to O(m·n), often rolled to O(min(m, n)) space.",
    model: "Two-sequence: if a[i]==b[j] advance diagonally, else branch on skipping one side. Knapsack: 0/1 loops capacity BACKWARD, unbounded loops FORWARD. Matrix: write boundary guards before coding.",
    seniorSay: "Before coding: \"The state is (i, j) — position in each string. It's sufficient and minimal, giving O(m·n) time and space, reducible to O(min(m, n)) by keeping only the previous row.\"",
    followUp: "In Edit Distance, how would you reconstruct the actual sequence of edits (not just the minimum count)? (Walk backward from dp[m][n] following whichever transition achieved the min.)",
    cues: ["Two strings compared position-by-position (LCS, Edit Distance)", "Knapsack / state machine (Stock with Cooldown)", "Rotate / Spiral / Zero Matrix, XOR single-number"],
    no: ["One index fully describes the subproblem → stay in 1-D DP"],
    templates: [
      {
        label: "Edit Distance & 0/1 vs Unbounded Knapsack",
        py: `# Edit Distance (top-down memo — clean & fast to write)
from functools import cache
@cache
def ed(i, j):
    if i == len(a): return len(b) - j
    if j == len(b): return len(a) - i
    if a[i] == b[j]: return ed(i + 1, j + 1)
    return 1 + min(ed(i + 1, j), ed(i, j + 1), ed(i + 1, j + 1))

# 0/1 Knapsack -> capacity BACKWARD; Unbounded -> FORWARD
dp = [0] * (cap + 1)
for w, v in items:
    for c in range(cap, w - 1, -1):
        dp[c] = max(dp[c], dp[c - w] + v)`,
        cs: `// Edit Distance (bottom-up 2-D table)
var dp = new int[m + 1, n + 1];
for (int i = 0; i <= m; i++) dp[i, 0] = i;
for (int j = 0; j <= n; j++) dp[0, j] = j;
for (int i = 1; i <= m; i++)
    for (int j = 1; j <= n; j++)
        dp[i, j] = a[i - 1] == b[j - 1]
            ? dp[i - 1, j - 1]
            : 1 + Math.Min(dp[i - 1, j - 1], Math.Min(dp[i - 1, j], dp[i, j - 1]));

// 0/1 Knapsack -> capacity BACKWARD; Unbounded -> FORWARD
var kdp = new int[cap + 1];
foreach (var (w, v) in items)
    for (int c = cap; c >= w; c--)
        kdp[c] = Math.Max(kdp[c], kdp[c - w] + v);`
      },
      {
        label: "Matrix Rotate 90° & XOR / Bitmask",
        py: `# Rotate NxN matrix 90° clockwise: transpose upper triangle + reverse rows
for r in range(n):
    for c in range(r + 1, n):
        m[r][c], m[c][r] = m[c][r], m[r][c]
for row in m: row.reverse()

# XOR single number & popcount
single = 0
for x in nums: single ^= x
# clear lowest set bit: n &= n - 1`,
        cs: `// Rotate NxN matrix 90° clockwise: transpose + reverse rows
for (int r = 0; r < n; r++)
    for (int c = r + 1; c < n; c++)
        (m[r][c], m[c][r]) = (m[c][r], m[r][c]);
foreach (var row in m) Array.Reverse(row);

// XOR single number & popcount
int single = 0;
foreach (int x in nums) single ^= x;
// clear lowest set bit: n &= n - 1`
      }
    ],
    bigo: ["2-D DP O(m·n)", "Interval DP O(n³)", "Matrix O(R·C)", "Bit ops O(1)"],
    pitfalls: [
      ["Knapsack loop direction", "0/1 = capacity BACKWARD. Unbounded = capacity FORWARD. Flipping it silently reuses or blocks items."],
      ["Spiral Matrix missing guards", "On a 1-row or 1-col remainder, the bottom/left loops double-read without `if top <= bot` and `if left <= right`."],
      ["Python unbounded ints on bit tricks", "Python doesn't overflow 32-bit ints — mask with `& 0xFFFFFFFF` when simulating 32-bit arithmetic."]
    ],
    probs: [
      { id: 62, t: "Unique Paths", s: "unique-paths", d: "m", tgt: 5, core: true, why: "Gentlest 2-D grid state." },
      { id: 1143, t: "Longest Common Subsequence", s: "longest-common-subsequence", d: "m", tgt: 8, core: true, why: "Canonical 2-sequence DP." },
      { id: 72, t: "Edit Distance", s: "edit-distance", d: "m", tgt: 11, core: true, why: "Top senior 2-D DP question." },
      { id: 309, t: "Best Time to Buy & Sell Stock with Cooldown", s: "best-time-to-buy-and-sell-stock-with-cooldown", d: "m", tgt: 10, core: true, why: "State-machine DP: holding, sold, free." },
      { id: 518, t: "Coin Change II", s: "coin-change-ii", d: "m", tgt: 9, core: false, why: "Loop order separates combinations vs permutations." },
      { id: 329, t: "Longest Increasing Path in a Matrix", s: "longest-increasing-path-in-a-matrix", d: "h", tgt: 14, core: false, why: "DFS + memo on an implicit DAG." },
      { id: 312, t: "Burst Balloons", s: "burst-balloons", d: "h", tgt: 25, core: false, why: "Interval DP: pick which balloon bursts LAST." },
      { id: 136, t: "Single Number", s: "single-number", d: "e", tgt: 2, core: false, why: "XOR cancellation." },
      { id: 338, t: "Counting Bits", s: "counting-bits", d: "e", tgt: 5, core: false, why: "dp[i] = dp[i >> 1] + (i & 1)." },
      { id: 48, t: "Rotate Image", s: "rotate-image", d: "m", tgt: 7, core: true, why: "Transpose upper triangle + reverse rows." },
      { id: 54, t: "Spiral Matrix", s: "spiral-matrix", d: "m", tgt: 9, core: true, why: "Four shrinking boundaries + two guards." },
      { id: 73, t: "Set Matrix Zeroes", s: "set-matrix-zeroes", d: "m", tgt: 9, core: false, why: "Row 0 & Col 0 as O(1) marker storage." }
    ],
    gate: [
      "I solved LCS and Edit Distance cold (both memoised and bottom-up)",
      "I know 0/1 (backward) vs unbounded (forward) knapsack without hesitation",
      "I wrote Spiral Matrix with both boundary guards on the first try"
    ]
  }
);
