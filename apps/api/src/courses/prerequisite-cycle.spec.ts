import { hasCycle } from './prerequisite-cycle';

// Quy ước: { courseId: X, prerequisiteId: Y } nghĩa là "X cần Y".
type Edge = { courseId: string; prerequisiteId: string };
const e = (courseId: string, prerequisiteId: string): Edge => ({
  courseId,
  prerequisiteId,
});

describe('hasCycle', () => {
  describe('hợp lệ (false)', () => {
    it('đồ thị rỗng, không thêm tiên quyết nào', () => {
      expect(hasCycle('A', [], [])).toBe(false);
    });

    it('đồ thị rỗng, thêm một tiên quyết: CSDL cần Nhập môn', () => {
      expect(hasCycle('CSDL', ['NHAP_MON'], [])).toBe(false);
    });

    it('tạo môn mới: chưa môn nào cần nó nên không thể có vòng', () => {
      const edges = [e('B', 'A'), e('C', 'B')];
      expect(hasCycle('NEW', ['C', 'A'], edges)).toBe(false);
    });

    it('nối dài chuỗi theo đúng chiều: D cần C, đã có C → B → A', () => {
      const edges = [e('C', 'B'), e('B', 'A')];
      expect(hasCycle('D', ['C'], edges)).toBe(false);
    });

    it('kim cương: D cần B và C, B và C đều cần A', () => {
      const edges = [e('B', 'A'), e('C', 'A')];
      expect(hasCycle('D', ['B', 'C'], edges)).toBe(false);
    });

    it('kim cương lớn: nhiều đường cùng gặp lại một môn ở dưới', () => {
      // E cần B, C, D; cả ba cần A; A cần ROOT
      const edges = [e('B', 'A'), e('C', 'A'), e('D', 'A'), e('A', 'ROOT')];
      expect(hasCycle('E', ['B', 'C', 'D'], edges)).toBe(false);
    });

    it('sửa môn: cặp cũ của A tạo vòng nhưng sắp bị thay, danh sách mới thì không', () => {
      // Đang có: A cần B, B cần A (dữ liệu xấu). Sửa A thành chỉ cần C.
      const edges = [e('A', 'B'), e('B', 'C')];
      expect(hasCycle('A', ['C'], edges)).toBe(false);
    });

    it('sửa môn: xóa hết tiên quyết thì luôn hợp lệ', () => {
      const edges = [e('A', 'B'), e('B', 'C')];
      expect(hasCycle('A', [], edges)).toBe(false);
    });

    it('tiên quyết mới không có trong edges (môn lá)', () => {
      const edges = [e('X', 'Y')];
      expect(hasCycle('A', ['Z'], edges)).toBe(false);
    });

    it('newPrereqIds bị trùng id vẫn chạy đúng', () => {
      const edges = [e('B', 'C')];
      expect(hasCycle('A', ['B', 'B'], edges)).toBe(false);
    });
  });

  describe('có vòng (true)', () => {
    it('A cần A', () => {
      expect(hasCycle('A', ['A'], [])).toBe(true);
    });

    it('vòng 2 môn: B cần A, giờ đặt A cần B', () => {
      const edges = [e('B', 'A')];
      expect(hasCycle('A', ['B'], edges)).toBe(true);
    });

    it('vòng 3 môn: B cần C, C cần A, giờ đặt A cần B', () => {
      const edges = [e('B', 'C'), e('C', 'A')];
      expect(hasCycle('A', ['B'], edges)).toBe(true);
    });

    it('ví dụ của bạn: D → C → B → A, giờ đặt B cần D', () => {
      const edges = [e('D', 'C'), e('C', 'B'), e('B', 'A')];
      expect(hasCycle('B', ['D'], edges)).toBe(true);
    });

    it('vòng chỉ nằm ở một nhánh, các nhánh khác hợp lệ', () => {
      // A muốn cần X và Y. X sạch, Y → Z → A tạo vòng.
      const edges = [e('X', 'W'), e('Y', 'Z'), e('Z', 'A')];
      expect(hasCycle('A', ['X', 'Y'], edges)).toBe(true);
    });

    it('vòng nằm sau một kim cương', () => {
      // A cần B. B cần C và D, cả hai cần E, E cần A.
      const edges = [e('B', 'C'), e('B', 'D'), e('C', 'E'), e('D', 'E'), e('E', 'A')];
      expect(hasCycle('A', ['B'], edges)).toBe(true);
    });

    it('chuỗi dài 50 môn quay về môn đầu', () => {
      const edges: Edge[] = [];
      for (let i = 1; i < 50; i++) edges.push(e(`M${i}`, `M${i + 1}`));
      edges.push(e('M50', 'M0'));
      expect(hasCycle('M0', ['M1'], edges)).toBe(true);
    });
  });

  it('không sửa mảng edges truyền vào', () => {
    const edges = [e('A', 'B'), e('B', 'C')];
    const copy = structuredClone(edges);
    hasCycle('A', ['C'], edges);
    expect(edges).toEqual(copy);
  });
});
