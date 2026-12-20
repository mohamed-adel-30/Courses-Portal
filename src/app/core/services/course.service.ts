import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, map, of } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  MOCK_CATEGORIES,
  MOCK_COURSES,
  MOCK_TOOLS,
} from '../data/mock-courses.data';
import {
  Category,
  Course,
  CourseFilterParams,
  PagedResult,
  Tool,
} from '../models/course.model';

@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);

  getCategories(): Observable<Category[]> {
    if (environment.useMockData) {
      return of(MOCK_CATEGORIES).pipe(delay(120));
    }
    return this.http.get<Category[]>(`${environment.apiUrl}/categories`);
  }

  getTools(): Observable<Tool[]> {
    if (environment.useMockData) {
      return of(MOCK_TOOLS).pipe(delay(120));
    }
    return this.http.get<Tool[]>(`${environment.apiUrl}/tools`);
  }

  getBestsellingCourses(limit = 8): Observable<Course[]> {
    if (environment.useMockData) {
      const bestsellers = MOCK_COURSES.filter((c) => c.isBestseller)
        .sort((a, b) => b.studentsCount - a.studentsCount)
        .slice(0, limit);
      return of(bestsellers).pipe(delay(150));
    }
    return this.getCourses({ pageSize: limit }).pipe(map((res) => res.items));
  }

  getRecentCourses(limit = 4): Observable<Course[]> {
    if (environment.useMockData) {
      const recent = [...MOCK_COURSES]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, limit);
      return of(recent).pipe(delay(150));
    }
    return this.getCourses({ sortBy: 'newest', pageSize: limit }).pipe(
      map((res) => res.items)
    );
  }

  getCourses(filter: CourseFilterParams = {}): Observable<PagedResult<Course>> {
    if (environment.useMockData) {
      return of(this.filterAndSortMockCourses(filter)).pipe(delay(180));
    }

    let params = new HttpParams();
    if (filter.search?.trim()) {
      params = params.set('search', filter.search.trim());
    }
    if (filter.sortBy) {
      params = params.set('sortBy', filter.sortBy);
    }
    if (filter.pageNumber) {
      params = params.set('pageNumber', filter.pageNumber);
    }
    if (filter.pageSize) {
      params = params.set('pageSize', filter.pageSize);
    }
    filter.categoryIds?.forEach((id) => {
      params = params.append('categoryIds', id);
    });
    filter.levels?.forEach((level) => {
      params = params.append('levels', level);
    });
    filter.tools?.forEach((tool) => {
      params = params.append('tools', tool);
    });

    return this.http.get<PagedResult<Course>>(
      `${environment.apiUrl}/courses`,
      { params }
    );
  }

  private filterAndSortMockCourses(
    filter: CourseFilterParams
  ): PagedResult<Course> {
    let results = [...MOCK_COURSES];

    const query = filter.search?.trim().toLowerCase();
    if (query) {
      results = results.filter(
        (course) =>
          course.title.toLowerCase().includes(query) ||
          course.categoryName.toLowerCase().includes(query) ||
          course.tools.some((tool) => tool.toLowerCase().includes(query))
      );
    }

    if (filter.categoryIds?.length) {
      results = results.filter((course) =>
        filter.categoryIds!.includes(course.categoryId)
      );
    }

    if (filter.levels?.length) {
      results = results.filter((course) =>
        filter.levels!.includes(course.level)
      );
    }

    if (filter.tools?.length) {
      results = results.filter((course) =>
        course.tools.some((tool) => filter.tools!.includes(tool))
      );
    }

    const sortBy = filter.sortBy ?? 'newest';
    results.sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'title-asc':
          return a.title.localeCompare(b.title);
        case 'newest':
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });

    const pageNumber = filter.pageNumber ?? 1;
    const pageSize = filter.pageSize ?? 12;
    const totalCount = results.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const startIndex = (pageNumber - 1) * pageSize;
    const items = results.slice(startIndex, startIndex + pageSize);

    return {
      items,
      totalCount,
      pageNumber,
      pageSize,
      totalPages,
    };
  }
}
