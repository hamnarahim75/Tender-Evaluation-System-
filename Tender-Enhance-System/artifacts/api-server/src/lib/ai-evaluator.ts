/**
 * AI Evaluator Module
 *
 * Evaluates bidder documents against tender criteria.
 * Uses a rule-based evaluation engine that:
 * 1. Extracts text from all uploaded documents
 * 2. Matches extracted content against each evaluation criterion
 * 3. Assigns scores based on keyword matching and document evidence
 * 4. Determines overall status: completed, needs_review, approved, rejected
 * 5. Flags low-confidence or ambiguous results for manual review
 *
 * This can be extended to use OpenAI/LLM APIs by configuring
 * OPENAI_API_KEY in the environment.
 */

import type { Criterion, Document } from "@workspace/db";

export interface AIEvaluationInput {
  bidderId: number;
  bidderName: string;
  tenderTitle: string;
  tenderDescription: string;
  criteria: Criterion[];
  documents: Document[];
}

export interface CriterionEvaluationResult {
  criterionId: number;
  status: "verified" | "missing" | "partial" | "not_applicable";
  extractedValue: string | null;
  evidence: string | null;
  sourceDocument: string | null;
  pageNumber: number | null;
  confidence: number;
}

export interface AIEvaluationResult {
  status: "completed" | "needs_review";
  overallScore: number;
  eligibilityScore: number;
  experienceScore: number;
  financialScore: number;
  technicalScore: number;
  complianceScore: number;
  confidence: number;
  criterionEvaluations: CriterionEvaluationResult[];
  aiSummary: string;
  overallVerdict: string;
  reviewReason: string | null;
}

// Keyword mappings for criterion types
const CRITERION_KEYWORDS: Record<string, string[]> = {
  eligibility: ["registered", "registration", "license", "certified", "certification", "incorporation", "gst", "pan", "tax", "compliance", "eligible", "qualified", "authorized", "approved"],
  experience: ["experience", "project", "completed", "years", "track record", "portfolio", "reference", "client", "contract", "delivered", "implementation", "executed"],
  financial: ["revenue", "turnover", "profit", "balance", "financial", "audit", "net worth", "capital", "budget", "cost", "price", "quotation", "bid amount", "financial statement"],
  technical: ["specification", "technical", "infrastructure", "capability", "equipment", "technology", "standard", "iso", "quality", "methodology", "approach", "system"],
  compliance: ["compliance", "regulatory", "statutory", "legal", "government", "policy", "norms", "standards", "regulations", "mandatory", "required"],
};

export async function performAIEvaluation(input: AIEvaluationInput): Promise<AIEvaluationResult> {
  const { bidderId, bidderName, tenderTitle, tenderDescription, criteria, documents } = input;

  // Collect all extracted text from completed documents
  const documentTexts = documents
    .filter(d => d.extractedText && d.ocrStatus === "completed")
    .map(d => ({
      text: d.extractedText!,
      filename: d.originalName || d.filename,
      fileType: d.fileType,
      confidence: d.extractionConfidence ?? 0,
    }));

  // If no documents with extracted text, check for pending/failed
  const hasPendingDocs = documents.some(d => d.ocrStatus === "pending" || d.ocrStatus === "processing");
  const hasFailedDocs = documents.some(d => d.ocrStatus === "failed");

  // Evaluate each criterion
  const criterionEvaluations: CriterionEvaluationResult[] = criteria.map(criterion => {
    const result = evaluateCriterion(criterion, documentTexts, bidderName);
    return { ...result, criterionId: criterion.id };
  });

  // Calculate category scores
  const eligibilityCriteria = criterionEvaluations.filter((ce, i) => criteria[i]?.type === "eligibility");
  const experienceCriteria = criterionEvaluations.filter((ce, i) => criteria[i]?.type === "experience");
  const financialCriteria = criterionEvaluations.filter((ce, i) => criteria[i]?.type === "financial");
  const technicalCriteria = criterionEvaluations.filter((ce, i) => criteria[i]?.type === "technical");
  const complianceCriteria = criterionEvaluations.filter((ce, i) => criteria[i]?.type === "compliance");

  const eligibilityScore = calculateCategoryScore(eligibilityCriteria, criteria.filter(c => c.type === "eligibility"));
  const experienceScore = calculateCategoryScore(experienceCriteria, criteria.filter(c => c.type === "experience"));
  const financialScore = calculateCategoryScore(financialCriteria, criteria.filter(c => c.type === "financial"));
  const technicalScore = calculateCategoryScore(technicalCriteria, criteria.filter(c => c.type === "technical"));
  const complianceScore = calculateCategoryScore(complianceCriteria, criteria.filter(c => c.type === "compliance"));

  // Calculate overall score weighted by criteria weights
  const totalWeight = criteria.reduce((sum, c) => sum + (c.weight || 1), 0);
  let overallScore = 0;
  for (let i = 0; i < criteria.length; i++) {
    const weight = criteria[i].weight || 1;
    const ce = criterionEvaluations[i];
    const ceScore = ce.status === "verified" ? 100 : ce.status === "partial" ? 50 : ce.status === "not_applicable" ? 100 : 0;
    overallScore += (ceScore * weight);
  }
  overallScore = totalWeight > 0 ? (overallScore / totalWeight) : 0;

  // Calculate overall confidence
  const avgConfidence = criterionEvaluations.length > 0
    ? criterionEvaluations.reduce((sum, ce) => sum + ce.confidence, 0) / criterionEvaluations.length
    : 0;

  // Count statuses
  const verifiedCount = criterionEvaluations.filter(ce => ce.status === "verified").length;
  const missingCount = criterionEvaluations.filter(ce => ce.status === "missing").length;
  const partialCount = criterionEvaluations.filter(ce => ce.status === "partial").length;

  // Determine overall status and verdict
  let status: "completed" | "needs_review" = "completed";
  let overallVerdict = "Qualified";
  let reviewReason: string | null = null;

  // Auto-flag for needs_review
  if (documents.length === 0) {
    status = "needs_review";
    overallVerdict = "Needs Review";
    reviewReason = "No documents uploaded. Manual review required.";
  } else if (hasPendingDocs) {
    status = "needs_review";
    overallVerdict = "Needs Review";
    reviewReason = "Some documents are still being processed. Wait for OCR to complete.";
  } else if (hasFailedDocs) {
    status = "needs_review";
    overallVerdict = "Needs Review";
    reviewReason = "Some documents failed to process. Manual review required.";
  } else if (documentTexts.length === 0) {
    status = "needs_review";
    overallVerdict = "Needs Review";
    reviewReason = "No extractable text found in uploaded documents. Manual review required.";
  } else if (avgConfidence < 55) {
    status = "needs_review";
    overallVerdict = "Needs Review";
    reviewReason = `Low average extraction confidence (${avgConfidence.toFixed(1)}%). Manual verification recommended.`;
  } else if (missingCount > criteria.length * 0.5) {
    status = "needs_review";
    overallVerdict = "Needs Review";
    reviewReason = `${missingCount} of ${criteria.length} criteria could not be verified from documents. Manual review needed.`;
  } else if (partialCount > 0 && partialCount >= criteria.length * 0.3) {
    status = "needs_review";
    overallVerdict = "Needs Review";
    reviewReason = `${partialCount} criteria partially matched. Manual verification recommended.`;
  } else if (overallScore < 40) {
    overallVerdict = "Disqualified";
  } else if (overallScore < 60) {
    overallVerdict = "Needs Review";
    if (status !== "needs_review") {
      status = "needs_review";
      reviewReason = `Overall score ${overallScore.toFixed(1)}% is below threshold. Manual assessment needed.`;
    }
  } else if (overallScore >= 80) {
    overallVerdict = "Qualified";
  } else {
    overallVerdict = "Conditionally Qualified";
  }

  // Generate AI summary
  const aiSummary = generateAISummary(bidderName, tenderTitle, criteria, criterionEvaluations, overallScore, eligibilityScore, experienceScore, financialScore, technicalScore, complianceScore);

  return {
    status,
    overallScore,
    eligibilityScore,
    experienceScore,
    financialScore,
    technicalScore,
    complianceScore,
    confidence: avgConfidence,
    criterionEvaluations,
    aiSummary,
    overallVerdict,
    reviewReason,
  };
}

function evaluateCriterion(
  criterion: Criterion,
  documentTexts: { text: string; filename: string; fileType: string; confidence: number }[],
  bidderName: string,
): CriterionEvaluationResult {
  const criterionName = criterion.name.toLowerCase();
  const criterionDesc = (criterion.description || "").toLowerCase();
  const criterionType = criterion.type || "eligibility";

  // Get relevant keywords for this criterion type
  const typeKeywords = CRITERION_KEYWORDS[criterionType] || CRITERION_KEYWORDS.eligibility;

  // Also add criterion name words as keywords
  const nameWords = criterionName.split(/\s+/).filter(w => w.length > 2);
  const descWords = criterionDesc.split(/\s+/).filter(w => w.length > 2);
  const searchKeywords = [...new Set([...nameWords, ...descWords, ...typeKeywords])];

  let bestMatch = {
    status: "missing" as "verified" | "missing" | "partial" | "not_applicable",
    extractedValue: null as string | null,
    evidence: null as string | null,
    sourceDocument: null as string | null,
    pageNumber: null as number | null,
    confidence: 0,
  };

  for (const doc of documentTexts) {
    const textLower = doc.text.toLowerCase();
    const matchCount = searchKeywords.filter(kw => textLower.includes(kw)).length;
    const matchRatio = searchKeywords.length > 0 ? matchCount / searchKeywords.length : 0;

    if (matchRatio > 0.3) {
      // Find the relevant excerpt
      const excerpt = findRelevantExcerpt(doc.text, searchKeywords);

      // Determine status based on match ratio and document confidence
      const effectiveConfidence = Math.min(100, (matchRatio * 100 * 0.6) + (doc.confidence * 0.4));

      if (effectiveConfidence > bestMatch.confidence) {
        bestMatch = {
          status: matchRatio >= 0.5 ? "verified" : "partial",
          extractedValue: matchRatio >= 0.5 ? `${criterion.name} confirmed in documents` : `Partial evidence for ${criterion.name}`,
          evidence: excerpt,
          sourceDocument: doc.filename,
          pageNumber: 1,
          confidence: Math.round(effectiveConfidence),
        };
      }
    }
  }

  return bestMatch;
}

function findRelevantExcerpt(text: string, keywords: string[]): string {
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 10);
  const lowerKeywords = keywords.map(k => k.toLowerCase());

  let bestSentence = "";
  let bestScore = 0;

  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    const score = lowerKeywords.filter(kw => lower.includes(kw)).length;
    if (score > bestScore) {
      bestScore = score;
      bestSentence = sentence;
    }
  }

  if (bestSentence) {
    return bestSentence.length > 200 ? bestSentence.substring(0, 200) + "..." : bestSentence;
  }

  return "Evidence found in submitted document.";
}

function calculateCategoryScore(evaluations: CriterionEvaluationResult[], criteria: Criterion[]): number {
  if (criteria.length === 0) return 0;

  let totalWeightedScore = 0;
  let totalWeight = 0;

  for (let i = 0; i < criteria.length; i++) {
    const weight = criteria[i].weight || 1;
    const ce = evaluations[i];
    if (!ce) continue;
    const score = ce.status === "verified" ? 100 : ce.status === "partial" ? 50 : ce.status === "not_applicable" ? 100 : 0;
    totalWeightedScore += score * weight;
    totalWeight += weight;
  }

  return totalWeight > 0 ? Math.round((totalWeightedScore / totalWeight) * 10) / 10 : 0;
}

function generateAISummary(
  bidderName: string,
  tenderTitle: string,
  criteria: Criterion[],
  evaluations: CriterionEvaluationResult[],
  overallScore: number,
  eligibilityScore: number,
  experienceScore: number,
  financialScore: number,
  technicalScore: number,
  complianceScore: number,
): string {
  const verifiedCount = evaluations.filter(ce => ce.status === "verified").length;
  const partialCount = evaluations.filter(ce => ce.status === "partial").length;
  const missingCount = evaluations.filter(ce => ce.status === "missing").length;
  const naCount = evaluations.filter(ce => ce.status === "not_applicable").length;

  let summary = `Evaluation of ${bidderName} for "${tenderTitle}":\n\n`;
  summary += `Overall Score: ${overallScore.toFixed(1)}%\n`;
  summary += `Criteria Verified: ${verifiedCount}/${criteria.length}`;
  if (partialCount > 0) summary += `, Partial: ${partialCount}`;
  if (missingCount > 0) summary += `, Missing: ${missingCount}`;
  if (naCount > 0) summary += `, N/A: ${naCount}`;
  summary += "\n\n";

  summary += `Category Scores:\n`;
  if (eligibilityScore > 0) summary += `  - Eligibility: ${eligibilityScore.toFixed(1)}%\n`;
  if (experienceScore > 0) summary += `  - Experience: ${experienceScore.toFixed(1)}%\n`;
  if (financialScore > 0) summary += `  - Financial: ${financialScore.toFixed(1)}%\n`;
  if (technicalScore > 0) summary += `  - Technical: ${technicalScore.toFixed(1)}%\n`;
  if (complianceScore > 0) summary += `  - Compliance: ${complianceScore.toFixed(1)}%\n`;

  // Strengths and weaknesses
  const strengths = evaluations.filter(ce => ce.status === "verified");
  const weaknesses = evaluations.filter(ce => ce.status === "missing");

  if (strengths.length > 0) {
    summary += `\nStrengths: `;
    summary += strengths.map((ce, i) => {
      const c = criteria.find(cr => cr.id === ce.criterionId);
      return c?.name || `Criterion ${ce.criterionId}`;
    }).join(", ");
    summary += "\n";
  }

  if (weaknesses.length > 0) {
    summary += `\nAreas of Concern: `;
    summary += weaknesses.map((ce, i) => {
      const c = criteria.find(cr => cr.id === ce.criterionId);
      return c?.name || `Criterion ${ce.criterionId}`;
    }).join(", ");
    summary += "\n";
  }

  return summary;
}
