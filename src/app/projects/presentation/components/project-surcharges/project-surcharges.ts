import {Component, effect, inject, signal} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {ProjectsStore} from '../../../application/projects.store';
import {PROJECT_PERCENTS, ProjectSettings} from '../../../domain/model/project-settings.entity';

/** The CEO's percentages for every project: risk, labour and profit on the materials, and the aluminium waste. */
@Component({
  selector: 'app-project-surcharges',
  imports: [MatIconModule, TranslatePipe],
  templateUrl: './project-surcharges.html',
  styleUrl: './project-surcharges.css'
})
export class ProjectSurcharges {
  readonly store = inject(ProjectsStore);
  readonly fields = PROJECT_PERCENTS;
  readonly draft = signal<Record<keyof ProjectSettings, string>>({riskPercent: '', laborPercent: '', profitPercent: '', wastePercent: ''});

  constructor() {
    // Show the saved values whenever they arrive or change.
    effect(() => {
      const s = this.store.settings();
      this.draft.set({riskPercent: String(s.riskPercent), laborPercent: String(s.laborPercent),
        profitPercent: String(s.profitPercent), wastePercent: String(s.wastePercent)});
    });
  }

  onInput(field: keyof ProjectSettings, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.draft.update(d => ({...d, [field]: value}));
  }

  save(): void {
    const d = this.draft();
    const value = (text: string) => text.trim() === '' ? NaN : Number(text);
    this.store.setSettings({riskPercent: value(d.riskPercent), laborPercent: value(d.laborPercent),
      profitPercent: value(d.profitPercent), wastePercent: value(d.wastePercent)});
  }
}
