
export interface DataRow {
  [key: string]: string | number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface AnalysisResult {
  summary: string;
  tableData?: any[];
  insight: string;
  suggestedVisual: 'bar' | 'line' | 'pie' | 'none';
}
