import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { AuthUser } from '../auth/auth.types';
import { ReviewsService } from './reviews.service';

class CreateReviewDto {
  @Type(() => Number) @IsInt() @Min(1) @Max(5) rating!: number;
  @IsString() @MinLength(3) @MaxLength(1000) text!: string;
}
class PageDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}

@ApiTags('reviews')
@Controller('products/:id/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  list(@Param('id') id: string, @Query() q: PageDto) {
    return this.reviews.list(id, q.page);
  }

  @UseGuards(AuthGuard)
  @Get('me')
  mine(@Param('id') id: string, @CurrentUser() u: AuthUser) {
    return this.reviews.mine(id, u.id);
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  create(@Param('id') id: string, @Body() dto: CreateReviewDto, @CurrentUser() u: AuthUser) {
    return this.reviews.create(id, u.id, dto.rating, dto.text);
  }
}
