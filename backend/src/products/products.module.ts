import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { InventoryWriteGuard } from '../shared/guards/inventory-write.guard';

@Module({
  controllers: [ProductsController],
  providers: [ProductsService, InventoryWriteGuard],
  exports: [ProductsService],
})
export class ProductsModule {}