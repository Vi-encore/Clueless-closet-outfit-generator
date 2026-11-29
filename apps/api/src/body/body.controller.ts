import { Body, Controller, Get, Put } from '@nestjs/common';
import type { AccountView } from '../auth/auth.interfaces.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { BodyView } from './body.interfaces.js';
import { BodyService } from './body.service.js';
import { bodyRequestSchema, type BodyRequest } from './requests/body.request.js';

/** The caller's own body profile. There is no `:username` here, and never will be. */
@Controller('body')
export class BodyController {
  constructor(private readonly body: BodyService) {}

  @Get()
  read(@CurrentUser() user: AccountView): Promise<BodyView> {
    return this.body.read(user.id);
  }

  @Put()
  replace(
    @CurrentUser() user: AccountView,
    @Body({ schema: bodyRequestSchema }) request: BodyRequest,
  ): Promise<BodyView> {
    return this.body.replace(user.id, request);
  }
}
