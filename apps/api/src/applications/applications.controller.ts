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
import {
  CreateApplicationSchema,
  UpdateApplicationSchema,
  type CreateApplicationDto,
  type UpdateApplicationDto,
} from '@tracker/shared';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  ListApplicationsQuerySchema,
  type ListApplicationsQuery,
} from './applications.schema';
import { ApplicationsService } from './applications.service';
