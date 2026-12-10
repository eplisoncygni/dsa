"""Example Pass-1 Zed workflow: LeetCode #124 Binary Tree Maximum Path Sum.
Run directly in Zed terminal:  python3 solutions/example_0124_max_path_sum.py
"""
from typing import Optional
from helpers import TreeNode, build_tree

# 1. Shape & Signature:  gain(node) -> int (best downward path starting at node)
# 2. Base case:          None -> 0
# 3. One step:           RECORD node.val + max(0, L) + max(0, R); RETURN node.val + max(0, L, R)


def max_path_sum(root: Optional[TreeNode]) -> int:
    best = float("-inf")

    def gain(node: Optional[TreeNode]) -> int:
        nonlocal best
        if not node:
            return 0
        left = max(0, gain(node.left))
        right = max(0, gain(node.right))
        best = max(best, node.val + left + right)  # path THROUGH node
        return node.val + max(left, right)         # single branch UPWARD

    gain(root)
    return int(best)


if __name__ == "__main__":
    # Normal case
    assert max_path_sum(build_tree([-10, 9, 20, None, None, 15, 7])) == 42
    # Edge case: all negative values (catches best = 0 bug!)
    assert max_path_sum(build_tree([-3])) == -3
    assert max_path_sum(build_tree([-2, -1])) == -1
    print("All assertions passed!")
