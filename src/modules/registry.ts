import type { MathModuleContract } from '../types/curriculum'
import { SpanDotDualityModule } from './linear-transform/SpanDotDualityModule'
import { LinearTransformModule } from './linear-transform/LinearTransformModule'
import { CrossProduct3DModule } from './linear-transform/CrossProduct3DModule'
import { ChangeOfBasisModule } from './linear-transform/ChangeOfBasisModule'
import { GramSchmidtModule } from './linear-transform/GramSchmidtModule'
import { EigenQuadraticModule } from './eigen-quadratic/EigenQuadraticModule'
import { SubspacesLeastSquaresModule } from './linear-core/SubspacesLeastSquaresModule'
import { JordanCayleyHamiltonModule } from './linear-core/JordanCayleyHamiltonModule'
import { LimitsEpsilonDeltaModule } from './calculus-studio/LimitsEpsilonDeltaModule'
import { DerivativeGeometryModule } from './calculus-studio/DerivativeGeometryModule'
import { FundamentalTheoremModule } from './calculus-studio/FundamentalTheoremModule'
import { CalculusStudioModule } from './calculus-studio/CalculusStudioModule'
import { MultivariableJacobianModule } from './calculus-studio/MultivariableJacobianModule'
import { ContourIntegralModule } from './contour-integral/ContourIntegralModule'
import { GradientDescentModule } from './gradient-descent/GradientDescentModule'
import { Calculus3Module } from './courses/Calculus3Module'
import { DiscreteMathModule } from './courses/DiscreteMathModule'
import { ProbStatsModule } from './courses/ProbStatsModule'
import { AbstractAlgebraModule } from './courses/AbstractAlgebraModule'
import { NumericalAnalysisModule } from './courses/NumericalAnalysisModule'
import { FunctionalAnalysisModule } from './courses/FunctionalAnalysisModule'
import { NumericalMethodsModule } from './courses/NumericalMethodsModule'
import { OptimalControlModule } from './courses/OptimalControlModule'
import { CombinatorialOptModule } from './courses/CombinatorialOptModule'
import { PdeModule } from './courses/PdeModule'
import { ModelingSimModule } from './courses/ModelingSimModule'
import { TimeSeriesModule } from './courses/TimeSeriesModule'
import { QueueingModule } from './courses/QueueingModule'
import { MonteCarloModule } from './courses/MonteCarloModule'
import { ComplexAnalysisModule } from './courses/ComplexAnalysisModule'

// New Year 1-2 deep interactive labs & visualizers
import { PartialFractionsModule } from './calculus-core/PartialFractionsModule'
import { IntegrationTechniquesModule } from './calculus-core/IntegrationTechniquesModule'
import { TrigSubstitutionModule } from './calculus-core/TrigSubstitutionModule'
import { LHopitalModule } from './calculus-core/LHopitalModule'
import { InfinitesimalsLimitsModule } from './calculus-core/InfinitesimalsLimitsModule'
import { LeibnizHigherDerivativesModule } from './calculus-core/LeibnizHigherDerivativesModule'
import { ImplicitFunctionTheoremModule } from './calculus-core/ImplicitFunctionTheoremModule'
import { MvtCurveSketchingModule } from './calculus-core/MvtCurveSketchingModule'
import { WeierstrassReductionModule } from './calculus-core/WeierstrassReductionModule'
import { ImproperIntegralsModule } from './calculus-core/ImproperIntegralsModule'
import { TaylorMaclaurinModule } from './calculus-core/TaylorMaclaurinModule'
import { ParametricPolarCurvatureModule } from './calculus-core/ParametricPolarCurvatureModule'
import { SequencesCauchyModule } from './calculus-core/SequencesCauchyModule'

import { GaussianRrefModule } from './linear-core/GaussianRrefModule'
import { DeterminantsCramerModule } from './linear-core/DeterminantsCramerModule'
import { SvdGeometryModule } from './linear-core/SvdGeometryModule'
import { ComplexNumbersModule } from './linear-core/ComplexNumbersModule'
import { SetsMappingsBijectionsModule } from './linear-core/SetsMappingsBijectionsModule'
import { VectorSpacesSubspacesModule } from './linear-core/VectorSpacesSubspacesModule'
import { EuclideanInnerProductModule } from './linear-core/EuclideanInnerProductModule'
import { OrthogonalProjectionComplementModule } from './linear-core/OrthogonalProjectionComplementModule'
import { SpectralOrthogonalDiagModule } from './linear-core/SpectralOrthogonalDiagModule'
import { BilinearFormsInertiaModule } from './linear-core/BilinearFormsInertiaModule'
import { DualSpaceAnnihilatorModule } from './linear-core/DualSpaceAnnihilatorModule'
import { MatrixNormsConditioningModule } from './linear-core/MatrixNormsConditioningModule'
import { OrthogonalGroupRotationsModule } from './linear-core/OrthogonalGroupRotationsModule'
import { LuCholeskyDecompModule } from './linear-core/LuCholeskyDecompModule'

import { MultivariableLimitsModule } from './calculus2-core/MultivariableLimitsModule'
import { PartialDerivatives3DModule } from './calculus2-core/PartialDerivatives3DModule'
import { HigherOrderPartialsModule } from './calculus2-core/HigherOrderPartialsModule'
import { ChainRuleImplicitModule } from './calculus2-core/ChainRuleImplicitModule'
import { HessianExtremaModule } from './calculus2-core/HessianExtremaModule'
import { SurfaceIntegralsFluxModule } from './calculus2-core/SurfaceIntegralsFluxModule'
import { GradientTangentPlaneModule } from './calculus2-core/GradientTangentPlaneModule'
import { LagrangeMultipliersModule } from './calculus2-core/LagrangeMultipliersModule'
import { MultipleIntegralsModule } from './calculus2-core/MultipleIntegralsModule'
import { TripleIntegralsModule } from './calculus2-core/TripleIntegralsModule'
import { PotentialCurlDivModule } from './calculus2-core/PotentialCurlDivModule'
import { LeibnizIntegralRuleModule } from './calculus2-core/LeibnizIntegralRuleModule'
import { BanachFixedPointModule } from './calculus2-core/BanachFixedPointModule'
import { VectorCalculusTheoremsModule } from './calculus2-core/VectorCalculusTheoremsModule'

import { SeriesConvergenceModule } from './calculus3-core/SeriesConvergenceModule'
import { UniformConvergenceModule } from './calculus3-core/UniformConvergenceModule'
import { FirstOrderOdeModule } from './calculus3-core/FirstOrderOdeModule'
import { OdeMethodsLabModule } from './calculus3-core/OdeMethodsLabModule'
import { SecondOrderOdeModule } from './calculus3-core/SecondOrderOdeModule'
import { NonHomogeneousOdeModule } from './calculus3-core/NonHomogeneousOdeModule'
import { OdeSystemsPhaseModule } from './calculus3-core/OdeSystemsPhaseModule'
import { LaplaceTransformModule } from './calculus3-core/LaplaceTransformModule'

import { BayesTheoremModule } from './probstats-core/BayesTheoremModule'
import { MleConfidenceModule } from './probstats-core/MleConfidenceModule'
import { HypothesisRegressionModule } from './probstats-core/HypothesisRegressionModule'

import { PropositionalLogicModule } from './discrete-core/PropositionalLogicModule'
import { CombinatoricsRecurrenceModule } from './discrete-core/CombinatoricsRecurrenceModule'
import { NumberTheoryModModule } from './discrete-core/NumberTheoryModModule'

import { UPPER_DIVISION_CHAPTER_MODULES } from '../data/upperDivisionChapters'

const chaptersFor = (code: string) =>
  UPPER_DIVISION_CHAPTER_MODULES.filter((m) => m.courseCode === code)

const withSection = (mod: MathModuleContract, section: string): MathModuleContract => ({
  ...mod,
  section: mod.section ?? section,
})

export const ALL_MODULES: MathModuleContract[] = [
  // Semester 1 — Calculus I (MI1111E): Single-Variable (16) + Multivariable & Partial Calculus (7)
  ...[
    SequencesCauchyModule,
    LimitsEpsilonDeltaModule,
    DerivativeGeometryModule,
    LeibnizHigherDerivativesModule,
    LHopitalModule,
    InfinitesimalsLimitsModule,
    MvtCurveSketchingModule,
    FundamentalTheoremModule,
    IntegrationTechniquesModule,
    TrigSubstitutionModule,
    WeierstrassReductionModule,
    PartialFractionsModule,
    ImproperIntegralsModule,
    CalculusStudioModule,
    ParametricPolarCurvatureModule,
    TaylorMaclaurinModule,
  ].map((m) => withSection(m, 'Single-Variable Calculus')),

  ...[
    MultivariableLimitsModule,
    PartialDerivatives3DModule,
    HigherOrderPartialsModule,
    ChainRuleImplicitModule,
    ImplicitFunctionTheoremModule,
    HessianExtremaModule,
    LagrangeMultipliersModule,
  ].map((m) => withSection(m, 'Multivariable & Partial Calculus')),

  // Semester 1 — Linear Algebra (MI1141E): 19 modules strictly matching Ch. 1–5 syllabus
  ...[
    SetsMappingsBijectionsModule,
    ComplexNumbersModule,
  ].map((m) => withSection(m, 'Ch. 1 · Logic, Sets, Mappings & Complex')),

  ...[
    GaussianRrefModule,
    DeterminantsCramerModule,
  ].map((m) => withSection(m, 'Ch. 2 · Matrices, Determinants & Systems')),

  ...[
    VectorSpacesSubspacesModule,
    SpanDotDualityModule,
    ChangeOfBasisModule,
    CrossProduct3DModule,
  ].map((m) => withSection(m, 'Ch. 3 · Vector Spaces & Coordinates')),

  ...[
    LinearTransformModule,
    EigenQuadraticModule,
    JordanCayleyHamiltonModule,
  ].map((m) => withSection(m, 'Ch. 4 · Linear Maps & Eigenvalues')),

  ...[
    EuclideanInnerProductModule,
    OrthogonalProjectionComplementModule,
    GramSchmidtModule,
    OrthogonalGroupRotationsModule,
    SubspacesLeastSquaresModule,
    SpectralOrthogonalDiagModule,
    BilinearFormsInertiaModule,
    SvdGeometryModule,
  ].map((m) => withSection(m, 'Ch. 5 · Euclidean Spaces, Orthogonality & Quadratic Forms')),

  // Semester 2 — Calculus II (MI1121E): 9 modules (Gradient, Multiple Integrals & Vector Calculus)
  GradientTangentPlaneModule,
  MultivariableJacobianModule,
  MultipleIntegralsModule,
  TripleIntegralsModule,
  LeibnizIntegralRuleModule,
  ContourIntegralModule,
  PotentialCurlDivModule,
  SurfaceIntegralsFluxModule,
  VectorCalculusTheoremsModule,

  // Semester 2 — Calculus III (MI1131E): 9 modules
  SeriesConvergenceModule,
  UniformConvergenceModule,
  Calculus3Module,
  FirstOrderOdeModule,
  OdeMethodsLabModule,
  SecondOrderOdeModule,
  NonHomogeneousOdeModule,
  OdeSystemsPhaseModule,
  LaplaceTransformModule,

  // Semester 3 — Discrete Mathematics (MI3010E): 4 modules
  PropositionalLogicModule,
  CombinatoricsRecurrenceModule,
  NumberTheoryModModule,
  DiscreteMathModule,

  // Semester 3 — Optimization Methods (MI3050E): 3 modules
  GradientDescentModule,
  ...chaptersFor('MI3050E'),

  // Semester 4 — Probability & Statistics (MI3030E): 4 modules
  BayesTheoremModule,
  ProbStatsModule,
  MleConfidenceModule,
  HypothesisRegressionModule,

  // Semester 4 — Abstract Algebra (MI2150E): 3 modules
  AbstractAlgebraModule,
  ...chaptersFor('MI2150E'),

  // Semester 4 — Numerical Analysis (MI3041E): 5 modules
  NumericalAnalysisModule,
  MatrixNormsConditioningModule,
  LuCholeskyDecompModule,
  ...chaptersFor('MI3041E'),

  // Semester 5 — Functional Analysis (MI2060E): 5 modules
  FunctionalAnalysisModule,
  BanachFixedPointModule,
  DualSpaceAnnihilatorModule,
  ...chaptersFor('MI2060E'),

  // Semester 5 — Numerical Methods (MI3042E): 3 modules
  NumericalMethodsModule,
  ...chaptersFor('MI3042E'),

  // Semester 5 — Optimal Control (MI3552E): 3 modules
  OptimalControlModule,
  ...chaptersFor('MI3552E'),

  // Semester 6 — Combinatorial Optimization (MI3611E): 3 modules
  CombinatorialOptModule,
  ...chaptersFor('MI3611E'),

  // Semester 7 — PDE (MI3070E): 3 modules
  PdeModule,
  ...chaptersFor('MI3070E'),

  // Semester 7 — Modeling & Simulation (MI3562E): 3 modules
  ModelingSimModule,
  ...chaptersFor('MI3562E'),

  // Semester 7 — Time Series Analysis (MI4050E): 3 modules
  TimeSeriesModule,
  ...chaptersFor('MI4050E'),

  // Semester 7 — Queueing Systems (MI4721E): 3 modules
  QueueingModule,
  ...chaptersFor('MI4721E'),

  // Semester 7 — Monte Carlo Simulation (MI4752E): 3 modules
  MonteCarloModule,
  ...chaptersFor('MI4752E'),

  // Semester 7 — Complex Analysis (MI3080E): 3 modules
  ComplexAnalysisModule,
  ...chaptersFor('MI3080E'),
]

export function getModulesForCourse(courseCode: string): MathModuleContract[] {
  return ALL_MODULES.filter((m) => m.courseCode === courseCode)
}

export function getModuleById(id: string): MathModuleContract | undefined {
  return ALL_MODULES.find((m) => m.id === id)
}
