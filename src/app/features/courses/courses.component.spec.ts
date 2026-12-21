import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import {
  MOCK_CATEGORIES,
  MOCK_COURSES,
  MOCK_TOOLS,
} from '../../core/data/mock-courses.data';
import { CourseFilterParams } from '../../core/models/course.model';
import { CourseService } from '../../core/services/course.service';
import { CoursesComponent } from './courses.component';

describe('CoursesComponent', () => {
  const courseServiceMock = {
    getCategories: vi.fn(() => of(MOCK_CATEGORIES)),
    getTools: vi.fn(() => of(MOCK_TOOLS)),
    getCourses: vi.fn((params: CourseFilterParams) => {
      let items = [...MOCK_COURSES];
      if (params.categoryIds?.length) {
        items = items.filter((c) => params.categoryIds!.includes(c.categoryId));
      }
      if (params.levels?.length) {
        items = items.filter((c) => params.levels!.includes(c.level));
      }
      if (params.tools?.length) {
        items = items.filter((c) =>
          c.tools.some((t) => params.tools!.includes(t))
        );
      }
      if (params.search?.trim()) {
        const q = params.search.trim().toLowerCase();
        items = items.filter((c) => c.title.toLowerCase().includes(q));
      }
      return of({
        items,
        totalCount: items.length,
        pageNumber: params.pageNumber ?? 1,
        pageSize: params.pageSize ?? 24,
        totalPages: 1,
      });
    }),
  };

  beforeEach(async () => {
    courseServiceMock.getCategories.mockClear();
    courseServiceMock.getTools.mockClear();
    courseServiceMock.getCourses.mockClear();

    await TestBed.configureTestingModule({
      imports: [CoursesComponent],
      providers: [
        provideRouter([]),
        { provide: CourseService, useValue: courseServiceMock },
      ],
    }).compileComponents();
  });

  it('should render all courses and 6 category, 3 level, and 6 tool filters', async () => {
    const fixture = TestBed.createComponent(CoursesComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('[data-testid="courses-grid"] app-course-card').length).toBe(
      MOCK_COURSES.length
    );
    expect(root.querySelectorAll('[data-testid="filter-category-list"] input[type="checkbox"]').length).toBe(6);
    expect(root.querySelectorAll('[data-testid="filter-level-list"] input[type="checkbox"]').length).toBe(3);
    expect(root.querySelectorAll('[data-testid="filter-tools-list"] input[type="checkbox"]').length).toBe(6);
  });

  it('should pass multi-select Category, Level, and Tools filters to CourseService', async () => {
    const fixture = TestBed.createComponent(CoursesComponent);
    const component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    component['toggleCategory'](1); // Development
    component['toggleLevel']('Beginner');
    component['toggleTool']('React');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component['activeFilterCount']()).toBe(3);
    expect(fixture.nativeElement.querySelector('[data-testid="active-filter-count"]')?.textContent?.trim()).toBe('3');
    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(
      expect.objectContaining({
        categoryIds: [1],
        categorySlugs: ['development'],
        levels: ['Beginner'],
        tools: ['React'],
        toolSlugs: ['react'],
      })
    );
  });

  it('should pass selected sort option to CourseService', async () => {
    const fixture = TestBed.createComponent(CoursesComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('#courses-sort') as HTMLSelectElement;
    select.value = 'price-asc';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: 'price-asc' })
    );

    select.value = 'title-asc';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: 'title-asc' })
    );
  });

  it('should pre-select category filter from incoming category route input', async () => {
    const fixture = TestBed.createComponent(CoursesComponent);
    fixture.componentRef.setInput('category', 'design');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance['selectedCategoryIds']()).toEqual([5]);
    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(
      expect.objectContaining({
        categoryIds: [5],
        categorySlugs: ['design'],
      })
    );
  });

  it('should display empty state and reset filters when Clear All Filters is clicked', async () => {
    const fixture = TestBed.createComponent(CoursesComponent);
    const component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    // Filter combination with 0 matching courses
    component['toggleCategory'](3); // Finance & Accounting
    component['toggleTool']('Angular');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector('[data-testid="empty-state"]') as HTMLElement;
    expect(emptyState).not.toBeNull();
    expect(emptyState.textContent).toContain('No courses found');

    const clearBtn = emptyState.querySelector('button') as HTMLButtonElement;
    clearBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component['activeFilterCount']()).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('[data-testid="courses-grid"] app-course-card').length).toBe(
      MOCK_COURSES.length
    );
  });
});
