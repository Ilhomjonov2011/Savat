import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { QueryProductsDto } from './dto/query-products.dto';
import { ProductsService } from './products.service';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  // Qidiruv og'irroq endpoint: umumiy limitdan qattiqroq (daqiqasiga 60)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Get()
  async list(@Query() query: QueryProductsDto) {
    return this.products.list(query);
  }

  @Get('meta')
  async meta() {
    return this.products.meta();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.products.get(id);
  }
}
