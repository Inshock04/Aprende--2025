export interface QuestionInsight {
    questionId: string;
    isCorrectOrAdequate: boolean;
    suggestedScore: number;
    pedagogicalFeedback: string;
    conceptGap: string;
}
export interface SubmissionInsightResult {
    overallSummary: string;
    suggestedTotalScore: number;
    strengths: string[];
    improvements: string[];
    questionAnalyses: QuestionInsight[];
}
export interface StudentTopicStrength {
    topic: string;
    description: string;
    evidence: string;
}
export interface StudentFocusArea {
    topic: string;
    description: string;
    recommendedAction: string;
}
export interface StudentInsightResult {
    overallSummary: string;
    estimatedStudyFocus: string;
    strengths: StudentTopicStrength[];
    focusAreas: StudentFocusArea[];
    studyRecommendations: string[];
}
export interface ClassEngagementTopic {
    topic: string;
    completionRatePct: number;
    observation: string;
}
export interface ClassDifficultyTopic {
    topic: string;
    averageScoreOn10: number;
    mainErrorPattern: string;
}
export interface TeachingRecommendation {
    category: string;
    title: string;
    description: string;
}
export interface StudentAtRisk {
    studentId: string;
    studentName: string;
    riskLevel: 'Alto' | 'Médio' | 'Baixo' | string;
    reason: string;
    suggestedIntervention: string;
}
export interface ClassInsightResult {
    highEngagementTopics: ClassEngagementTopic[];
    highDifficultyTopics: ClassDifficultyTopic[];
    teachingRecommendations: TeachingRecommendation[];
    studentsAtRisk: StudentAtRisk[];
}
