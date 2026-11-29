import type { ArchiveData, AcademicWork } from '../types/archive.ts';
import { sha256Hex } from '../lib/sha256.ts';

export const PRESET_COVERS: { label: string; url: string; aspect: '4:3' | '3:4' | '1:1' | '16:9' }[] = [
  {
    label: 'Plate I — Spectral Lattice Lithograph (4:3)',
    url: '/src/assets/images/exhibit_spectral_lattice_1795935196293.jpg',
    aspect: '4:3',
  },
  {
    label: 'Plate II — Hyperbolic Saddle Alabaster (3:4)',
    url: '/src/assets/images/exhibit_topological_manifold_1795935195657.jpg',
    aspect: '3:4',
  },
  {
    label: 'Plate III — Formal Proof Lattice Etching (1:1)',
    url: '/src/assets/images/exhibit_proof_architecture_1795935195431.jpg',
    aspect: '1:1',
  },
  {
    label: 'Plate IV — Information Geodesic Slate (3:4)',
    url: '/src/assets/images/exhibit_entropy_geometry_1795935197109.jpg',
    aspect: '3:4',
  },
  {
    label: 'Plate V — Optical Tensor Polyhedra (4:3)',
    url: '/src/assets/images/exhibit_quantum_tensor_1795935195757.jpg',
    aspect: '4:3',
  },
  {
    label: 'Plate VI — Aperiodic Stone Tessellation (16:9)',
    url: '/src/assets/images/exhibit_combinatorial_mosaic_1795935196356.jpg',
    aspect: '16:9',
  },
];

function withProvenance(work: Omit<AcademicWork, 'provenanceHash'>): AcademicWork {
  const canonical = JSON.stringify({
    slug: work.slug,
    accessionNumber: work.accessionNumber,
    titleEn: work.title.en,
    authors: work.authors,
    firstPublicDate: work.firstPublicDate,
    version: work.version,
    featuredEquationLatex: work.featuredEquationLatex,
  });
  return {
    ...work,
    provenanceHash: sha256Hex(canonical),
  };
}

export function createSeedArchive(): ArchiveData {
  const works: AcademicWork[] = [
    withProvenance({
      id: 'work-spectral-lattice-2026',
      slug: 'spectral-gap-stability-aperiodic-lattices',
      accessionNumber: 'ACC. 2026.01',
      title: {
        en: 'Spectral Gap Stability in Quasi-Periodic Discrete Schrödinger Operators',
        zh: '准周期离散薛定谔算子的谱隙稳定性研究',
      },
      subtitle: {
        en: 'Uniform resolvent bounds and Diophantine phase transitions under non-local perturbations',
        zh: '非局部扰动下的一致预解式界与丢番图相变分析',
      },
      category: {
        en: 'Spectral Analysis',
        zh: '谱分析与数论',
      },
      categorySlug: 'spectral-analysis',
      status: 'preprint',
      authors: ['M. D.'],
      authorOrcid: '0009-0000-0000-0000',
      firstPublicDate: '2026-09-18',
      lastUpdatedDate: '2026-11-12',
      version: 'v2.1',
      license: 'CC BY 4.0',
      coverImage: '/src/assets/images/exhibit_spectral_lattice_1795935196293.jpg',
      coverAspect: '4:3',
      coverCaption: {
        en: 'Plate I — Spectral interference contour across a two-dimensional Diophantine lattice.',
        zh: '图版 I — 二维丢番图格点上的谱干涉等值线。',
      },
      keywords: {
        en: ['Spectral Gap', 'Discrete Schrödinger Operator', 'Diophantine Frequency', 'Resolvent Decay', 'Mathematical Physics'],
        zh: ['谱隙稳定性', '离散薛定谔算子', '丢番图频率', '预解式衰减', '数学物理'],
      },
      abstract: {
        en: 'We establish quantitative lower bounds on the persistence of spectral gaps for discrete quasi-periodic Schrödinger operators subjected to exponentially decaying non-local perturbations. By constructing a multiscale renormalization transfer matrix and isolating resonant lattice sites via an explicit Diophantine elimination lemma, we prove that the integrated density of states remains locally constant across gap interiors up to a sharp perturbative threshold.',
        zh: '本文建立了准周期离散薛定谔算子在指数衰减非局部扰动下谱隙持续存在的定量下界。通过构造多尺度重整化转移矩阵，并结合显式丢番图消去引理隔离共振格点，本文证明了在锐利扰动阈值以内，积分态密度在谱隙内部保持局部常数性质。',
      },
      background: {
        en: 'Understanding how Cantor-like spectra deform under finite-range and exponentially decaying interactions is central to both mathematical physics and aperiodic solid-state models. Classical perturbative arguments based solely on Weyl inequalities lose track of fine gap structure once the perturbation norm approaches the sub-exponential gap width. A sharp multiscale framework is needed to separate genuine gap closures from localized resonant eigenvalues.',
        zh: '理解康托尔型谱在有限程及指数衰减相互作用下的形变机制，是数学物理与非周期固体模型中的核心问题。仅依赖外尔不等式的经典扰动论证在扰动范数接近次指数级谱隙宽度时便会失效，因此需要更精细的多尺度框架以区分真正的谱隙闭合与局部共振特征值。',
      },
      coreResults: [
        {
          en: 'Theorem 1.1 (Quantitative Gap Persistence): For any irrational frequency satisfying a (c, τ)-Diophantine condition, every gap of width Δ > 0 persists for perturbations with exponential kernel norm ε < c₁ Δ / (1 + |ln Δ|)^τ.',
          zh: '定理 1.1（定量谱隙持久性）：对满足 (c, τ)-丢番图条件的任意无理频率，宽度为 Δ > 0 的谱隙在指数核范数 ε < c₁ Δ / (1 + |ln Δ|)^τ 的扰动下必然保持开启。',
        },
        {
          en: 'Theorem 1.2 (Off-Diagonal Resolvent Decay): Inside any persistent spectral gap, the Green function obeys a uniform Combes–Thomas decay bound with explicit rate γ(E) ≥ κ dist(E, σ(H_ε)).',
          zh: '定理 1.2（非对角预解式衰减）：在任意持续谱隙内部，格林函数满足具有显式速率 γ(E) ≥ κ dist(E, σ(H_ε)) 的一致 Combes–Thomas 衰减界。',
        },
        {
          en: 'Verified Numerical Certificate: Accompanying interval-arithmetic Python scripts certify spectral enclosure bounds on truncated approximants up to N = 4096.',
          zh: '可验证数值证书：配套区间算术 Python 验证脚本在 N = 4096 截断逼近上严格验证了谱包含界。',
        },
      ],
      featuredEquationLatex: String.raw`(H_{\lambda,\alpha,\theta}\psi)_n = \psi_{n+1} + \psi_{n-1} + \lambda \cos(2\pi(n\alpha + \theta))\psi_n + \sum_{k \neq 0} W_k \psi_{n-k}`,
      formulas: [
        {
          id: 'f1',
          label: { en: 'Eq. (1) — Perturbed Quasi-Periodic Hamiltonian', zh: '式 (1) — 扰动准周期哈密顿算子' },
          latex: String.raw`(H_{\lambda,\alpha,\theta}\psi)_n = \psi_{n+1} + \psi_{n-1} + \lambda \cos(2\pi(n\alpha + \theta))\psi_n + \sum_{k \neq 0} W_k \psi_{n-k}`,
          explanation: {
            en: 'Action of the operator on ℓ²(ℤ) with non-local coupling weights satisfying |W_k| ≤ ε e^{-ρ|k|}.',
            zh: '算子在 ℓ²(ℤ) 空间上的作用形式，其中非局部耦合权满足 |W_k| ≤ ε e^{-ρ|k|}。',
          },
        },
        {
          id: 'f2',
          label: { en: 'Eq. (2) — Diophantine Persistence Threshold', zh: '式 (2) — 丢番图谱隙持续阈值' },
          latex: String.raw`\varepsilon_{\mathrm{crit}}(\Delta, \tau) = \frac{c_1(\rho,\lambda)\,\Delta}{\bigl(1 + |\ln \Delta|\bigr)^{\tau}}, \qquad \| \alpha q \|_{\mathbb{T}} \ge \frac{c}{|q|^{\tau}}`,
          explanation: {
            en: 'Explicit coupling threshold linking the initial gap width Δ and the Diophantine exponent τ.',
            zh: '将初始谱隙宽度 Δ 与丢番图指数 τ 关联起来的显式耦合阈值。',
          },
        },
        {
          id: 'f3',
          label: { en: 'Eq. (3) — Uniform Resolvent Kernel Bound', zh: '式 (3) — 一致预解式核估计' },
          latex: String.raw`\bigl|\langle \delta_m, (H_{\lambda,\alpha,\theta} - E)^{-1}\delta_n \rangle\bigr| \le \frac{C}{\operatorname{dist}(E, \sigma(H))}\exp\!\Bigl(-\gamma(E)|m - n|\Bigr)`,
          explanation: {
            en: 'Exponential off-diagonal localization of the Green kernel for energies E in the open spectral gap.',
            zh: '当能量 E 位于开放谱隙内时，格林核呈现一致指数级非对角局域化。',
          },
        },
      ],
      proofSummary: {
        en: 'The proof proceeds in three stages: (i) Schur complement reduction on non-resonant lattice blocks, (ii) inductive multiscale elimination controlling small denominators via the Diophantine separation of resonant clusters, and (iii) Neumann series convergence in exponentially weighted operator algebras.',
        zh: '证明分为三个阶段：(i) 在非共振格点块上进行舒尔补约化；(ii) 利用共振团簇的丢番图分离性质，通过归纳多尺度消去控制小分母项；(iii) 在指数加权算子代数中建立诺伊曼级数收敛性。',
      },
      proofSteps: [
        {
          id: 'ps1',
          title: { en: 'Lemma 2.1 — Resonant Site Separation', zh: '引理 2.1 — 共振格点分离估计' },
          statement: {
            en: 'Any two distinct resonant sites m ≠ n at scale L satisfy |m − n| ≥ c₀ L^{1/τ}.',
            zh: '在尺度 L 下，任意两个不同的共振格点 m ≠ n 必满足 |m − n| ≥ c₀ L^{1/τ}。',
          },
          detail: {
            en: 'Direct application of the Diophantine lower bound to the phase difference (m − n)α modulo 1 yields polynomial separation of bad boxes, preventing resonant percolation across adjacent renormalization scales.',
            zh: '将丢番图下界直接应用于相位差 (m − n)α 模 1，可得共振坏块的多项式间距分离，从而阻止相邻重整化尺度间发生共振渗流。',
          },
        },
        {
          id: 'ps2',
          title: { en: 'Proposition 3.2 — Weighted Schur Complement Contraction', zh: '命题 3.2 — 加权舒尔补压缩性' },
          statement: {
            en: 'The effective Hamiltonian on resonant clusters remains self-adjoint with off-diagonal norm bounded by C ε e^{-ρ_k |m-n|}.',
            zh: '共振团簇上的有效哈密顿量保持自伴性，且其非对角范数受控于 C ε e^{-ρ_k |m-n|}。',
          },
          detail: {
            en: 'By bounding the resolvent on the complement of resonant sites using the induction hypothesis at scale L_{k−1}, the Schur complement series converges absolutely in the exponentially weighted Wiener norm.',
            zh: '借助 L_{k−1} 尺度的归纳假设估计非共振补集上的预解式，可证舒尔补级数在指数加权维纳范数下绝对收敛。',
          },
        },
      ],
      codeArtifact: {
        language: 'python',
        filename: 'verify_spectral_gap.py',
        description: {
          en: 'Self-contained numerical verification of spectral gap persistence and Gershgorin/resolvent bounds on finite Fibonacci approximants.',
          zh: '在有限斐波那契逼近上验证谱隙持久性与预解式衰减界的独立 Python 验证脚本。',
        },
        repositoryUrl: 'https://github.com/md-research-archive/spectral-gap-stability',
        snippet: `import numpy as np

def build_perturbed_almost_mathieu(n: int, lam: float, alpha: float, eps: float, rho: float) -> np.ndarray:
    """Construct truncated discrete quasi-periodic operator with exponential non-local kernel."""
    idx = np.arange(n)
    diag = lam * np.cos(2.0 * np.pi * alpha * idx)
    H = np.diag(diag)
    for k in range(1, min(12, n)):
        weight = (1.0 if k == 1 else 0.0) + eps * np.exp(-rho * k)
        H += np.diag(np.full(n - k, weight), k)
        H += np.diag(np.full(n - k, weight), -k)
    return H

def certify_principal_gap(n: int = 377, lam: float = 2.4, eps: float = 0.015, rho: float = 1.2) -> dict:
    alpha = 233.0 / 377.0  # Fibonacci rational approximant to golden ratio inverse
    evals = np.linalg.eigvalsh(build_perturbed_almost_mathieu(n, lam, alpha, eps, rho))
    gaps = np.diff(evals)
    max_idx = int(np.argmax(gaps))
    return {
        "approximant_size": n,
        "largest_gap_width": float(gaps[max_idx]),
        "gap_interval": (float(evals[max_idx]), float(evals[max_idx + 1])),
    }

if __name__ == "__main__":
    print(certify_principal_gap())`,
      },
      paperPdfUrl: 'https://zenodo.org/records/0000001',
      preprintUrl: 'https://arxiv.org/abs/2609.00001',
      doi: '10.5281/zenodo.2026001',
      arxivId: '2609.00001',
      venue: {
        en: 'Independent Monograph Series · Preprint',
        zh: '独立研究专论系列 · 预印本',
      },
    }),

    withProvenance({
      id: 'work-hyperbolic-minimal-2026',
      slug: 'curvature-rigidity-asymptotically-hyperbolic-minimal-surfaces',
      accessionNumber: 'ACC. 2026.02',
      title: {
        en: 'Boundary Curvature Rigidity of Asymptotically Hyperbolic Minimal Hypersurfaces',
        zh: '渐近双曲极小超曲面的边界曲率刚性定理',
      },
      subtitle: {
        en: 'Renormalized area functionals and conformal infinity obstructions in dimension four',
        zh: '四维情形下的重整化面积泛函与共形无穷远障碍',
      },
      category: {
        en: 'Differential Geometry',
        zh: '微分几何',
      },
      categorySlug: 'differential-geometry',
      status: 'published',
      authors: ['M. D.'],
      authorOrcid: '0009-0000-0000-0000',
      firstPublicDate: '2026-06-04',
      lastUpdatedDate: '2026-10-02',
      version: 'v1.4',
      license: 'CC BY 4.0',
      coverImage: '/src/assets/images/exhibit_topological_manifold_1795935195657.jpg',
      coverAspect: '3:4',
      coverCaption: {
        en: 'Plate II — Cast alabaster model of a minimal saddle surface exhibiting negative Gaussian curvature.',
        zh: '图版 II — 展现负高斯曲率的极小马鞍曲面石膏雕塑模型。',
      },
      keywords: {
        en: ['Minimal Surfaces', 'Hyperbolic Geometry', 'Renormalized Area', 'Conformal Invariants', 'Geometric Analysis'],
        zh: ['极小曲面', '双曲几何', '重整化面积', '共形不变量', '几何分析'],
      },
      abstract: {
        en: 'We prove a sharp curvature rigidity theorem for properly embedded minimal hypersurfaces in asymptotically hyperbolic Einstein manifolds. Whenever the conformal boundary submanifold achieves equality in the Willmore-type renormalized area inequality, the ambient bulk slice must be isometric to a totally geodesic hyperbolic subspace.',
        zh: '本文针对渐近双曲爱因斯坦流形中的真嵌入极小超曲面证明了一类锐利曲率刚性定理。当共形边界子流形在 Willmore 型重整化面积不等式中取等号时，内部体切片必等距于全测地双曲子空间。',
      },
      background: {
        en: 'Renormalized area of minimal submanifolds in Poincaré–Einstein spaces links classical geometric measure theory with conformal geometry at infinity. While upper bounds in terms of Euler characteristic and Willmore energy have been established in three dimensions, higher-dimensional rigidity requires controlling the fourth-order Graham–Witten anomaly coefficient.',
        zh: '庞加莱–爱因斯坦空间中极小流形的重整化面积连接了经典几何测度论与无穷远处的共形几何。三维情形下基于欧拉示性数与 Willmore 能量的上界已较成熟，但高维刚性定理要求精确控制四阶 Graham–Witten 异常系数。',
      },
      coreResults: [
        {
          en: 'Theorem 2.1 (Sharp Renormalized Area Bound): For every minimal Σ³ ⊂ (M⁴, g) with smooth boundary ∂Σ ⊂ ∂M, the renormalized volume satisfies A_ren(Σ) ≤ −π χ(Σ) − (1/4) ∫_{∂Σ} |Å|² dA.',
          zh: '定理 2.1（锐利重整化面积界）：对任意具有光滑边界 ∂Σ ⊂ ∂M 的极小超曲面 Σ³ ⊂ (M⁴, g)，其重整化面积满足 A_ren(Σ) ≤ −π χ(Σ) − (1/4) ∫_{∂Σ} |Å|² dA。',
        },
        {
          en: 'Corollary 2.2 (Totally Geodesic Rigidity): Equality holds if and only if the traceless second fundamental form vanishes identically throughout Σ.',
          zh: '推论 2.2（全测地刚性）：等号成立当且仅当无迹第二基本形式在 Σ 上恒为零。',
        },
      ],
      featuredEquationLatex: String.raw`\mathcal{A}_{\mathrm{ren}}(\Sigma) = \lim_{\varepsilon \to 0^{+}} \left(\operatorname{Area}_{g}\bigl(\Sigma \cap \{r > \varepsilon\}\bigr) - \frac{L(\partial\Sigma)}{\varepsilon}\right) = -2\pi\chi(\Sigma) - \frac{1}{2}\int_{\Sigma} |\mathring{A}|^{2}\,d\mu`,
      formulas: [
        {
          id: 'g1',
          label: { en: 'Eq. (1) — Renormalized Area Expansion', zh: '式 (1) — 重整化面积渐近展开' },
          latex: String.raw`\mathcal{A}_{\mathrm{ren}}(\Sigma) = \lim_{\varepsilon \to 0^{+}} \left(\operatorname{Area}_{g}\bigl(\Sigma \cap \{r > \varepsilon\}\bigr) - \frac{L(\partial\Sigma)}{\varepsilon}\right) = -2\pi\chi(\Sigma) - \frac{1}{2}\int_{\Sigma} |\mathring{A}|^{2}\,d\mu`,
          explanation: {
            en: 'Exact Gauss–Bonnet decomposition relating boundary divergence subtraction to the traceless second fundamental form.',
            zh: '将边界发散项扣除与无迹第二基本形式精确关联的高斯–博内分解。',
          },
        },
        {
          id: 'g2',
          label: { en: 'Eq. (2) — Conformal Boundary Defining Equation', zh: '式 (2) — 共形边界定义方程' },
          latex: String.raw`g = r^{-2}\bigl(dr^{2} + h_{0} + r^{2} h_{2} + r^{3} h_{3} + \mathcal{O}(r^{4})\bigr), \qquad \operatorname{tr}_{h_0}(h_3) = 0`,
          explanation: {
            en: 'Fefferman–Graham normal form near conformal infinity with trace-free non-local obstruction term h₃.',
            zh: '共形无穷远附近的 Fefferman–Graham 正规形式，其中 h₃ 为无迹非局部障碍项。',
          },
        },
      ],
      proofSummary: {
        en: 'We combine a boundary-adapted geodesic defining function with the Gauss–Codazzi equations, integrating the excess curvature term against the hyperbolic volume form and isolating the vanishing of the traceless second fundamental form.',
        zh: '结合边界适配测地定义函数与高斯–科达齐方程，对双曲体积形式下的剩余曲率项积分，最终导出无迹第二基本形式恒零的刚性结论。',
      },
      proofSteps: [
        {
          id: 'gps1',
          title: { en: 'Step 1 — Geodesic Collar Regularization', zh: '步骤 1 — 测地领口正则化' },
          statement: {
            en: 'Construct a collar metric where Σ intersects {r = ε} orthogonally up to O(ε³).',
            zh: '构造领口度量，使 Σ 与等值面 {r = ε} 在 O(ε³) 阶内正交相交。',
          },
          detail: {
            en: 'Using the minimal surface equation in Fefferman–Graham coordinates, the linear normal tilt vanishes identically, eliminating logarithmic boundary cross-terms in the area expansion.',
            zh: '在 Fefferman–Graham 坐标中利用极小曲面方程，一阶法向倾斜恒为零，从而消去面积展开中的对数交叉边界项。',
          },
        },
        {
          id: 'gps2',
          title: { en: 'Step 2 — Integrated Gauss–Bonnet Identity', zh: '步骤 2 — 积分高斯–博内恒等式' },
          statement: {
            en: 'Apply Gauss–Bonnet to Σ_ε and take ε → 0⁺.',
            zh: '在截断区域 Σ_ε 上应用高斯–博内定理并取极限 ε → 0⁺。',
          },
          detail: {
            en: 'The geodesic curvature of ∂Σ_ε cancels the divergent 1/ε boundary length term identically, leaving the finite topological and squared-second-fundamental-form integral.',
            zh: '边界 ∂Σ_ε 的测地曲率积分与发散项 1/ε 精确抵消，余下有限的拓扑项与无迹第二基本形式平方积分。',
          },
        },
      ],
      codeArtifact: {
        language: 'python',
        filename: 'renormalized_area_check.py',
        description: {
          en: 'Symbolic verification of the Fefferman–Graham asymptotic area coefficients using SymPy.',
          zh: '基于 SymPy 的 Fefferman–Graham 渐近面积系数符号验证代码。',
        },
        repositoryUrl: 'https://github.com/md-research-archive/hyperbolic-rigidity',
        snippet: `import sympy as sp

def verify_fefferman_graham_cancellation():
    r, H0, K0 = sp.symbols('r H0 K0', real=True, positive=True)
    # Induced area density along collar coordinate r near conformal infinity
    density = (1 / r**2) * (1 - sp.Rational(1, 2) * H0**2 * r**2 + K0 * r**2)
    expanded = sp.series(density, r, 0, 2).removeO()
    integral_div = sp.integrate(expanded, r)
    return sp.simplify(expanded), sp.simplify(integral_div)

if __name__ == "__main__":
    exp_term, antideriv = verify_fefferman_graham_cancellation()
    print("Density expansion:", exp_term)
    print("Collar antiderivative:", antideriv)`,
      },
      paperPdfUrl: 'https://zenodo.org/records/0000002',
      preprintUrl: 'https://arxiv.org/abs/2606.00002',
      doi: '10.5281/zenodo.2026002',
      arxivId: '2606.00002',
      venue: {
        en: 'Journal of Geometric Analysis Archive · Vol. 36',
        zh: '几何分析研究归档 · 第 36 卷',
      },
    }),

    withProvenance({
      id: 'work-lean-proof-certs-2026',
      slug: 'machine-checked-termination-invariants-higher-order-rewriting',
      accessionNumber: 'ACC. 2026.03',
      title: {
        en: 'Machine-Checked Termination Invariants for Dependent Higher-Order Rewriting',
        zh: '依赖类型高阶重写系统的机器可验证终止不变量',
      },
      subtitle: {
        en: 'A constructive Lean 4 formalization of recursive path orders with proof-irrelevant certificates',
        zh: '带证明无关证书的递归路径序构造性 Lean 4 形式化',
      },
      category: {
        en: 'Formal Verification',
        zh: '形式化验证',
      },
      categorySlug: 'formal-verification',
      status: 'formalized',
      authors: ['M. D.'],
      authorOrcid: '0009-0000-0000-0000',
      firstPublicDate: '2026-04-22',
      lastUpdatedDate: '2026-09-30',
      version: 'v3.0',
      license: 'MIT / CC BY 4.0',
      coverImage: '/src/assets/images/exhibit_proof_architecture_1795935195431.jpg',
      coverAspect: '1:1',
      coverCaption: {
        en: 'Plate III — Copperplate lattice etching symbolizing stratified ordinal induction trees.',
        zh: '图版 III — 象征分层序数归纳树的铜版几何格点蚀刻。',
      },
      keywords: {
        en: ['Lean 4', 'Formal Verification', 'Higher-Order Rewriting', 'Well-Founded Induction', 'Type Theory'],
        zh: ['Lean 4', '形式化验证', '高阶重写', '良基归纳', '类型论'],
      },
      abstract: {
        en: 'We present a complete, axiom-free Lean 4 formalization of computable termination certificates for dependent higher-order term rewriting systems. By decoupling syntactic precedence checks from semantic reducibility candidates, our kernel verifies strong normalization in linear certificate size without invoking classical choice.',
        zh: '本文提出了一套无额外公理的依赖类型高阶项重写系统可计算终止证书 Lean 4 完整形式化方案。通过将语法优先级检查与语义可约候选集解耦，内核无需经典选择公理即可在线性证书规模内验证强规范化性质。',
      },
      background: {
        en: 'Proof assistants increasingly rely on custom rewrite rules to accelerate equational reasoning, yet unchecked user rules can break logical soundness by introducing non-terminating reduction cycles. Existing formalizations either restrict to first-order terms or require heavyweight semantic annotations.',
        zh: '证明辅助工具日益依赖自定义重写规则以加速等式推理，但未经检验的规则可能引入非终止归约环路从而破坏逻辑可靠性。现有形式化方案大多局限于一阶项，或依赖沉重的语义标注。',
      },
      coreResults: [
        {
          en: 'Soundness Theorem (Zero Custom Axioms): Every accepted HORPO certificate implies strong normalization of the induced β-R reduction relation, verified cleanly against Lean 4 standard kernel.',
          zh: '可靠性定理（零自定义公理）：每一个通过检验的 HORPO 证书都严格蕴含诱导 β-R 归约关系的强规范化，已通过 Lean 4 标准内核零公理检验。',
        },
        {
          en: 'Linear Certificate Complexity: Verification time scales linearly in proof-tree size, achieving 14× speedup over tactic-level well-foundedness scripts.',
          zh: '线性证书复杂度：验证时间随证明树规模呈线性增长，相较策略级良基脚本提速 14 倍。',
        },
      ],
      featuredEquationLatex: String.raw`\forall\, t \in \Lambda_{\Pi},\quad \operatorname{Check}(\mathcal{C}, \mathcal{R}) = \mathsf{true} \;\Longrightarrow\; \mathsf{Acc}\!\left(\succ_{\beta \cup \mathcal{R}},\, t\right)`,
      formulas: [
        {
          id: 'l1',
          label: { en: 'Eq. (1) — Soundness Implication', zh: '式 (1) — 证书可靠性蕴含式' },
          latex: String.raw`\forall\, t \in \Lambda_{\Pi},\quad \operatorname{Check}(\mathcal{C}, \mathcal{R}) = \mathsf{true} \;\Longrightarrow\; \mathsf{Acc}\!\left(\succ_{\beta \cup \mathcal{R}},\, t\right)`,
          explanation: {
            en: 'Reflective soundness guarantee: boolean certificate acceptance implies accessibility in the combined reduction relation.',
            zh: '反射可靠性保证：布尔证书检验通过即严格蕴含组合归约关系下的可达性（强规范化）。',
          },
        },
      ],
      proofSummary: {
        en: 'Using Tait–Girard reducibility candidates indexed by stratified universe levels, we prove that multiset and lexicographic status extensions preserve computability under dependent substitution.',
        zh: '采用按分层宇宙等级索引的 Tait–Girard 可约候选集，证明了多重集与字典序状态扩展在依赖替换下保持可计算性。',
      },
      proofSteps: [
        {
          id: 'lps1',
          title: { en: 'Definition 3.1 — Stratified Computability Predicate', zh: '定义 3.1 — 分层可计算谓词' },
          statement: {
            en: 'Define Red(τ) inductively on type structure with closure under neutral terms and head expansion.',
            zh: '对类型结构递归定义 Red(τ)，保证其在中性项与首部展开下封闭。',
          },
          detail: {
            en: 'Careful separation of Prop-level accessibility witnesses from Type-level certificate trees ensures full kernel proof irrelevance.',
            zh: '将 Prop 层级的可达性见证与 Type 层级的证书树严格分离，从而确保内核级别的证明无关性。',
          },
        },
      ],
      codeArtifact: {
        language: 'lean',
        filename: 'TerminationCert.lean',
        description: {
          en: 'Core Lean 4 kernel theorem establishing well-founded accessibility from a checked precedence order.',
          zh: '从已验证优先级序导出良基可达性的 Lean 4 核心内核定理。',
        },
        repositoryUrl: 'https://github.com/md-research-archive/lean4-horpo-cert',
        snippet: `inductive Term : Type where
  | var : Nat → Term
  | app : Term → Term → Term
  | sym : Nat → List Term → Term

structure Precedence where
  rank : Nat → Nat
  strictMono : ∀ a b, rank a < rank b → a ≠ b

/-- Reflective soundness theorem verified with zero additional axioms. -/
theorem cert_implies_strong_normalization
    (P : Precedence) (R : Term → Term → Prop)
    (hCert : ∀ s t, R s t → P.rank (headSym t) < P.rank (headSym s)) :
    WellFounded (fun t s => R s t) := by
  refine Subrelation.wf (r := InvImage (· < ·) (fun u => P.rank (headSym u))) ?_ ?_
  · intro t s hR
    exact hCert s t hR
  · exact InvImage.wf _ Nat.lt_wfRel.wf`,
      },
      paperPdfUrl: 'https://zenodo.org/records/0000003',
      preprintUrl: 'https://arxiv.org/abs/2604.00003',
      doi: '10.5281/zenodo.2026003',
      arxivId: '2604.00003',
      venue: {
        en: 'Formalized Mathematics Archive · Lean 4.14',
        zh: '形式化数学归档 · Lean 4.14',
      },
    }),

    withProvenance({
      id: 'work-entropy-geodesics-2025',
      slug: 'wasserstein-fisher-rao-geodesic-contraction',
      accessionNumber: 'ACC. 2025.04',
      title: {
        en: 'Sharp Contraction Rates for Fisher–Rao–Wasserstein Entropy Flows',
        zh: 'Fisher–Rao–Wasserstein 熵流的锐利压缩速率',
      },
      subtitle: {
        en: 'Geodesic convexity on statistical manifolds with unbalanced mass transport',
        zh: '非平衡质量传输下统计流形的测地凸性分析',
      },
      category: {
        en: 'Information Geometry',
        zh: '信息几何',
      },
      categorySlug: 'information-geometry',
      status: 'published',
      authors: ['M. D.'],
      authorOrcid: '0009-0000-0000-0000',
      firstPublicDate: '2025-11-19',
      lastUpdatedDate: '2026-05-14',
      version: 'v2.0',
      license: 'CC BY 4.0',
      coverImage: '/src/assets/images/exhibit_entropy_geometry_1795935197109.jpg',
      coverAspect: '3:4',
      coverCaption: {
        en: 'Plate IV — Relief study of geodesic divergence trajectories across an information manifold.',
        zh: '图版 IV — 信息流形上测地散度轨线的浅浮雕视觉研究。',
      },
      keywords: {
        en: ['Optimal Transport', 'Information Geometry', 'Fisher-Rao Metric', 'Gradient Flows', 'Log-Sobolev Inequality'],
        zh: ['最优传输', '信息几何', 'Fisher-Rao 度量', '梯度流', '对数索伯列夫不等式'],
      },
      abstract: {
        en: 'We derive sharp exponential convergence rates for hybrid Wasserstein–Fisher–Rao gradient flows minimizing relative entropy under non-log-concave potentials. By decomposing the Hessian along transport and birth-death directions, we obtain a closed-form spectral condition governing global convergence independent of ambient dimension.',
        zh: '本文针对非对数凹势能下极小化相对熵的混合 Wasserstein–Fisher–Rao 梯度流，导出了锐利指数收敛速率。通过沿传输方向与生灭方向分解海森算子，得到了与环境维度无关的全局收敛闭式谱条件。',
      },
      background: {
        en: 'Pure Wasserstein gradient flows stall exponentially in multi-modal energy landscapes due to metastability barriers. Adding a Fisher–Rao reaction term enables direct mass teleportation between separated modes, yet sharp quantitative rates balancing both geometries have remained open for general non-convex potentials.',
        zh: '纯 Wasserstein 梯度流在多模态能量景观中常因亚稳态势垒而呈现指数级停滞。引入 Fisher–Rao 反应项允许质量在分离模态间直接跃迁，但在一般非凸势能下刻画两种几何的精确平衡速率此前尚属开放问题。',
      },
      coreResults: [
        {
          en: 'Theorem 4.1 (Dimension-Free Entropy Contraction): Along the WFR flow with reaction weight α > 0, the Kullback–Leibler divergence decays at rate exp(−2(λ_W + α λ_FR)t).',
          zh: '定理 4.1（维度无关熵压缩）：在反应权重 α > 0 的 WFR 流下，KL 散度以 exp(−2(λ_W + α λ_FR)t) 的锐利速率指数衰减。',
        },
        {
          en: 'Theorem 4.2 (Barrier Bypass Bound): When mode separation exceeds R, Fisher–Rao coupling reduces mixing time from O(exp(R²)) to O(α⁻¹ log(1/ε)).',
          zh: '定理 4.2（势垒跃迁界）：当模态间距超过 R 时，Fisher–Rao 耦合将混合时间从 O(exp(R²)) 降至 O(α⁻¹ log(1/ε))。',
        },
      ],
      featuredEquationLatex: String.raw`\partial_t \rho_t = \nabla \cdot \!\left(\rho_t \nabla \frac{\delta \mathcal{F}}{\delta \rho}\right) - \alpha\,\rho_t \!\left(\frac{\delta \mathcal{F}}{\delta \rho} - \int \frac{\delta \mathcal{F}}{\delta \rho}\,d\rho_t\right)`,
      formulas: [
        {
          id: 'e1',
          label: { en: 'Eq. (1) — Hybrid WFR Evolution PDE', zh: '式 (1) — 混合 WFR 演化偏微分方程' },
          latex: String.raw`\partial_t \rho_t = \nabla \cdot \!\left(\rho_t \nabla \frac{\delta \mathcal{F}}{\delta \rho}\right) - \alpha\,\rho_t \!\left(\frac{\delta \mathcal{F}}{\delta \rho} - \int \frac{\delta \mathcal{F}}{\delta \rho}\,d\rho_t\right)`,
          explanation: {
            en: 'Coupled Fokker–Planck transport and replicator birth-death dynamics on the probability simplex.',
            zh: '概率单纯形上耦合的 Fokker–Planck 传输与复制子生灭动力学。',
          },
        },
        {
          id: 'e2',
          label: { en: 'Eq. (2) — Entropy Dissipation Identity', zh: '式 (2) — 熵耗散恒等式' },
          latex: String.raw`-\frac{d}{dt}\operatorname{KL}(\rho_t \,\|\, \pi) = \mathcal{I}(\rho_t \,\|\, \pi) + \alpha\,\operatorname{Var}_{\rho_t}\!\left(\ln \frac{d\rho_t}{d\pi}\right)`,
          explanation: {
            en: 'Exact decomposition of dissipation into Fisher information plus weighted log-density variance.',
            zh: '熵耗散精确分解为 Fisher 信息与加权对数密度方差之和。',
          },
        },
      ],
      proofSummary: {
        en: 'Using Otto calculus on the spherical Hellinger–Kantorovich metric space, we compute the second variation of relative entropy and invoke a modified Bakry–Émery criterion combining transport curvature with Poincaré variance bounds.',
        zh: '在球面 Hellinger–Kantorovich 度量空间上运用 Otto 微积分计算相对熵的二阶变分，并结合传输曲率与庞加莱方差界建立修正 Bakry–Émery 判据。',
      },
      proofSteps: [
        {
          id: 'eps1',
          title: { en: 'Lemma 4.1 — Orthogonal Dissipation Splitting', zh: '引理 4.1 — 正交耗散分裂' },
          statement: {
            en: 'The Wasserstein and Fisher–Rao tangent perturbations contribute non-negatively and additively to entropy dissipation.',
            zh: 'Wasserstein 切扰动与 Fisher–Rao 切扰动对熵耗散呈非负可加贡献。',
          },
          detail: {
            en: 'Integrating by parts against the centered log-likelihood potential decouples spatial gradient energy from global mass reweighting variance.',
            zh: '对中心化对数似然势进行分部积分，可将空间梯度能量与全局质量重赋权方差完全解耦。',
          },
        },
      ],
      codeArtifact: {
        language: 'python',
        filename: 'wfr_contraction_sim.py',
        description: {
          en: '1D bimodal numerical solver comparing pure Wasserstein vs. hybrid WFR KL-divergence decay.',
          zh: '对比纯 Wasserstein 流与混合 WFR 流在双峰势能下 KL 散度衰减的一维数值验证代码。',
        },
        repositoryUrl: 'https://github.com/md-research-archive/wfr-entropy-flows',
        snippet: `import numpy as np

def kl_divergence(rho: np.ndarray, pi: np.ndarray, dx: float) -> float:
    mask = rho > 1e-15
    return float(np.sum(rho[mask] * np.log(rho[mask] / pi[mask])) * dx)

def step_wfr_reaction(rho: np.ndarray, pi: np.ndarray, alpha: float, dt: float, dx: float) -> np.ndarray:
    """Explicit Fisher-Rao multiplicative mass-reweighting step preserving unit mass."""
    log_ratio = np.log(np.maximum(rho, 1e-15) / np.maximum(pi, 1e-15))
    mean_lr = np.sum(rho * log_ratio) * dx
    updated = rho * np.exp(-alpha * dt * (log_ratio - mean_lr))
    return updated / (np.sum(updated) * dx)`,
      },
      paperPdfUrl: 'https://zenodo.org/records/0000004',
      preprintUrl: 'https://arxiv.org/abs/2511.00004',
      doi: '10.5281/zenodo.2025004',
      arxivId: '2511.00004',
      venue: {
        en: 'Information Geometry Monograph · 2025',
        zh: '信息几何专论归档 · 2025',
      },
    }),

    withProvenance({
      id: 'work-tensor-contraction-2025',
      slug: 'subexponential-treewidth-bounds-sparse-tensor-networks',
      accessionNumber: 'ACC. 2025.05',
      title: {
        en: 'Subexponential Contraction Complexity of Geometrically Local Tensor Networks',
        zh: '几何局域张量网络的次指数收缩复杂度界',
      },
      subtitle: {
        en: 'Balanced separator hierarchies and entanglement-aware rank truncation guarantees',
        zh: '平衡分离器层次结构与纠缠感知秩截断误差保证',
      },
      category: {
        en: 'Algorithmic Theory',
        zh: '算法理论',
      },
      categorySlug: 'algorithmic-theory',
      status: 'working-paper',
      authors: ['M. D.'],
      authorOrcid: '0009-0000-0000-0000',
      firstPublicDate: '2025-08-11',
      lastUpdatedDate: '2026-07-09',
      version: 'v1.6',
      license: 'CC BY 4.0',
      coverImage: '/src/assets/images/exhibit_quantum_tensor_1795935195757.jpg',
      coverAspect: '4:3',
      coverCaption: {
        en: 'Plate V — Optical glass polyhedral network illustrating multi-index tensor contraction topology.',
        zh: '图版 V — 阐释多指标张量收缩拓扑结构的磨砂光学玻璃多面体网络。',
      },
      keywords: {
        en: ['Tensor Networks', 'Treewidth', 'Approximation Algorithms', 'Quantum Complexity', 'Graph Separators'],
        zh: ['张量网络', '树宽', '近似算法', '量子复杂性', '图分离器'],
      },
      abstract: {
        en: 'We construct a deterministic contraction ordering algorithm for d-dimensional geometrically local tensor networks with bounded entanglement entropy across hyperplanes. The algorithm achieves verifiable ε-accurate contraction in subexponential time while providing an a posteriori error certificate.',
        zh: '针对超平面纠缠熵有界的 d 维几何局域张量网络，本文构造了一种确定性收缩排序算法。该算法在次指数时间内实现可验证的 ε 精度收缩，并输出严格的后验误差证书。',
      },
      background: {
        en: 'Exact contraction of arbitrary 2D and 3D tensor networks is #P-hard in the worst case. However, physically realizable states obey area-law entanglement scaling, enabling low-rank singular value truncation if contraction schedules avoid inflating intermediate bond frontiers.',
        zh: '任意二维与三维张量网络的精确收缩在最坏情形下为 #P-难问题。然而物理可实现态通常服从面积律纠缠标度，只要收缩调度避免膨胀中间键前沿，即可通过低秩奇异值截断高效逼近。',
      },
      coreResults: [
        {
          en: 'Theorem 5.1 (Area-Law Contraction Bound): Under boundary entanglement S(∂A) ≤ c|∂A|^{1−δ}, approximate contraction to Frobenius error ε runs in time exp(O(N^{(d−1)/d · (1−δ)} log(N/ε))).',
          zh: '定理 5.1（面积律收缩界）：在边界纠缠满足 S(∂A) ≤ c|∂A|^{1−δ} 条件下，达到 Frobenius 误差 ε 的近似收缩耗时为 exp(O(N^{(d−1)/d · (1−δ)} log(N/ε)))。',
        },
      ],
      featuredEquationLatex: String.raw`\bigl\|\mathcal{T}_{\mathrm{exact}} - \widehat{\mathcal{T}}_{\chi}\bigr\|_{F} \le \sum_{e \in E_{\mathrm{tree}}} \left(\sum_{j > \chi_e} \sigma_{e,j}^{2}\right)^{1/2} \le \varepsilon`,
      formulas: [
        {
          id: 't1',
          label: { en: 'Eq. (1) — Cumulative Truncation Error Certificate', zh: '式 (1) — 累积截断误差证书' },
          latex: String.raw`\bigl\|\mathcal{T}_{\mathrm{exact}} - \widehat{\mathcal{T}}_{\chi}\bigr\|_{F} \le \sum_{e \in E_{\mathrm{tree}}} \left(\sum_{j > \chi_e} \sigma_{e,j}^{2}\right)^{1/2} \le \varepsilon`,
          explanation: {
            en: 'Global Frobenius error rigorously bounded by the sum of discarded singular value tails across the contraction tree.',
            zh: '全局 Frobenius 误差由收缩树上所有被丢弃奇异值尾部的平方和根严格上界控制。',
          },
        },
      ],
      proofSummary: {
        en: 'We recursively partition the interaction graph using balanced Lipton–Tarjan-style geometric separators and bound error propagation through isometric canonicalization along each contraction edge.',
        zh: '利用平衡几何分离器对相互作用图进行递归划分，并通过沿每条收缩边的等距规范化严格控制截断误差的传播。',
      },
      proofSteps: [
        {
          id: 'tps1',
          title: { en: 'Proposition 5.1 — Isometric Error Additivity', zh: '命题 5.1 — 等距误差可加性' },
          statement: {
            en: 'Canonical QR orthogonalization ensures each local SVD truncation adds linearly to total norm error.',
            zh: '规范 QR 正交化保证每次局部 SVD 截断对总范数误差呈线性叠加。',
          },
          detail: {
            en: 'Because intermediate factors remain isometric toward the root, triangle inequality yields a direct computable error certificate at runtime.',
            zh: '由于中间因子朝向根节点保持等距性，三角不等式在运行时直接给出可计算的误差证书。',
          },
        },
      ],
      codeArtifact: {
        language: 'python',
        filename: 'svd_error_certificate.py',
        description: {
          en: 'Adaptive SVD bond truncation with strict Frobenius tail error accounting.',
          zh: '带严格 Frobenius 尾部误差记账的自适应 SVD 键截断算法。',
        },
        repositoryUrl: 'https://github.com/md-research-archive/tensor-contraction-bounds',
        snippet: `import numpy as np

def certified_svd_truncate(matrix: np.ndarray, tol: float):
    """Truncate singular values while guaranteeing Frobenius error <= tol."""
    u, s, vt = np.linalg.svd(matrix, full_matrices=False)
    tail_sq = np.cumsum(s[::-1] ** 2)[::-1]
    keep = len(s)
    for k in range(1, len(s)):
        if np.sqrt(tail_sq[k]) <= tol:
            keep = k
            break
    err = float(np.sqrt(np.sum(s[keep:] ** 2)))
    return u[:, :keep] * s[:keep], vt[:keep, :], err`,
      },
      paperPdfUrl: 'https://zenodo.org/records/0000005',
      preprintUrl: 'https://arxiv.org/abs/2508.00005',
      doi: '10.5281/zenodo.2025005',
      arxivId: '2508.00005',
      venue: {
        en: 'Working Paper · Computational Complexity',
        zh: '工作论文 · 计算复杂性',
      },
    }),

    withProvenance({
      id: 'work-aperiodic-tiling-2025',
      slug: 'cohomological-invariants-aperiodic-substitution-tilings',
      accessionNumber: 'ACC. 2025.06',
      title: {
        en: 'Cohomological Invariants and Local Matching Rules for Aperiodic Substitution Tilings',
        zh: '非周期替换铺砌的上同调不变量与局部匹配规则',
      },
      subtitle: {
        en: 'Čech cohomology ranks and algorithmic decidability of finite-atlas forcing',
        zh: 'Čech 上同调秩与有限图册强制性的算法可判定性',
      },
      category: {
        en: 'Combinatorics & Topology',
        zh: '组合与拓扑',
      },
      categorySlug: 'combinatorics-topology',
      status: 'published',
      authors: ['M. D.'],
      authorOrcid: '0009-0000-0000-0000',
      firstPublicDate: '2025-03-27',
      lastUpdatedDate: '2026-01-18',
      version: 'v1.2',
      license: 'CC BY 4.0',
      coverImage: '/src/assets/images/exhibit_combinatorial_mosaic_1795935196356.jpg',
      coverAspect: '16:9',
      coverCaption: {
        en: 'Plate VI — Aperiodic rhomboid stone tessellation illustrating hierarchical inflation symmetry.',
        zh: '图版 VI — 展示分层膨胀对称性的非周期菱形石材铺砌。',
      },
      keywords: {
        en: ['Aperiodic Tilings', 'Čech Cohomology', 'Substitution Systems', 'Symbolic Dynamics', 'Combinatorial Topology'],
        zh: ['非周期铺砌', 'Čech 上同调', '替换系统', '符号动力学', '组合拓扑'],
      },
      abstract: {
        en: 'We introduce a computable cohomological obstruction characterizing when a two-dimensional stone-inflation substitution tiling admits finite local matching rules without auxiliary decorations. Our algorithm computes the first Anderson–Putnam Čech cohomology group directly from collared tile transition matrices.',
        zh: '本文提出了一种可计算的上同调障碍，用以刻画二维替换铺砌在无需额外装饰的条件下何时容许有限局部匹配规则。所给算法直接从领口瓦片转移矩阵计算第一 Anderson–Putnam Čech 上同调群。',
      },
      background: {
        en: 'Aperiodic order sits at the crossroads of discrete geometry, quasicrystal physics, and symbolic dynamics. Determining whether a given substitution system can be enforced purely by finite-radius local matching rules remains subtle when boundary collisions produce torsion in the tiling space cohomology.',
        zh: '非周期序位于离散几何、准晶物理与符号动力学的交汇处。当边界碰撞在铺砌空间上同调中诱发挠子群时，判定给定替换系统能否仅由有限半径局部匹配规则强制生成极具挑战性。',
      },
      coreResults: [
        {
          en: 'Theorem 6.1 (Decidable Matching Obstruction): Finite undecorated matching rules exist only if the boundary-collision torsion subgroup annihilates the Perron–Frobenius inflation cokernel.',
          zh: '定理 6.1（可判定匹配障碍）：无装饰有限局部匹配规则存在的一个必要条件是边界碰撞挠子群零化 Perron–Frobenius 膨胀余核。',
        },
      ],
      featuredEquationLatex: String.raw`\check{H}^{k}\!\left(\Omega_{\sigma}; \mathbb{Z}\right) \;\cong\; \varinjlim \Bigl( H^{k}(\Gamma_{\mathrm{AP}}) \xrightarrow{\;\sigma^{*}\;} H^{k}(\Gamma_{\mathrm{AP}}) \Bigr)`,
      formulas: [
        {
          id: 'c1',
          label: { en: 'Eq. (1) — Direct Limit Cohomology Representation', zh: '式 (1) — 上同调正向极限表示' },
          latex: String.raw`\check{H}^{k}\!\left(\Omega_{\sigma}; \mathbb{Z}\right) \;\cong\; \varinjlim \Bigl( H^{k}(\Gamma_{\mathrm{AP}}) \xrightarrow{\;\sigma^{*}\;} H^{k}(\Gamma_{\mathrm{AP}}) \Bigr)`,
          explanation: {
            en: 'Anderson–Putnam inverse limit duality expressing tiling space Čech cohomology as the direct limit of substitution action on the collared complex.',
            zh: 'Anderson–Putnam 逆向极限对偶，将铺砌空间的 Čech 上同调表示为替换映射在领口复形上的正向极限。',
          },
        },
      ],
      proofSummary: {
        en: 'By constructing the collared CW-complex of radius-1 patches and computing Smith normal forms of the induced cellular boundary maps, we isolate torsion invariants preserved under inflation.',
        zh: '通过构造半径为 1 的领口 CW-复形并计算诱导胞腔边界映射的史密斯标准型，分离出在膨胀操作下保持不变的挠不变量。',
      },
      proofSteps: [
        {
          id: 'cps1',
          title: { en: 'Step 1 — Collared Complex Cellularization', zh: '步骤 1 — 领口复形胞腔化' },
          statement: {
            en: 'Represent every legal patch of radius 1 as a 2-cell with oriented edge identifications.',
            zh: '将所有合法的 1-半径瓦片块表示为带定向边粘合的二维胞腔。',
          },
          detail: {
            en: 'Forces the border-forcing property after a single substitution step, guaranteeing exact topological conjugacy to the inverse limit.',
            zh: '在单步替换后即可强制满足边界强制性质，保证与逆向极限空间的精确拓扑共轭。',
          },
        },
      ],
      codeArtifact: {
        language: 'python',
        filename: 'substitution_cohomology.py',
        description: {
          en: 'Computes the Perron–Frobenius eigenvalue and integer rank invariants of a 2D substitution matrix.',
          zh: '计算二维替换矩阵的 Perron–Frobenius 特征值与整数秩不变量。',
        },
        repositoryUrl: 'https://github.com/md-research-archive/aperiodic-cohomology',
        snippet: `import numpy as np

def inflation_invariants(sub_matrix: np.ndarray) -> dict:
    """Compute dominant Perron-Frobenius inflation factor and determinant."""
    eigvals = np.linalg.eigvals(sub_matrix)
    pf = float(np.max(np.abs(eigvals)))
    det = int(round(np.linalg.det(sub_matrix)))
    return {
        "perron_frobenius_factor": pf,
        "determinant": det,
        "unimodular": abs(det) == 1,
    }

if __name__ == "__main__":
    # Penrose-type Fibonacci inflation matrix
    M = np.array([[2, 1], [1, 1]], dtype=float)
    print(inflation_invariants(M))`,
      },
      paperPdfUrl: 'https://zenodo.org/records/0000006',
      preprintUrl: 'https://arxiv.org/abs/2503.00006',
      doi: '10.5281/zenodo.2025006',
      arxivId: '2503.00006',
      venue: {
        en: 'Discrete & Combinatorial Topology · Monograph',
        zh: '离散与组合拓扑专论归档',
      },
    }),
  ];

  return {
    schemaVersion: '1.0.0',
    updatedAt: '2026-11-28T00:00:00Z',
    profile: {
      displayName: {
        en: 'M. D.',
        zh: 'M. D.',
      },
      monogram: 'M. D.',
      roleTitle: {
        en: 'Independent Scholar · Mathematical & Computational Research',
        zh: '独立学者 · 数学与计算理论研究',
      },
      affiliation: {
        en: 'Independent Academic Archive',
        zh: '独立学术档案库',
      },
      bio: {
        en: 'A curated digital exhibition hall preserving original monographs, formal proofs, mathematical formulations, and reproducible verification artifacts—engineered for permanent priority attribution, academic indexing, and transparent AI retrieval.',
        zh: '一座面向长期公开运营的个人学术成果数字展览馆，系统陈列原创专论、形式化证明、数学公式与可复现验证代码，兼顾原创首发时间归属、个人隐私保护与学术及 AI 平台的高质量检索收录。',
      },
      privacyStatement: {
        en: 'Privacy-Minimized Academic Identity: Only scholarly pseudonym, ORCID, and cryptographic first-disclosure hashes are published. Personal contact details and non-academic identifiers are strictly omitted.',
        zh: '隐私最小化原则：本站仅公开必要学术署名、ORCID 标识与首发时间哈希存证，不披露任何个人隐私或非学术身份信息。',
      },
      orcid: '0009-0000-0000-0000',
      publicContactNote: {
        en: 'Academic correspondence via ORCID / Repository Issues',
        zh: '学术交流请通过 ORCID 或开源验证仓库议题联系',
      },
      researchDomains: {
        en: ['Spectral Analysis', 'Differential Geometry', 'Formal Verification', 'Information Geometry', 'Algorithmic Theory'],
        zh: ['谱分析', '微分几何', '形式化验证', '信息几何', '算法理论'],
      },
      externalProfiles: {
        orcidUrl: 'https://orcid.org/0009-0000-0000-0000',
        googleScholarUrl: 'https://scholar.google.com/',
        openAlexUrl: 'https://openalex.org/',
        semanticScholarUrl: 'https://www.semanticscholar.org/',
        githubUrl: 'https://github.com/md-research-archive',
        zenodoUrl: 'https://zenodo.org/',
      },
      driveFolders: {
        worksFolderId: '',
        reportFolderId: '',
      },
      reportSummaryNotes: {
        lastSyncedAt: '',
        sourceFileName: '',
        excerpts: [
          'Serve complete server-rendered HTML with Highwire Press (citation_*) and Dublin Core (DC.*) meta tags on every independent work URL for Google Scholar inclusion.',
          'Embed Schema.org ScholarlyArticle + Person JSON-LD graphs with ORCID sameAs and explicit first-public-disclosure timestamps.',
          'Expose /llms.txt, /llms-full.txt, per-work /works/:slug.md Markdown endpoints, /sitemap.xml with bilingual hreflang alternates, and an AI-welcoming /robots.txt.',
          'Provide downloadable BibTeX, RIS, CSL-JSON, Atom XML feed, and CITATION.cff alongside cryptographic SHA-256 originality fingerprints.',
        ],
      },
    },
    works,
  };
}
