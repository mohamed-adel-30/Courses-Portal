import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Category, CategoryTheme } from '../../../core/models/course.model';

const CATEGORY_THEME_STYLES: Record<
  CategoryTheme,
  { card: string; icon: string }
> = {
  indigo: {
    card: 'bg-secondary-100 hover:bg-white hover:shadow-md',
    icon: 'text-secondary-500',
  },
  emerald: {
    card: 'bg-success-100 hover:bg-white hover:shadow-md',
    icon: 'text-success-500',
  },
  amber: {
    card: 'bg-warning-100 hover:bg-white hover:shadow-md',
    icon: 'text-warning-500',
  },
  rose: {
    card: 'bg-danger-100 hover:bg-white hover:shadow-md',
    icon: 'text-danger-500',
  },
  orange: {
    card: 'bg-primary-100 hover:bg-white hover:shadow-md',
    icon: 'text-primary-500',
  },
  sky: {
    card: 'bg-gray-50 hover:bg-white hover:shadow-md',
    icon: 'text-sky-600',
  },
};

@Component({
  selector: 'app-category-card',
  imports: [RouterLink, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './category-card.component.html',
  styleUrl: './category-card.component.css',
})
export class CategoryCardComponent {
  readonly category = input.required<Category>();

  protected readonly themeStyle = computed(
    () => CATEGORY_THEME_STYLES[this.category().theme]
  );
}
