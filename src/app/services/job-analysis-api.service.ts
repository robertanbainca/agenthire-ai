import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface JobAnalysisApiPayload {
  role: string;
  sector: string;
  score: number;
  requiredSkills: string;
  detectedSkills: string;
  missingSkills: string;
  coverLetter: string;
  reportData?: string;
}

export interface JobAnalysisApiRecord extends JobAnalysisApiPayload {
  id: number;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class JobAnalysisApiService {
  private readonly apiUrl = 'http://localhost:8080/api/job-analyses';

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<JobAnalysisApiRecord[]> {
    return this.http.get<JobAnalysisApiRecord[]>(this.apiUrl);
  }

  getById(id: number): Observable<JobAnalysisApiRecord> {
    return this.http.get<JobAnalysisApiRecord>(`${this.apiUrl}/${id}`);
  }

  create(data: JobAnalysisApiPayload): Observable<JobAnalysisApiRecord> {
    return this.http.post<JobAnalysisApiRecord>(this.apiUrl, data);
  }

  update(id: number, data: JobAnalysisApiPayload): Observable<JobAnalysisApiRecord> {
    return this.http.put<JobAnalysisApiRecord>(`${this.apiUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
