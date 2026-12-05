import {Component, computed, inject, input, output} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe, TranslateService} from '@ngx-translate/core';
import {AgendaStore, UPCOMING_DAYS} from '../../../application/agenda.store';
import {Technician} from '../../../domain/model/technician.entity';
import {Visit} from '../../../domain/model/visit.entity';
import {addDays, DateKey, todayKey} from '../../../domain/services/calendar';
import {agendaLocale, shortDate} from '../../visit-format';

/** Installations of one day, with how to call that day. */
interface InstallationDay {
  date: DateKey;
  /** 'today' | 'tomorrow' | null (then `label` is the date). */
  relative: 'today' | 'tomorrow' | null;
  label: string;
  visits: Visit[];
}

/**
 * Right side of the agenda, as in the Figma "Instalaciones": the installations
 * still to do in the coming days, grouped by day with Hoy and Mañana marked,
 * whatever period the calendar shows. A card opens the visit details.
 */
@Component({
  selector: 'app-upcoming-installations',
  imports: [TranslatePipe, MatIconModule],
  templateUrl: './upcoming-installations.html',
  styleUrl: './upcoming-installations.css'
})
export class UpcomingInstallations {
  readonly agenda = inject(AgendaStore);
  private readonly translate = inject(TranslateService);

  readonly technicians = input.required<Map<number, Technician>>();
  /** Visit shown in the details panel, highlighted here. */
  readonly selectedId = input<number | null>(null);
  readonly openVisit = output<Visit>();
  readonly days = UPCOMING_DAYS;

  readonly groups = computed<InstallationDay[]>(() => {
    const today = todayKey();
    const tomorrow = addDays(today, 1);
    const locale = agendaLocale(this.translate);
    const byDay = new Map<DateKey, Visit[]>();
    for (const v of this.agenda.upcomingInstallations()) byDay.set(v.date, [...byDay.get(v.date) ?? [], v]);
    return [...byDay].map(([date, visits]) => ({
      date, visits,
      relative: date === today ? 'today' : date === tomorrow ? 'tomorrow' : null,
      label: shortDate(date, locale),
    }));
  });

  readonly total = computed(() => this.agenda.upcomingInstallations().length);
}
