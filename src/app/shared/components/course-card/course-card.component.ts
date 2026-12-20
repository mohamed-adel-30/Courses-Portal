import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { CategoryTheme, Course } from '../../../core/models/course.model';

const BADGE_THEME_CLASSES: Record<CategoryTheme, string> = {
  indigo: 'bg-secondary-100 text-secondary-600',
  emerald: 'bg-success-100 text-success-700',
  amber: 'bg-warning-100 text-warning-700',
  rose: 'bg-danger-100 text-danger-700',
  orange: 'bg-primary-100 text-primary-600',
  sky: 'bg-sky-50 text-sky-700',
};

@Component({
  selector: 'app-course-card',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './course-card.component.html',
  styleUrl: './course-card.component.css',
})
export class CourseCardComponent {
  readonly course = input.required<Course>();

  protected readonly badgeClass = computed(
    () => BADGE_THEME_CLASSES[this.course().categoryTheme]
  );

  protected readonly formattedStudents = computed(() => {
    const count = this.course().studentsCount;
    if (count >= 1000) {
      const inThousands = count / 1000;
      const formatted = Number.isInteger(inThousands)
        ? inThousands.toString()
        : inThousands.toFixed(1).replace(/\.0$/, '');
      return `${formatted}K`;
    }
    return count.toLocaleString('en-US');
  });
}
