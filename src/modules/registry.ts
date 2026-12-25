import type { MathModuleContract } from '../types/curriculum'
import { LogicSetsComplexModule } from './linear-transform/LogicSetsComplexModule'
import { SpanDotDualityModule } from './linear-transform/SpanDotDualityModule'
import { LinearTransformModule } from './linear-transform/LinearTransformModule'
import { CrossProduct3DModule } from './linear-transform/CrossProduct3DModule'
import { ChangeOfBasisModule } from './linear-transform/ChangeOfBasisModule'
import { GramSchmidtModule } from './linear-transform/GramSchmidtModule'
import { EigenQuadraticModule } from './eigen-quadratic/EigenQuadraticModule'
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

export const ALL_MODULES: MathModuleContract[] = [
  // Calculus I (MI1111E) — 3B1B Sequence
  LimitsEpsilonDeltaModule,
  DerivativeGeometryModule,
  FundamentalTheoremModule,
  CalculusStudioModule,

  // Linear Algebra (MI1141E) — Chapters 1–5 Complete Sequence
  LogicSetsComplexModule,
  SpanDotDualityModule,
  LinearTransformModule,
  CrossProduct3DModule,
  ChangeOfBasisModule,
  GramSchmidtModule,
  EigenQuadraticModule,

  // Calculus II (MI1121E)
  MultivariableJacobianModule,
  ContourIntegralModule,

  // Remaining HUST K71 Courses
  Calculus3Module,
  DiscreteMathModule,
  GradientDescentModule,
  ProbStatsModule,
  AbstractAlgebraModule,
  NumericalAnalysisModule,
  FunctionalAnalysisModule,
  NumericalMethodsModule,
  OptimalControlModule,
  CombinatorialOptModule,
  PdeModule,
  ModelingSimModule,
  TimeSeriesModule,
  QueueingModule,
  MonteCarloModule,
  ComplexAnalysisModule,
]

export function getModulesForCourse(courseCode: string): MathModuleContract[] {
  return ALL_MODULES.filter((m) => m.courseCode === courseCode)
}

export function getModuleById(id: string): MathModuleContract | undefined {
  return ALL_MODULES.find((m) => m.id === id)
}
