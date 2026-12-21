export type Edge = { courseId: string; prerequisiteId: string };

/**
 * Trả true nếu đặt newPrereqIds làm tiên quyết của courseId sẽ tạo vòng.
 * edges: mọi cặp (môn, tiên quyết) đang có trong DB.
 */
export function hasCycle(
  courseId: string,
  newPrereqIds: string[],
  edges: Edge[],
): boolean {
  // 1. Dựng map: môn → các tiên quyết của nó.
  //    Bỏ các cặp cũ của courseId vì chúng sắp bị thay.
  const map = new Map<string, string[]>();
  for (const { courseId: c, prerequisiteId: p } of edges) {
    if (c === courseId) continue;
    const list = map.get(c) ?? [];
    list.push(p);
    map.set(c, list);
  }

  // 2. Bắt đầu từ các tiên quyết mới
  const stack = [...newPrereqIds];
  const visited = new Set<string>();

  // 3. Đi theo chuỗi tiên quyết
  while (stack.length > 0) {
    const cur = stack.pop()!;

    if (cur === courseId) return true;   // quay về môn đang sửa → có vòng
    if (visited.has(cur)) continue;      // đã ghé rồi (kim cương) → bỏ qua
    visited.add(cur);

    for (const next of map.get(cur) ?? []) {
      stack.push(next);
    }
  }

  return false; // đi hết mà không gặp courseId
}