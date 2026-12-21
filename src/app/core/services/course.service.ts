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
  CategoryTheme,
  Course,
  CourseFilterParams,
  CourseLevel,
  CourseSortOption,
  PagedResult,
  Tool,
} from '../models/course.model';

interface ApiCategoryDto {
  id: number;
  name: string | null;
  slug: string | null;
  description: string | null;
  iconName: string | null;
  coursesCount: number;
}

interface ApiToolDto {
  id: number;
  name: string | null;
  slug: string | null;
}

interface ApiCourseCardDto {
  id: number;
  title: string | null;
  slug: string | null;
  shortDescription: string | null;
  instructorName: string | null;
  imageUrl: string | null;
  price: number;
  rating: number;
  salesCount: number;
  level: CourseLevel;
  createdAt: string;
  categoryId: number;
  categoryName: string | null;
  categorySlug: string | null;
  tools: ApiToolDto[] | null;
}

interface ApiPagedResultDto<T> {
  items: T[] | null;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const FALLBACK_THUMBNAIL =
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80';

const THEME_PALETTE: readonly CategoryTheme[] = [
  'indigo',
  'orange',
  'emerald',
  'rose',
  'sky',
  'amber',
];

const SLUG_THEME_MAP: Record<string, CategoryTheme> = {
  'web-development': 'indigo',
  development: 'indigo',
  'ui-ux-design': 'orange',
  design: 'orange',
  'backend-apis': 'rose',
  'it-software': 'rose',
  'fullstack-engineering': 'emerald',
  business: 'emerald',
  'cloud-devops': 'sky',
  marketing: 'sky',
  'finance-accounting': 'amber',
};

const SORT_PARAM_MAP: Record<CourseSortOption, string> = {
  newest: 'newest',
  'price-asc': 'price_asc',
  'price-desc': 'price_desc',
  'title-asc': 'title_asc',
};

@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);

  getCategories(): Observable<Category[]> {
    if (environment.useMockData) {
      return of(MOCK_CATEGORIES).pipe(delay(120));
    }
    return this.http
      .get<ApiCategoryDto[]>(`${environment.apiUrl}/Categories`)
      .pipe(map((list) => list.map((dto) => this.mapCategory(dto))));
  }

  getTools(): Observable<Tool[]> {
    if (environment.useMockData) {
      return of(MOCK_TOOLS).pipe(delay(120));
    }
    return this.http
      .get<ApiToolDto[]>(`${environment.apiUrl}/Tools`)
      .pipe(map((list) => list.map((dto) => this.mapTool(dto))));
  }

  getBestsellingCourses(limit = 8): Observable<Course[]> {
    if (environment.useMockData) {
      const bestsellers = MOCK_COURSES.filter((c) => c.isBestseller)
        .sort((a, b) => b.studentsCount - a.studentsCount)
        .slice(0, limit);
      return of(bestsellers).pipe(delay(150));
    }
    const params = new HttpParams().set('count', limit);
    return this.http
      .get<ApiCourseCardDto[]>(`${environment.apiUrl}/Courses/bestselling`, {
        params,
      })
      .pipe(map((list) => list.map((dto) => this.mapCourse(dto))));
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
    const params = new HttpParams().set('count', limit);
    return this.http
      .get<ApiCourseCardDto[]>(`${environment.apiUrl}/Courses/recent`, {
        params,
      })
      .pipe(map((list) => list.map((dto) => this.mapCourse(dto))));
  }

  getCourses(filter: CourseFilterParams = {}): Observable<PagedResult<Course>> {
    if (environment.useMockData) {
      return of(this.filterAndSortMockCourses(filter)).pipe(delay(180));
    }

    let params = new HttpParams();
    if (filter.search?.trim()) {
      params = params.set('Search', filter.search.trim());
    }
    if (filter.sortBy) {
      params = params.set('SortBy', SORT_PARAM_MAP[filter.sortBy]);
    }
    params = params.set('Page', filter.pageNumber ?? 1);
    params = params.set('PageSize', filter.pageSize ?? 24);

    filter.categorySlugs?.forEach((slug) => {
      params = params.append('Categories', slug);
    });
    filter.levels?.forEach((level) => {
      params = params.append('Levels', level);
    });
    filter.toolSlugs?.forEach((slug) => {
      params = params.append('Tools', slug);
    });

    return this.http
      .get<ApiPagedResultDto<ApiCourseCardDto>>(
        `${environment.apiUrl}/Courses`,
        { params }
      )
      .pipe(
        map((res) => ({
          items: (res.items ?? []).map((dto) => this.mapCourse(dto)),
          totalCount: res.totalCount,
          pageNumber: res.page,
          pageSize: res.pageSize,
          totalPages: res.totalPages,
        }))
      );
  }

  private mapCategory(dto: ApiCategoryDto): Category {
    const slug = dto.slug ?? `category-${dto.id}`;
    return {
      id: dto.id,
      name: dto.name ?? 'Category',
      slug,
      icon: dto.iconName ?? 'book',
      courseCount: dto.coursesCount,
      theme: this.resolveTheme(slug, dto.id),
    };
  }

  private mapTool(dto: ApiToolDto): Tool {
    return {
      id: dto.id,
      name: dto.name ?? 'Tool',
      slug: dto.slug ?? `tool-${dto.id}`,
    };
  }

  private mapCourse(dto: ApiCourseCardDto): Course {
    const categorySlug = dto.categorySlug ?? '';
    return {
      id: dto.id,
      title: dto.title ?? 'Untitled Course',
      categoryId: dto.categoryId,
      categoryName: dto.categoryName ?? 'General',
      categorySlug: categorySlug || undefined,
      categoryTheme: this.resolveTheme(categorySlug, dto.categoryId),
      level: dto.level,
      tools: (dto.tools ?? []).map((t) => t.name ?? '').filter(Boolean),
      price: dto.price,
      thumbnailUrl: this.resolveImageUrl(dto.imageUrl),
      rating: dto.rating,
      studentsCount: dto.salesCount,
      isBestseller: dto.salesCount > 1000,
      createdAt: dto.createdAt,
      instructorName: dto.instructorName ?? undefined,
      shortDescription: dto.shortDescription ?? undefined,
    };
  }

  private resolveTheme(slug: string, id: number): CategoryTheme {
    const normalized = slug.trim().toLowerCase();
    if (normalized in SLUG_THEME_MAP) {
      return SLUG_THEME_MAP[normalized];
    }
    return THEME_PALETTE[Math.abs(id) % THEME_PALETTE.length];
  }

  private resolveImageUrl(imageUrl: string | null): string {
    if (!imageUrl?.trim()) {
      return FALLBACK_THUMBNAIL;
    }
    if (imageUrl.startsWith('/')) {
      return `${environment.apiOrigin}${imageUrl}`;
    }
    return imageUrl;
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
