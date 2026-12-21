import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, switchMap, tap } from 'rxjs';

import { COURSE_LEVELS } from '../../core/data/mock-courses.data';
import {
  CourseFilterParams,
  CourseLevel,
  CourseSortOption,
} from '../../core/models/course.model';
import { CourseService } from '../../core/services/course.service';
import { CourseCardComponent } from '../../shared/components/course-card/course-card.component';

interface SortOptionItem {
  value: CourseSortOption;
  label: string;
}

@Component({
  selector: 'app-courses',
  imports: [DecimalPipe, NgTemplateOutlet, CourseCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './courses.component.html',
  styleUrl: './courses.component.css',
})
export class CoursesComponent {
  private readonly courseService = inject(CourseService);

  // Route query params bound via withComponentInputBinding()
  readonly category = input<string | undefined>(undefined);
  readonly search = input<string | undefined>(undefined);

  protected readonly levels = COURSE_LEVELS;
  protected readonly sortOptions: readonly SortOptionItem[] = [
    { value: 'newest', label: 'Newest' },
    { value: 'price-asc', label: 'Price: Low → High' },
    { value: 'price-desc', label: 'Price: High → Low' },
    { value: 'title-asc', label: 'Title: A → Z' },
  ];
  protected readonly skeletonCards = [1, 2, 3, 4, 5, 6];

  // Metadata
  protected readonly categories = toSignal(this.courseService.getCategories(), {
    initialValue: [],
  });
  protected readonly tools = toSignal(this.courseService.getTools(), {
    initialValue: [],
  });

  // Search, filter & sort signals
  protected readonly searchInput = signal('');
  private readonly debouncedSearch = toSignal(
    toObservable(this.searchInput).pipe(
      debounceTime(300),
      distinctUntilChanged()
    ),
    { initialValue: '' }
  );

  protected readonly selectedCategoryIds = signal<number[]>([]);
  protected readonly selectedLevels = signal<CourseLevel[]>([]);
  protected readonly selectedTools = signal<string[]>([]);
  protected readonly sortBy = signal<CourseSortOption>('newest');

  // Responsive layout & accordion state
  protected readonly desktopSidebarOpen = signal(true);
  protected readonly mobileFilterOpen = signal(false);
  protected readonly categorySectionOpen = signal(true);
  protected readonly levelSectionOpen = signal(true);
  protected readonly toolsSectionOpen = signal(true);

  protected readonly isLoading = signal(true);

  protected readonly selectedCategories = computed(() => {
    const ids = this.selectedCategoryIds();
    return this.categories().filter((cat) => ids.includes(cat.id));
  });

  private readonly selectedCategorySlugs = computed(() =>
    this.selectedCategories().map((cat) => cat.slug)
  );

  private readonly selectedToolSlugs = computed(() => {
    const selectedNames = this.selectedTools();
    return this.tools()
      .filter((tool) => selectedNames.includes(tool.name))
      .map((tool) => tool.slug);
  });

  private readonly filterParams = computed<CourseFilterParams>(() => {
    const search = this.debouncedSearch().trim();
    const categoryIds = this.selectedCategoryIds();
    const categorySlugs = this.selectedCategorySlugs();
    const levels = this.selectedLevels();
    const tools = this.selectedTools();
    const toolSlugs = this.selectedToolSlugs();

    return {
      search: search || undefined,
      categoryIds: categoryIds.length > 0 ? categoryIds : undefined,
      categorySlugs: categorySlugs.length > 0 ? categorySlugs : undefined,
      levels: levels.length > 0 ? levels : undefined,
      tools: tools.length > 0 ? tools : undefined,
      toolSlugs: toolSlugs.length > 0 ? toolSlugs : undefined,
      sortBy: this.sortBy(),
      pageNumber: 1,
      pageSize: 24,
    };
  });

  private readonly coursesResult = toSignal(
    toObservable(this.filterParams).pipe(
      tap(() => this.isLoading.set(true)),
      switchMap((params) => this.courseService.getCourses(params)),
      tap(() => this.isLoading.set(false))
    ),
    { initialValue: null }
  );

  protected readonly courses = computed(() => this.coursesResult()?.items ?? []);
  protected readonly totalCount = computed(
    () => this.coursesResult()?.totalCount ?? 0
  );
  protected readonly activeFilterCount = computed(
    () =>
      this.selectedCategoryIds().length +
      this.selectedLevels().length +
      this.selectedTools().length
  );
  protected readonly hasActiveCriteria = computed(
    () => this.activeFilterCount() > 0 || this.searchInput().trim().length > 0
  );
  protected readonly activeSearchTerm = computed(() =>
    this.debouncedSearch().trim()
  );

  private lastSyncedSearch: string | undefined;
  private lastSyncedCategorySlug: string | undefined;

  constructor() {
    effect(() => {
      const searchParam = this.search();
      if (searchParam !== this.lastSyncedSearch) {
        this.lastSyncedSearch = searchParam;
        untracked(() => this.searchInput.set(searchParam ?? ''));
      }
    });

    effect(() => {
      const slug = this.category()?.trim().toLowerCase();
      const categoryList = this.categories();

      if (!slug) {
        this.lastSyncedCategorySlug = undefined;
        return;
      }

      if (slug !== this.lastSyncedCategorySlug && categoryList.length > 0) {
        const matched = categoryList.find(
          (cat) => cat.slug.toLowerCase() === slug
        );
        if (matched) {
          this.lastSyncedCategorySlug = slug;
          untracked(() => this.selectedCategoryIds.set([matched.id]));
        }
      }
    });
  }

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchInput.set(target.value);
  }

  protected clearSearch(): void {
    this.searchInput.set('');
  }

  protected onSortChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.sortBy.set(target.value as CourseSortOption);
  }

  protected isCategorySelected(id: number): boolean {
    return this.selectedCategoryIds().includes(id);
  }

  protected toggleCategory(id: number): void {
    this.selectedCategoryIds.update((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
    );
  }

  protected isLevelSelected(level: CourseLevel): boolean {
    return this.selectedLevels().includes(level);
  }

  protected toggleLevel(level: CourseLevel): void {
    this.selectedLevels.update((levels) =>
      levels.includes(level)
        ? levels.filter((item) => item !== level)
        : [...levels, level]
    );
  }

  protected isToolSelected(toolName: string): boolean {
    return this.selectedTools().includes(toolName);
  }

  protected toggleTool(toolName: string): void {
    this.selectedTools.update((tools) =>
      tools.includes(toolName)
        ? tools.filter((item) => item !== toolName)
        : [...tools, toolName]
    );
  }

  protected clearAllFilters(): void {
    this.searchInput.set('');
    this.selectedCategoryIds.set([]);
    this.selectedLevels.set([]);
    this.selectedTools.set([]);
    this.sortBy.set('newest');
  }

  protected toggleDesktopSidebar(): void {
    this.desktopSidebarOpen.update((open) => !open);
  }

  protected openMobileFilter(): void {
    this.mobileFilterOpen.set(true);
  }

  protected closeMobileFilter(): void {
    this.mobileFilterOpen.set(false);
  }

  protected toggleCategorySection(): void {
    this.categorySectionOpen.update((open) => !open);
  }

  protected toggleLevelSection(): void {
    this.levelSectionOpen.update((open) => !open);
  }

  protected toggleToolsSection(): void {
    this.toolsSectionOpen.update((open) => !open);
  }
}
