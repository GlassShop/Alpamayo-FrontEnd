import {Component, computed, inject, signal} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {NavigationEnd, Router, RouterLink, RouterOutlet} from '@angular/router';
import {toSignal} from '@angular/core/rxjs-interop';
import {filter, map} from 'rxjs';
import {TranslatePipe} from '@ngx-translate/core';
import {WORK_IN_PROGRESS} from '../../../application/work-in-progress';
import {MatIconModule} from '@angular/material/icon';
import {MatButtonModule} from '@angular/material/button';
import {MatTooltipModule} from '@angular/material/tooltip';
import {AppSidebar} from '../app-sidebar/app-sidebar';

/** Application frame: side navigation, top bar (with the work in progress, if any) and routed content. */
@Component({
  selector: 'app-shell',
  imports: [DecimalPipe, RouterLink, RouterOutlet, TranslatePipe, MatIconModule, MatButtonModule, MatTooltipModule, AppSidebar],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css'
})
export class AppShell {
  private readonly router = inject(Router);
  readonly collapsed = signal(false);
  readonly work = inject(WORK_IN_PROGRESS, {optional: true});

  private readonly url = toSignal(this.router.events.pipe(
    filter((e): e is NavigationEnd => e instanceof NavigationEnd), map(e => e.urlAfterRedirects)), {initialValue: this.router.url});
  /** Shown while something is in progress, except on the page where it is finished. */
  readonly showWork = computed(() => {
    const work = this.work;
    if (!work || this.url().split(/[?#]/)[0] === work.link) return false;
    return work.count() > 0 || work.editingNumber() !== null;
  });

  toggleSidebar(): void { this.collapsed.update(v => !v); }
  openConfiguration(): void { this.router.navigate(['/configuracion']); }
}
