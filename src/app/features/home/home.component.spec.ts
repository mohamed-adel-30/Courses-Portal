import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import {
  MOCK_CATEGORIES,
  MOCK_COURSES,
} from '../../core/data/mock-courses.data';
import { AuthService } from '../../core/services/auth.service';
import { CourseService } from '../../core/services/course.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  const isAuthenticated = signal(false);

  const authServiceMock = {
    isAuthenticated: isAuthenticated.asReadonly(),
  };

  const courseServiceMock = {
    getCategories: vi.fn(() => of(MOCK_CATEGORIES)),
    getBestsellingCourses: vi.fn((limit = 8) =>
      of(MOCK_COURSES.filter((c) => c.isBestseller).slice(0, limit))
    ),
    getRecentCourses: vi.fn((limit = 4) => of(MOCK_COURSES.slice(0, limit))),
  };

  beforeEach(async () => {
    isAuthenticated.set(false);
    courseServiceMock.getCategories.mockClear();
    courseServiceMock.getBestsellingCourses.mockClear();
    courseServiceMock.getRecentCourses.mockClear();

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: CourseService, useValue: courseServiceMock },
      ],
    }).compileComponents();
  });

  it('should render hero headline and Create Account CTA when unauthenticated', async () => {
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Learn with expert anytime anywhere');
    expect(text).toContain('Create Account');
    expect(text).toContain('Browse Courses');
  });

  it('should hide Create Account CTA when authenticated', async () => {
    isAuthenticated.set(true);
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const heroSection = fixture.nativeElement.querySelector('section') as HTMLElement;
    expect(heroSection.textContent).not.toContain('Create Account');
    expect(heroSection.textContent).toContain('Browse Courses');
  });

  it('should render all 6 categories, 8 bestselling courses, and 4 recent courses', async () => {
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const categoryCards = root.querySelectorAll(
      '[data-testid="categories-section"] app-category-card'
    );
    const bestsellerCards = root.querySelectorAll(
      '[data-testid="bestselling-section"] app-course-card'
    );
    const recentCards = root.querySelectorAll(
      '[data-testid="recent-section"] app-course-card'
    );

    expect(categoryCards.length).toBe(6);
    expect(bestsellerCards.length).toBe(8);
    expect(recentCards.length).toBe(4);
    expect(root.textContent).toContain('Browse All Courses');
    expect(courseServiceMock.getBestsellingCourses).toHaveBeenCalledWith(8);
    expect(courseServiceMock.getRecentCourses).toHaveBeenCalledWith(4);
  });
});
