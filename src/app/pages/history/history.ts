import { Component, OnInit } from '@angular/core';
import { NgIf, NgFor, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AgentService } from '../../services/agent.service';
import { AnalysisResult } from '../../models/analysis-result.model';
import { CareerCoachResult } from '../../models/career-coach.model';
import { firstValueFrom } from 'rxjs';
import {
  JobAnalysisApiRecord,
  JobAnalysisApiService,
} from '../../services/job-analysis-api.service';

// Slim local types — date è stringa dopo JSON.parse
export interface AnalysisHistoryItem {
  id: string;
  backendId?: number;
  backendOnly?: boolean;
  analyzedAt: string;
  application: { role: string; portfolioUrl?: string; };
  matchScore: number;
  grade: string;
  detectedCategory: string;
  detectedSkills: string[];
  missingSkills: string[];
}

export interface CoachHistoryItem {
  id: string;
  analyzedAt: string;
  input: { goal: string; background: string; };
  sourceCategoryLabel?: string;
  targetCategoryLabel: string;
  sourceCategoryId?: string;
  targetCategoryId?: string;
  transferableSkills: string[];
  missingSkills: string[];
}

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, RouterLink],
  templateUrl: './history.html',
  styleUrl: './history.scss',
})
export class HistoryComponent implements OnInit {
  activeTab: 'analysis' | 'coach' = 'analysis';
  analysisHistory: AnalysisHistoryItem[] = [];
  coachHistory: CoachHistoryItem[] = [];

  constructor(
    private agentService: AgentService,
    private jobAnalysisApi: JobAnalysisApiService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadHistory();
    void this.loadBackendHistory();
  }

  setTab(tab: 'analysis' | 'coach'): void {
    this.activeTab = tab;
  }

  get analysisCount(): number { return this.analysisHistory.length; }
  get coachCount(): number    { return this.coachHistory.length; }

  gradeLabel(grade: string): string {
    switch (grade) {
      case 'Excellent': return 'Eccellente';
      case 'Good':      return 'Buono';
      case 'Fair':      return 'Nella media';
      case 'Poor':      return 'Da migliorare';
      default:          return grade ?? '—';
    }
  }

  gradeColor(grade: string): string {
    switch (grade) {
      case 'Excellent': return '#3D8B5A';
      case 'Good':      return '#A07848';
      case 'Fair':      return '#C4956A';
      case 'Poor':      return '#C05A3A';
      default:          return '#A07848';
    }
  }

  isTransition(item: CoachHistoryItem): boolean {
    return !!item.sourceCategoryId &&
           !!item.targetCategoryId &&
           item.sourceCategoryId !== item.targetCategoryId;
  }

  // ── Riapri ────────────────────────────────────────────────────

  reopenAnalysis(item: AnalysisHistoryItem): void {
    this.agentService.setLatestResult(item as unknown as AnalysisResult);
    this.router.navigate(['/dashboard']);
  }

  reopenCoach(item: CoachHistoryItem): void {
    this.agentService.setLatestCoachResult(item as unknown as CareerCoachResult);
    this.router.navigate(['/career-coach']);
  }

  // ── Elimina ───────────────────────────────────────────────────

  async deleteAnalysis(item: AnalysisHistoryItem, event: Event): Promise<void> {
    event.stopPropagation();
    this.agentService.deleteAnalysisFromHistory(item.id);

    try {
      const backendIds = item.backendId !== undefined
        ? [item.backendId]
        : (await firstValueFrom(this.jobAnalysisApi.getAll()))
            .filter(record => this.isEquivalentBackendRecord(item, record))
            .map(record => record.id);

      await Promise.all(
        backendIds.map(id => firstValueFrom(this.jobAnalysisApi.delete(id)))
      );
    } catch (error) {
      console.warn('Impossibile eliminare il report dal backend.', error);
    }

    this.loadHistory();
    await this.loadBackendHistory();
  }

  deleteCoach(id: string, event: Event): void {
    event.stopPropagation();
    this.agentService.deleteCoachFromHistory(id);
    this.loadHistory();
  }

  // ── Privati ───────────────────────────────────────────────────

  private loadHistory(): void {
    this.analysisHistory = this.agentService.getAnalysisHistory() as unknown as AnalysisHistoryItem[];
    this.coachHistory    = this.agentService.getCoachHistory()    as unknown as CoachHistoryItem[];
  }

  private async loadBackendHistory(): Promise<void> {
    try {
      const records = await firstValueFrom(this.jobAnalysisApi.getAll());
      const backendItems: AnalysisHistoryItem[] = [];

      for (const record of records) {
        const localItem = this.analysisHistory.find(item =>
          item.backendId === record.id || this.isEquivalentBackendRecord(item, record)
        );

        if (localItem) {
          // Collega anche i vecchi elementi locali al record MySQL corrispondente.
          // In questo modo non mostriamo un duplicato e il pulsante elimina
          // può cancellare correttamente entrambe le copie.
          localItem.backendId = record.id;
        } else {
          backendItems.push(this.mapBackendRecord(record));
        }
      }

      this.analysisHistory = [...this.analysisHistory, ...backendItems]
        .sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime());
    } catch (error) {
      console.warn(
        'Backend non raggiungibile: l’Archivio mostra i dati salvati localmente.',
        error,
      );
    }
  }

  private isEquivalentBackendRecord(
    item: AnalysisHistoryItem,
    record: JobAnalysisApiRecord,
  ): boolean {
    return item.application.role === record.role &&
      item.matchScore === record.score &&
      item.detectedCategory === record.sector;
  }

  private mapBackendRecord(record: JobAnalysisApiRecord): AnalysisHistoryItem {
    const fullReport = this.parseBackendReport(record);
    if (fullReport) {
      return {
        ...fullReport,
        id: `backend-${record.id}`,
        backendId: record.id,
        backendOnly: false,
        analyzedAt: record.createdAt || fullReport.analyzedAt,
      } as AnalysisHistoryItem;
    }

    return {
      id: `backend-${record.id}`,
      backendId: record.id,
      backendOnly: true,
      analyzedAt: record.createdAt,
      application: { role: record.role },
      matchScore: record.score,
      grade: this.scoreToGrade(record.score),
      detectedCategory: record.sector,
      detectedSkills: this.toSkillList(record.detectedSkills),
      missingSkills: this.toSkillList(record.missingSkills),
    };
  }

  private parseBackendReport(record: JobAnalysisApiRecord): AnalysisResult | null {
    if (!record.reportData) return null;

    try {
      const report = JSON.parse(record.reportData) as AnalysisResult;
      return report?.application && report?.agentInsights ? report : null;
    } catch {
      return null;
    }
  }

  private toSkillList(value: string): string[] {
    return value
      .split(',')
      .map(skill => skill.trim())
      .filter(Boolean);
  }

  private scoreToGrade(score: number): string {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 55) return 'Fair';
    return 'Poor';
  }
}
