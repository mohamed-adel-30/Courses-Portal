export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CourseSortOption = 'newest' | 'price-asc' | 'price-desc' | 'title-asc';

export type CategoryTheme = 'indigo' | 'emerald' | 'amber' | 'rose' | 'orange' | 'sky';

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  courseCount: number;
  theme: CategoryTheme;
}

export interface Tool {
  id: number;
  name: string;
  slug: string;
  courseCount?: number;
}

export interface Course {
  id: number;
  title: string;
  categoryId: number;
  categoryName: string;
  categorySlug?: string;
  categoryTheme: CategoryTheme;
  level: CourseLevel;
  tools: string[];
  price: number;
  thumbnailUrl: string;
  rating: number;
  studentsCount: number;
  isBestseller: boolean;
  createdAt: string;
  instructorName?: string;
  shortDescription?: string;
}

export interface CourseFilterParams {
  search?: string;
  categoryIds?: number[];
  categorySlugs?: string[];
  levels?: CourseLevel[];
  tools?: string[];
  toolSlugs?: string[];
  sortBy?: CourseSortOption;
  pageNumber?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}
