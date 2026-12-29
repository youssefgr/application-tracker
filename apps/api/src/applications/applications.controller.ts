import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateApplicationSchema,
  ListApplicationsQuerySchema,
  UpdateApplicationSchema,
  type CreateApplicationDto,
  type ListApplicationsQuery,
  type UpdateApplicationDto,
} from './applications.schema';
import { ApplicationsService } from './applications.service';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Get()
  findAll(
    @Query(new ZodValidationPipe(ListApplicationsQuerySchema))
    query: ListApplicationsQuery,
  ) {
    return this.applicationsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.applicationsService.findOne(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(CreateApplicationSchema))
    dto: CreateApplicationDto,
  ) {
    return this.applicationsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateApplicationSchema))
    dto: UpdateApplicationDto,
  ) {
    return this.applicationsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.applicationsService.remove(id);
  }
}
