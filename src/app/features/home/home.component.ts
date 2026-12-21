import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { CourseService } from '../../core/services/course.service';
import { CategoryCardComponent } from '../../shared/components/category-card/category-card.component';
import { CourseCardComponent } from '../../shared/components/course-card/course-card.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CategoryCardComponent, CourseCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly courseService = inject(CourseService);
  private readonly authService = inject(AuthService);

  protected readonly isAuthenticated = this.authService.isAuthenticated;

  protected readonly categories = toSignal(this.courseService.getCategories());
  protected readonly bestsellingCourses = toSignal(
    this.courseService.getBestsellingCourses(8)
  );
  protected readonly recentCourses = toSignal(
    this.courseService.getRecentCourses(4)
  );

  protected readonly skeletonCategories = [1, 2, 3, 4, 5, 6];
  protected readonly skeletonBestsellers = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly skeletonRecent = [1, 2, 3, 4];
}
