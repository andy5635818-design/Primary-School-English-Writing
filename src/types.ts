export interface GenerateStoryRequest {
  grade: string;
  words: string[];
}

export interface GenerateStoryResponse {
  chineseStory: string;
}

export interface EvaluateWritingRequest {
  grade: string;
  words: string[];
  chineseStory: string;
  studentStory: string;
}

export interface EvaluateWritingResponse {
  feedback: string;
  score?: string;
  articleCompletion?: string;
  wordCompletion?: string;
}
