window.QUIZZES = [
  {
    id: "q1", topic: "prefix",
    prompt: "Given an integer array nums (containing positive, zero, and negative numbers) and integer k, return the total number of contiguous subarrays whose sum equals k.",
    constraints: "1 ≤ n ≤ 2×10⁴ · -1000 ≤ nums[i] ≤ 1000",
    opts: ["Sliding Window", "Prefix Sum + Hash Map of Counts", "Two Pointers (sort first)", "1-D Dynamic Programming"],
    ans: 1,
    why: "Negative numbers break sliding window monotonicity (shrinking left doesn't reliably shrink the sum). Prefix sum + counting map seeded with {0: 1} solves it in O(n) time & space.",
    say: "\"Negatives disqualify sliding window, so I'll track running prefix sums and count earlier occurrences of running - k.\""
  },
  {
    id: "q2", topic: "window",
    prompt: "Given a binary array nums and integer k, return the maximum number of consecutive 1s in the array if you can flip at most k 0s.",
    constraints: "1 ≤ n ≤ 10⁵ · nums[i] ∈ {0, 1}",
    opts: ["Sliding Window (longest valid)", "Prefix Sum + Hash Map", "Binary Search on Answer", "Monotonic Stack"],
    ans: 0,
    why: "Contiguous range + monotone condition ('at most k zeros' — expanding can only add zeros, shrinking can only remove them). Record best AFTER the shrink loop. O(n) time, O(1) space.",
    say: "\"I'll expand r and shrink l whenever zeros > k, recording r - l + 1 after the window is restored.\""
  },
  {
    id: "q3", topic: "bsearch",
    prompt: "You have n piles of bananas and h hours. Pick the minimum integer eating speed k (bananas/hour) so you can finish all piles within h hours.",
    constraints: "1 ≤ n ≤ 10⁴ · 1 ≤ piles[i] ≤ 10⁹ · n ≤ h ≤ 10⁹",
    opts: ["Min-Heap simulation", "Greedy sort + scan", "Binary Search on the Answer", "2-D Dynamic Programming"],
    ans: 2,
    why: "10⁹ pile sizes scream O(log maxPile). Feasibility is monotone: if speed k finishes in ≤ h hours, k+1 also finishes. Leftmost-true binary search in O(n log(maxPile)).",
    say: "\"Feasibility is monotone over speed [1, max(piles)], so I'll binary search the minimum feasible speed.\""
  },
  {
    id: "q4", topic: "stack",
    prompt: "Given daily temperatures, return an array where answer[i] is how many days you must wait after day i to get a warmer temperature.",
    constraints: "1 ≤ n ≤ 10⁵",
    opts: ["Sliding Window", "Monotonic Decreasing Stack of Indices", "Two Pointers", "Priority Queue"],
    ans: 1,
    why: "'Next greater element' + distance = monotonic stack of indices. Each index is pushed and popped at most once → O(n) amortised.",
    say: "\"I'll maintain a decreasing stack of indices; popping index j on a warmer day i gives answer[j] = i - j in O(n).\""
  },
  {
    id: "q5", topic: "trees",
    prompt: "Given the root of a binary tree, determine if it is a valid Binary Search Tree (every node in left subtree < node < every node in right subtree).",
    constraints: "1 ≤ n ≤ 10⁴ · -2³¹ ≤ node.val ≤ 2³¹ - 1",
    opts: ["Bottom-up DFS checking left < node < right", "Top-down DFS carrying (lo, hi) bounds (Shape 3)", "BFS level order", "Union-Find"],
    ans: 1,
    why: "Local parent-child checks fail when a deep left descendant exceeds an ancestor. Pass valid (lo, hi) range down (using long.MinValue/MaxValue in C# or ±inf in Python). O(n) time, O(h) space.",
    say: "\"Local checks aren't enough; I'll pass allowed (lo, hi) bounds top-down from ancestors.\""
  },
  {
    id: "q6", topic: "trees",
    prompt: "Find the maximum path sum in a binary tree (node values can be negative; a path can start and end at ANY node).",
    constraints: "1 ≤ n ≤ 3×10⁴ · -1000 ≤ node.val ≤ 1000",
    opts: ["Top-down DFS carrying sum so far", "BFS level sum", "Bottom-up DFS returning downward gain + recording bent path globally", "Dijkstra"],
    ans: 2,
    why: "The optimal path can bend through any node without hitting root. Return node.val + max(L, R) upward while updating global best = max(best, node.val + L + R), clamping negative children with max(0, child).",
    say: "\"My DFS returns the best single downward branch to the parent and updates a global best for the bent path through each node.\""
  },
  {
    id: "q7", topic: "graphs",
    prompt: "In an m×n grid of fresh (1) and rotten (2) oranges, every minute any fresh orange adjacent to a rotten one rots. Return the minimum minutes until none are fresh.",
    constraints: "1 ≤ m, n ≤ 10",
    opts: ["Single-source DFS", "Multi-Source BFS with level counting", "Dijkstra", "Union-Find"],
    ans: 1,
    why: "Simultaneous waves + minimum steps on unweighted grid = Multi-source BFS. Seed ALL rotten oranges at minute 0, mark visited on enqueue, snapshot len(q) per minute. O(m·n).",
    say: "\"I'll seed all initially rotten oranges into one queue at distance 0 and expand level by level.\""
  },
  {
    id: "q8", topic: "graphs",
    prompt: "Given numCourses and prerequisite pairs [a, b] meaning take b before a, return a valid ordering to finish all courses (or empty if impossible).",
    constraints: "1 ≤ numCourses ≤ 2000",
    opts: ["Union-Find", "Kahn's Topological Sort (BFS over in-degrees)", "Dijkstra", "Backtracking"],
    ans: 1,
    why: "Directed dependencies + ordering + cycle detection = Kahn's algorithm. If output length < numCourses, a cycle exists. O(V + E).",
    say: "\"I'll build an adjacency list and in-degree array, peel zero in-degree nodes with a queue, and check len(order) == n for cycles.\""
  },
  {
    id: "q9", topic: "unionfind",
    prompt: "Given accounts where each account has a name and a list of emails, merge accounts that share any common email.",
    constraints: "1 ≤ accounts ≤ 1000",
    opts: ["Trie", "Union-Find (Disjoint Set Union)", "Sliding Window", "Topological Sort"],
    ans: 1,
    why: "Transitive equivalence grouping over emails. Union each email with the first email in its account (avoiding O(k²) edges), then group by find(root).",
    say: "\"This is transitive equivalence grouping — Union-Find lets me union each email to its account's anchor in near-O(1).\""
  },
  {
    id: "q10", topic: "advgraph",
    prompt: "Find the cheapest flight price from src to dst with AT MOST k stops (positive flight prices).",
    constraints: "1 ≤ n ≤ 100 · 0 ≤ k < n",
    opts: ["Plain BFS", "Standard Dijkstra without state", "Bellman-Ford (k+1 rounds with snapshot)", "Prim's MST"],
    ans: 2,
    why: "A hop-count limit breaks plain Dijkstra (a more expensive path with fewer stops might be needed). Bellman-Ford relaxed k+1 times with a round snapshot enforces exact hop counts in O(k·E).",
    say: "\"Because of the k-stop cap, I'll run k+1 rounds of Bellman-Ford using a snapshot array so each round adds at most one hop.\""
  },
  {
    id: "q11", topic: "advgraph",
    prompt: "Signal is sent from node k in a directed weighted graph (all edge times ≥ 0). Return minimum time for all n nodes to receive it.",
    constraints: "1 ≤ n ≤ 100 · 0 ≤ w ≤ 100",
    opts: ["DFS", "BFS", "Dijkstra (min-heap + stale check)", "Kruskal's MST"],
    ans: 2,
    why: "Single-source shortest paths with non-negative weights = Dijkstra. Return max(dist.values()) if len(dist) == n else -1. O(E log V).",
    say: "\"All weights are non-negative, so Dijkstra with a min-heap finds shortest times in O(E log V).\""
  },
  {
    id: "q12", topic: "backtrack",
    prompt: "Given candidates (may contain duplicates) and a target, find ALL unique combinations that sum to target (each number used at most once).",
    constraints: "1 ≤ n ≤ 30 · 1 ≤ target ≤ 30",
    opts: ["1-D Dynamic Programming", "Backtracking (sort + i > start dedupe + bt(i+1))", "Two Pointers", "Greedy"],
    ans: 1,
    why: "Need ALL actual combinations + small n = Backtracking (Shape 4). Sort first, prune when candidates[i] > remain, skip duplicates at same level with i > start, and recurse on i+1.",
    say: "\"We need all unique combinations, so I'll sort and backtrack with i > start dedupe and early pruning.\""
  },
  {
    id: "q13", topic: "dp1",
    prompt: "Given coin denominations and an amount, return the FEWEST coins needed to make that amount (unlimited supply of each coin).",
    constraints: "1 ≤ coins.length ≤ 12 · 0 ≤ amount ≤ 10⁴",
    opts: ["Greedy (take largest coin first)", "Unbounded 1-D DP over remaining amount", "Backtracking", "Binary Search"],
    ans: 1,
    why: "Greedy fails on [1, 3, 4] for amount 6 (4+1+1 vs 3+3). State = remaining amount, O(amount × coins) time, O(amount) space.",
    say: "\"Greedy has a counterexample ([1,3,4], target 6), so I'll use 1-D DP where dp[a] is min coins for amount a.\""
  },
  {
    id: "q14", topic: "dp2",
    prompt: "Given two strings word1 and word2, return the minimum number of operations (insert, delete, replace) to convert word1 into word2.",
    constraints: "0 ≤ len ≤ 500",
    opts: ["Two Pointers", "2-D DP over (i, j)", "Sliding Window", "Trie"],
    ans: 1,
    why: "Two strings aligned position-by-position with n ≤ 500 → O(m·n) 2-D DP. Match advances (i+1, j+1); mismatch takes 1 + min(insert, delete, replace).",
    say: "\"State (i, j) is sufficient and minimal; O(m·n) time and reducible to O(min(m, n)) space.\""
  },
  {
    id: "q15", topic: "design",
    prompt: "Design a data structure supporting insert(val), remove(val), and getRandom() all in average O(1) time.",
    constraints: "Up to 2×10⁵ calls",
    opts: ["HashSet only", "HashMap (val → index) + Dynamic Array (swap with last)", "Balanced BST", "Linked List + Heap"],
    ans: 1,
    why: "Array gives O(1) random index; HashMap gives O(1) lookup; swapping the deleted element with the last array element gives O(1) removal.",
    say: "\"I'll pair an array for O(1) random access with a val→index map, and swap-with-last on delete for O(1) removal.\""
  },
  {
    id: "q16", topic: "heap",
    prompt: "Design a class that receives a continuous stream of integers and returns the median of all elements seen so far in O(1) query time.",
    constraints: "Up to 5×10⁴ calls",
    opts: ["Sort on every query", "Two Heaps (max-heap lower half, min-heap upper half)", "Monotonic Stack", "Sliding Window"],
    ans: 1,
    why: "Two balanced heaps keep the middle 1–2 elements at their tops: O(log n) add, O(1) median.",
    say: "\"I'll maintain a max-heap for the lower half and min-heap for the upper half, keeping sizes within 1.\""
  },
  {
    id: "q17", topic: "intervals",
    prompt: "Given a list of meeting time intervals [start, end], return the minimum number of conference rooms required simultaneously.",
    constraints: "1 ≤ n ≤ 10⁴",
    opts: ["Sort by start and merge", "Sweep Line (+1/-1 events) or Min-Heap of end times", "Two Pointers", "DP"],
    ans: 1,
    why: "Peak concurrency over intervals = Sweep line (sorting -1 before +1 on ties) or min-heap of active end times. Both are O(n log n).",
    say: "\"I'll split each interval into (start, +1) and (end, -1) events, sort so ends free before starts on ties, and track max active rooms.\""
  },
  {
    id: "q18", topic: "trie",
    prompt: "Given an m×n board of characters and a list of up to 30,000 target words, return all words present on the board.",
    constraints: "m, n ≤ 12 · words.length ≤ 3×10⁴",
    opts: ["Run Word Search DFS once per word", "Build a Trie of words + single DFS with Trie pruning", "BFS from every cell", "2-D DP"],
    ans: 1,
    why: "Running DFS 30,000 times times out. Putting all words in a Trie lets one DFS prune dead prefixes immediately.",
    say: "\"I'll insert all words into a Trie so grid backtracking prunes dead prefixes in O(1) per step.\""
  },
  {
    id: "q19", topic: "twoptr",
    prompt: "Given n non-negative integers representing an elevation map where width of each bar is 1, compute how much water it can trap after raining in O(1) space.",
    constraints: "1 ≤ n ≤ 2×10⁴",
    opts: ["Prefix/Suffix max arrays", "Converging Two Pointers tracking leftMax & rightMax", "Binary Search", "Union-Find"],
    ans: 1,
    why: "Water at a bar depends on min(leftMax, rightMax). The smaller side's max is guaranteed to be the binding constraint, so resolve that side and step inward in O(n) time, O(1) space.",
    say: "\"Since the smaller of leftMax and rightMax is the bottleneck, converging two pointers resolve one side per step in O(1) space.\""
  },
  {
    id: "q20", topic: "linked",
    prompt: "Given an array of n+1 integers where each integer is in [1, n], find the single repeated number WITHOUT modifying the array and using O(1) extra space.",
    constraints: "1 ≤ n ≤ 10⁵ · O(1) space · read-only input",
    opts: ["Hash Set", "Sort in place", "Floyd's Tortoise & Hare (treat i → nums[i] as a linked list)", "Sliding Window"],
    ans: 2,
    why: "Read-only + O(1) space rules out sorting and hash sets. Treating index → value as next pointers turns the duplicate into a cycle entry, found by Floyd's in O(n) time, O(1) space.",
    say: "\"Viewing i → nums[i] as an implicit linked list, the duplicate has in-degree ≥ 2 and is the cycle entry for Floyd's algorithm.\""
  }
];
