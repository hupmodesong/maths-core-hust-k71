import type { AppLanguage, MathModuleContract } from '../types/curriculum'

/**
 * Natural Vietnamese intuition summaries keyed by module ID.
 * Formulas stay in standard LaTeX; prose explains the visual "why" plainly.
 */
export const VI_INTUITION_BY_MODULE: Record<string, string> = {
  // Semester 1 — Calculus I (MI1111E)
  'sequences-cauchy-bw':
    'Dãy hội tụ nghĩa là từ một chỉ số N trở đi, mọi số hạng đều nằm gọn trong dải ±ε quanh giới hạn L. Tiêu chuẩn Cauchy mạnh ở chỗ không cần biết trước L: chỉ cần các số hạng càng về sau càng xích lại gần nhau.',
  'limits-epsilon-delta':
    'Hãy coi ε–δ như một trò chơi: bạn đưa ra dải mục tiêu dọc L ± ε hẹp đến đâu cũng được, tôi phải tìm được cửa sổ ngang c ± δ sao cho toàn bộ đồ thị bên trong (trừ chính điểm c) không thoát khỏi dải đó.',
  'derivative-geometry':
    'Đạo hàm f\'(x) là độ dốc bạn nhìn thấy khi phóng to vô hạn quanh điểm (x, f(x)). Khi h tiến về 0, cát tuyến xoay dần và trùng khít với tiếp tuyến.',
  'leibniz-higher-derivatives':
    'Quy tắc Leibniz giúp tính đạo hàm bậc n của tích hai hàm giống hệt khai triển nhị thức Newton — cực tiện khi một nhân tử là đa thức (đạo hàm bậc cao bằng 0).',
  'implicit-function-theorem':
    'Định lý hàm ẩn trả lời khi nào một đường cong F(x, y) = 0 có thể xem như đồ thị y = g(x) quanh một điểm: chỉ cần tiếp tuyến không thẳng đứng, tức là ∂F/∂y ≠ 0.',
  'lhopital-rule':
    'Khi cả tử f(x) và mẫu g(x) cùng tiến về 0 hoặc ∞, ta không nhìn giá trị nữa mà so sánh tốc độ thay đổi f\'(x)/g\'(x) của chúng.',
  'infinitesimals-indeterminate':
    'Vô cùng bé tương đương cho phép thay những hàm rắc rối (như sin x, 1 − cos x, e^x − 1) bằng đa thức bậc thấp nhất sát 0 để tính giới hạn nhanh hơn nhiều.',
  'mvt-curve-sketching':
    'Định lý Lagrange (MVT) nói rằng nếu đi từ A đến B với vận tốc trung bình m, chắc chắn có ít nhất một khoảnh khắc c mà vận tốc tức thời f\'(c) đúng bằng m.',
  'fundamental-theorem':
    'Tích phân tích lũy diện tích F(x) từ a đến x. Dịch vách phải x thêm một đoạn nhỏ dx sẽ cộng thêm một lát mỏng cao f(x) — vì vậy đạo hàm của diện tích chính là độ cao f(x).',
  'integration-techniques':
    'Đổi biến ngược lại quy tắc chuỗi; tích phân từng phần ngược lại quy tắc tích. Mục tiêu luôn là biến một tích phân phức tạp thành dạng dễ đọc hơn.',
  'trig-substitution':
    'Các căn thức √(a² − x²), √(a² + x²), √(x² − a²) trông đáng sợ nhưng biến mất ngay khi thay x bằng sin, tan, hoặc sec nhờ hằng đẳng thức tam giác vuông.',
  'weierstrass-reduction':
    'Phép thế Weierstrass t = tan(x/2) biến mọi biểu thức hữu tỷ theo sin x và cos x thành phân thức đại số thuần theo t.',
  'partial-fractions':
    'Tách phân thức hữu tỷ giúp chẻ một phân số cồng kềnh thành tổng các mảnh đơn giản 1/(x−r) hoặc tuyến tính/(bậc hai vô nghiệm) để lấy nguyên hàm dễ dàng.',
  'improper-integrals':
    'Tích phân suy rộng kiểm tra xem diện tích kéo dài ra vô cực (hoặc chạm tiệm cận đứng) có thực sự hội tụ về một số hữu hạn hay phình ra vô hạn.',
  'calculus-studio':
    'Thể tích khối tròn xoay được xây từ vô số lát mỏng: đĩa tròn πR² vuông góc với trục quay, hoặc vỏ trụ 2πrh song song với trục quay.',
  'parametric-polar-curvature':
    'Đường cong tham số và cực mô tả chuyển động theo thời gian hoặc bán kính–góc. Độ cong κ đo mức độ đường cong bẻ lái gắt tại mỗi điểm.',
  'taylor-maclaurin':
    'Đa thức Taylor sao chép lần lượt độ cao, độ dốc, độ cong… của f(x) tại điểm tâm a. Tăng bậc N giúp đa thức bám sát đường cong gốc xa hơn.',
  'multivariable-limits-diff':
    'Khác với 1 biến chỉ có trái và phải, trong 2D bạn có vô số đường tiến về gốc tọa độ. Chỉ cần 2 đường cho 2 giá trị khác nhau là giới hạn không tồn tại.',
  'partial-derivatives-3d':
    'Đạo hàm riêng f_x giữ y cố định rồi cắt mặt cong bằng một mặt phẳng dọc theo trục x; độ dốc của giao tuyến chính là f_x.',
  'higher-order-partials':
    'Đạo hàm bậc hai mô tả độ cong theo từng hướng; định lý Schwarz bảo đảm thứ tự lấy đạo hàm f_xy và f_yx bằng nhau khi chúng liên tục.',
  'chain-rule-implicit':
    'Quy tắc chuỗi đa biến cộng tất cả các con đường ảnh hưởng từ biến đầu vào đến đầu ra thông qua các đạo hàm riêng trung gian.',
  'gradient-tangent-plane':
    'Vector gradient ∇f luôn vuông góc với đường mức và chỉ thẳng theo hướng leo dốc nhanh nhất; độ dài ‖∇f‖ là độ dốc cực đại đó.',
  'hessian-local-extrema':
    'Ma trận Hessian chứa thông tin độ cong theo mọi hướng tại điểm dừng: cùng dương là cực tiểu, cùng âm là cực đại, trái dấu là điểm yên ngựa.',
  'lagrange-multipliers':
    'Cực trị có ràng buộc g(x, y) = 0 xảy ra khi đường mức của f vừa tiếp xúc với đường ràng buộc — tức hai gradient ∇f và ∇g song song nhau.',

  // Semester 1 — Linear Algebra (MI1141E)
  'complex-roots-unity':
    'Nhân với số phức r·e^{iθ} chính là vừa phóng to theo hệ số r vừa xoay một góc θ trên mặt phẳng phức.',
  'gaussian-rref':
    'Khử Gauss dùng ba phép biến đổi sơ cấp (cộng bội dòng, đổi dòng, nhân dòng) để đưa hệ về dạng bậc thang rút gọn mà không làm đổi tập nghiệm.',
  'determinants-cramer':
    'Định thức det(A) là hệ số phóng đại diện tích (2D) hoặc thể tích (3D) có dấu. Khi det(A) = 0, không gian bị ép xẹp xuống chiều thấp hơn.',
  'span-dot-duality':
    'Tích vô hướng u·v đo mức độ v chiếu lên phương của u. Hai vector vuông góc khi và chỉ khi tích vô hướng bằng 0.',
  'lin-transform':
    'Mỗi cột của ma trận A cho biết hai vector cơ sở î và ĵ rơi vào đâu sau phép biến đổi; toàn bộ lưới phẳng biến dạng đều theo chúng.',
  'cross-product-3d':
    'Tích có hướng u × v tạo ra vector vuông góc với cả u và v theo quy tắc bàn tay phải, có độ dài bằng đúng diện tích hình bình hành tạo bởi u, v.',
  'change-of-basis':
    'Biểu thức P⁻¹AP gồm 3 bước: đổi tọa độ từ hệ cơ sở B về hệ chuẩn (P), biến đổi (A), rồi đổi kết quả ngược về hệ B (P⁻¹).',
  'gram-schmidt':
    'Thuật toán Gram–Schmidt lần lượt trừ bỏ phần hình chiếu lên các trục đã có, biến một bộ cơ sở nghiêng thành bộ trực chuẩn vuông góc độ dài 1.',
  'subspaces-least-squares':
    'Khi hệ Ax = b vô nghiệm, nghiệm bình phương tối tiểu x̂ chọn hình chiếu vuông góc của b lên không gian cột Im(A) để sai số nhỏ nhất.',
  'eigen-quadratic':
    'Vector riêng là những phương không bị đổi hướng khi nhân với A — chúng chỉ bị kéo giãn hoặc đảo chiều theo trị riêng λ. Dạng toàn phương xᵀAx vẽ ra cái bát, yên ngựa hoặc máng.',
  'jordan-cayley-hamilton':
    'Khi ma trận thiếu vector riêng để chéo hóa, dạng Jordan gom phần cắt trượt (shear) vào số 1 ngay trên đường chéo chính. Định lý Cayley–Hamilton nói A luôn thỏa mãn chính đa thức đặc trưng của nó.',
  'svd-geometry':
    'Mọi ma trận đều phân tích thành 3 bước hình học: xoay/lật (Vᵀ), kéo giãn dọc các trục vuông góc (Σ), rồi xoay/lật lần nữa (U).',

  // Semester 2 — Calculus II (MI1121E)
  'multivariable-jacobian':
    'Định thức Jacobian |det J| cho biết phép đổi biến u, v → x, y kéo giãn diện tích của một ô lưới cực nhỏ bao nhiêu lần.',
  'multiple-integrals':
    'Tích phân bội hai cộng thể tích dưới mặt z = f(x, y) bằng cách chia miền D thành lưới ô nhỏ và đổi sang tọa độ cực khi miền có dạng tròn.',
  'triple-integrals-coords':
    'Tích phân bội ba cộng khối lượng trong không gian 3D bằng hệ tọa độ Descartes, trụ hoặc cầu tùy đối xứng của vật thể.',
  'leibniz-integral-rule':
    'Đạo hàm dưới dấu tích phân cho phép đẩy d/dt vào trong dấu ∫ khi các giả thiết liên tục thỏa mãn — rất hiệu quả cho các tích phân phụ thuộc tham số.',
  'contour-integral':
    'Tích phân đường ∫ F·dr đo tổng công thực hiện khi di chuyển dọc theo đường cong γ trong trường vector. Với trường bảo toàn, kết quả chỉ phụ thuộc điểm đầu và cuối.',
  'potential-curl-div':
    'Độ xoáy (curl) đo xu hướng quay tại chỗ của trường vector; độ phân kỳ (div) đo mức độ dòng chảy tỏa ra (nguồn) hay hút vào (bồn).',
  'surface-integrals-flux':
    'Thông lượng ∬ F·n dS đếm lượng trường vector xuyên vuông góc qua bề mặt S theo hướng pháp tuyến đơn vị n.',
  'vector-calculus-theorems':
    'Green, Stokes và Gauss đều nói cùng một ý: cộng toàn bộ độ xoáy/phân kỳ bên trong miền bằng đúng dòng chảy đo trên biên của miền đó.',
  'banach-fixed-point':
    'Nếu phép biến đổi T luôn co khoảng cách theo hệ số k < 1, lặp lại x_{n+1} = T(x_n) từ bất kỳ đâu cũng hội tụ về duy nhất một điểm bất động.',

  // Semester 2 — Calculus III (MI1131E)
  'series-convergence':
    'Chuỗi vô hạn hội tụ khi tổng riêng S_N dần đứng yên tại một giá trị hữu hạn. Điều kiện số hạng tiến về 0 là cần nhưng chưa đủ (như chuỗi điều hòa).',
  'uniform-convergence':
    'Hội tụ từng điểm chỉ cần từng x một ổn định; hội tụ đều bắt toàn bộ đồ thị f_n(x) cùng lọt gọn vào ống ±ε quanh f(x) để bảo toàn tính liên tục.',
  'calculus-3-series':
    'Chuỗi Fourier ghép các sóng sin và cos để xấp xỉ tín hiệu tuần hoàn; ngay tại bước nhảy gián đoạn sẽ xuất hiện hiện tượng vọt lố Gibbs.',
  'first-order-ode':
    'Trường hướng vẽ độ dốc y\' = f(x, y) tại từng điểm trên mặt phẳng; nghiệm ODE là đường cong trượt êm theo các mũi tên đó.',
  'ode-methods-lab':
    'Mỗi dạng ODE cấp 1 (tách biến, tuyến tính, Bernoulli, toàn phần) có một phép biến đổi chuẩn để đưa về tích phân trực tiếp.',
  'second-order-ode':
    'Hệ lò xo–giảm chấn có nghiệm phụ thuộc dấu của biệt thức phương trình đặc trưng: dao động tắt dần, tới hạn, hoặc quá giảm chấn.',
  'ode-nonhomogeneous':
    'Nghiệm tổng quát của ODE không thuần nhất bằng nghiệm tự do (thuần nhất) cộng một nghiệm riêng ứng với lực kích thích bên ngoài.',
  'ode-systems-phase':
    'Giản đồ pha cho thấy toàn bộ quỹ đạo của hệ động lực mà không cần giải tường minh; trị riêng của ma trận quyết định nút, tiêu điểm hay điểm yên ngựa.',
  'laplace-transform':
    'Biến đổi Laplace đổi phương trình vi phân thành phương trình đại số theo biến s, xử lý cực gọn tín hiệu bật tắt (hàm bước) và xung.',

  // Upper-division & core courses
  'propositional-logic': 'Bảng chân trị kiểm tra mọi tổ hợp đúng/sai để xác minh tính tương đương logic và hằng đúng.',
  'combinatorics-recurrence': 'Hệ thức truy hồi liên hệ bài toán cỡ n với các cỡ nhỏ hơn; hàm sinh hoặc phương trình đặc trưng cho công thức đóng.',
  'number-theory-mod': 'Số học đồng dư làm việc trên vòng tròn mod m; nghịch đảo tồn tại khi gcd(a, m) = 1.',
  'discrete-graphs': 'Các thuật toán duyệt đồ thị BFS/DFS, đường đi ngắn nhất Dijkstra và cây khung nhỏ nhất hoạt động theo thứ tự ưu tiên khác nhau.',
  'gradient-descent': 'Hạ gradient đi ngược chiều ∇f từng bước cỡ η: bước quá lớn gây dao động văng ra ngoài, bước quá nhỏ hội tụ rất chậm.',
  'bayes-theorem': 'Định lý Bayes cập nhật niềm tin ban đầu P(A) khi xuất hiện bằng chứng mới B dựa trên khả năng P(B|A).',
  'prob-clt': 'Định lý giới hạn trung tâm (CLT) khẳng định trung bình của nhiều biến độc lập sẽ tạo hình chuông chuẩn dù phân phối gốc ra sao.',
  'mle-confidence': 'Ước lượng hợp lý cực đại (MLE) chọn tham số làm cho dữ liệu thực tế quan sát được có xác suất xuất hiện cao nhất.',
  'hypothesis-regression': 'Kiểm định giả thuyết so sánh mức độ cực đoan của dữ liệu qua p-value; hồi quy tuyến tính khớp đường thẳng tối thiểu hóa tổng bình phương sai số.',
  'abstract-groups': 'Bảng Cayley thể hiện trọn vẹn cấu trúc nhóm hữu hạn, nhóm con, phần tử sinh và tính giao hoán.',
  'numerical-analysis': 'So sánh tốc độ hội tụ giữa chia đôi, Newton–Raphson và cát tuyến, cùng hiện tượng dao động Runge khi nội suy.',
  'functional-lp': 'Không gian hàm coi mỗi hàm số như một điểm/vector có chuẩn riêng, mở rộng trực giác hình học lên vô hạn chiều.',
  'numerical-ode': 'Giải gần đúng phương trình vi phân bằng Euler và Runge–Kutta bằng cách cập nhật từng bước nhỏ h.',
  'optimal-control': 'Điều khiển tối ưu cân bằng giữa sai số bám mục tiêu và chi phí năng lượng điều khiển.',
  'combinatorial-tsp': 'Tối ưu tổ hợp tìm lời giải gần tối ưu trên không gian rời rạc bùng nổ bằng thuật toán tham lam hoặc tiến hóa.',
  'pde-heat-wave': 'Phương trình đạo hàm riêng mô tả sự lan truyền nhiệt (parabolic), sóng (hyperbolic) và trạng thái dừng (elliptic).',
  'modeling-dynamics': 'Mô hình hóa và mô phỏng chuyển bài toán thực tế thành hệ phương trình động để thử nghiệm kịch bản.',
  'time-series-ar1': 'Phân tích chuỗi thời gian tách xu hướng, tính mùa vụ và phần dư ngẫu nhiên qua tự tương quan ACF/PACF.',
  'queueing-mm1': 'Lý thuyết hàng đợi đo độ trễ và độ dài hàng chờ khi tốc độ đến λ tiệm cận tốc độ phục vụ μ.',
  'monte-carlo-pi': 'Mô phỏng Monte Carlo xấp xỉ kỳ vọng và tích phân khó bằng trung bình của nhiều mẫu ngẫu nhiên.',
  'complex-conformal': 'Hàm giải tích bảo toàn góc (ánh xạ bảo giác), còn định lý thặng dư tính tích phân đường kín qua các cực bên trong.',
}

const VI_GLOSSARY_MAP: Record<string, string> = {
  'epsilon': 'Sai số/dải mục tiêu theo trục dọc quanh L.',
  'delta': 'Bán kính cửa sổ đầu vào theo trục ngang quanh c.',
  'limit': 'Giá trị hàm số tiến gần đến khi x tiến gần c.',
  'derivative': 'Độ dốc tức thời của tiếp tuyến tại một điểm.',
  'secant': 'Đường thẳng nối hai điểm trên đồ thị.',
  'tangent': 'Đường thẳng tiếp xúc đồ thị và có cùng độ dốc tức thời.',
  'integral': 'Tổng tích lũy diện tích có dấu dưới đường cong.',
  'eigenvalue': 'Hệ số kéo giãn/đảo chiều dọc theo vector riêng.',
  'eigenvector': 'Vector giữ nguyên phương sau phép biến đổi tuyến tính.',
  'determinant': 'Hệ số phóng đại diện tích/thể tích có dấu của ma trận.',
  'kernel': 'Tập các vector bị ma trận biến về vector không.',
  'nullspace': 'Tập nghiệm của Ax = 0 bị ép về gốc tọa độ.',
  'image': 'Không gian tất cả các vector đầu ra có thể tạo ra.',
  'span': 'Tập mọi tổ hợp tuyến tính của các vector đã cho.',
  'rank': 'Số chiều của không gian cột/hàng sau phép biến đổi.',
  'gradient': 'Vector chỉ hướng tăng nhanh nhất của hàm nhiều biến.',
  'jacobian': 'Ma trận đạo hàm riêng đo biến dạng cục bộ khi đổi biến.',
  'curl': 'Mức độ xoay cục bộ của trường vector quanh một điểm.',
  'divergence': 'Mức độ dòng chảy tỏa ra (+) hay hút vào (−) tại một điểm.',
  'flux': 'Lượng trường vector xuyên vuông góc qua một bề mặt.',
  'convergence': 'Sự tiến dần và ổn định về một giá trị/hàm giới hạn.',
  'uniform': 'Hội tụ đều với cùng một tốc độ trên toàn miền xét.',
  'saddle': 'Điểm cong lên theo hướng này và cong xuống theo hướng khác.',
  'orthogonal': 'Vuông góc với nhau (tích vô hướng bằng 0).',
  'projection': 'Bóng vuông góc của một vector lên đường thẳng/mặt phẳng.',
  'hessian': 'Ma trận đạo hàm riêng bậc hai mô tả độ cong tại điểm dừng.',
  'curvature': 'Mức độ uốn cong/bẻ lái của đường cong tại một điểm.',
}

export function getModuleIntuition(
  module: MathModuleContract,
  lang: AppLanguage,
): string {
  if (lang === 'vi') {
    return VI_INTUITION_BY_MODULE[module.id] ?? module.beginnerSummary
  }
  return module.beginnerSummary
}

export function getGlossaryMeaning(
  term: string,
  plainEnglish: string,
  lang: AppLanguage,
): string {
  if (lang !== 'vi') return plainEnglish
  const key = term.toLowerCase()
  for (const [needle, vi] of Object.entries(VI_GLOSSARY_MAP)) {
    if (key.includes(needle)) return vi
  }
  return plainEnglish
}
