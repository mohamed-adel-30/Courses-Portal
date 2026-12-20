import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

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

  protected readonly categories = toSignal(this.courseService.getCategories(), {
    initialValue: [],
  });

  protected readonly courses = toSignal(
    this.courseService.getBestsellingCourses(4),
    { initialValue: [] }
  );
}
