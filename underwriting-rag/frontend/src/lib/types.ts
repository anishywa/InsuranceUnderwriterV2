export interface Citation {
  doc: string;
  page: number;
  section: string;
  text: string;
}

export interface CitationMap {
  [key: string]: Citation;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationMap;
}

export interface DriverFormData {
  name: string;
  dob: string;
  license_state: string;
  license_issue_date: string;
  zip: string;
  vehicle_year: number;
  vehicle_make: string;
  vehicle_model: string;
  vin: string;
  annual_mileage: number;
  prior_accidents_count: number;
  prior_accidents_dates: string;
  prior_violations_count: number;
  prior_violations_dates: string;
  coverage_requested: string[];
}

export interface Document {
  doc: string;
  chunk_count: number;
}

export interface UploadStatus {
  job_id: string;
  status: "pending" | "processing" | "done" | "error";
  chunk_count: number;
  error?: string;
}
